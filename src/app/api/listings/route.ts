import { NextRequest, NextResponse } from 'next/server';
import { getServiceSupabase } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    const search = searchParams.get('search');
    const sort = searchParams.get('sort') || 'newest';
    const page = parseInt(searchParams.get('page') || '1');
    const limit = 12;
    const offset = (page - 1) * limit;

    const supabase = getServiceSupabase();

    let query = supabase
      .from('listings')
      .select('*, seller:users!seller_id(*)', { count: 'exact' })
      .eq('status', 'active');

    if (category && category !== 'all') {
      query = query.eq('category', category);
    }

    if (search) {
      query = query.or(`title.ilike.%${search}%,description.ilike.%${search}%`);
    }

    switch (sort) {
      case 'price_low':
        query = query.order('price', { ascending: true });
        break;
      case 'price_high':
        query = query.order('price', { ascending: false });
        break;
      case 'oldest':
        query = query.order('created_at', { ascending: true });
        break;
      default:
        query = query.order('created_at', { ascending: false });
    }

    query = query.range(offset, offset + limit - 1);

    const { data: listings, error, count } = await query;

    if (error) {
      console.error('Fetch listings error:', error);
      return NextResponse.json(
        { error: 'Failed to fetch listings' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      listings: listings || [],
      total: count || 0,
      page,
      totalPages: Math.ceil((count || 0) / limit),
    });
  } catch (error) {
    console.error('Listings GET error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      seller_id,
      title,
      description,
      price,
      category,
      condition,
      primary_image_url,
      supplemental_images,
      auto_discount_enabled,
    } = body;

    if (!seller_id || !title || !description || !price || !category || !condition || !primary_image_url) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const supabase = getServiceSupabase();

    const { data: listing, error } = await supabase
      .from('listings')
      .insert({
        seller_id,
        title,
        description,
        price: parseFloat(price),
        original_price: parseFloat(price),
        category,
        condition,
        primary_image_url,
        supplemental_images: supplemental_images || [],
        auto_discount_enabled: auto_discount_enabled || false,
      })
      .select('*, seller:users!seller_id(*)')
      .single();

    if (error) {
      console.error('Create listing error:', error);
      return NextResponse.json(
        { error: 'Failed to create listing' },
        { status: 500 }
      );
    }

    return NextResponse.json({ listing }, { status: 201 });
  } catch (error) {
    console.error('Listings POST error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
