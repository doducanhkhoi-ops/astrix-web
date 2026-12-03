import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/admin-auth';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { FeedbackRecord, FeedbackType, createFeedbackRecord, readDb } from '@/lib/server-db';

export async function GET(req: NextRequest) {
  const db = await readDb();
  const productId = req.nextUrl.searchParams.get('productId')?.trim();
  const typeParam = req.nextUrl.searchParams.get('type')?.trim();

  if (productId) {
    const reviews = db.feedbacks
      .filter((f) => f.type === 'review' && f.productId === productId && f.status !== 'hidden')
      .map(({ contact: _contact, ...pub }) => pub);
    return NextResponse.json({ ok: true, feedbacks: reviews }, { headers: { 'Cache-Control': 'no-store' } });
  }

  if (typeParam === 'review') {
    const reviews = db.feedbacks
      .filter((f) => f.type === 'review' && f.status !== 'hidden')
      .map(({ contact: _contact, ...pub }) => pub);
    return NextResponse.json({ ok: true, feedbacks: reviews }, { headers: { 'Cache-Control': 'no-store' } });
  }

  if (!isAdminRequest(req)) {
    return NextResponse.json({ ok: false, message: 'Cần quyền quản trị viên.' }, { status: 401 });
  }

  return NextResponse.json({ ok: true, feedbacks: db.feedbacks }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const limit = await checkRateLimit(`feedback:${ip}`, 10, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, message: 'Bạn gửi phản hồi quá nhanh. Vui lòng thử lại sau ít phút.' },
      { status: 429 }
    );
  }

  try {
    const body = (await req.json()) as Partial<FeedbackRecord>;
    const message = body.message?.trim();
    const customerName = body.customerName?.trim() || 'Khách hàng ASTRIX';
    const type: FeedbackType =
      body.type === 'chat_escalation' || body.type === 'contact' ? body.type : 'review';

    if (!message || message.length < 3) {
      return NextResponse.json({ ok: false, message: 'Vui lòng nhập nội dung phản hồi.' }, { status: 400 });
    }

    const productId = body.productId?.trim() || undefined;
    let resolvedProductName = body.productName?.trim() || undefined;
    if (type === 'review' && productId) {
      const db = await readDb();
      const prod = db.products.find((p) => p.id === productId);
      if (!prod) {
        return NextResponse.json({ ok: false, message: 'Sản phẩm đánh giá không tồn tại.' }, { status: 400 });
      }
      resolvedProductName = resolvedProductName || prod.name;
    }

    const rating =
      type === 'review' ? Math.min(5, Math.max(1, Math.round(Number(body.rating || 5)))) : undefined;

    const record: FeedbackRecord = {
      id: `FB-${Date.now().toString().slice(-6)}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
      type,
      productId,
      productName: resolvedProductName,
      customerName: customerName.slice(0, 100),
      contact: body.contact?.trim().slice(0, 100) || undefined,
      rating,
      message: message.slice(0, 1200),
      channel: body.channel === 'zalo' || body.channel === 'messenger' ? body.channel : 'web',
      status: 'open',
      createdAt: new Date().toISOString()
    };

    await createFeedbackRecord(record);

    return NextResponse.json({ ok: true, feedback: record }, { status: 201 });
  } catch {
    return NextResponse.json({ ok: false, message: 'Không thể gửi phản hồi.' }, { status: 400 });
  }
}
