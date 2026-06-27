import { NextRequest, NextResponse } from 'next/server';
import { getAuditLogs } from '@/lib/db';
import { checkAdminSession } from '@/lib/adminAuth';

async function checkAdmin(req: NextRequest) {
  return await checkAdminSession(req);
}

export async function GET(req: NextRequest) {
  try {
    const adminSession = await checkAdmin(req);
    if (!adminSession) {
      return NextResponse.json({ success: false, error: 'Unauthorized: Admin access required' }, { status: 403 });
    }

    const logs = await getAuditLogs();
    return NextResponse.json({ success: true, logs });
  } catch (err: any) {
    console.error('Admin audit fetch error:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
