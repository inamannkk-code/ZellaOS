import { NextRequest, NextResponse } from 'next/server';
import { getSessionByToken, updateSessionLastActive, getSubscriptionByUserId } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const tokenCookie = req.cookies.get('zellaos_session');
    
    if (!tokenCookie || !tokenCookie.value) {
      return NextResponse.json({ success: false, error: 'No active session' }, { status: 401 });
    }

    const session = await getSessionByToken(tokenCookie.value);
    if (!session) {
      return NextResponse.json({ success: false, error: 'Session expired or invalid' }, { status: 401 });
    }

    // Update last active
    await updateSessionLastActive(tokenCookie.value);

    // Fetch subscription details
    const sub = await getSubscriptionByUserId(session.userId);

    return NextResponse.json({
      success: true,
      user: {
        id: session.userId,
        email: session.user.email,
        username: session.user.username,
        role: session.user.role,
        status: session.user.status,
        forcePasswordChange: !!(session as any).forcePasswordChange // check if property is there
      },
      subscription: sub,
      expiresAt: session.expiresAt
    });
  } catch (err: any) {
    console.error('Session API Error:', err);
    return NextResponse.json({ success: false, error: err.message || 'Internal server error' }, { status: 500 });
  }
}
