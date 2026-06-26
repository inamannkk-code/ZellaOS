import { NextRequest, NextResponse } from 'next/server';
import { dispatchSyncJob } from '@/lib/queue/queue';

export async function POST(request: NextRequest) {
  try {
    const { brokerAccountId } = await request.json();
    if (!brokerAccountId) {
      return NextResponse.json({ success: false, error: 'Broker account ID is required' }, { status: 400 });
    }

    console.log(`Manual Sync: Triggering sync job for ${brokerAccountId}...`);
    await dispatchSyncJob(brokerAccountId);

    return NextResponse.json({ success: true, message: 'Sync job queued successfully' });
  } catch (err: any) {
    console.error('Failed in POST /api/broker/sync:', err);
    return NextResponse.json({ success: false, error: err.message || 'Failed to trigger sync' }, { status: 500 });
  }
}
