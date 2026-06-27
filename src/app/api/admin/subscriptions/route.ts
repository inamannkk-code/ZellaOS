import { NextRequest, NextResponse } from 'next/server';
import { getAllSubscriptions, updateSubscription, createAuditLog } from '@/lib/db';
import { checkAdminSession } from '@/lib/adminAuth';

// Guard helper
async function checkAdmin(req: NextRequest) {
  return await checkAdminSession(req);
}

export async function GET(req: NextRequest) {
  try {
    const adminSession = await checkAdmin(req);
    if (!adminSession) {
      return NextResponse.json({ success: false, error: 'Unauthorized: Admin access required' }, { status: 403 });
    }

    const subscriptions = await getAllSubscriptions();
    return NextResponse.json({ success: true, subscriptions });
  } catch (err: any) {
    console.error('Admin subscriptions fetch error:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const adminSession = await checkAdmin(req);
    if (!adminSession) {
      return NextResponse.json({ success: false, error: 'Unauthorized: Admin access required' }, { status: 403 });
    }

    const { subscriptionId, planId, status, periodEnd, trialEnd } = await req.json();

    if (!subscriptionId) {
      return NextResponse.json({ success: false, error: 'Subscription ID is required' }, { status: 400 });
    }

    const updates: any = {};
    if (planId) updates.planId = planId;
    if (status) updates.status = status;
    if (periodEnd) updates.periodEnd = new Date(periodEnd).toISOString();
    if (trialEnd) updates.trialEnd = new Date(trialEnd).toISOString();

    await updateSubscription(subscriptionId, updates);

    // Audit log
    await createAuditLog({
      id: 'audit_' + Math.random().toString(36).substr(2, 9),
      userId: adminSession.userId,
      admin: adminSession.user.email,
      action: 'ADMIN_SUB_UPDATE',
      target: `subscriptions/${subscriptionId}`,
      ip: req.headers.get('x-forwarded-for') || '127.0.0.1',
      location: 'IN',
      details: `Updated subscription ${subscriptionId}. Status: ${status || 'N/A'}, Plan: ${planId || 'N/A'}`
    });

    return NextResponse.json({ success: true, message: 'Subscription updated successfully' });
  } catch (err: any) {
    console.error('Admin subscription update error:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
