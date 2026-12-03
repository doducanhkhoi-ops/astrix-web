import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/admin-auth';
import { FeedbackStatus, deleteFeedbackRecord, updateFeedbackRecord } from '@/lib/server-db';

const VALID_STATUSES: FeedbackStatus[] = ['open', 'replied', 'resolved', 'hidden'];

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ ok: false, message: 'Cần quyền quản trị viên.' }, { status: 401 });
  }
  const { id } = await context.params;

  try {
    const body = (await req.json()) as { status?: FeedbackStatus; adminReply?: string };
    const patch: { status?: FeedbackStatus; adminReply?: string } = {};
    if (body.adminReply !== undefined) {
      patch.adminReply = body.adminReply.trim();
      if (!body.status) patch.status = 'replied';
    }
    if (body.status && VALID_STATUSES.includes(body.status)) {
      patch.status = body.status;
    }

    const updated = await updateFeedbackRecord(id, patch);

    if (!updated) {
      return NextResponse.json({ ok: false, message: 'Không tìm thấy phản hồi.' }, { status: 404 });
    }
    return NextResponse.json({ ok: true, feedback: updated });
  } catch {
    return NextResponse.json({ ok: false, message: 'Không thể cập nhật phản hồi.' }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ ok: false, message: 'Cần quyền quản trị viên.' }, { status: 401 });
  }
  const { id } = await context.params;

  const removed = await deleteFeedbackRecord(id);

  if (!removed) {
    return NextResponse.json({ ok: false, message: 'Không tìm thấy phản hồi để xóa.' }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
