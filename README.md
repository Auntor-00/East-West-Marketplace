# East West Marketplace

A highly secure, closed-ecosystem secondhand marketplace designed exclusively for East West University (Bangladesh) students. Built as a capstone System Analysis and Design project.

## Features

### Core Business Logic

- **Campus Exclusivity**: Only `@std.ewubd.edu` email addresses can register. OTP-based authentication via Nodemailer + Gmail ensures every user is a verified EWU student.

- **Anti-Scam Listing Engine (Live Photo Rule)**: The primary product photo must be captured live using the device's camera in real-time. Gallery uploads are not allowed for the primary image. Up to 2 additional supplemental images can be uploaded from the gallery.

- **Smart Auto-Discounting**: Sellers can opt-in to automatic price reduction. If an item doesn't sell within 24 hours, a 15% discount is automatically applied via a Vercel Cron job.

- **Integrated Negotiation (Real-time Messaging)**: Buyers and sellers communicate via in-app messaging with real-time polling. Conversations are tied to specific listings.

- **Escrow Payment & Commission Model**: 
  - Buyer pays the listed price (no extra fees)
  - Platform takes a strict 10% commission from the seller
  - Payments via bKash API (sandbox mode)
  - Money held in escrow until buyer verifies receipt

- **Physical Trade & Live Verification Flow**:
  1. Buyer pays online → money held in escrow
  2. Buyer and seller meet on campus
  3. Buyer inspects item and takes a **live verification photo** as proof of receipt
  4. Funds released to seller's internal wallet (minus 10% fee)

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS |
| Database | Supabase (PostgreSQL) |
| Auth | Custom OTP via Nodemailer + Gmail |
| Payment | bKash API (Sandbox) |
| State | Zustand |
| Icons | Lucide React |
| Hosting | Vercel |

## Getting Started

### Prerequisites

- Node.js 18+
- Supabase project
- Gmail account with App Password
- bKash Sandbox credentials

### Setup

1. Clone the repository:
```bash
git clone https://github.com/Auntor-00/East-West-Marketplace.git
cd East-West-Marketplace
```

2. Install dependencies:
```bash
npm install
```

3. Copy environment variables:
```bash
cp .env.example .env.local
```

4. Set up the database:
   - Go to your Supabase project dashboard
   - Run the SQL from `supabase-schema.sql` in the SQL Editor
   - Create storage buckets: `listing-images`, `verification-images`, `avatars`
   - Set buckets to public for read access

5. Configure environment variables in `.env.local`

6. Start the development server:
```bash
npm run dev
```

## Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── auth/          # OTP send & verify endpoints
│   │   ├── listings/      # CRUD for marketplace listings
│   │   ├── messages/      # Conversation & messaging API
│   │   ├── orders/        # Order lifecycle & bKash integration
│   │   ├── wallet/        # Wallet balance & transactions
│   │   └── auto-discount/ # Cron-triggered discount engine
│   ├── auth/              # Login/signup page
│   ├── marketplace/       # Browse & search listings
│   ├── listing/           # Create & view listings
│   ├── messages/          # Conversations & chat
│   ├── orders/            # Order tracking & verification
│   ├── wallet/            # Wallet & earnings
│   └── dashboard/         # User profile & management
├── components/            # Reusable UI components
├── lib/                   # Utilities, Supabase client, bKash API
├── store/                 # Zustand state management
└── types/                 # TypeScript type definitions
```

## Security Measures

- Domain-locked authentication (only @std.ewubd.edu)
- OTP verification with 5-minute expiry
- Live camera capture for listing photos (prevents fake listings)
- Live verification photo for order completion (prevents fraud)
- Escrow payment model (protects both parties)
- Row Level Security (RLS) on all Supabase tables

## Deployment

The app is configured for deployment on Vercel:

```bash
vercel deploy --prod
```

Set all environment variables in the Vercel dashboard. The auto-discount cron job runs hourly via `vercel.json`.

## License

This project is part of an academic capstone project for East West University.
