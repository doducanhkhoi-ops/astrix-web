import fs from 'node:fs/promises';
import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/admin-auth';
import { getSupabaseAdmin, isSupabaseServerConfigured } from '@/lib/supabase-admin';

const BUCKET_NAME = 'astrix-uploads';
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_MODEL3D_BYTES = 15 * 1024 * 1024; // 15 MB
const ALLOWED_IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const ALLOWED_MODEL3D_EXTS = new Set(['.glb', '.gltf']);

type UploadKind = 'image' | 'model3d';

function sanitizeFilename(raw: string): string {
  const ext = path.extname(raw).toLowerCase();
  const base = path
    .basename(raw, ext)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 48);
  return `${base || 'file'}${ext}`;
}

function validateFileSpec(kind: UploadKind, filename: string, size: number): string | null {
  const ext = path.extname(filename).toLowerCase();
  if (kind === 'image') {
    if (!ALLOWED_IMAGE_EXTS.has(ext)) {
      return 'Chỉ hỗ trợ ảnh định dạng .jpg, .jpeg, .png hoặc .webp.';
    }
    if (size > MAX_IMAGE_BYTES) {
      return 'Ảnh vượt quá dung lượng tối đa 5 MB.';
    }
  } else {
    if (!ALLOWED_MODEL3D_EXTS.has(ext)) {
      return 'Chỉ hỗ trợ file 3D định dạng .glb hoặc .gltf.';
    }
    if (size > MAX_MODEL3D_BYTES) {
      return 'File 3D vượt quá dung lượng tối đa 15 MB.';
    }
  }
  return null;
}

async function ensurePublicBucket() {
  const sb = getSupabaseAdmin();
  if (!sb) return null;
  const { data: existing } = await sb.storage.getBucket(BUCKET_NAME);
  if (!existing) {
    await sb.storage.createBucket(BUCKET_NAME, {
      public: true,
      fileSizeLimit: MAX_MODEL3D_BYTES + 1024 * 1024
    });
  }
  return sb;
}

export async function POST(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ ok: false, message: 'Cần quyền quản trị viên.' }, { status: 401 });
  }

  const contentType = req.headers.get('content-type') || '';

  // Mode 1: JSON sign request (preferred — allows direct browser upload up to 15 MB bypassing Vercel 4.5 MB limit)
  if (contentType.includes('application/json')) {
    try {
      const body = (await req.json()) as {
        kind?: UploadKind;
        filename?: string;
        size?: number;
      };
      const kind: UploadKind = body.kind === 'model3d' ? 'model3d' : 'image';
      const filename = body.filename || '';
      const size = Number(body.size || 0);

      const err = validateFileSpec(kind, filename, size);
      if (err) {
        return NextResponse.json({ ok: false, message: err }, { status: 400 });
      }

      if (isSupabaseServerConfigured()) {
        const sb = await ensurePublicBucket();
        if (!sb) {
          return NextResponse.json({ ok: false, message: 'Không khởi tạo được Supabase Storage.' }, { status: 500 });
        }
        const safeName = sanitizeFilename(filename);
        const objectPath = `${kind}/${Date.now()}-${safeName}`;
        const { data, error } = await sb.storage.from(BUCKET_NAME).createSignedUploadUrl(objectPath);
        if (error || !data) {
          return NextResponse.json(
            { ok: false, message: error?.message || 'Không tạo được URL tải lên.' },
            { status: 500 }
          );
        }
        const { data: pub } = sb.storage.from(BUCKET_NAME).getPublicUrl(objectPath);
        return NextResponse.json({
          ok: true,
          strategy: 'supabase_signed',
          signedUrl: data.signedUrl,
          publicUrl: pub.publicUrl
        });
      }

      return NextResponse.json({ ok: true, strategy: 'local_multipart' });
    } catch {
      return NextResponse.json({ ok: false, message: 'Yêu cầu tải lên không hợp lệ.' }, { status: 400 });
    }
  }

  // Mode 2: Multipart FormData fallback (local dev or direct small file upload)
  try {
    const form = await req.formData();
    const file = form.get('file');
    const kindRaw = form.get('kind');
    const kind: UploadKind = kindRaw === 'model3d' ? 'model3d' : 'image';

    if (!(file instanceof File)) {
      return NextResponse.json({ ok: false, message: 'Thiếu tệp tải lên.' }, { status: 400 });
    }

    const err = validateFileSpec(kind, file.name, file.size);
    if (err) {
      return NextResponse.json({ ok: false, message: err }, { status: 400 });
    }

    const safeName = sanitizeFilename(file.name);
    const fileNameWithTs = `${Date.now()}-${safeName}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    if (isSupabaseServerConfigured()) {
      const sb = await ensurePublicBucket();
      if (!sb) {
        return NextResponse.json({ ok: false, message: 'Không khởi tạo được Supabase Storage.' }, { status: 500 });
      }
      const objectPath = `${kind}/${fileNameWithTs}`;
      const { error } = await sb.storage.from(BUCKET_NAME).upload(objectPath, buffer, {
        contentType: file.type || (kind === 'model3d' ? 'model/gltf-binary' : 'image/jpeg'),
        upsert: false
      });
      if (error) {
        return NextResponse.json({ ok: false, message: error.message }, { status: 500 });
      }
      const { data: pub } = sb.storage.from(BUCKET_NAME).getPublicUrl(objectPath);
      return NextResponse.json({ ok: true, url: pub.publicUrl });
    }

    if (process.env.VERCEL === '1') {
      return NextResponse.json(
        { ok: false, message: 'Môi trường Vercel cần Supabase Storage để lưu file tải lên.' },
        { status: 500 }
      );
    }

    const uploadDir = path.join(process.cwd(), 'public', 'uploads', kind);
    await fs.mkdir(uploadDir, { recursive: true });
    await fs.writeFile(path.join(uploadDir, fileNameWithTs), buffer);
    return NextResponse.json({ ok: true, url: `/uploads/${kind}/${fileNameWithTs}` });
  } catch {
    return NextResponse.json({ ok: false, message: 'Không thể xử lý tệp tải lên.' }, { status: 500 });
  }
}
