import { NextRequest, NextResponse } from 'next/server';
import { getRepository } from '@/lib/repositories/repository';

export async function POST(request: NextRequest) {
  try {
    const { brokerAccountId } = await request.json();
    if (!brokerAccountId) {
      return NextResponse.json({ success: false, error: 'Broker account ID is required' }, { status: 400 });
    }

    const db = getRepository();
    
    // Update relational database account connectionStatus
    const dbData = await db.getLegacyStoreData() || {};
    if (dbData.brokerAccounts) {
      const account = dbData.brokerAccounts.find((a: any) => a.id === brokerAccountId || a.brokerUserId === brokerAccountId);
      if (account) {
        account.connectionStatus = 'DISCONNECTED';
        account.accessToken = '';
      }
      await db.saveLegacyStoreData(dbData);
    }

    return NextResponse.json({ success: true, message: 'Broker disconnected successfully' });
  } catch (err: any) {
    console.error('Failed in POST /api/broker/disconnect:', err);
    return NextResponse.json({ success: false, error: err.message || 'Failed to disconnect broker' }, { status: 500 });
  }
}
