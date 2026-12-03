import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/admin-auth';
import type { CategoryId } from '@/data/catalog';
import { readDb, reorderProductRecords } from '@/lib/server-db';

export async function PATCH(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ ok: false, message: 'Cần quyền quản trị viên.' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      orderedIds?: string[];
      id?: string;
      direction?: 'top' | 'up' | 'down';
      category?: 'all' | CategoryId;
    };

    const db = await readDb();
    const list = [...db.products];

    if (Array.isArray(body.orderedIds) && body.orderedIds.length > 0) {
      const orderMap = new Map(body.orderedIds.map((id, i) => [id, i]));
      list.sort((a, b) => (orderMap.get(a.id) ?? 9999) - (orderMap.get(b.id) ?? 9999));
    } else if (body.id && body.direction) {
      const idx = list.findIndex((p) => p.id === body.id);
      if (idx !== -1) {
        if (body.direction === 'top') {
          const [item] = list.splice(idx, 1);
          list.unshift(item);
        } else {
          const filterCat = body.category && body.category !== 'all' ? body.category : null;
          if (body.direction === 'up') {
            for (let j = idx - 1; j >= 0; j--) {
              if (!filterCat || list[j].category === filterCat) {
                [list[idx], list[j]] = [list[j], list[idx]];
                break;
              }
            }
          } else if (body.direction === 'down') {
            for (let j = idx + 1; j < list.length; j++) {
              if (!filterCat || list[j].category === filterCat) {
                [list[idx], list[j]] = [list[j], list[idx]];
                break;
              }
            }
          }
        }
      }
    }

    const updated = await reorderProductRecords(list.map((p) => p.id));
    return NextResponse.json({ ok: true, products: updated });
  } catch {
    return NextResponse.json({ ok: false, message: 'Không thể sắp xếp lại sản phẩm.' }, { status: 400 });
  }
}
