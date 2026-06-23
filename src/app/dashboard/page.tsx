'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth';
import { Listing } from '@/types';
import ListingCard from '@/components/ListingCard';
import LoadingSpinner from '@/components/LoadingSpinner';
import { User, Package, ShoppingBag, PlusCircle } from 'lucide-react';
import Link from 'next/link';

export default function DashboardPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [myListings, setMyListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      router.push('/auth');
      return;
    }
    fetchMyListings();
  }, [user]);

  const fetchMyListings = async () => {
    if (!user) return;
    try {
      const res = await fetch('/api/listings?sort=newest&page=1');
      const data = await res.json();
      if (res.ok) {
        const mine = (data.listings || []).filter((l: Listing) => l.seller_id === user.id);
        setMyListings(mine);
      }
    } catch (error) {
      console.error('Failed to fetch listings:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!user) return null;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* Profile Section */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 mb-8">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
            <User className="w-8 h-8 text-ewu-blue" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{user.full_name}</h1>
            <p className="text-gray-500">{user.email}</p>
            {user.student_id && (
              <p className="text-sm text-gray-400 mt-0.5">Student ID: {user.student_id}</p>
            )}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <Link
          href="/listing/new"
          className="flex items-center gap-3 p-4 bg-white border border-gray-200 rounded-xl hover:border-blue-200 hover:shadow-sm transition-all"
        >
          <PlusCircle className="w-8 h-8 text-ewu-blue" />
          <div>
            <p className="font-medium text-gray-900">Sell an Item</p>
            <p className="text-sm text-gray-500">List something for sale</p>
          </div>
        </Link>
        <Link
          href="/orders"
          className="flex items-center gap-3 p-4 bg-white border border-gray-200 rounded-xl hover:border-blue-200 hover:shadow-sm transition-all"
        >
          <Package className="w-8 h-8 text-green-600" />
          <div>
            <p className="font-medium text-gray-900">My Orders</p>
            <p className="text-sm text-gray-500">Track purchases & sales</p>
          </div>
        </Link>
        <Link
          href="/wallet"
          className="flex items-center gap-3 p-4 bg-white border border-gray-200 rounded-xl hover:border-blue-200 hover:shadow-sm transition-all"
        >
          <ShoppingBag className="w-8 h-8 text-purple-600" />
          <div>
            <p className="font-medium text-gray-900">Wallet</p>
            <p className="text-sm text-gray-500">View earnings</p>
          </div>
        </Link>
      </div>

      {/* My Listings */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900">My Listings</h2>
          <Link href="/listing/new" className="text-sm text-ewu-blue hover:underline">
            + New Listing
          </Link>
        </div>

        {loading ? (
          <LoadingSpinner size="md" className="py-10" />
        ) : myListings.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
            <ShoppingBag className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">You haven&apos;t listed anything yet</p>
            <Link href="/listing/new" className="inline-block mt-3 text-ewu-blue hover:underline text-sm">
              Create your first listing
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {myListings.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
