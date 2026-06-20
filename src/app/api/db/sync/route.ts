import { NextRequest, NextResponse } from 'next/server';
import { getStoreData, saveStoreData } from '@/lib/db';

export async function GET() {
  try {
    const data = await getStoreData();
    return NextResponse.json({ success: true, data });
  } catch (err: any) {
    console.error('Failed in GET /api/db/sync:', err);
    return NextResponse.json({ success: false, error: err.message || 'Failed to fetch data' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if (!body) {
      return NextResponse.json({ success: false, error: 'Empty payload' }, { status: 400 });
    }
    const success = await saveStoreData(body);
    return NextResponse.json({ success });
  } catch (err: any) {
    console.error('Failed in POST /api/db/sync:', err);
    return NextResponse.json({ success: false, error: err.message || 'Failed to save data' }, { status: 500 });
  }
}
