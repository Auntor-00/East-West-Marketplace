import { NextRequest, NextResponse } from 'next/server';
import { getServiceSupabase } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

// Get conversations for a user
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('user_id');
    const conversationId = searchParams.get('conversation_id');

    if (!userId) {
      return NextResponse.json(
        { error: 'user_id is required' },
        { status: 400 }
      );
    }

    const supabase = getServiceSupabase();

    if (conversationId) {
      // Get messages for a specific conversation
      const { data: messages, error } = await supabase
        .from('messages')
        .select('*, sender:users!sender_id(*)')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true });

      if (error) {
        return NextResponse.json({ error: 'Failed to fetch messages' }, { status: 500 });
      }

      // Mark messages as read
      await supabase
        .from('messages')
        .update({ is_read: true })
        .eq('conversation_id', conversationId)
        .neq('sender_id', userId);

      return NextResponse.json({ messages: messages || [] });
    }

    // Get all conversations for this user
    const { data: conversations, error } = await supabase
      .from('conversations')
      .select(`
        *,
        listing:listings!listing_id(id, title, primary_image_url, price, status),
        buyer:users!buyer_id(id, full_name, email, avatar_url),
        seller:users!seller_id(id, full_name, email, avatar_url)
      `)
      .or(`buyer_id.eq.${userId},seller_id.eq.${userId}`)
      .order('last_message_at', { ascending: false });

    if (error) {
      console.error('Fetch conversations error:', error);
      return NextResponse.json({ error: 'Failed to fetch conversations' }, { status: 500 });
    }

    // Get last message for each conversation
    const conversationsWithLastMessage = await Promise.all(
      (conversations || []).map(async (conv) => {
        const { data: lastMsg } = await supabase
          .from('messages')
          .select('*')
          .eq('conversation_id', conv.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .single();

        const { count: unreadCount } = await supabase
          .from('messages')
          .select('*', { count: 'exact', head: true })
          .eq('conversation_id', conv.id)
          .eq('is_read', false)
          .neq('sender_id', userId);

        return {
          ...conv,
          last_message: lastMsg,
          unread_count: unreadCount || 0,
        };
      })
    );

    return NextResponse.json({ conversations: conversationsWithLastMessage });
  } catch (error) {
    console.error('Messages GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// Send a message or create a conversation
export async function POST(request: NextRequest) {
  try {
    const { sender_id, listing_id, seller_id, conversation_id, content } = await request.json();

    if (!sender_id || !content) {
      return NextResponse.json(
        { error: 'sender_id and content are required' },
        { status: 400 }
      );
    }

    const supabase = getServiceSupabase();
    let convId = conversation_id;

    // Create conversation if it doesn't exist
    if (!convId && listing_id && seller_id) {
      const { data: existingConv } = await supabase
        .from('conversations')
        .select('id')
        .eq('listing_id', listing_id)
        .eq('buyer_id', sender_id)
        .single();

      if (existingConv) {
        convId = existingConv.id;
      } else {
        const { data: newConv, error: convError } = await supabase
          .from('conversations')
          .insert({
            listing_id,
            buyer_id: sender_id,
            seller_id,
          })
          .select()
          .single();

        if (convError) {
          console.error('Create conversation error:', convError);
          return NextResponse.json({ error: 'Failed to create conversation' }, { status: 500 });
        }

        convId = newConv.id;
      }
    }

    if (!convId) {
      return NextResponse.json(
        { error: 'conversation_id or listing_id+seller_id required' },
        { status: 400 }
      );
    }

    // Insert message
    const { data: message, error: msgError } = await supabase
      .from('messages')
      .insert({
        conversation_id: convId,
        sender_id,
        content,
      })
      .select('*, sender:users!sender_id(*)')
      .single();

    if (msgError) {
      console.error('Send message error:', msgError);
      return NextResponse.json({ error: 'Failed to send message' }, { status: 500 });
    }

    // Update conversation last_message_at
    await supabase
      .from('conversations')
      .update({ last_message_at: new Date().toISOString() })
      .eq('id', convId);

    return NextResponse.json({ message, conversation_id: convId }, { status: 201 });
  } catch (error) {
    console.error('Messages POST error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
