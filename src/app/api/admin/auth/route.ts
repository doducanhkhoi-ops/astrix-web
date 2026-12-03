import { NextRequest, NextResponse } from 'next/server';
import {
  ADMIN_COOKIE_NAME,
  checkLoginRateLimit,
  createSessionToken,
  verifyAdminCredentials,
  verifySessionToken
} from '@/lib/admin-auth';
import { getClientIp } from '@/lib/rate-limit';

export async function GET(req: NextRequest) {
  const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  if (!session.valid) {
    return NextResponse.json({ authenticated: false }, { status: 200 });
  }
  return NextResponse.json({ authenticated: true, email: session.email });
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  if (!(await checkLoginRateLimit(ip))) {
    return NextResponse.json(
      { ok: false, message: 'Bạn đã thử đăng nhập quá nhiều lần. Vui lòng thử lại sau 15 phút.' },
      { status: 429 }
    );
  }

  try {
    const body = (await req.json()) as { email?: string; password?: string };
    const email = body.email || '';
    const password = body.password || '';

    if (!verifyAdminCredentials(email, password)) {
      return NextResponse.json({ ok: false, message: 'Email hoặc mật khẩu quản trị không đúng.' }, { status: 401 });
    }

    const token = createSessionToken(email.trim().toLowerCase());
    if (!token) {
      return NextResponse.json(
        { ok: false, message: 'Máy chủ chưa cấu hình ADMIN_SESSION_SECRET.' },
        { status: 500 }
      );
    }

    const res = NextResponse.json({ ok: true, email: email.trim().toLowerCase() });
    res.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 12
    });
    return res;
  } catch {
    return NextResponse.json({ ok: false, message: 'Dữ liệu đăng nhập không hợp lệ.' }, { status: 400 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE_NAME, '', { httpOnly: true, path: '/', maxAge: 0 });
  return res;
}
