import { NextRequest, NextResponse } from 'next/server';
import { getRepository } from '@/lib/repositories/repository';
import { dispatchSyncJob } from '@/lib/queue/queue';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const brokerAccountId = searchParams.get('brokerAccountId') || 'all';

    const db = getRepository();
    
    // Check cache
    const cache = await db.getDashboardCache(brokerAccountId);
    
    // Trigger background synchronization job asynchronously
    if (brokerAccountId !== 'all') {
      dispatchSyncJob(brokerAccountId);
    } else {
      // Sync all connected accounts in background
      const dbData = await db.getLegacyStoreData();
      if (dbData && dbData.brokerAccounts) {
        const connectedAccounts = dbData.brokerAccounts.filter((a: any) => a.connectionStatus === 'CONNECTED');
        for (const account of connectedAccounts) {
          dispatchSyncJob(account.id);
        }
      }
    }

    if (cache) {
      return NextResponse.json({ success: true, fromCache: true, data: cache });
    }

    // Default structure if cache is empty
    const defaultData = {
      kpis: { portfolioValuation: 500000, cashReserves: 500000, holdingsValue: 0, realizedNetPnL: 0, unrealizedPnL: 0 },
      positions: [],
      holdings: [],
      analytics: { winRate: 0, cagr: 0, sharpe: 0, sortino: 0, maxDrawdown: 0, profitFactor: 0 },
      recentTrades: []
    };

    return NextResponse.json({ success: true, fromCache: false, data: defaultData });
  } catch (err: any) {
    console.error('Failed in GET /api/dashboard:', err);
    return NextResponse.json({ success: false, error: err.message || 'Failed to fetch dashboard data' }, { status: 500 });
  }
}
