import { NextRequest, NextResponse } from 'next/server';
import { getAllUsers, updateUser, createAuditLog } from '@/lib/db';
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

    const users = await getAllUsers();
    return NextResponse.json({ success: true, users });
  } catch (err: any) {
    console.error('Admin users fetch error:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const adminSession = await checkAdmin(req);
    if (!adminSession) {
      return NextResponse.json({ success: false, error: 'Unauthorized: Admin access required' }, { status: 403 });
    }

    const { userId, status, kyc, role } = await req.json();

    if (!userId) {
      return NextResponse.json({ success: false, error: 'User ID is required' }, { status: 400 });
    }

    const updates: any = {};
    if (status) updates.status = status;
    if (kyc) updates.kyc = kyc;
    if (role) updates.role = role;

    await updateUser(userId, updates);

    // Audit log
    await createAuditLog({
      id: 'audit_' + Math.random().toString(36).substr(2, 9),
      userId: adminSession.userId,
      admin: adminSession.user.email,
      action: 'ADMIN_USER_UPDATE',
      target: `users/${userId}`,
      ip: req.headers.get('x-forwarded-for') || '127.0.0.1',
      location: 'IN',
      details: `Updated user profile metadata for ${userId}. Status: ${status || 'N/A'}, KYC: ${kyc || 'N/A'}`
    });

    return NextResponse.json({ success: true, message: 'User profile updated successfully' });
  } catch (err: any) {
    console.error('Admin user update error:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
