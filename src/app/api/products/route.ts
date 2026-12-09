import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/admin-auth';
import { AdminProduct, createProductRecord, readDb } from '@/lib/server-db';
import { CategoryId } from '@/data/catalog';

const VALID_CATEGORIES: CategoryId[] = ['necklaces', 'bracelets', 'rings', 'earrings', 'sets'];
const CATEGORY_LABELS: Record<CategoryId, string> = {
  necklaces: 'Vòng cổ',
  bracelets: 'Vòng tay',
  rings: 'Nhẫn',
  earrings: 'Khuyên tai',
  sets: 'Trang sức theo bộ'
};

export async function GET(req: NextRequest) {
  const db = await readDb();
  const showAll = req.nextUrl.searchParams.get('all') === '1' && isAdminRequest(req);
  const items = showAll ? db.products : db.products.filter((p) => p.active);
  return NextResponse.json({ ok: true, products: items }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ ok: false, message: 'Cần quyền quản trị viên.' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as Partial<AdminProduct>;
    const name = body.name?.trim();
    const category = body.category as CategoryId;
    const price = Math.round(Number(body.price || 0));

    if (!name || !VALID_CATEGORIES.includes(category) || price <= 0) {
      return NextResponse.json({ ok: false, message: 'Vui lòng nhập đầy đủ tên, danh mục và giá hợp lệ.' }, { status: 400 });
    }

    const slug =
      (body.id?.trim() ||
        name
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '')) +
      '-' +
      Date.now().toString().slice(-4);

    const sku = body.sku?.trim() || `AST-${category.slice(0, 2).toUpperCase()}-${Date.now().toString().slice(-3)}`;
    const defaultSizes =
      category === 'necklaces'
        ? ['40cm', '42cm', '45cm']
        : category === 'bracelets'
        ? ['14cm', '15cm', '16cm', '17cm']
        : category === 'rings'
        ? ['15mm', '16mm', '17mm', '18mm']
        : ['1 chiếc (Lẻ)', 'Cặp 2 chiếc'];

    const newProduct: AdminProduct = {
      id: slug,
      sku,
      name,
      nameEn: body.nameEn?.trim() || undefined,
      category,
      categoryLabel: CATEGORY_LABELS[category],
      price,
      originalPrice: body.originalPrice ? Math.max(price, Math.round(Number(body.originalPrice))) : undefined,
      material: body.material?.trim() || 'Bạc 925',
      badge: body.badge?.trim() || 'Mới',
      dualMaterial: false,
      charmSupported: body.charmSupported ?? (category === 'necklaces' || category === 'bracelets'),
      model3dUrl: body.model3dUrl?.trim() || undefined,
      sizes: Array.isArray(body.sizes) && body.sizes.length > 0 ? body.sizes : defaultSizes,
      defaultSize: body.defaultSize || defaultSizes[1] || defaultSizes[0],
      image: body.image?.trim() || '/astrix-sample-images/products/1_main.jpg',
      hoverImage: body.hoverImage?.trim() || body.image?.trim() || '/astrix-sample-images/products/1_hover.jpg',
      shortDesc: body.shortDesc?.trim() || 'Trang sức bạc 925 chế tác thủ công tại xưởng ASTRIX.',
      shortDescEn: body.shortDescEn?.trim() || undefined,
      craftNote: body.craftNote?.trim() || 'Bạc 925 chuẩn tuổi, đánh sáng miễn phí trọn đời.',
      stock: Math.max(0, Math.round(Number(body.stock ?? 10))),
      active: body.active ?? true,
      rating: 5.0,
      reviewCount: 0,
      updatedAt: new Date().toISOString()
    };

    await createProductRecord(newProduct);

    return NextResponse.json({ ok: true, product: newProduct }, { status: 201 });
  } catch {
    return NextResponse.json({ ok: false, message: 'Không thể tạo sản phẩm mới.' }, { status: 400 });
  }
}
