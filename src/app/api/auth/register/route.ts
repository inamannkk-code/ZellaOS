import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { getUserByEmail, createUser, createSubscription, createSession, createAuditLog } from '@/lib/db';
import { sendWelcomeEmail } from '@/lib/mail';
import { signToken } from '@/lib/jwt';

export async function POST(req: NextRequest) {
  try {
    const { email, password, username, firstName, lastName, phone, country } = await req.json();

    if (!email || !password) {
      return NextResponse.json({ success: false, error: 'Email and password are required' }, { status: 400 });
    }

    const existingUser = await getUserByEmail(email);
    if (existingUser && existingUser.status === 'ACTIVE') {
      return NextResponse.json({ success: false, error: 'Account with this email already exists' }, { status: 400 });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const userId = 'usr_' + Math.random().toString(36).substr(2, 9);
    const signupDate = new Date().toISOString().split('T')[0];

    // Create User directly in DB (No OTP required for sign-up now)
    await createUser({
      id: userId,
      email: email.toLowerCase(),
      username: username || email.split('@')[0],
      firstName: firstName || '',
      lastName: lastName || '',
      phone: phone || '',
      country: country || 'IN',
      passwordHash,
      status: 'ACTIVE',
      role: 'USER',
      kyc: 'PENDING',
      signupDate,
      forcePasswordChange: false
    });

    // Create Initial Free Subscription
    const periodStart = new Date();
    const periodEnd = new Date(periodStart.getTime() + 365 * 24 * 60 * 60 * 1000); // 1 year free
    await createSubscription({
      id: 'sub_' + Math.random().toString(36).substr(2, 9),
      userId,
      planId: 'free',
      status: 'ACTIVE',
      trialStart: null,
      trialEnd: null,
      periodStart: periodStart.toISOString(),
      periodEnd: periodEnd.toISOString()
    });

    // Create Session for auto login
    const token = signToken({ userId, email: email.toLowerCase(), role: 'USER' });
    const sessionId = 'sess_' + Math.random().toString(36).substr(2, 9);
    
    const userAgent = req.headers.get('user-agent') || 'Unknown';
    const ip = req.headers.get('x-forwarded-for') || '127.0.0.1';

    await createSession({
      id: sessionId,
      userId,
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
      userId,
      admin: 'SYSTEM',
      action: 'USER_REGISTERED',
      target: `users/${userId}`,
      ip,
      location: 'IN',
      details: 'User registered successfully without OTP verification.'
    });

    // Dispatch welcome email in background
    sendWelcomeEmail(email.toLowerCase(), username || email.split('@')[0]).catch(e => 
      console.error('Welcome email dispatch failed:', e)
    );

    const response = NextResponse.json({
      success: true,
      message: 'Registration successful!',
      user: {
        id: userId,
        email: email.toLowerCase(),
        username: username || email.split('@')[0],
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
    console.error('Registration API Error:', err);
    return NextResponse.json({ success: false, error: err.message || 'Internal server error' }, { status: 500 });
  }
}
