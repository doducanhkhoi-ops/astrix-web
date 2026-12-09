import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/admin-auth';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { getAuthenticatedUserId, isSupabaseServerConfigured } from '@/lib/supabase-admin';
import {
  ASTRIX_CHARMS,
  EARRING_PAIR_SURCHARGE,
  FREESHIP_THRESHOLD,
  MAX_CHARMS_LIMIT,
  PASTEL_17CM_SURCHARGE,
  SHIPPING_FEE,
  STUDIO_BASE_OPTIONS,
  calculateVoucherDiscount
} from '@/data/catalog';
import {
  OrderItemRecord,
  OrderRecord,
  createOrderAtomic,
  getOrderById,
  readDb
} from '@/lib/server-db';

interface IncomingOrderItem extends Partial<OrderItemRecord> {
  charmIds?: string[];
}

function maskPhone(phone: string): string {
  const digits = phone.replace(/\s+/g, '');
  if (digits.length <= 4) return '****';
  return `${digits.slice(0, 3)}****${digits.slice(-3)}`;
}

function normalizeDigits(v: string): string {
  return v.replace(/\D+/g, '');
}

export async function GET(req: NextRequest) {
  const orderId = req.nextUrl.searchParams.get('id')?.trim();
  const phoneParam = req.nextUrl.searchParams.get('phone')?.trim() || '';

  if (orderId) {
    const found = await getOrderById(orderId);
    if (!found) {
      return NextResponse.json({ ok: false, message: 'Không tìm thấy mã đơn hàng.' }, { status: 404 });
    }

    if (isAdminRequest(req)) {
      return NextResponse.json({ ok: true, order: found });
    }

    const authUserId = await getAuthenticatedUserId(req);
    const isOwner = Boolean(authUserId && found.userId && authUserId === found.userId);
    const phoneDigits = normalizeDigits(phoneParam);
    const orderDigits = normalizeDigits(found.phone);
    const phoneVerified =
      phoneDigits.length >= 4 &&
      (orderDigits === phoneDigits || orderDigits.endsWith(phoneDigits));

    // If caller proved ownership (logged-in owner or matching phone), return full details;
    // otherwise return non-PII status summary only (no full address / giftNote leak).
    if (isOwner || phoneVerified) {
      return NextResponse.json({
        ok: true,
        order: {
          id: found.id,
          orderCode: found.orderCode,
          createdAt: found.createdAt,
          customerName: found.customerName,
          phoneMasked: maskPhone(found.phone),
          address: found.address,
          giftNote: found.giftNote || '',
          paymentMethod: found.paymentMethod,
          paymentStatus: found.paymentStatus || 'unpaid',
          paymentUrl: found.paymentUrl,
          qrCode: found.qrCode,
          items: found.items,
          subtotal: found.subtotal,
          discount: found.discount ?? 0,
          voucherCode: found.voucherCode,
          shippingFee: found.shippingFee,
          total: found.total,
          status: found.status
        }
      });
    }

    return NextResponse.json({
      ok: true,
      order: {
        id: found.id,
        createdAt: found.createdAt,
        phoneMasked: maskPhone(found.phone),
        paymentMethod: found.paymentMethod,
        paymentStatus: found.paymentStatus || 'unpaid',
        total: found.total,
        status: found.status
      }
    });
  }

  if (!isAdminRequest(req)) {
    const authUserId = await getAuthenticatedUserId(req);
    if (authUserId) {
      const db = await readDb();
      const myOrders = db.orders.filter((o) => o.userId === authUserId);
      return NextResponse.json({ ok: true, orders: myOrders });
    }
    return NextResponse.json({ ok: false, message: 'Cần quyền quản trị viên.' }, { status: 401 });
  }

  const db = await readDb();
  return NextResponse.json({ ok: true, orders: db.orders });
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const limit = await checkRateLimit(`create-order:${ip}`, 15, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, message: 'Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.' },
      { status: 429 }
    );
  }

  try {
    const body = (await req.json()) as Omit<Partial<OrderRecord>, 'items'> & {
      items?: IncomingOrderItem[];
      voucherCode?: string;
    };

    if (
      !body.customerName?.trim() ||
      !body.phone?.trim() ||
      !body.address?.trim() ||
      !Array.isArray(body.items) ||
      body.items.length === 0
    ) {
      return NextResponse.json({ ok: false, message: 'Thiếu thông tin giao hàng hoặc sản phẩm.' }, { status: 400 });
    }

    const dbSnapshot = await readDb();
    const stockMap = new Map<string, number>();
    const verifiedItems: OrderItemRecord[] = [];

    for (const item of body.items) {
      const qty = Math.max(1, Math.min(20, Math.round(Number(item.qty || 1))));
      const dbProd = dbSnapshot.products.find((p) => p.id === item.id);
      const studioBase = STUDIO_BASE_OPTIONS.find((b) => b.id === item.id);
      const catalogProd = dbProd || studioBase;

      if (!catalogProd) {
        return NextResponse.json(
          { ok: false, message: `Sản phẩm không tồn tại trong hệ thống (${String(item.id || '')}).` },
          { status: 400 }
        );
      }

      if (dbProd) {
        if (!dbProd.active) {
          return NextResponse.json(
            { ok: false, message: `Sản phẩm "${dbProd.name}" hiện tạm ngưng kinh doanh.` },
            { status: 409 }
          );
        }
        stockMap.set(dbProd.id, (stockMap.get(dbProd.id) ?? 0) + qty);
      }

      let base = catalogProd.price;
      if (
        catalogProd.category === 'bracelets' &&
        catalogProd.id !== 'vong-tay-da-base' &&
        item.size === '17cm'
      ) {
        base += PASTEL_17CM_SURCHARGE;
      }
      if (catalogProd.category === 'earrings' && item.size?.toLowerCase().includes('cặp')) {
        base += EARRING_PAIR_SURCHARGE;
      }

      const rawCharmIds = Array.isArray(item.charmIds) ? item.charmIds : [];
      if (rawCharmIds.length > MAX_CHARMS_LIMIT) {
        return NextResponse.json(
          { ok: false, message: `Tối đa ${MAX_CHARMS_LIMIT} charm cho mỗi sản phẩm.` },
          { status: 400 }
        );
      }

      const validCharms =
        catalogProd.charmSupported || Boolean(catalogProd.model3dUrl)
          ? rawCharmIds
              .map((cid) => ASTRIX_CHARMS.find((c) => c.id === cid))
              .filter((c): c is NonNullable<typeof c> => Boolean(c))
          : [];

      const charmFee = validCharms.reduce((s, ch) => s + ch.price, 0);
      const unitPrice = Math.max(0, Math.round(base + charmFee));

      verifiedItems.push({
        id: catalogProd.id,
        sku: String(catalogProd.sku || item.sku || ''),
        name: String(catalogProd.name || item.name || 'Sản phẩm ASTRIX'),
        price: unitPrice,
        qty,
        material: String(item.material || catalogProd.material || 'Bạc 925'),
        size: String(item.size || catalogProd.defaultSize || ''),
        charmNames:
          validCharms.length > 0
            ? validCharms.map((c) => c.name)
            : Array.isArray(item.charmNames)
              ? item.charmNames
              : [],
        engraving: item.engraving ? String(item.engraving).slice(0, 24) : '',
        image: item.image || catalogProd.image
      });
    }

    const subtotal = verifiedItems.reduce((sum, item) => sum + item.price * item.qty, 0);

    let discount = 0;
    let appliedVoucherCode = '';
    const requestedCode = body.voucherCode?.trim().toUpperCase();
    if (requestedCode) {
      const voucher = dbSnapshot.vouchers.find(
        (v) => v.code.toUpperCase() === requestedCode && v.active && subtotal >= v.minOrder
      );
      if (voucher) {
        const itemsWithCat = verifiedItems.map((it) => ({
          ...it,
          category:
            dbSnapshot.products.find((p) => p.id === it.id)?.category ||
            STUDIO_BASE_OPTIONS.find((b) => b.id === it.id)?.category
        }));
        const res = calculateVoucherDiscount(voucher, itemsWithCat, subtotal);
        if (res.discount > 0) {
          appliedVoucherCode = voucher.code;
          discount = res.discount;
        }
      }
    }

    const afterDiscount = Math.max(0, subtotal - discount);
    const shippingFee = afterDiscount >= FREESHIP_THRESHOLD ? 0 : SHIPPING_FEE;

    const rawPm = String(body.paymentMethod || '').toLowerCase();
    const normalizedPaymentMethod: OrderRecord['paymentMethod'] =
      rawPm === 'vietqr' || rawPm.includes('trực tuyến') || rawPm === 'escrow' ? 'VietQR' : 'COD';

    const authUserId = await getAuthenticatedUserId(req);
    if (isSupabaseServerConfigured() && !authUserId) {
      return NextResponse.json(
        { ok: false, message: 'Vui lòng đăng nhập tài khoản trước khi đặt hàng và thanh toán.' },
        { status: 401 }
      );
    }
    const orderCode = Number(`${Date.now().toString().slice(-7)}${crypto.randomInt(10, 99)}`);
    const orderId = `AST-${Date.now().toString().slice(-6)}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

    const order: OrderRecord = {
      id: orderId,
      orderCode,
      userId: authUserId || undefined,
      createdAt: new Date().toISOString(),
      customerName: body.customerName.trim().slice(0, 120),
      phone: body.phone.trim().slice(0, 32),
      email: body.email?.trim().slice(0, 120) || '',
      address: body.address.trim().slice(0, 300),
      giftNote: body.giftNote?.trim().slice(0, 300) || '',
      paymentMethod: normalizedPaymentMethod,
      paymentStatus: 'unpaid',
      items: verifiedItems,
      subtotal,
      discount,
      voucherCode: appliedVoucherCode || undefined,
      shippingFee,
      total: afterDiscount + shippingFee,
      status: 'pending'
    };

    const stockDecrements = Array.from(stockMap.entries()).map(([id, qty]) => ({ id, qty }));

    try {
      await createOrderAtomic(order, stockDecrements);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('OUT_OF_STOCK') || msg.includes('PRODUCT_INACTIVE')) {
        return NextResponse.json(
          { ok: false, message: 'Một số sản phẩm vừa hết hàng hoặc tạm ngưng bán. Vui lòng kiểm tra lại giỏ hàng.' },
          { status: 409 }
        );
      }
      throw err;
    }

    return NextResponse.json({ ok: true, order }, { status: 201 });
  } catch {
    return NextResponse.json({ ok: false, message: 'Không thể tạo đơn hàng.' }, { status: 400 });
  }
}
