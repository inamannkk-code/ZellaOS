import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { getUserByEmail, updateUser, createAuditLog } from '@/lib/db';
import { otpStore } from '@/lib/otpStore';

export async function POST(req: NextRequest) {
  try {
    const { email, code, newPassword } = await req.json();

    if (!email || !code || !newPassword) {
      return NextResponse.json({ success: false, error: 'Email, verification code, and new password are required' }, { status: 400 });
    }

    const cacheKey = 'reset_' + email.toLowerCase();
    const pending = otpStore.get(cacheKey);

    if (!pending) {
      return NextResponse.json({ success: false, error: 'No active password reset request found' }, { status: 400 });
    }

    if (Date.now() > pending.expires) {
      otpStore.delete(cacheKey);
      return NextResponse.json({ success: false, error: 'Verification code has expired. Please request a new one.' }, { status: 400 });
    }

    if (pending.code !== code.trim()) {
      return NextResponse.json({ success: false, error: 'Invalid verification code' }, { status: 400 });
    }

    const user = await getUserByEmail(email);
    if (!user) {
      return NextResponse.json({ success: false, error: 'User account not found' }, { status: 404 });
    }

    // Hash and update password
    const newHash = await bcrypt.hash(newPassword, 10);
    await updateUser(user.id, { passwordHash: newHash, forcePasswordChange: false });

    // Clean up OTP cache
    otpStore.delete(cacheKey);

    const ip = req.headers.get('x-forwarded-for') || '127.0.0.1';
    await createAuditLog({
      id: 'audit_' + Math.random().toString(36).substr(2, 9),
      userId: user.id,
      admin: user.role === 'ADMIN' ? user.email : 'USER',
      action: 'PASSWORD_RESET',
      target: `users/${user.id}`,
      ip,
      location: 'IN',
      details: 'Password was updated successfully using verified email OTP.'
    });

    return NextResponse.json({ success: true, message: 'Password updated successfully. You can now log in.' });
  } catch (err: any) {
    console.error('Password reset verify Error:', err);
    return NextResponse.json({ success: false, error: err.message || 'Internal server error' }, { status: 500 });
  }
}
