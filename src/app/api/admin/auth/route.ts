import { NextRequest, NextResponse } from 'next/server';
import {
  ADMIN_COOKIE_NAME,
  checkLoginRateLimit,
  createSessionToken,
  verifyAdminCredentials,
  verifySessionToken
} from '@/lib/admin-auth';
import { getClientIp } from '@/lib/rate-limit';
import { buildOtpAuthUri, generateTotpSecret, verifyTotpCode } from '@/lib/totp';

export async function GET(req: NextRequest) {
  const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  if (!session.valid) {
    return NextResponse.json({ authenticated: false }, { status: 200 });
  }
  return NextResponse.json({
    authenticated: true,
    email: session.email,
    twoFactorEnabled: Boolean(process.env.ADMIN_TOTP_SECRET?.trim())
  });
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
    const body = (await req.json()) as { email?: string; password?: string; totpCode?: string };
    const email = body.email || '';
    const password = body.password || '';
    const totpCode = body.totpCode?.trim() || '';

    if (!verifyAdminCredentials(email, password)) {
      return NextResponse.json({ ok: false, message: 'Email hoặc mật khẩu quản trị không đúng.' }, { status: 401 });
    }

    const totpSecret = process.env.ADMIN_TOTP_SECRET?.trim();
    if (totpSecret) {
      if (!totpCode) {
        return NextResponse.json(
          { ok: false, requires2fa: true, message: 'Vui lòng nhập mã 6 số từ Google Authenticator.' },
          { status: 200 }
        );
      }
      if (!verifyTotpCode(totpSecret, totpCode)) {
        return NextResponse.json(
          { ok: false, requires2fa: true, message: 'Mã xác thực 2 bước không đúng hoặc đã hết hạn.' },
          { status: 401 }
        );
      }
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

export async function PUT(req: NextRequest) {
  const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  if (!session.valid || !session.email) {
    return NextResponse.json({ ok: false, message: 'Cần quyền quản trị viên.' }, { status: 401 });
  }
  const secret = generateTotpSecret();
  const otpauthUri = buildOtpAuthUri(session.email, secret);
  return NextResponse.json({ ok: true, secret, otpauthUri });
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE_NAME, '', { httpOnly: true, path: '/', maxAge: 0 });
  return res;
}
