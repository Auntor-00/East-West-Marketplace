export interface User {
  id: string;
  email: string;
  student_id: string;
  full_name: string;
  phone?: string;
  avatar_url?: string;
  created_at: string;
  is_verified: boolean;
}

export interface Listing {
  id: string;
  seller_id: string;
  title: string;
  description: string;
  price: number;
  original_price: number;
  category: ListingCategory;
  condition: ItemCondition;
  primary_image_url: string;
  supplemental_images: string[];
  auto_discount_enabled: boolean;
  discount_applied: boolean;
  discount_percentage: number;
  status: ListingStatus;
  created_at: string;
  updated_at: string;
  seller?: User;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  created_at: string;
  is_read: boolean;
  sender?: User;
}

export interface Conversation {
  id: string;
  listing_id: string;
  buyer_id: string;
  seller_id: string;
  created_at: string;
  last_message_at: string;
  listing?: Listing;
  buyer?: User;
  seller?: User;
  last_message?: Message;
}

export interface Order {
  id: string;
  listing_id: string;
  buyer_id: string;
  seller_id: string;
  amount: number;
  platform_fee: number;
  seller_earnings: number;
  bkash_transaction_id?: string;
  status: OrderStatus;
  verification_image_url?: string;
  created_at: string;
  updated_at: string;
  completed_at?: string;
  listing?: Listing;
  buyer?: User;
  seller?: User;
}

export interface Wallet {
  id: string;
  user_id: string;
  balance: number;
  total_earned: number;
  total_withdrawn: number;
  updated_at: string;
}

export interface WalletTransaction {
  id: string;
  wallet_id: string;
  amount: number;
  type: 'credit' | 'debit';
  description: string;
  order_id?: string;
  created_at: string;
}

export type ListingCategory =
  | 'textbooks'
  | 'electronics'
  | 'clothing'
  | 'furniture'
  | 'stationery'
  | 'sports'
  | 'other';

export type ItemCondition =
  | 'like_new'
  | 'good'
  | 'fair'
  | 'worn';

export type ListingStatus =
  | 'active'
  | 'sold'
  | 'reserved'
  | 'expired';

export type OrderStatus =
  | 'pending_payment'
  | 'paid'
  | 'meetup_scheduled'
  | 'verification_pending'
  | 'completed'
  | 'cancelled'
  | 'disputed';

export interface OTPSession {
  email: string;
  otp: string;
  expires_at: number;
}
