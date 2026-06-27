import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { getUserByEmail, createSession, createAuditLog } from '@/lib/db';
import { signToken } from '@/lib/jwt';

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json({ success: false, error: 'Email and password are required' }, { status: 400 });
    }

    const user = await getUserByEmail(email);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Invalid email or password' }, { status: 401 });
    }

    if (user.status === 'SUSPENDED' || user.status === 'BANNED') {
      return NextResponse.json({ success: false, error: `Your account is ${user.status.toLowerCase()}. Contact support.` }, { status: 403 });
    }

    const passwordMatches = await bcrypt.compare(password, user.passwordHash);
    if (!passwordMatches) {
      return NextResponse.json({ success: false, error: 'Invalid email or password' }, { status: 401 });
    }

    const token = signToken({ userId: user.id, email: user.email, role: user.role });
    const sessionId = 'sess_' + Math.random().toString(36).substr(2, 9);
    
    const userAgent = req.headers.get('user-agent') || 'Unknown';
    const ip = req.headers.get('x-forwarded-for') || '127.0.0.1';

    await createSession({
      id: sessionId,
      userId: user.id,
      token,
      browser: userAgent.substring(0, 100),
      device: 'Desktop/Mobile',
      ip,
      location: 'IN',
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      rememberToken: null
    });

    await createAuditLog({
      id: 'audit_' + Math.random().toString(36).substr(2, 9),
      userId: user.id,
      admin: user.role === 'ADMIN' ? user.email : 'USER',
      action: 'USER_LOGIN',
      target: `users/${user.id}`,
      ip,
      location: 'IN',
      details: `User logged in successfully. Browser: ${userAgent.substring(0, 50)}`
    });

    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        role: user.role,
        forcePasswordChange: !!user.forcePasswordChange
      }
    });

    response.cookies.set('zellaos_session', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60, // 7 days
      path: '/'
    });

    return response;
  } catch (err: any) {
    console.error('Login API Error:', err);
    return NextResponse.json({ success: false, error: err.message || 'Internal server error' }, { status: 500 });
  }
}
