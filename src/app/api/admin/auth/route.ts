import { NextRequest, NextResponse } from 'next/server';
import { signToken, verifyToken } from '@/lib/jwt';
import { getSessionByToken } from '@/lib/db';

const STATIC_ADMIN_ID = process.env.ADMIN_PORTAL_ID || 'zella_admin';
const STATIC_ADMIN_PASS = process.env.ADMIN_PORTAL_PASSWORD || 'ZellaOS@Admin#2026';

// GET: Check active session
export async function GET(req: NextRequest) {
  try {
    // 1. Check dedicated admin session
    const adminCookie = req.cookies.get('zellaos_admin_session');
    if (adminCookie && adminCookie.value) {
      const decoded = verifyToken(adminCookie.value);
      if (decoded && decoded.role === 'ADMIN_PORTAL') {
        return NextResponse.json({
          success: true,
          user: {
            email: 'admin@zellaos.portal',
            role: 'ADMIN',
            username: 'admin_portal'
          }
        });
      }
    }

    // 2. Check fallback standard session
    const tokenCookie = req.cookies.get('zellaos_session');
    if (tokenCookie && tokenCookie.value) {
      const session = await getSessionByToken(tokenCookie.value);
      if (session && session.user.role === 'ADMIN') {
        return NextResponse.json({
          success: true,
          user: {
            email: session.user.email,
            role: 'ADMIN',
            username: session.user.username
          }
        });
      }
    }

    return NextResponse.json({ success: false, error: 'No active admin session' }, { status: 401 });
  } catch (err: any) {
    console.error('Admin session check error:', err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}

// POST: Authenticate static credentials
export async function POST(req: NextRequest) {
  try {
    const { adminId, adminPassword } = await req.json();

    if (!adminId || !adminPassword) {
      return NextResponse.json({ success: false, error: 'Admin ID and Password are required' }, { status: 400 });
    }

    if (adminId !== STATIC_ADMIN_ID || adminPassword !== STATIC_ADMIN_PASS) {
      return NextResponse.json({ success: false, error: 'Invalid Admin credentials' }, { status: 401 });
    }

    // Sign admin token
    const token = signToken({
      role: 'ADMIN_PORTAL',
      email: 'admin@zellaos.portal'
    });

    const response = NextResponse.json({
      success: true,
      message: 'Admin authenticated successfully!'
    });

    // Set secure cookie
    response.cookies.set('zellaos_admin_session', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60, // 7 days
      path: '/'
    });

    return response;
  } catch (err: any) {
    console.error('Admin authentication error:', err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE: Logout
export async function DELETE(req: NextRequest) {
  try {
    const response = NextResponse.json({ success: true, message: 'Logged out from admin console' });
    
    // Clear dedicated admin cookie
    response.cookies.set('zellaos_admin_session', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 0,
      path: '/'
    });

    return response;
  } catch (err: any) {
    console.error('Admin logout error:', err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
