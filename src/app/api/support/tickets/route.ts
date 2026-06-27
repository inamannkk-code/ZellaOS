import { NextRequest, NextResponse } from 'next/server';
import { getSessionByToken, getTicketsByUserId, getAllTickets, createTicket, createTicketMessage, getAgents, createAuditLog } from '@/lib/db';
import { sendTicketNotificationEmail } from '@/lib/mail';

export async function GET(req: NextRequest) {
  try {
    const tokenCookie = req.cookies.get('zellaos_session');
    if (!tokenCookie || !tokenCookie.value) {
      return NextResponse.json({ success: false, error: 'Unauthorized: Session missing' }, { status: 401 });
    }

    const session = await getSessionByToken(tokenCookie.value);
    if (!session) {
      return NextResponse.json({ success: false, error: 'Unauthorized: Session invalid' }, { status: 401 });
    }

    let tickets = [];
    if (session.user.role === 'ADMIN') {
      tickets = await getAllTickets();
    } else {
      tickets = await getTicketsByUserId(session.userId);
    }

    return NextResponse.json({ success: true, tickets });
  } catch (err: any) {
    console.error('Fetch tickets API Error:', err);
    return NextResponse.json({ success: false, error: err.message || 'Internal server error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const tokenCookie = req.cookies.get('zellaos_session');
    if (!tokenCookie || !tokenCookie.value) {
      return NextResponse.json({ success: false, error: 'Unauthorized: Session missing' }, { status: 401 });
    }

    const session = await getSessionByToken(tokenCookie.value);
    if (!session) {
      return NextResponse.json({ success: false, error: 'Unauthorized: Session invalid' }, { status: 401 });
    }

    const { subject, category, priority, description, browserDetails } = await req.json();

    if (!subject || !category || !priority || !description) {
      return NextResponse.json({ success: false, error: 'Subject, category, priority, and description are required' }, { status: 400 });
    }

    // Auto assign agent
    const agents = await getAgents();
    const supportAgent = agents.find((a: any) => a.status === 'ONLINE' && a.department === 'SUPPORT') || agents[0];
    const assignedAgentName = supportAgent ? supportAgent.name : 'Help Desk Admin';

    // Generate human-readable ticket ID
    const ticketIdSeq = 'T_' + Math.floor(1000 + Math.random() * 9000).toString();
    const id = 'tkt_' + Math.random().toString(36).substr(2, 9);

    const ticket = {
      id,
      ticketId: ticketIdSeq,
      userId: session.userId,
      subject,
      category,
      priority,
      description,
      status: 'OPEN',
      browserDetails: browserDetails || 'Desktop browser',
      assignedAgent: assignedAgentName,
      notes: '',
      aiSummary: 'Analyzing request details...'
    };

    // Save ticket
    await createTicket(ticket);

    // Save initial message from user
    await createTicketMessage({
      id: 'msg_' + Math.random().toString(36).substr(2, 9),
      ticketId: id,
      senderId: session.userId,
      senderType: 'USER',
      senderName: session.user.username || session.user.email,
      messageText: description,
      attachmentUrl: null
    });

    // Save system/agent response if auto-reply
    await createTicketMessage({
      id: 'msg_' + Math.random().toString(36).substr(2, 9),
      ticketId: id,
      senderId: 'ai_assistant',
      senderType: 'AI',
      senderName: 'Zella AI Bot',
      messageText: `Hello! I have created ticket ${ticketIdSeq} and assigned it to our support specialist ${assignedAgentName}. We are analyzing your request.`,
      attachmentUrl: null
    });

    // Create Audit Log
    await createAuditLog({
      id: 'audit_' + Math.random().toString(36).substr(2, 9),
      userId: session.userId,
      admin: 'SYSTEM',
      action: 'TICKET_CREATED',
      target: `tickets/${id}`,
      ip: req.headers.get('x-forwarded-for') || '127.0.0.1',
      location: 'IN',
      details: `Support ticket ${ticketIdSeq} created. Subject: ${subject}`
    });

    // Send confirmation email
    const notificationText = `Your ticket has been logged and assigned to ${assignedAgentName}. Subject: "${subject}". We will reply shortly.`;
    sendTicketNotificationEmail(session.user.email, ticketIdSeq, subject, 'OPEN', notificationText)
      .catch(e => console.error('Ticket email dispatch failed:', e));

    return NextResponse.json({ success: true, ticket });
  } catch (err: any) {
    console.error('Create ticket API Error:', err);
    return NextResponse.json({ success: false, error: err.message || 'Internal server error' }, { status: 500 });
  }
}
