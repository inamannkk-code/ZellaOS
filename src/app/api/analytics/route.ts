import { NextRequest, NextResponse } from 'next/server';
import { getRepository } from '@/lib/repositories/repository';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const brokerAccountId = searchParams.get('brokerAccountId') || 'all';

    const db = getRepository();
    const cache = await db.getAnalyticsCache(brokerAccountId);

    if (cache) {
      return NextResponse.json({ success: true, data: cache });
    }

    const defaultAnalytics = {
      totalTrades: 0,
      winRate: 0,
      grossProfit: 0,
      grossLoss: 0,
      netProfit: 0,
      profitFactor: 0,
      averageWin: 0,
      averageLoss: 0,
      sharpe: 0,
      sortino: 0,
      maxDrawdown: 0,
      cagr: 0
    };

    return NextResponse.json({ success: true, data: defaultAnalytics });
  } catch (err: any) {
    console.error('Failed in GET /api/analytics:', err);
    return NextResponse.json({ success: false, error: err.message || 'Failed to fetch analytics' }, { status: 500 });
  }
}
