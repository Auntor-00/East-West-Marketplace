import { NextRequest, NextResponse } from 'next/server';
import { getServiceSupabase } from '@/lib/supabase';
import { v4 as uuidv4 } from 'uuid';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const { email, otp, full_name } = await request.json();

    if (!email || !otp) {
      return NextResponse.json(
        { error: 'Email and OTP are required' },
        { status: 400 }
      );
    }

    const supabase = getServiceSupabase();

    // Verify OTP
    const { data: otpRecord, error: otpError } = await supabase
      .from('otp_sessions')
      .select('*')
      .eq('email', email)
      .eq('otp', otp)
      .eq('used', false)
      .gte('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (otpError || !otpRecord) {
      return NextResponse.json(
        { error: 'Invalid or expired verification code' },
        { status: 401 }
      );
    }

    // Mark OTP as used
    await supabase
      .from('otp_sessions')
      .update({ used: true })
      .eq('id', otpRecord.id);

    // Find or create user
    let { data: user } = await supabase
      .from('users')
      .select('*')
      .eq('email', email)
      .single();

    if (!user) {
      // Extract student ID from email (e.g., 2020-1-60-001@std.ewubd.edu)
      const studentId = email.split('@')[0];
      
      const { data: newUser, error: createError } = await supabase
        .from('users')
        .insert({
          email,
          student_id: studentId,
          full_name: full_name || studentId,
          is_verified: true,
        })
        .select()
        .single();

      if (createError) {
        console.error('Failed to create user:', createError);
        return NextResponse.json(
          { error: 'Failed to create account' },
          { status: 500 }
        );
      }

      user = newUser;
    }

    // Generate a simple session token
    const token = uuidv4();

    return NextResponse.json({
      message: 'Login successful',
      user,
      token,
    });
  } catch (error) {
    console.error('Verify OTP error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
