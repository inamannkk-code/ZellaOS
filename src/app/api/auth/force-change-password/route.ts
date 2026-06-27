import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { getUserByEmail, updateUser, createSession, createAuditLog } from '@/lib/db';
import { signToken } from '@/lib/jwt';

export async function POST(req: NextRequest) {
  try {
    const { email, oldPassword, newPassword } = await req.json();

    if (!email || !oldPassword || !newPassword) {
      return NextResponse.json({ success: false, error: 'Email, current password, and new password are required' }, { status: 400 });
    }

    const user = await getUserByEmail(email);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Account not found' }, { status: 404 });
    }

    // Verify current password matches
    const oldPassMatches = await bcrypt.compare(oldPassword, user.passwordHash);
    if (!oldPassMatches) {
      return NextResponse.json({ success: false, error: 'Incorrect current password' }, { status: 401 });
    }

    // Hash new password
    const newPasswordHash = await bcrypt.hash(newPassword, 10);

    // Update user password and clear force change flag
    await updateUser(user.id, {
      passwordHash: newPasswordHash,
      forcePasswordChange: false
    });

    // Create session and set cookie to log user in directly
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
      action: 'USER_PASSWORD_FORCE_CHANGED',
      target: `users/${user.id}`,
      ip,
      location: 'IN',
      details: 'User successfully completed forced initial password change and logged in.'
    });

    const response = NextResponse.json({
      success: true,
      message: 'Password updated successfully!',
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        role: user.role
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
    console.error('Force password change API error:', err);
    return NextResponse.json({ success: false, error: err.message || 'Internal server error' }, { status: 500 });
  }
}
