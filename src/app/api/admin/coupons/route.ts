import { NextRequest, NextResponse } from 'next/server';
import { getCoupons, createCoupon, deleteCoupon, createAuditLog } from '@/lib/db';
import { checkAdminSession } from '@/lib/adminAuth';

async function checkAdmin(req: NextRequest) {
  return await checkAdminSession(req);
}

export async function GET(req: NextRequest) {
  try {
    const adminSession = await checkAdmin(req);
    if (!adminSession) {
      return NextResponse.json({ success: false, error: 'Unauthorized: Admin access required' }, { status: 403 });
    }

    const coupons = await getCoupons();
    return NextResponse.json({ success: true, coupons });
  } catch (err: any) {
    console.error('Admin coupons fetch error:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const adminSession = await checkAdmin(req);
    if (!adminSession) {
      return NextResponse.json({ success: false, error: 'Unauthorized: Admin access required' }, { status: 403 });
    }

    const { code, percentage, flat, expiry, usageLimit, firstTimeOnly } = await req.json();

    if (!code) {
      return NextResponse.json({ success: false, error: 'Coupon code is required' }, { status: 400 });
    }

    const couponId = 'cpn_' + Math.random().toString(36).substr(2, 9);
    const newCoupon = {
      id: couponId,
      code: code.toUpperCase(),
      percentage: parseFloat(percentage || 0),
      flat: parseFloat(flat || 0),
      expiry: expiry ? new Date(expiry).toISOString() : null,
      usageLimit: parseInt(usageLimit || 100),
      timesUsed: 0,
      minPurchase: 0,
      status: 'ACTIVE',
      firstTimeOnly: !!firstTimeOnly
    };

    await createCoupon(newCoupon);

    // Audit log
    await createAuditLog({
      id: 'audit_' + Math.random().toString(36).substr(2, 9),
      userId: adminSession.userId,
      admin: adminSession.user.email,
      action: 'COUPON_CREATED',
      target: `coupons/${couponId}`,
      ip: req.headers.get('x-forwarded-for') || '127.0.0.1',
      location: 'IN',
      details: `Created coupon code ${code.toUpperCase()} (${percentage || 0}% / ₹${flat || 0} off)`
    });

    return NextResponse.json({ success: true, coupon: newCoupon });
  } catch (err: any) {
    console.error('Admin coupon create error:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const adminSession = await checkAdmin(req);
    if (!adminSession) {
      return NextResponse.json({ success: false, error: 'Unauthorized: Admin access required' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ success: false, error: 'Coupon ID is required' }, { status: 400 });
    }

    await deleteCoupon(id);

    // Audit log
    await createAuditLog({
      id: 'audit_' + Math.random().toString(36).substr(2, 9),
      userId: adminSession.userId,
      admin: adminSession.user.email,
      action: 'COUPON_DELETED',
      target: `coupons/${id}`,
      ip: req.headers.get('x-forwarded-for') || '127.0.0.1',
      location: 'IN',
      details: `Deleted coupon ID ${id}`
    });

    return NextResponse.json({ success: true, message: 'Coupon deleted successfully' });
  } catch (err: any) {
    console.error('Admin coupon delete error:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
