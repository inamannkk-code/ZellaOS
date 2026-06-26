import { NextRequest, NextResponse } from 'next/server';
import { getRepository } from '@/lib/repositories/repository';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const brokerAccountId = searchParams.get('brokerAccountId') || 'all';

    const db = getRepository();
    const data = await db.getLegacyStoreData();
    if (!data || !data.trades) {
      return NextResponse.json({ success: true, data: [] });
    }

    const trades = brokerAccountId === 'all'
      ? data.trades
      : data.trades.filter((t: any) => t.brokerAccountId === brokerAccountId);

    return NextResponse.json({ success: true, data: trades });
  } catch (err: any) {
    console.error('Failed in GET /api/trades:', err);
    return NextResponse.json({ success: false, error: err.message || 'Failed to fetch trades' }, { status: 500 });
  }
}
