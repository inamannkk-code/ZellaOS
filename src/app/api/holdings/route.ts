import { NextRequest, NextResponse } from 'next/server';
import { getRepository } from '@/lib/repositories/repository';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const brokerAccountId = searchParams.get('brokerAccountId') || 'all';

    const db = getRepository();
    const data = await db.getLegacyStoreData();
    if (!data || !data.holdings) {
      return NextResponse.json({ success: true, data: [] });
    }

    const holdings = brokerAccountId === 'all'
      ? data.holdings
      : data.holdings.filter((h: any) => h.brokerAccountId === brokerAccountId);

    return NextResponse.json({ success: true, data: holdings });
  } catch (err: any) {
    console.error('Failed in GET /api/holdings:', err);
    return NextResponse.json({ success: false, error: err.message || 'Failed to fetch holdings' }, { status: 500 });
  }
}
