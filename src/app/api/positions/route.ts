import { NextRequest, NextResponse } from 'next/server';
import { getRepository } from '@/lib/repositories/repository';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const brokerAccountId = searchParams.get('brokerAccountId') || 'all';

    const db = getRepository();
    const data = await db.getLegacyStoreData();
    if (!data || !data.positions) {
      return NextResponse.json({ success: true, data: [] });
    }

    const positions = brokerAccountId === 'all'
      ? data.positions
      : data.positions.filter((p: any) => p.brokerAccountId === brokerAccountId);

    return NextResponse.json({ success: true, data: positions });
  } catch (err: any) {
    console.error('Failed in GET /api/positions:', err);
    return NextResponse.json({ success: false, error: err.message || 'Failed to fetch positions' }, { status: 500 });
  }
}
