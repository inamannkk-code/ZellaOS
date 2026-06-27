import { NextRequest, NextResponse } from 'next/server';
import { getUserByEmail, createUser, createSubscription, createSession, createAuditLog } from '@/lib/db';
import { signToken } from '@/lib/jwt';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const code = searchParams.get('code');
    
    if (!code) {
      return NextResponse.redirect(new URL('/?error=OAuth code missing', req.url));
    }

    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const host = req.headers.get('host') || 'localhost:3000';
    const protocol = host.includes('localhost') || host.includes('127.0.0.1') ? 'http' : 'https';
    const redirectUri = `${protocol}://${host}/api/auth/callback/google`;

    // 1. Exchange authorization code for access token
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId || '',
        client_secret: clientSecret || '',
        redirect_uri: redirectUri,
        grant_type: 'authorization_code'
      })
    });
    
    const tokenData = await tokenRes.json();
    if (!tokenData.access_token) {
      console.error('Google token exchange failed:', tokenData);
      return NextResponse.redirect(new URL('/?error=Token exchange failed', req.url));
    }

    // 2. Fetch User Profile info
    const profileRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` }
    });
    
    const profile = await profileRes.json();
    if (!profile.email) {
      return NextResponse.redirect(new URL('/?error=Email not returned by Google', req.url));
    }

    const email = profile.email.toLowerCase();
    const ip = req.headers.get('x-forwarded-for') || '127.0.0.1';
    const userAgent = req.headers.get('user-agent') || 'Unknown';

    // 3. Locate user or register them
    let user = await getUserByEmail(email);

    if (!user) {
      const userId = 'usr_' + Math.random().toString(36).substr(2, 9);
      user = {
        id: userId,
        email,
        username: profile.name ? profile.name.replace(/\s+/g, '').toLowerCase() : email.split('@')[0],
        firstName: profile.given_name || '',
        lastName: profile.family_name || '',
        phone: '',
        country: 'IN',
        passwordHash: 'OAUTH_GOOGLE',
        status: 'ACTIVE',
        role: 'USER',
        kyc: 'PENDING',
        signupDate: new Date().toISOString().split('T')[0],
        forcePasswordChange: false
      };

      await createUser(user);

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

      // Log Audit action for registration
      await createAuditLog({
        id: 'audit_' + Math.random().toString(36).substr(2, 9),
        userId,
        admin: 'SYSTEM',
        action: 'USER_REGISTERED_OAUTH',
        target: `users/${userId}`,
        ip,
        location: 'IN',
        details: 'User registered via Google OAuth Sign-in.'
      });
    }

    // 4. Create Session
    const token = signToken({ userId: user.id, email: user.email, role: user.role });
    const sessionId = 'sess_' + Math.random().toString(36).substr(2, 9);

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

    // Log Audit action for login
    await createAuditLog({
      id: 'audit_' + Math.random().toString(36).substr(2, 9),
      userId: user.id,
      admin: user.role === 'ADMIN' ? user.email : 'USER',
      action: 'USER_LOGIN_OAUTH',
      target: `users/${user.id}`,
      ip,
      location: 'IN',
      details: 'User logged in via Google OAuth.'
    });

    const response = NextResponse.redirect(new URL('/dashboard', req.url));
    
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
    console.error('Google Callback API Error:', err);
    return NextResponse.redirect(new URL('/?error=Internal server error during auth', req.url));
  }
}
