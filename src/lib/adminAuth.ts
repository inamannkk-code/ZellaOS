import { NextRequest } from 'next/server';
import { getSessionByToken } from '@/lib/db';
import { verifyToken } from '@/lib/jwt';

export async function checkAdminSession(req: NextRequest) {
  // 1. Check for dedicated admin session cookie
  const adminCookie = req.cookies.get('zellaos_admin_session');
  if (adminCookie && adminCookie.value) {
    const decoded = verifyToken(adminCookie.value);
    if (decoded && decoded.role === 'ADMIN_PORTAL') {
      return {
        userId: 'admin_portal_static',
        user: {
          email: 'admin@zellaos.portal',
          role: 'ADMIN',
          username: 'admin_portal'
        }
      };
    }
  }

  // 2. Fall back to standard session cookie check
  const tokenCookie = req.cookies.get('zellaos_session');
  if (tokenCookie && tokenCookie.value) {
    const session = await getSessionByToken(tokenCookie.value);
    if (session && session.user.role === 'ADMIN') {
      return session;
    }
  }

  return null;
}
