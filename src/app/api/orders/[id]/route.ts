import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/admin-auth';
import { OrderStatus, PaymentStatus, updateOrderRecord } from '@/lib/server-db';

const VALID_STATUSES: OrderStatus[] = ['pending', 'crafting', 'shipped', 'delivering', 'delivered', 'cancelled'];
const VALID_PAYMENT_STATUSES: PaymentStatus[] = ['unpaid', 'paid', 'expired', 'refunded'];

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ ok: false, message: 'Cần quyền quản trị viên.' }, { status: 401 });
  }
  const { id } = await context.params;

  try {
    const body = (await req.json()) as { status?: OrderStatus; paymentStatus?: PaymentStatus };
    if (body.status && !VALID_STATUSES.includes(body.status)) {
      return NextResponse.json({ ok: false, message: 'Trạng thái đơn hàng không hợp lệ.' }, { status: 400 });
    }
    if (body.paymentStatus && !VALID_PAYMENT_STATUSES.includes(body.paymentStatus)) {
      return NextResponse.json({ ok: false, message: 'Trạng thái thanh toán không hợp lệ.' }, { status: 400 });
    }
    if (!body.status && !body.paymentStatus) {
      return NextResponse.json({ ok: false, message: 'Không có dữ liệu cần cập nhật.' }, { status: 400 });
    }

    const updated = await updateOrderRecord(id, {
      status: body.status,
      paymentStatus: body.paymentStatus
    });

    if (!updated) {
      return NextResponse.json({ ok: false, message: 'Không tìm thấy đơn hàng.' }, { status: 404 });
    }
    return NextResponse.json({ ok: true, order: updated });
  } catch {
    return NextResponse.json({ ok: false, message: 'Không thể cập nhật đơn hàng.' }, { status: 400 });
  }
}
