import { NextRequest, NextResponse } from 'next/server';
import { getRepository } from '@/lib/repositories/repository';
import { ZerodhaConnector } from '@/lib/broker/zerodhaConnector';
import { dispatchSyncJob } from '@/lib/queue/queue';

export async function POST(request: NextRequest) {
  try {
    const { requestToken, brokerName } = await request.json();
    if (!requestToken) {
      return NextResponse.json({ success: false, error: 'Request token is required' }, { status: 400 });
    }

    const broker = brokerName || 'ZERODHA';
    console.log(`OAuth Connection: Connecting ${broker} with requestToken ${requestToken}...`);

    let session;
    if (broker.toUpperCase() === 'ZERODHA') {
      const connector = new ZerodhaConnector();
      session = await connector.connect(requestToken);
    } else {
      throw new Error(`Unsupported broker: ${broker}`);
    }

    const db = getRepository();
    
    // Save to the relational structure (Prisma or JSON DB)
    const account = await db.saveBrokerAccount({
      userId: 'default-user-id',
      brokerName: broker,
      brokerUserId: session.brokerUserId,
      accessToken: session.accessToken,
      expiry: new Date(Date.now() + session.expiresIn * 1000),
      connectionStatus: 'CONNECTED',
      syncStatus: 'IDLE'
    });

    // Backwards compatibility sync to the legacy Zustand database store object
    const dbData = await db.getLegacyStoreData() || {};
    if (!dbData.brokerAccounts) dbData.brokerAccounts = [];
    const idx = dbData.brokerAccounts.findIndex((a: any) => a.brokerUserId === session.brokerUserId);
    const accountObj = {
      id: account.id,
      name: broker,
      brokerUserId: session.brokerUserId,
      accessToken: session.accessToken,
      connectionStatus: 'CONNECTED',
      syncStatus: 'IDLE',
      lastSync: null
    };

    if (idx !== -1) {
      dbData.brokerAccounts[idx] = accountObj;
    } else {
      dbData.brokerAccounts.push(accountObj);
    }
    await db.saveLegacyStoreData(dbData);

    // Dispatch background initial synchronization job
    await dispatchSyncJob(account.id);

    return NextResponse.json({ success: true, message: 'Broker connected successfully', accountId: account.id });
  } catch (err: any) {
    console.error('Failed in POST /api/broker/connect:', err);
    return NextResponse.json({ success: false, error: err.message || 'Failed to connect broker' }, { status: 500 });
  }
}
