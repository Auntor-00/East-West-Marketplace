'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth';
import { Order } from '@/types';
import LoadingSpinner from '@/components/LoadingSpinner';
import { formatPrice, formatRelativeTime } from '@/lib/utils';
import { ORDER_STATUS_LABELS } from '@/lib/constants';
import { Package, ArrowRight } from 'lucide-react';
import Link from 'next/link';

const statusColors: Record<string, string> = {
  pending_payment: 'bg-yellow-100 text-yellow-800',
  paid: 'bg-blue-100 text-blue-800',
  meetup_scheduled: 'bg-purple-100 text-purple-800',
  verification_pending: 'bg-orange-100 text-orange-800',
  completed: 'bg-green-100 text-green-800',
  cancelled: 'bg-gray-100 text-gray-600',
  disputed: 'bg-red-100 text-red-800',
};

export default function OrdersPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<'buyer' | 'seller'>('buyer');

  useEffect(() => {
    if (!user) {
      router.push('/auth');
      return;
    }
    fetchOrders();
  }, [user, role]);

  const fetchOrders = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/orders?user_id=${user.id}&role=${role}`);
      const data = await res.json();
      if (res.ok) {
        setOrders(data.orders || []);
      }
    } catch (error) {
      console.error('Failed to fetch orders:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!user) return null;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">My Orders</h1>

      {/* Role Toggle */}
      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setRole('buyer')}
          className={`px-4 py-2 rounded-lg font-medium text-sm transition-colors ${
            role === 'buyer' ? 'bg-ewu-blue text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          Purchases
        </button>
        <button
          onClick={() => setRole('seller')}
          className={`px-4 py-2 rounded-lg font-medium text-sm transition-colors ${
            role === 'seller' ? 'bg-ewu-blue text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          Sales
        </button>
      </div>

      {loading ? (
        <LoadingSpinner size="lg" className="py-20" />
      ) : orders.length === 0 ? (
        <div className="text-center py-20">
          <Package className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-600">
            No {role === 'buyer' ? 'purchases' : 'sales'} yet
          </h3>
          <Link href="/marketplace" className="inline-block mt-4 text-ewu-blue hover:underline">
            Browse Marketplace
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <Link
              key={order.id}
              href={`/orders/${order.id}`}
              className="flex items-center gap-4 p-4 bg-white border border-gray-200 rounded-xl hover:border-blue-200 hover:shadow-sm transition-all"
            >
              {order.listing?.primary_image_url && (
                <img
                  src={order.listing.primary_image_url}
                  alt=""
                  className="w-16 h-16 rounded-lg object-cover"
                />
              )}
              <div className="flex-1 min-w-0">
                <p className="font-medium text-gray-900 truncate">
                  {order.listing?.title || 'Listing'}
                </p>
                <p className="text-sm text-gray-500 mt-0.5">
                  {formatRelativeTime(order.created_at)} &middot; {formatPrice(order.amount)}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${statusColors[order.status] || 'bg-gray-100'}`}>
                  {ORDER_STATUS_LABELS[order.status] || order.status}
                </span>
                <ArrowRight className="w-4 h-4 text-gray-400" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
