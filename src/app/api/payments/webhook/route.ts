import { NextRequest, NextResponse } from 'next/server';
import { isPayOSConfigured, verifyPayOSWebhookSignature } from '@/lib/payos';
import { markOrderPaidIdempotent } from '@/lib/server-db';

export async function POST(req: NextRequest) {
  if (!isPayOSConfigured()) {
    return NextResponse.json({ ok: false, message: 'PayOS chưa được cấu hình.' }, { status: 503 });
  }

  try {
    const rawBody = await req.text();
    const payload = JSON.parse(rawBody) as {
      code?: string;
      desc?: string;
      success?: boolean;
      signature?: string;
      data?: Record<string, unknown> & {
        orderCode?: number;
        amount?: number;
        reference?: string;
        transactionDateTime?: string;
      };
    };

    const sig = payload.signature || req.headers.get('x-payos-signature') || '';
    if (!payload.data || !verifyPayOSWebhookSignature(payload.data, sig)) {
      return NextResponse.json({ ok: false, message: 'Chữ ký webhook không hợp lệ.' }, { status: 401 });
    }

    if (payload.code !== '00' || !payload.data.orderCode) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    const orderCode = Number(payload.data.orderCode);
    const eventId = String(
      payload.data.reference || `payos:${orderCode}:${payload.data.transactionDateTime || 'tx'}`
    );

    const result = await markOrderPaidIdempotent(orderCode, eventId, payload);
    return NextResponse.json({
      ok: true,
      alreadyProcessed: result.alreadyProcessed,
      orderId: result.order?.id || null
    });
  } catch {
    return NextResponse.json({ ok: false, message: 'Lỗi xử lý webhook.' }, { status: 500 });
  }
}
