import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/admin-auth';
import { StoreSettings, readDb, updateSettingsRecord } from '@/lib/server-db';

export async function GET() {
  const db = await readDb();
  return NextResponse.json({ ok: true, settings: db.settings });
}

export async function PATCH(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ ok: false, message: 'Cần quyền quản trị viên.' }, { status: 401 });
  }

  try {
    const patch = (await req.json()) as Partial<StoreSettings>;
    const cleanPatch: Partial<StoreSettings> = {};
    if (patch.zaloUrl !== undefined) cleanPatch.zaloUrl = patch.zaloUrl.trim();
    if (patch.messengerUrl !== undefined) cleanPatch.messengerUrl = patch.messengerUrl.trim();
    if (patch.promoBanner !== undefined) cleanPatch.promoBanner = patch.promoBanner.trim();
    if (patch.hotline !== undefined) cleanPatch.hotline = patch.hotline.trim();
    if (patch.storeEmail !== undefined) cleanPatch.storeEmail = patch.storeEmail.trim();

    const updated = await updateSettingsRecord(cleanPatch);
    return NextResponse.json({ ok: true, settings: updated });
  } catch {
    return NextResponse.json({ ok: false, message: 'Không thể lưu cài đặt.' }, { status: 400 });
  }
}
