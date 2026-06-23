'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth';
import { useNotificationStore } from '@/store/notifications';
import { Listing } from '@/types';
import { formatPrice, formatRelativeTime } from '@/lib/utils';
import LoadingSpinner from '@/components/LoadingSpinner';
import {
  Clock,
  User,
  MessageCircle,
  ShoppingCart,
  ArrowLeft,
  Shield,
  TrendingDown,
} from 'lucide-react';
import Link from 'next/link';

export default function ListingDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuthStore();
  const { addNotification } = useNotificationStore();
  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState(false);
  const [selectedImage, setSelectedImage] = useState(0);

  const id = params.id as string;

  useEffect(() => {
    fetchListing();
  }, [id]);

  const fetchListing = async () => {
    try {
      const res = await fetch(`/api/listings?search=&category=all&sort=newest&page=1`);
      const data = await res.json();
      const found = data.listings?.find((l: Listing) => l.id === id);
      if (found) {
        setListing(found);
      }
    } catch {
      console.error('Failed to fetch listing');
    } finally {
      setLoading(false);
    }
  };

  const handlePurchase = async () => {
    if (!user || !listing) return;
    setPurchasing(true);

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          listing_id: listing.id,
          buyer_id: user.id,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        if (data.bkash_url) {
          window.location.href = data.bkash_url;
        } else {
          addNotification({ type: 'success', message: 'Order created! Proceed to payment.' });
          router.push(`/orders/${data.order.id}`);
        }
      } else {
        addNotification({ type: 'error', message: data.error });
      }
    } catch {
      addNotification({ type: 'error', message: 'Failed to initiate purchase' });
    } finally {
      setPurchasing(false);
    }
  };

  const handleContactSeller = async () => {
    if (!user || !listing) return;

    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sender_id: user.id,
          listing_id: listing.id,
          seller_id: listing.seller_id,
          content: `Hi! I'm interested in your listing: "${listing.title}"`,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        router.push(`/messages/${data.conversation_id}`);
      }
    } catch {
      addNotification({ type: 'error', message: 'Failed to start conversation' });
    }
  };

  if (loading) {
    return <LoadingSpinner size="lg" className="py-20" />;
  }

  if (!listing) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-gray-900">Listing Not Found</h2>
        <Link href="/marketplace" className="text-ewu-blue hover:underline mt-4 inline-block">
          Back to Marketplace
        </Link>
      </div>
    );
  }

  const allImages = [listing.primary_image_url, ...listing.supplemental_images];
  const isOwner = user?.id === listing.seller_id;
  const hasDiscount = listing.discount_applied && listing.price < listing.original_price;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <button onClick={() => router.back()} className="flex items-center gap-1 text-gray-500 hover:text-gray-700 mb-6">
        <ArrowLeft className="w-4 h-4" />
        Back
      </button>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Images */}
        <div>
          <div className="aspect-square rounded-2xl overflow-hidden bg-gray-100 mb-4">
            <img
              src={allImages[selectedImage]}
              alt={listing.title}
              className="w-full h-full object-cover"
            />
          </div>
          {allImages.length > 1 && (
            <div className="flex gap-2">
              {allImages.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImage(idx)}
                  className={`w-16 h-16 rounded-lg overflow-hidden border-2 ${
                    selectedImage === idx ? 'border-ewu-blue' : 'border-transparent'
                  }`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs font-medium text-gray-500 uppercase bg-gray-100 px-2 py-0.5 rounded">
              {listing.category}
            </span>
            <span className="text-xs font-medium text-gray-500 capitalize bg-gray-100 px-2 py-0.5 rounded">
              {listing.condition.replace('_', ' ')}
            </span>
          </div>

          <h1 className="text-3xl font-bold text-gray-900 mb-4">{listing.title}</h1>

          <div className="flex items-baseline gap-3 mb-6">
            <span className="text-3xl font-bold text-ewu-blue">{formatPrice(listing.price)}</span>
            {hasDiscount && (
              <>
                <span className="text-lg text-gray-400 line-through">{formatPrice(listing.original_price)}</span>
                <span className="flex items-center gap-1 bg-red-100 text-red-600 text-sm font-medium px-2 py-0.5 rounded-full">
                  <TrendingDown className="w-3 h-3" />
                  {listing.discount_percentage}% off
                </span>
              </>
            )}
          </div>

          <p className="text-gray-700 leading-relaxed mb-6">{listing.description}</p>

          {/* Seller Info */}
          <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-xl mb-6">
            <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
              <User className="w-5 h-5 text-ewu-blue" />
            </div>
            <div>
              <p className="font-medium text-gray-900">{listing.seller?.full_name || 'EWU Student'}</p>
              <p className="text-xs text-gray-500 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                Listed {formatRelativeTime(listing.created_at)}
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          {!isOwner && user && listing.status === 'active' && (
            <div className="space-y-3">
              <button
                onClick={handlePurchase}
                disabled={purchasing}
                className="w-full py-3 bg-ewu-blue text-white rounded-xl font-medium hover:bg-blue-700 disabled:bg-gray-300 transition-colors flex items-center justify-center gap-2"
              >
                <ShoppingCart className="w-5 h-5" />
                {purchasing ? 'Processing...' : `Buy Now — ${formatPrice(listing.price)}`}
              </button>
              <button
                onClick={handleContactSeller}
                className="w-full py-3 border border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-5 h-5" />
                Contact Seller
              </button>
            </div>
          )}

          {!user && (
            <Link
              href="/auth"
              className="w-full py-3 bg-ewu-blue text-white rounded-xl font-medium hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
            >
              Sign in to Purchase
            </Link>
          )}

          {listing.status === 'reserved' && (
            <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-xl text-yellow-800 text-center font-medium">
              This item is currently reserved
            </div>
          )}

          {listing.status === 'sold' && (
            <div className="p-4 bg-gray-100 border border-gray-200 rounded-xl text-gray-600 text-center font-medium">
              This item has been sold
            </div>
          )}

          {/* Escrow notice */}
          <div className="mt-6 flex items-start gap-3 p-4 bg-green-50 border border-green-200 rounded-xl">
            <Shield className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-green-700">
              <p className="font-medium">Escrow Protected</p>
              <p className="mt-0.5">Your payment is held securely until you verify receipt of the item on campus.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
