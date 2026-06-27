import { NextRequest, NextResponse } from 'next/server';
import { getCouponByCode } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const code = searchParams.get('code');

    if (!code) {
      return NextResponse.json({ success: false, error: 'Coupon code is required' }, { status: 400 });
    }

    const coupon = await getCouponByCode(code);
    if (!coupon) {
      return NextResponse.json({ success: false, error: 'Invalid coupon code' }, { status: 404 });
    }

    if (coupon.status !== 'ACTIVE') {
      return NextResponse.json({ success: false, error: 'Coupon code is no longer active' }, { status: 400 });
    }

    if (coupon.expiry && new Date(coupon.expiry).getTime() < Date.now()) {
      return NextResponse.json({ success: false, error: 'Coupon code has expired' }, { status: 400 });
    }

    if (coupon.usageLimit && coupon.timesUsed >= coupon.usageLimit) {
      return NextResponse.json({ success: false, error: 'Coupon usage limit has been reached' }, { status: 400 });
    }

    return NextResponse.json({ success: true, coupon });
  } catch (err: any) {
    console.error('Coupon validation API Error:', err);
    return NextResponse.json({ success: false, error: err.message || 'Internal server error' }, { status: 500 });
  }
}
