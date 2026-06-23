'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth';
import { Conversation } from '@/types';
import LoadingSpinner from '@/components/LoadingSpinner';
import { formatRelativeTime } from '@/lib/utils';
import { MessageCircle, User } from 'lucide-react';
import Link from 'next/link';

export default function MessagesPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [conversations, setConversations] = useState<(Conversation & { unread_count?: number; last_message?: { content: string } })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      router.push('/auth');
      return;
    }
    fetchConversations();
  }, [user]);

  const fetchConversations = async () => {
    if (!user) return;
    try {
      const res = await fetch(`/api/messages?user_id=${user.id}`);
      const data = await res.json();
      if (res.ok) {
        setConversations(data.conversations || []);
      }
    } catch (error) {
      console.error('Failed to fetch conversations:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!user) return null;

  if (loading) {
    return <LoadingSpinner size="lg" className="py-20" />;
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Messages</h1>

      {conversations.length === 0 ? (
        <div className="text-center py-20">
          <MessageCircle className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-600">No conversations yet</h3>
          <p className="text-gray-400 mt-1">
            Start a conversation by contacting a seller on their listing
          </p>
          <Link href="/marketplace" className="inline-block mt-4 text-ewu-blue hover:underline">
            Browse Marketplace
          </Link>
        </div>
      ) : (
        <div className="space-y-2">
          {conversations.map((conv) => {
            const otherUser = conv.buyer_id === user.id ? conv.seller : conv.buyer;
            return (
              <Link
                key={conv.id}
                href={`/messages/${conv.id}`}
                className="flex items-center gap-4 p-4 bg-white border border-gray-200 rounded-xl hover:border-blue-200 hover:shadow-sm transition-all"
              >
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <User className="w-6 h-6 text-ewu-blue" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="font-medium text-gray-900 truncate">
                      {otherUser?.full_name || 'EWU Student'}
                    </p>
                    <span className="text-xs text-gray-400 flex-shrink-0">
                      {formatRelativeTime(conv.last_message_at)}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500 truncate mt-0.5">
                    {conv.listing?.title}
                  </p>
                  {conv.last_message && (
                    <p className="text-sm text-gray-400 truncate mt-0.5">
                      {conv.last_message.content}
                    </p>
                  )}
                </div>
                {(conv.unread_count ?? 0) > 0 && (
                  <div className="w-5 h-5 bg-ewu-blue text-white rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">
                    {conv.unread_count}
                  </div>
                )}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
