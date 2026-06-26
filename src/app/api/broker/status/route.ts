import { NextRequest, NextResponse } from 'next/server';
import { getRepository } from '@/lib/repositories/repository';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const brokerAccountId = searchParams.get('brokerAccountId');
    if (!brokerAccountId) {
      return NextResponse.json({ success: false, error: 'Broker account ID is required' }, { status: 400 });
    }

    const db = getRepository();
    const dbData = await db.getLegacyStoreData();
    if (!dbData || !dbData.brokerAccounts) {
      return NextResponse.json({ success: false, error: 'No accounts found' }, { status: 404 });
    }

    const account = dbData.brokerAccounts.find((a: any) => a.id === brokerAccountId || a.brokerUserId === brokerAccountId);
    if (!account) {
      return NextResponse.json({ success: false, error: 'Account not found' }, { status: 404 });
    }

    // Load recent sync histories and sync warning logs if available
    const syncLogs = dbData.syncLogs ? dbData.syncLogs.filter((l: any) => l.brokerAccountId === brokerAccountId).slice(0, 5) : [];
    
    return NextResponse.json({
      success: true,
      data: {
        id: account.id,
        name: account.name,
        brokerUserId: account.brokerUserId,
        connectionStatus: account.connectionStatus,
        syncStatus: account.syncStatus,
        lastSync: account.lastSync,
        recentLogs: syncLogs
      }
    });
  } catch (err: any) {
    console.error('Failed in GET /api/broker/status:', err);
    return NextResponse.json({ success: false, error: err.message || 'Failed to fetch status' }, { status: 500 });
  }
}
