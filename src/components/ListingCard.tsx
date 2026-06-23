'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Listing } from '@/types';
import { formatPrice, formatRelativeTime } from '@/lib/utils';
import { Tag, Clock } from 'lucide-react';

interface ListingCardProps {
  listing: Listing;
}

export default function ListingCard({ listing }: ListingCardProps) {
  const hasDiscount = listing.discount_applied && listing.price < listing.original_price;

  return (
    <Link href={`/listing/${listing.id}`} className="group">
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-lg hover:border-blue-200 transition-all duration-200">
        <div className="relative aspect-square overflow-hidden">
          <img
            src={listing.primary_image_url}
            alt={listing.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
          {hasDiscount && (
            <div className="absolute top-2 left-2 bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full flex items-center gap-1">
              <Tag className="w-3 h-3" />
              {listing.discount_percentage}% OFF
            </div>
          )}
          {listing.status === 'reserved' && (
            <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
              <span className="bg-yellow-400 text-black font-bold px-3 py-1 rounded-full text-sm">
                Reserved
              </span>
            </div>
          )}
        </div>
        <div className="p-4">
          <h3 className="font-medium text-gray-900 truncate group-hover:text-ewu-blue">
            {listing.title}
          </h3>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-lg font-bold text-ewu-blue">
              {formatPrice(listing.price)}
            </span>
            {hasDiscount && (
              <span className="text-sm text-gray-400 line-through">
                {formatPrice(listing.original_price)}
              </span>
            )}
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-gray-500">
            <span className="capitalize bg-gray-100 px-2 py-0.5 rounded">
              {listing.condition.replace('_', ' ')}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {formatRelativeTime(listing.created_at)}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
