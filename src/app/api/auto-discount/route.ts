import { NextRequest, NextResponse } from 'next/server';
import { getServiceSupabase } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

// This endpoint is called by a cron job (Vercel Cron or external)
// to apply auto-discounts to listings older than 24 hours
export async function POST(request: NextRequest) {
  try {
    // Verify cron secret
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;

    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const supabase = getServiceSupabase();

    // Apply auto-discounts using the SQL function
    const { data, error } = await supabase.rpc('apply_auto_discounts');

    if (error) {
      console.error('Auto-discount error:', error);
      return NextResponse.json({ error: 'Failed to apply discounts' }, { status: 500 });
    }

    return NextResponse.json({
      message: 'Auto-discounts applied successfully',
      affected_count: data,
    });
  } catch (error) {
    console.error('Auto-discount error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
