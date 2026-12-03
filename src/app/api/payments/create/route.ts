import { NextRequest, NextResponse } from 'next/server';
import {
  buildFallbackVietQRUrl,
  createPayOSPaymentLink,
  getStoreBankInfo,
  isPayOSConfigured
} from '@/lib/payos';
import { getOrderById, updateOrderRecord } from '@/lib/server-db';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { orderId?: string };
    const orderId = body.orderId?.trim();
    if (!orderId) {
      return NextResponse.json({ ok: false, message: 'Thiếu mã đơn hàng.' }, { status: 400 });
    }

    const order = await getOrderById(orderId);
    if (!order) {
      return NextResponse.json({ ok: false, message: 'Không tìm thấy đơn hàng.' }, { status: 404 });
    }

    if (order.paymentMethod !== 'VietQR') {
      return NextResponse.json({ ok: false, message: 'Đơn hàng này thanh toán COD.' }, { status: 400 });
    }

    if (order.paymentStatus === 'paid') {
      return NextResponse.json({
        ok: true,
        mode: 'paid',
        paymentStatus: 'paid',
        order
      });
    }

    const bankInfo = getStoreBankInfo();
    const fallbackQrUrl = buildFallbackVietQRUrl(order.id, order.total);

    if (!isPayOSConfigured() || !order.orderCode) {
      return NextResponse.json({
        ok: true,
        mode: 'vietqr_static',
        paymentStatus: order.paymentStatus || 'unpaid',
        qrImageUrl: fallbackQrUrl,
        bankInfo,
        transferContent: `ASTRIX ${order.id}`,
        amount: order.total
      });
    }

    if (order.paymentUrl && order.qrCode) {
      return NextResponse.json({
        ok: true,
        mode: 'payos',
        paymentStatus: order.paymentStatus || 'unpaid',
        checkoutUrl: order.paymentUrl,
        qrCode: order.qrCode,
        qrImageUrl: fallbackQrUrl,
        bankInfo,
        transferContent: `ASTRIX ${order.id}`,
        amount: order.total
      });
    }

    const origin = req.nextUrl.origin;
    const payos = await createPayOSPaymentLink({
      orderCode: order.orderCode,
      amount: order.total,
      description: `ASTRIX ${order.id}`,
      returnUrl: `${origin}/order-done?id=${encodeURIComponent(order.id)}&paid=1`,
      cancelUrl: `${origin}/order-done?id=${encodeURIComponent(order.id)}&cancel=1`
    });

    await updateOrderRecord(order.id, {
      paymentUrl: payos.checkoutUrl,
      qrCode: payos.qrCode
    });

    return NextResponse.json({
      ok: true,
      mode: 'payos',
      paymentStatus: 'unpaid',
      checkoutUrl: payos.checkoutUrl,
      qrCode: payos.qrCode,
      qrImageUrl: fallbackQrUrl,
      bankInfo,
      transferContent: `ASTRIX ${order.id}`,
      amount: order.total
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, message: err instanceof Error ? err.message : 'Không tạo được mã thanh toán.' },
      { status: 500 }
    );
  }
}
