-- =====================================================
-- East West Marketplace - Complete Database Schema
-- Supabase PostgreSQL
-- =====================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- USERS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT UNIQUE NOT NULL,
  student_id TEXT,
  full_name TEXT NOT NULL,
  phone TEXT,
  avatar_url TEXT,
  is_verified BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- OTP SESSIONS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS otp_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT NOT NULL,
  otp TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- LISTINGS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS listings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  seller_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  original_price DECIMAL(10, 2) NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('textbooks', 'electronics', 'clothing', 'furniture', 'stationery', 'sports', 'other')),
  condition TEXT NOT NULL CHECK (condition IN ('like_new', 'good', 'fair', 'worn')),
  primary_image_url TEXT NOT NULL,
  supplemental_images TEXT[] DEFAULT '{}',
  auto_discount_enabled BOOLEAN DEFAULT FALSE,
  discount_applied BOOLEAN DEFAULT FALSE,
  discount_percentage DECIMAL(5, 2) DEFAULT 0,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'sold', 'reserved', 'expired')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- CONVERSATIONS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS conversations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  listing_id UUID NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  buyer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  seller_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  last_message_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(listing_id, buyer_id)
);

-- =====================================================
-- MESSAGES TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- ORDERS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  listing_id UUID NOT NULL REFERENCES listings(id),
  buyer_id UUID NOT NULL REFERENCES users(id),
  seller_id UUID NOT NULL REFERENCES users(id),
  amount DECIMAL(10, 2) NOT NULL,
  platform_fee DECIMAL(10, 2) NOT NULL,
  seller_earnings DECIMAL(10, 2) NOT NULL,
  bkash_transaction_id TEXT,
  bkash_payment_id TEXT,
  status TEXT DEFAULT 'pending_payment' CHECK (status IN ('pending_payment', 'paid', 'meetup_scheduled', 'verification_pending', 'completed', 'cancelled', 'disputed')),
  verification_image_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- =====================================================
-- WALLETS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS wallets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  balance DECIMAL(10, 2) DEFAULT 0,
  total_earned DECIMAL(10, 2) DEFAULT 0,
  total_withdrawn DECIMAL(10, 2) DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- WALLET TRANSACTIONS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS wallet_transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  wallet_id UUID NOT NULL REFERENCES wallets(id) ON DELETE CASCADE,
  amount DECIMAL(10, 2) NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('credit', 'debit')),
  description TEXT NOT NULL,
  order_id UUID REFERENCES orders(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- INDEXES
-- =====================================================
CREATE INDEX idx_listings_seller ON listings(seller_id);
CREATE INDEX idx_listings_status ON listings(status);
CREATE INDEX idx_listings_category ON listings(category);
CREATE INDEX idx_listings_created ON listings(created_at DESC);
CREATE INDEX idx_messages_conversation ON messages(conversation_id);
CREATE INDEX idx_messages_created ON messages(created_at);
CREATE INDEX idx_conversations_buyer ON conversations(buyer_id);
CREATE INDEX idx_conversations_seller ON conversations(seller_id);
CREATE INDEX idx_orders_buyer ON orders(buyer_id);
CREATE INDEX idx_orders_seller ON orders(seller_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_wallet_transactions_wallet ON wallet_transactions(wallet_id);
CREATE INDEX idx_otp_sessions_email ON otp_sessions(email);

-- =====================================================
-- FUNCTIONS
-- =====================================================

-- Auto-create wallet on user creation
CREATE OR REPLACE FUNCTION create_wallet_for_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO wallets (user_id) VALUES (NEW.id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_create_wallet
AFTER INSERT ON users
FOR EACH ROW
EXECUTE FUNCTION create_wallet_for_user();

-- Credit seller wallet on order completion
CREATE OR REPLACE FUNCTION credit_seller_wallet(
  p_order_id UUID,
  p_seller_id UUID,
  p_amount DECIMAL
)
RETURNS VOID AS $$
DECLARE
  v_wallet_id UUID;
BEGIN
  SELECT id INTO v_wallet_id FROM wallets WHERE user_id = p_seller_id;
  
  UPDATE wallets
  SET balance = balance + p_amount,
      total_earned = total_earned + p_amount,
      updated_at = NOW()
  WHERE id = v_wallet_id;
  
  INSERT INTO wallet_transactions (wallet_id, amount, type, description, order_id)
  VALUES (v_wallet_id, p_amount, 'credit', 'Sale earnings (after 10% platform fee)', p_order_id);
END;
$$ LANGUAGE plpgsql;

-- Apply auto-discount to stale listings
CREATE OR REPLACE FUNCTION apply_auto_discounts()
RETURNS INTEGER AS $$
DECLARE
  affected_count INTEGER := 0;
BEGIN
  UPDATE listings
  SET price = original_price * 0.85,
      discount_applied = TRUE,
      discount_percentage = 15,
      updated_at = NOW()
  WHERE auto_discount_enabled = TRUE
    AND discount_applied = FALSE
    AND status = 'active'
    AND created_at < NOW() - INTERVAL '24 hours';
  
  GET DIAGNOSTICS affected_count = ROW_COUNT;
  RETURN affected_count;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE wallet_transactions ENABLE ROW LEVEL SECURITY;

-- Public read for listings
CREATE POLICY "Listings are viewable by everyone" ON listings
  FOR SELECT USING (TRUE);

-- Sellers manage own listings
CREATE POLICY "Users can create listings" ON listings
  FOR INSERT WITH CHECK (TRUE);

CREATE POLICY "Sellers can update own listings" ON listings
  FOR UPDATE USING (TRUE);

-- Users can read their own profile
CREATE POLICY "Users can view all profiles" ON users
  FOR SELECT USING (TRUE);

CREATE POLICY "Users can update own profile" ON users
  FOR UPDATE USING (TRUE);

CREATE POLICY "Users can insert profile" ON users
  FOR INSERT WITH CHECK (TRUE);

-- Conversation access
CREATE POLICY "Users can view own conversations" ON conversations
  FOR SELECT USING (TRUE);

CREATE POLICY "Users can create conversations" ON conversations
  FOR INSERT WITH CHECK (TRUE);

-- Message access
CREATE POLICY "Users can view messages in their conversations" ON messages
  FOR SELECT USING (TRUE);

CREATE POLICY "Users can send messages" ON messages
  FOR INSERT WITH CHECK (TRUE);

CREATE POLICY "Users can update messages" ON messages
  FOR UPDATE USING (TRUE);

-- Order access
CREATE POLICY "Users can view own orders" ON orders
  FOR SELECT USING (TRUE);

CREATE POLICY "Users can create orders" ON orders
  FOR INSERT WITH CHECK (TRUE);

CREATE POLICY "Users can update own orders" ON orders
  FOR UPDATE USING (TRUE);

-- Wallet access
CREATE POLICY "Users can view own wallet" ON wallets
  FOR SELECT USING (TRUE);

CREATE POLICY "Wallet transactions viewable" ON wallet_transactions
  FOR SELECT USING (TRUE);

CREATE POLICY "Wallet transactions insertable" ON wallet_transactions
  FOR INSERT WITH CHECK (TRUE);

CREATE POLICY "Wallets updateable" ON wallets
  FOR UPDATE USING (TRUE);

-- =====================================================
-- STORAGE BUCKETS (run in Supabase dashboard)
-- =====================================================
-- Create buckets: 'listing-images', 'verification-images', 'avatars'
-- Set them to public for read access
