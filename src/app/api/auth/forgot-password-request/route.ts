import { NextRequest, NextResponse } from 'next/server';
import { getUserByEmail } from '@/lib/db';
import { sendPasswordResetEmail } from '@/lib/mail';
import { otpStore } from '@/lib/otpStore';

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json();

    if (!email) {
      return NextResponse.json({ success: false, error: 'Email is required' }, { status: 400 });
    }

    const user = await getUserByEmail(email);
    if (!user) {
      return NextResponse.json({ success: false, error: 'No account registered with this email address' }, { status: 404 });
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expires = Date.now() + 15 * 60 * 1000; // 15 mins

    otpStore.set('reset_' + email.toLowerCase(), {
      code,
      expires
    });

    const emailSent = await sendPasswordResetEmail(email, code);
    if (!emailSent) {
      return NextResponse.json({ success: false, error: 'Failed to send password reset email. Please try again.' }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: 'Password reset code has been sent to your email.' });
  } catch (err: any) {
    console.error('Password reset request Error:', err);
    return NextResponse.json({ success: false, error: err.message || 'Internal server error' }, { status: 500 });
  }
}
