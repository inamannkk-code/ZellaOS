import { NextRequest, NextResponse } from 'next/server';
import { getSessionByToken, createTicketMessage, updateTicket } from '@/lib/db';
import { initSocketServer } from '@/lib/socket/websocket';
import { verifyToken } from '@/lib/jwt';

export async function POST(req: NextRequest) {
  try {
    let userId = '';
    let nameOfSender = '';

    // 1. Check for standard user session
    const tokenCookie = req.cookies.get('zellaos_session');
    if (tokenCookie && tokenCookie.value) {
      const session = await getSessionByToken(tokenCookie.value);
      if (session) {
        userId = session.userId;
        nameOfSender = session.user.username || session.user.email;
      }
    }

    // 2. Check for admin static session
    if (!userId) {
      const adminCookie = req.cookies.get('zellaos_admin_session');
      if (adminCookie && adminCookie.value) {
        const decoded = verifyToken(adminCookie.value);
        if (decoded && decoded.role === 'ADMIN_PORTAL') {
          userId = 'admin_portal_static';
          nameOfSender = 'System Admin';
        }
      }
    }

    if (!userId) {
      return NextResponse.json({ success: false, error: 'Unauthorized: Session missing or invalid' }, { status: 401 });
    }

    const { ticketId, messageText, senderType, senderName } = await req.json();

    if (!ticketId || !messageText || !senderType) {
      return NextResponse.json({ success: false, error: 'Ticket ID, message text, and sender type are required' }, { status: 400 });
    }

    // Save message
    const msgId = 'msg_' + Math.random().toString(36).substr(2, 9);
    const message = {
      id: msgId,
      ticketId,
      senderId: userId,
      senderType, // "USER" or "AGENT"
      senderName: senderName || nameOfSender,
      messageText,
      attachmentUrl: null
    };

    const savedMsg = await createTicketMessage(message);

    // Update ticket status or updated time
    const statusUpdate = senderType === 'AGENT' ? 'PENDING' : 'OPEN';
    await updateTicket(ticketId, { status: statusUpdate });

    // Broadcast message via Socket.IO
    try {
      const io = initSocketServer();
      if (io) {
        // Emit to ticket specific room
        io.to(`ticket_${ticketId}`).emit('chat_message', savedMsg);
        console.log(`Socket.IO: Emitted chat_message for ticket_${ticketId}`);
      }
    } catch (socketErr) {
      console.warn('Failed to broadcast message via Socket.IO:', socketErr);
    }

    return NextResponse.json({ success: true, message: savedMsg });
  } catch (err: any) {
    console.error('Send message API Error:', err);
    return NextResponse.json({ success: false, error: err.message || 'Internal server error' }, { status: 500 });
  }
}
