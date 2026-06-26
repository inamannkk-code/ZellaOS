import { NextRequest, NextResponse } from 'next/server';
import { getRepository } from '@/lib/repositories/repository';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const brokerAccountId = searchParams.get('brokerAccountId') || 'all';

    const db = getRepository();
    const data = await db.getLegacyStoreData();
    if (!data || !data.orders) {
      return NextResponse.json({ success: true, data: [] });
    }

    const orders = brokerAccountId === 'all'
      ? data.orders
      : data.orders.filter((o: any) => o.brokerAccountId === brokerAccountId);

    return NextResponse.json({ success: true, data: orders });
  } catch (err: any) {
    console.error('Failed in GET /api/orders:', err);
    return NextResponse.json({ success: false, error: err.message || 'Failed to fetch orders' }, { status: 500 });
  }
}
