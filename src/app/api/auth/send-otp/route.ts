import { NextRequest, NextResponse } from 'next/server';
import { sendOTPEmail } from '@/lib/email';
import { generateOTP, isValidEWUEmail } from '@/lib/utils';
import { getServiceSupabase } from '@/lib/supabase';
import { OTP_EXPIRY_MINUTES } from '@/lib/constants';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();

    if (!email) {
      return NextResponse.json(
        { error: 'Email is required' },
        { status: 400 }
      );
    }

    if (!isValidEWUEmail(email)) {
      return NextResponse.json(
        { error: 'Only @std.ewubd.edu email addresses are allowed. This platform is exclusively for East West University students.' },
        { status: 403 }
      );
    }

    const otp = generateOTP();
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

    const supabase = getServiceSupabase();

    // Invalidate previous OTPs for this email
    await supabase
      .from('otp_sessions')
      .update({ used: true })
      .eq('email', email)
      .eq('used', false);

    // Store new OTP
    const { error: insertError } = await supabase
      .from('otp_sessions')
      .insert({
        email,
        otp,
        expires_at: expiresAt.toISOString(),
      });

    if (insertError) {
      console.error('Failed to store OTP:', insertError);
      return NextResponse.json(
        { error: 'Failed to generate verification code' },
        { status: 500 }
      );
    }

    // Send OTP via email
    const sent = await sendOTPEmail(email, otp);

    if (!sent) {
      return NextResponse.json(
        { error: 'Failed to send verification code. Please try again.' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      message: 'Verification code sent successfully',
      email,
    });
  } catch (error) {
    console.error('Send OTP error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
