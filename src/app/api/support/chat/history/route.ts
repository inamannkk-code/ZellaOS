import { NextRequest, NextResponse } from 'next/server';
import { getSessionByToken, getTicketMessages } from '@/lib/db';
import { verifyToken } from '@/lib/jwt';

export async function GET(req: NextRequest) {
  try {
    let authorized = false;

    // 1. Check for standard user session
    const tokenCookie = req.cookies.get('zellaos_session');
    if (tokenCookie && tokenCookie.value) {
      const session = await getSessionByToken(tokenCookie.value);
      if (session) {
        authorized = true;
      }
    }

    // 2. Check for admin static session
    if (!authorized) {
      const adminCookie = req.cookies.get('zellaos_admin_session');
      if (adminCookie && adminCookie.value) {
        const decoded = verifyToken(adminCookie.value);
        if (decoded && decoded.role === 'ADMIN_PORTAL') {
          authorized = true;
        }
      }
    }

    if (!authorized) {
      return NextResponse.json({ success: false, error: 'Unauthorized: Session missing or invalid' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const ticketId = searchParams.get('ticketId');

    if (!ticketId) {
      return NextResponse.json({ success: false, error: 'Ticket ID is required' }, { status: 400 });
    }

    const messages = await getTicketMessages(ticketId);
    return NextResponse.json({ success: true, messages });
  } catch (err: any) {
    console.error('Fetch chat history API Error:', err);
    return NextResponse.json({ success: false, error: err.message || 'Internal server error' }, { status: 500 });
  }
}
