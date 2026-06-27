import { NextRequest, NextResponse } from 'next/server';
import { deleteSessionByToken } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const tokenCookie = req.cookies.get('zellaos_session');
    
    if (tokenCookie && tokenCookie.value) {
      await deleteSessionByToken(tokenCookie.value);
    }

    const response = NextResponse.json({ success: true, message: 'Logged out successfully' });
    
    // Clear cookie
    response.cookies.set('zellaos_session', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 0,
      path: '/'
    });

    return response;
  } catch (err: any) {
    console.error('Logout API Error:', err);
    return NextResponse.json({ success: false, error: err.message || 'Internal server error' }, { status: 500 });
  }
}
