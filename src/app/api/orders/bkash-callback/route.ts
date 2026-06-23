import { NextRequest, NextResponse } from 'next/server';
import { getServiceSupabase } from '@/lib/supabase';
import { executeBkashPayment } from '@/lib/bkash';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const orderId = searchParams.get('order_id');
    const paymentID = searchParams.get('paymentID');
    const status = searchParams.get('status');

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

    if (!orderId) {
      return NextResponse.redirect(`${appUrl}/orders?error=invalid_callback`);
    }

    if (status === 'cancel' || status === 'failure') {
      const supabase = getServiceSupabase();
      await supabase
        .from('orders')
        .update({ status: 'cancelled', updated_at: new Date().toISOString() })
        .eq('id', orderId);

      return NextResponse.redirect(`${appUrl}/orders?error=payment_${status}`);
    }

    if (!paymentID) {
      return NextResponse.redirect(`${appUrl}/orders?error=no_payment_id`);
    }

    // Execute the payment
    const executeResponse = await executeBkashPayment(paymentID);

    const supabase = getServiceSupabase();

    if (executeResponse.transactionStatus === 'Completed') {
      // Update order to paid
      await supabase
        .from('orders')
        .update({
          status: 'paid',
          bkash_transaction_id: executeResponse.trxID,
          updated_at: new Date().toISOString(),
        })
        .eq('id', orderId);

      // Mark listing as reserved
      const { data: order } = await supabase
        .from('orders')
        .select('listing_id')
        .eq('id', orderId)
        .single();

      if (order) {
        await supabase
          .from('listings')
          .update({ status: 'reserved' })
          .eq('id', order.listing_id);
      }

      return NextResponse.redirect(`${appUrl}/orders/${orderId}?success=true`);
    } else {
      await supabase
        .from('orders')
        .update({ status: 'cancelled', updated_at: new Date().toISOString() })
        .eq('id', orderId);

      return NextResponse.redirect(`${appUrl}/orders?error=payment_failed`);
    }
  } catch (error) {
    console.error('bKash callback error:', error);
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    return NextResponse.redirect(`${appUrl}/orders?error=callback_error`);
  }
}
