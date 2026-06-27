import { NextRequest, NextResponse } from 'next/server';
import { getSessionByToken, getPlanById, getCouponByCode, updateCoupon, createSubscription, createAuditLog } from '@/lib/db';
import { sendInvoiceEmail } from '@/lib/mail';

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

    const { planId, billingCycle, couponCode } = await req.json();

    if (!planId || !billingCycle) {
      return NextResponse.json({ success: false, error: 'Plan ID and billing cycle are required' }, { status: 400 });
    }

    const plan = await getPlanById(planId);
    if (!plan) {
      return NextResponse.json({ success: false, error: 'Plan not found' }, { status: 404 });
    }

    // Determine base price
    let basePrice = billingCycle === 'yearly' ? plan.priceYearly : plan.priceMonthly;
    let discount = 0;
    let couponUsed = null;

    // Apply coupon if provided
    if (couponCode) {
      const coupon = await getCouponByCode(couponCode);
      if (coupon && coupon.status === 'ACTIVE' && (!coupon.expiry || new Date(coupon.expiry).getTime() > Date.now()) && (!coupon.usageLimit || coupon.timesUsed < coupon.usageLimit)) {
        if (coupon.percentage > 0) {
          discount = (basePrice * coupon.percentage) / 100;
        } else if (coupon.flat > 0) {
          discount = Math.min(coupon.flat, basePrice);
        }
        couponUsed = coupon;
      }
    }

    const subtotal = Math.max(0, basePrice - discount);
    const gst = subtotal * 0.18; // 18% GST
    const total = subtotal + gst;

    // Provision subscription
    const periodStart = new Date();
    const periodEnd = new Date(periodStart.getTime() + (billingCycle === 'yearly' ? 365 : 30) * 24 * 60 * 60 * 1000);

    const subscriptionId = 'sub_' + Math.random().toString(36).substr(2, 9);
    await createSubscription({
      id: subscriptionId,
      userId: session.userId,
      planId: plan.id,
      status: 'ACTIVE',
      trialStart: null,
      trialEnd: null,
      periodStart: periodStart.toISOString(),
      periodEnd: periodEnd.toISOString()
    });

    // Update coupon counters if used
    if (couponUsed) {
      await updateCoupon(couponUsed.id, {
        timesUsed: couponUsed.timesUsed + 1
      });
    }

    // Audit log billing
    await createAuditLog({
      id: 'audit_' + Math.random().toString(36).substr(2, 9),
      userId: session.userId,
      admin: 'SYSTEM',
      action: 'SUBSCRIPTION_UPGRADE',
      target: `subscriptions/${subscriptionId}`,
      ip: req.headers.get('x-forwarded-for') || '127.0.0.1',
      location: 'IN',
      details: `Upgraded to ${plan.name} (${billingCycle}). Paid: ₹${total.toFixed(2)}`
    });

    // Send invoice email in background
    const userEmail = session.user.email;
    const username = session.user.username || userEmail.split('@')[0];
    sendInvoiceEmail(userEmail, username, plan.name, basePrice - discount, gst, total, couponCode || undefined)
      .catch(e => console.error('Invoice email dispatch failed:', e));

    return NextResponse.json({
      success: true,
      subscriptionId,
      subtotal,
      gst,
      total,
      discount,
      message: `Your account has been upgraded to ${plan.name} successfully!`
    });
  } catch (err: any) {
    console.error('Subscription checkout API Error:', err);
    return NextResponse.json({ success: false, error: err.message || 'Internal server error' }, { status: 500 });
  }
}
