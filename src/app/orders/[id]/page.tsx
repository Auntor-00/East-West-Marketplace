'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth';
import { useNotificationStore } from '@/store/notifications';
import { Order } from '@/types';
import CameraCapture from '@/components/CameraCapture';
import LoadingSpinner from '@/components/LoadingSpinner';
import { formatPrice } from '@/lib/utils';
import { ORDER_STATUS_LABELS } from '@/lib/constants';
import { supabase } from '@/lib/supabase';
import { dataURLtoBlob } from '@/lib/utils';
import { v4 as uuidv4 } from 'uuid';
import {
  CheckCircle,
  Clock,
  Shield,
  Camera,
  ArrowLeft,
  User,
  Loader2,
} from 'lucide-react';
import Link from 'next/link';

export default function OrderDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuthStore();
  const { addNotification } = useNotificationStore();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCamera, setShowCamera] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const orderId = params.id as string;

  useEffect(() => {
    if (!user) {
      router.push('/auth');
      return;
    }
    fetchOrder();
  }, [user, orderId]);

  const fetchOrder = async () => {
    if (!user) return;
    try {
      // Fetch from both buyer and seller perspectives
      const [buyerRes, sellerRes] = await Promise.all([
        fetch(`/api/orders?user_id=${user.id}&role=buyer`),
        fetch(`/api/orders?user_id=${user.id}&role=seller`),
      ]);
      const buyerData = await buyerRes.json();
      const sellerData = await sellerRes.json();
      const allOrders = [...(buyerData.orders || []), ...(sellerData.orders || [])];
      const found = allOrders.find((o: Order) => o.id === orderId);
      if (found) setOrder(found);
    } catch {
      console.error('Failed to fetch order');
    } finally {
      setLoading(false);
    }
  };

  const handleVerificationPhoto = async (imageDataUrl: string) => {
    if (!order || !user) return;
    setSubmitting(true);

    try {
      // Upload verification image
      const blob = dataURLtoBlob(imageDataUrl);
      const fileName = `verifications/${order.id}/${uuidv4()}.jpg`;

      const { error: uploadError } = await supabase.storage
        .from('verification-images')
        .upload(fileName, blob, { contentType: 'image/jpeg' });

      if (uploadError) {
        addNotification({ type: 'error', message: 'Failed to upload verification photo' });
        setSubmitting(false);
        return;
      }

      const { data: urlData } = supabase.storage
        .from('verification-images')
        .getPublicUrl(fileName);

      // Complete the order
      const res = await fetch('/api/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          order_id: order.id,
          status: 'completed',
          verification_image_url: urlData.publicUrl,
          user_id: user.id,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setOrder(data.order);
        setShowCamera(false);
        addNotification({
          type: 'success',
          message: 'Order completed! Funds released to seller.',
        });
      } else {
        addNotification({ type: 'error', message: data.error });
      }
    } catch {
      addNotification({ type: 'error', message: 'Verification failed' });
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) return null;

  if (loading) {
    return <LoadingSpinner size="lg" className="py-20" />;
  }

  if (!order) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-gray-900">Order Not Found</h2>
        <Link href="/orders" className="text-ewu-blue hover:underline mt-4 inline-block">Back to Orders</Link>
      </div>
    );
  }

  const isBuyer = user.id === order.buyer_id;
  const canVerify = isBuyer && order.status === 'paid';

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <Link href="/orders" className="flex items-center gap-1 text-gray-500 hover:text-gray-700 mb-6">
        <ArrowLeft className="w-4 h-4" />
        Back to Orders
      </Link>

      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold text-gray-900">Order Details</h1>
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${
              order.status === 'completed' ? 'bg-green-100 text-green-800' :
              order.status === 'cancelled' ? 'bg-red-100 text-red-800' :
              'bg-blue-100 text-blue-800'
            }`}>
              {ORDER_STATUS_LABELS[order.status]}
            </span>
          </div>
        </div>

        {/* Order Info */}
        <div className="p-6 space-y-6">
          {/* Item */}
          {order.listing && (
            <div className="flex items-center gap-4">
              <img
                src={order.listing.primary_image_url}
                alt={order.listing.title}
                className="w-20 h-20 rounded-xl object-cover"
              />
              <div>
                <h3 className="font-medium text-gray-900">{order.listing.title}</h3>
                <p className="text-2xl font-bold text-ewu-blue mt-1">{formatPrice(order.amount)}</p>
              </div>
            </div>
          )}

          {/* Parties */}
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-gray-50 rounded-xl">
              <p className="text-xs text-gray-500 uppercase mb-1">Buyer</p>
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-gray-400" />
                <span className="text-sm font-medium">{order.buyer?.full_name}</span>
              </div>
            </div>
            <div className="p-4 bg-gray-50 rounded-xl">
              <p className="text-xs text-gray-500 uppercase mb-1">Seller</p>
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-gray-400" />
                <span className="text-sm font-medium">{order.seller?.full_name}</span>
              </div>
            </div>
          </div>

          {/* Financial Summary */}
          <div className="p-4 bg-blue-50 rounded-xl space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Item Price</span>
              <span className="font-medium">{formatPrice(order.amount)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Platform Fee (10%)</span>
              <span className="font-medium text-gray-500">-{formatPrice(order.platform_fee)}</span>
            </div>
            <hr className="border-blue-200" />
            <div className="flex justify-between text-sm">
              <span className="font-medium text-gray-700">Seller Receives</span>
              <span className="font-bold text-green-600">{formatPrice(order.seller_earnings)}</span>
            </div>
          </div>

          {/* Order Progress */}
          <div className="space-y-3">
            <h3 className="font-medium text-gray-900">Order Progress</h3>
            <div className="space-y-2">
              <ProgressStep
                completed={true}
                label="Order Created"
                active={order.status === 'pending_payment'}
              />
              <ProgressStep
                completed={['paid', 'meetup_scheduled', 'verification_pending', 'completed'].includes(order.status)}
                label="Payment Received (Held in Escrow)"
                active={order.status === 'paid'}
              />
              <ProgressStep
                completed={['verification_pending', 'completed'].includes(order.status)}
                label="Campus Meetup & Exchange"
                active={order.status === 'meetup_scheduled'}
              />
              <ProgressStep
                completed={order.status === 'completed'}
                label="Verified & Funds Released"
                active={order.status === 'verification_pending'}
              />
            </div>
          </div>

          {/* Verification Action */}
          {canVerify && !showCamera && (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl">
              <div className="flex items-start gap-3">
                <Camera className="w-5 h-5 text-amber-600 mt-0.5" />
                <div>
                  <p className="font-medium text-amber-800">Live Verification Required</p>
                  <p className="text-sm text-amber-700 mt-1">
                    After meeting the seller and inspecting the item, take a live photo of the item
                    in your possession to confirm receipt and release payment.
                  </p>
                  <button
                    onClick={() => setShowCamera(true)}
                    className="mt-3 px-4 py-2 bg-amber-600 text-white rounded-lg text-sm font-medium hover:bg-amber-700"
                  >
                    Take Verification Photo
                  </button>
                </div>
              </div>
            </div>
          )}

          {showCamera && (
            <div>
              <h3 className="font-medium text-gray-900 mb-3">Take Verification Photo</h3>
              <p className="text-sm text-gray-500 mb-4">
                Take a clear photo of the item in your possession as proof of receipt.
              </p>
              {submitting ? (
                <div className="flex items-center justify-center py-10">
                  <Loader2 className="w-8 h-8 animate-spin text-ewu-blue" />
                  <span className="ml-3 text-gray-600">Submitting verification...</span>
                </div>
              ) : (
                <CameraCapture
                  onCapture={handleVerificationPhoto}
                  onCancel={() => setShowCamera(false)}
                  label="Photo of item in your possession"
                />
              )}
            </div>
          )}

          {/* Completed verification */}
          {order.verification_image_url && (
            <div className="p-4 bg-green-50 border border-green-200 rounded-xl">
              <div className="flex items-center gap-2 mb-3">
                <CheckCircle className="w-5 h-5 text-green-600" />
                <p className="font-medium text-green-800">Verified & Completed</p>
              </div>
              <img
                src={order.verification_image_url}
                alt="Verification"
                className="w-full max-h-48 object-cover rounded-lg"
              />
            </div>
          )}

          {/* Escrow Notice */}
          <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-xl text-sm">
            <Shield className="w-5 h-5 text-gray-400 flex-shrink-0" />
            <p className="text-gray-600">
              Funds are held securely in escrow until the buyer confirms receipt of the item
              via live photo verification. The seller receives payment minus 10% platform fee.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function ProgressStep({ completed, label, active }: { completed: boolean; label: string; active?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${
        completed ? 'bg-green-500' : active ? 'bg-ewu-blue animate-pulse' : 'bg-gray-200'
      }`}>
        {completed ? (
          <CheckCircle className="w-4 h-4 text-white" />
        ) : (
          <Clock className="w-3 h-3 text-white" />
        )}
      </div>
      <span className={`text-sm ${completed ? 'text-green-700 font-medium' : active ? 'text-ewu-blue font-medium' : 'text-gray-400'}`}>
        {label}
      </span>
    </div>
  );
}
