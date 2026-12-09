import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/admin-auth';
import type { CategoryId } from '@/data/catalog';
import { AdminProduct, deleteProductRecord, readDb, updateProductRecord } from '@/lib/server-db';

const CATEGORY_LABELS: Record<CategoryId, string> = {
  necklaces: 'Vòng cổ',
  bracelets: 'Vòng tay',
  rings: 'Nhẫn',
  earrings: 'Khuyên tai',
  sets: 'Trang sức theo bộ'
};

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ ok: false, message: 'Cần quyền quản trị viên.' }, { status: 401 });
  }
  const { id } = await context.params;

  try {
    const patch = (await req.json()) as Partial<AdminProduct> & { clearOriginalPrice?: boolean };
    const db = await readDb();
    const cur = db.products.find((p) => p.id === id);
    if (!cur) {
      return NextResponse.json({ ok: false, message: 'Không tìm thấy sản phẩm.' }, { status: 404 });
    }

    const nextCat =
      patch.category && CATEGORY_LABELS[patch.category] ? patch.category : cur.category;
    const nextPrice =
      patch.price !== undefined ? Math.max(1000, Math.round(Number(patch.price))) : cur.price;
    const nextOriginal = patch.clearOriginalPrice
      ? undefined
      : patch.originalPrice !== undefined
        ? patch.originalPrice > nextPrice
          ? Math.round(Number(patch.originalPrice))
          : undefined
        : cur.originalPrice;

    const updated = await updateProductRecord(id, {
      name: patch.name !== undefined ? patch.name.trim() : cur.name,
      nameEn: patch.nameEn !== undefined ? patch.nameEn.trim() || undefined : cur.nameEn,
      category: nextCat,
      categoryLabel: CATEGORY_LABELS[nextCat],
      price: nextPrice,
      originalPrice: nextOriginal,
      material: patch.material !== undefined ? patch.material.trim() : cur.material,
      sizes: Array.isArray(patch.sizes) && patch.sizes.length > 0 ? patch.sizes : cur.sizes,
      defaultSize: patch.defaultSize !== undefined ? patch.defaultSize : cur.defaultSize,
      stock: patch.stock !== undefined ? Math.max(0, Math.round(Number(patch.stock))) : cur.stock,
      active: patch.active !== undefined ? Boolean(patch.active) : cur.active,
      badge: patch.badge !== undefined ? patch.badge.trim() : cur.badge,
      shortDesc: patch.shortDesc !== undefined ? patch.shortDesc.trim() : cur.shortDesc,
      shortDescEn: patch.shortDescEn !== undefined ? patch.shortDescEn.trim() || undefined : cur.shortDescEn,
      craftNote: patch.craftNote !== undefined ? patch.craftNote.trim() : cur.craftNote,
      image: patch.image !== undefined && patch.image.trim() ? patch.image.trim() : cur.image,
      hoverImage: patch.hoverImage !== undefined && patch.hoverImage.trim() ? patch.hoverImage.trim() : cur.hoverImage,
      charmSupported: patch.charmSupported !== undefined ? Boolean(patch.charmSupported) : cur.charmSupported,
      model3dUrl:
        patch.model3dUrl !== undefined
          ? patch.model3dUrl.trim() || undefined
          : cur.model3dUrl,
      dualMaterial: false
    });

    if (!updated) {
      return NextResponse.json({ ok: false, message: 'Không tìm thấy sản phẩm.' }, { status: 404 });
    }
    return NextResponse.json({ ok: true, product: updated });
  } catch {
    return NextResponse.json({ ok: false, message: 'Dữ liệu cập nhật không hợp lệ.' }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ ok: false, message: 'Cần quyền quản trị viên.' }, { status: 401 });
  }
  const { id } = await context.params;

  const removed = await deleteProductRecord(id);
  if (!removed) {
    return NextResponse.json({ ok: false, message: 'Không tìm thấy sản phẩm để xóa.' }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
