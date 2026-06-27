import { NextRequest, NextResponse } from 'next/server';
import { getSessionByToken } from '@/lib/db';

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

    const { messageText } = await req.json();

    if (!messageText) {
      return NextResponse.json({ success: false, error: 'Message text is required' }, { status: 400 });
    }

    const text = messageText.toLowerCase();
    let answer = '';
    let escalate = false;

    if (text.includes('broker') || text.includes('zerodha') || text.includes('connect') || text.includes('kite')) {
      answer = 'To connect a broker account, head over to the Broker Sync settings on your dashboard. Select Zerodha Kite or Upstox, click "Connect", and enter your credentials on the broker secure gateway. Your connection tokens are encrypted and refreshed automatically.';
    } else if (text.includes('win rate') || text.includes('pnl') || text.includes('metrics') || text.includes('winrate')) {
      answer = 'ZellaOS calculates your win rate using closed trades only. Make sure that your logged trades have an exit price and their status is marked as "CLOSED" to update your analytics dashboard.';
    } else if (text.includes('billing') || text.includes('gst') || text.includes('price') || text.includes('pricing') || text.includes('pro')) {
      answer = 'We offer three tiers: Free, Pro (₹999/mo + 18% GST), and Enterprise (₹4,999/mo + 18% GST). Upgrading unlocks advanced features like the AI Coach, broker auto-sync, and unlimited trading files storage.';
    } else if (text.includes('cancel') || text.includes('downgrade') || text.includes('refund')) {
      answer = 'You can manage your subscription from the billing console. Canceling a subscription will stop automatic renewals, and your account will automatically downgrade to the Free Tier at the end of the current billing cycle.';
    } else if (text.includes('agent') || text.includes('human') || text.includes('escalate') || text.includes('chat') || text.includes('talk')) {
      answer = 'I can transfer you to a live support agent right away. Please click "Escalate to Agent" or create a Support Ticket so our operators can look into your issue.';
      escalate = true;
    } else {
      answer = "I am the Zella AI Assistant. I can guide you on broker connectivity, billing cycles, calculation issues, or file uploads. If my response doesn't solve your issue, type 'escalate' or click the button below to connect with a human support agent.";
    }

    return NextResponse.json({ success: true, answer, escalate });
  } catch (err: any) {
    console.error('AI assistant API Error:', err);
    return NextResponse.json({ success: false, error: err.message || 'Internal server error' }, { status: 500 });
  }
}
