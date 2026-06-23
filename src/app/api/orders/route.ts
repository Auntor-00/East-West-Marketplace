import { NextRequest, NextResponse } from 'next/server';
import { getServiceSupabase } from '@/lib/supabase';
import { createBkashPayment } from '@/lib/bkash';
import { calculatePlatformFee, calculateSellerEarnings } from '@/lib/utils';

export const dynamic = 'force-dynamic';

// Get orders for a user
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('user_id');
    const role = searchParams.get('role') || 'buyer'; // 'buyer' or 'seller'

    if (!userId) {
      return NextResponse.json({ error: 'user_id is required' }, { status: 400 });
    }

    const supabase = getServiceSupabase();

    const column = role === 'seller' ? 'seller_id' : 'buyer_id';
    const { data: orders, error } = await supabase
      .from('orders')
      .select(`
        *,
        listing:listings!listing_id(id, title, primary_image_url, price),
        buyer:users!buyer_id(id, full_name, email),
        seller:users!seller_id(id, full_name, email)
      `)
      .eq(column, userId)
      .order('created_at', { ascending: false });

    if (error) {
      return NextResponse.json({ error: 'Failed to fetch orders' }, { status: 500 });
    }

    return NextResponse.json({ orders: orders || [] });
  } catch (error) {
    console.error('Orders GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// Create a new order (initiate purchase)
export async function POST(request: NextRequest) {
  try {
    const { listing_id, buyer_id } = await request.json();

    if (!listing_id || !buyer_id) {
      return NextResponse.json(
        { error: 'listing_id and buyer_id are required' },
        { status: 400 }
      );
    }

    const supabase = getServiceSupabase();

    // Get listing details
    const { data: listing, error: listingError } = await supabase
      .from('listings')
      .select('*')
      .eq('id', listing_id)
      .eq('status', 'active')
      .single();

    if (listingError || !listing) {
      return NextResponse.json({ error: 'Listing not found or no longer available' }, { status: 404 });
    }

    if (listing.seller_id === buyer_id) {
      return NextResponse.json({ error: 'You cannot buy your own listing' }, { status: 400 });
    }

    // Check if there's already a pending order
    const { data: existingOrder } = await supabase
      .from('orders')
      .select('id')
      .eq('listing_id', listing_id)
      .eq('buyer_id', buyer_id)
      .in('status', ['pending_payment', 'paid', 'meetup_scheduled', 'verification_pending'])
      .single();

    if (existingOrder) {
      return NextResponse.json({ error: 'You already have an active order for this listing' }, { status: 400 });
    }

    const amount = listing.price;
    const platformFee = calculatePlatformFee(amount);
    const sellerEarnings = calculateSellerEarnings(amount);

    // Create order
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .insert({
        listing_id,
        buyer_id,
        seller_id: listing.seller_id,
        amount,
        platform_fee: platformFee,
        seller_earnings: sellerEarnings,
        status: 'pending_payment',
      })
      .select()
      .single();

    if (orderError) {
      console.error('Create order error:', orderError);
      return NextResponse.json({ error: 'Failed to create order' }, { status: 500 });
    }

    // Initiate bKash payment
    const callbackURL = `${process.env.NEXT_PUBLIC_APP_URL}/api/orders/bkash-callback?order_id=${order.id}`;

    try {
      const paymentResponse = await createBkashPayment(amount, order.id, callbackURL);

      if (paymentResponse.statusCode === '0000') {
        await supabase
          .from('orders')
          .update({ bkash_payment_id: paymentResponse.paymentID })
          .eq('id', order.id);

        return NextResponse.json({
          order,
          bkash_url: paymentResponse.bkashURL,
          payment_id: paymentResponse.paymentID,
        }, { status: 201 });
      }
    } catch (bkashError) {
      console.error('bKash payment creation failed:', bkashError);
    }

    // If bKash fails, still return order for manual payment flow
    return NextResponse.json({
      order,
      bkash_url: null,
      message: 'Order created. bKash payment will be available shortly.',
    }, { status: 201 });
  } catch (error) {
    console.error('Orders POST error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// Update order status
export async function PATCH(request: NextRequest) {
  try {
    const { order_id, status, verification_image_url } = await request.json();

    if (!order_id || !status) {
      return NextResponse.json({ error: 'order_id and status are required' }, { status: 400 });
    }

    const supabase = getServiceSupabase();

    // Get current order
    const { data: order, error: fetchError } = await supabase
      .from('orders')
      .select('*')
      .eq('id', order_id)
      .single();

    if (fetchError || !order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    const updateData: Record<string, unknown> = {
      status,
      updated_at: new Date().toISOString(),
    };

    // Handle verification submission
    if (status === 'completed' && verification_image_url) {
      updateData.verification_image_url = verification_image_url;
      updateData.completed_at = new Date().toISOString();

      // Credit seller wallet
      await supabase.rpc('credit_seller_wallet', {
        p_order_id: order.id,
        p_seller_id: order.seller_id,
        p_amount: order.seller_earnings,
      });

      // Mark listing as sold
      await supabase
        .from('listings')
        .update({ status: 'sold' })
        .eq('id', order.listing_id);
    }

    // Update order
    const { data: updatedOrder, error: updateError } = await supabase
      .from('orders')
      .update(updateData)
      .eq('id', order_id)
      .select()
      .single();

    if (updateError) {
      return NextResponse.json({ error: 'Failed to update order' }, { status: 500 });
    }

    return NextResponse.json({ order: updatedOrder });
  } catch (error) {
    console.error('Orders PATCH error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
