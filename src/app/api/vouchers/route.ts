import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/admin-auth';
import type { CategoryId, VoucherScope } from '@/data/catalog';
import {
  VoucherRecord,
  deleteVoucherRecord,
  readDb,
  toggleVoucherRecord,
  upsertVoucherRecord
} from '@/lib/server-db';

export async function GET(req: NextRequest) {
  const db = await readDb();
  const codeParam = req.nextUrl.searchParams.get('code')?.trim().toUpperCase();

  if (codeParam) {
    const found = db.vouchers.find((v) => v.code.toUpperCase() === codeParam && v.active);
    if (!found) {
      return NextResponse.json({ ok: false, message: 'Mã giảm giá không tồn tại hoặc đã hết hạn.' }, { status: 404 });
    }
    return NextResponse.json({ ok: true, voucher: found });
  }

  if (isAdminRequest(req)) {
    return NextResponse.json({ ok: true, vouchers: db.vouchers });
  }

  return NextResponse.json({
    ok: true,
    vouchers: db.vouchers.filter((v) => v.active)
  });
}

export async function POST(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ ok: false, message: 'Cần quyền quản trị viên.' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      action?: 'create' | 'toggle' | 'delete';
      code?: string;
      scope?: VoucherScope;
      targetCategory?: CategoryId;
      targetProductIds?: string[];
      type?: 'percent' | 'fixed';
      value?: number;
      minOrder?: number;
      note?: string;
    };

    const code = body.code?.trim().toUpperCase();
    if (!code) {
      return NextResponse.json({ ok: false, message: 'Vui lòng nhập mã voucher.' }, { status: 400 });
    }

    if (body.action === 'delete') {
      await deleteVoucherRecord(code);
    } else if (body.action === 'toggle') {
      await toggleVoucherRecord(code);
    } else {
      const type: VoucherRecord['type'] = body.type === 'fixed' ? 'fixed' : 'percent';
      const rawVal = Math.max(1, Math.round(Number(body.value || 0)));
      const value = type === 'percent' ? Math.min(100, rawVal) : rawVal;
      const minOrder = Math.max(0, Math.round(Number(body.minOrder || 0)));
      const scope: VoucherScope =
        body.scope === 'category' || body.scope === 'product' ? body.scope : 'all';
      const targetCategory = scope === 'category' ? body.targetCategory : undefined;
      const targetProductIds =
        scope === 'product' && Array.isArray(body.targetProductIds)
          ? body.targetProductIds.filter(Boolean)
          : undefined;

      await upsertVoucherRecord({
        code,
        scope,
        targetCategory,
        targetProductIds,
        type,
        value,
        minOrder,
        active: true,
        note: body.note?.trim() || ''
      });
    }

    const db = await readDb();
    return NextResponse.json({ ok: true, vouchers: db.vouchers });
  } catch {
    return NextResponse.json({ ok: false, message: 'Không thể cập nhật voucher.' }, { status: 400 });
  }
}
