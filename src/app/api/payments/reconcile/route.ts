import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/admin-auth';
import { getPayOSPaymentStatus, isPayOSConfigured } from '@/lib/payos';
import { getOrderById, readDb, updateOrderRecord } from '@/lib/server-db';

export async function POST(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ ok: false, message: 'Cần quyền quản trị viên.' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as { orderId?: string; expireMinutes?: number };

    if (body.orderId) {
      const order = await getOrderById(body.orderId.trim());
      if (!order) {
        return NextResponse.json({ ok: false, message: 'Không tìm thấy đơn hàng.' }, { status: 404 });
      }
      if (!isPayOSConfigured() || !order.orderCode) {
        return NextResponse.json({
          ok: true,
          synced: false,
          message: 'PayOS chưa cấu hình hoặc đơn chưa có orderCode.',
          order
        });
      }
      const statusRes = await getPayOSPaymentStatus(order.orderCode);
      if (statusRes?.status === 'PAID' && order.paymentStatus !== 'paid') {
        const updated = await updateOrderRecord(order.id, {
          paymentStatus: 'paid',
          status: order.status === 'pending' ? 'crafting' : order.status
        });
        return NextResponse.json({ ok: true, synced: true, order: updated });
      }
      return NextResponse.json({ ok: true, synced: false, gatewayStatus: statusRes?.status, order });
    }

    // Expire stale unpaid VietQR orders & restore inventory
    const expireMs = Math.max(15, Number(body.expireMinutes || 30)) * 60 * 1000;
    const db = await readDb();
    const now = Date.now();
    const expiredIds: string[] = [];

    for (const order of db.orders) {
      if (
        order.paymentMethod === 'VietQR' &&
        order.paymentStatus !== 'paid' &&
        order.status === 'pending' &&
        now - new Date(order.createdAt).getTime() > expireMs
      ) {
        await updateOrderRecord(order.id, {
          status: 'cancelled',
          paymentStatus: 'expired'
        });
        expiredIds.push(order.id);
      }
    }

    return NextResponse.json({ ok: true, expiredCount: expiredIds.length, expiredIds });
  } catch {
    return NextResponse.json({ ok: false, message: 'Không thể đối soát thanh toán.' }, { status: 400 });
  }
}
