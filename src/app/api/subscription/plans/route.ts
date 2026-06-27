import { NextResponse } from 'next/server';
import { getPlans } from '@/lib/db';

export async function GET() {
  try {
    const plans = await getPlans();
    return NextResponse.json({ success: true, plans });
  } catch (err: any) {
    console.error('Fetch plans API Error:', err);
    return NextResponse.json({ success: false, error: err.message || 'Internal server error' }, { status: 500 });
  }
}
