import { NextRequest, NextResponse } from 'next/server';
import { createUser, createSubscription, createSession, createAuditLog } from '@/lib/db';
import { sendWelcomeEmail } from '@/lib/mail';
import { otpStore } from '@/lib/otpStore';
import { signToken } from '@/lib/jwt';

export async function POST(req: NextRequest) {
  try {
    const { email, code } = await req.json();

    if (!email || !code) {
      return NextResponse.json({ success: false, error: 'Email and OTP code are required' }, { status: 400 });
    }

    const pending = otpStore.get(email.toLowerCase());
    if (!pending) {
      return NextResponse.json({ success: false, error: 'No verification request found for this email' }, { status: 400 });
    }

    if (Date.now() > pending.expires) {
      otpStore.delete(email.toLowerCase());
      return NextResponse.json({ success: false, error: 'Verification code has expired. Please sign up again.' }, { status: 400 });
    }

    if (pending.code !== code.trim()) {
      return NextResponse.json({ success: false, error: 'Invalid verification code' }, { status: 400 });
    }

    const user = pending.pendingUser;
    if (!user) {
      return NextResponse.json({ success: false, error: 'Pending user details not found' }, { status: 400 });
    }

    // Create User
    await createUser({
      id: user.id,
      email: user.email,
      username: user.username,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      country: user.country,
      passwordHash: user.passwordHash,
      status: 'ACTIVE',
      role: 'USER',
      kyc: 'PENDING',
      signupDate: user.signupDate,
      forcePasswordChange: false
    });

    // Create Initial Free Subscription
    const periodStart = new Date();
    const periodEnd = new Date(periodStart.getTime() + 365 * 24 * 60 * 60 * 1000); // 1 year free
    await createSubscription({
      id: 'sub_' + Math.random().toString(36).substr(2, 9),
      userId: user.id,
      planId: 'free',
      status: 'ACTIVE',
      trialStart: null,
      trialEnd: null,
      periodStart: periodStart.toISOString(),
      periodEnd: periodEnd.toISOString()
    });

    // Create Session for auto login
    const token = signToken({ userId: user.id, email: user.email, role: 'USER' });
    const sessionId = 'sess_' + Math.random().toString(36).substr(2, 9);
    
    // Parse user agent info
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

    // Log Audit action
    await createAuditLog({
      id: 'audit_' + Math.random().toString(36).substr(2, 9),
      userId: user.id,
      admin: 'SYSTEM',
      action: 'USER_REGISTERED',
      target: `users/${user.id}`,
      ip,
      location: 'IN',
      details: 'User completed email OTP verification successfully.'
    });

    // Cleanup OTP cache
    otpStore.delete(email.toLowerCase());

    // Dispatch welcome email in background
    sendWelcomeEmail(user.email, user.username).catch(e => console.error('Welcome email dispatch failed:', e));

    const response = NextResponse.json({
      success: true,
      message: 'Account verified successfully!',
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        role: 'USER'
      }
    });

    // Set secure cookie
    response.cookies.set('zellaos_session', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60, // 7 days
      path: '/'
    });

    return response;
  } catch (err: any) {
    console.error('Email verification API Error:', err);
    return NextResponse.json({ success: false, error: err.message || 'Internal server error' }, { status: 500 });
  }
}
