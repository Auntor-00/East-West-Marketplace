'use client';

import Link from 'next/link';
import { useAuthStore } from '@/store/auth';
import {
  ShieldCheck,
  Camera,
  MessageCircle,
  Wallet,
  ArrowRight,
  GraduationCap,
  Handshake,
  TrendingDown,
} from 'lucide-react';

export default function Home() {
  const { user } = useAuthStore();

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-ewu-blue via-blue-700 to-blue-900 text-white overflow-hidden">
        <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-10" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 md:py-32 relative">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur px-4 py-2 rounded-full text-sm mb-6">
              <GraduationCap className="w-4 h-4" />
              Exclusively for EWU Students
            </div>
            <h1 className="text-4xl md:text-6xl font-bold leading-tight">
              Buy & Sell on Campus,{' '}
              <span className="text-ewu-gold">Safely.</span>
            </h1>
            <p className="mt-6 text-lg md:text-xl text-blue-100 leading-relaxed">
              East West Marketplace is a secure, closed-ecosystem platform for East West University
              students to trade secondhand items with escrow protection and live verification.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              {user ? (
                <>
                  <Link
                    href="/marketplace"
                    className="inline-flex items-center gap-2 px-6 py-3 bg-white text-ewu-blue font-semibold rounded-xl hover:bg-blue-50 transition-colors"
                  >
                    Browse Marketplace
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    href="/listing/new"
                    className="inline-flex items-center gap-2 px-6 py-3 bg-ewu-gold text-black font-semibold rounded-xl hover:bg-yellow-400 transition-colors"
                  >
                    Sell an Item
                  </Link>
                </>
              ) : (
                <Link
                  href="/auth"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-white text-ewu-blue font-semibold rounded-xl hover:bg-blue-50 transition-colors"
                >
                  Get Started with EWU Email
                  <ArrowRight className="w-4 h-4" />
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900">
              Built for Trust & Safety
            </h2>
            <p className="mt-4 text-lg text-gray-600 max-w-2xl mx-auto">
              Every feature is designed to prevent fraud and protect both buyers and sellers
              in our campus community.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            <FeatureCard
              icon={<ShieldCheck className="w-8 h-8" />}
              title="Campus Exclusivity"
              description="Only @std.ewubd.edu emails can sign up. OTP verification ensures every user is a real EWU student."
            />
            <FeatureCard
              icon={<Camera className="w-8 h-8" />}
              title="Live Photo Verification"
              description="Primary product photos must be captured live — no misleading stock photos or heavy edits allowed."
            />
            <FeatureCard
              icon={<TrendingDown className="w-8 h-8" />}
              title="Smart Auto-Discounting"
              description="Items unsold after 24 hours automatically get discounted to attract buyers faster."
            />
            <FeatureCard
              icon={<MessageCircle className="w-8 h-8" />}
              title="In-App Negotiation"
              description="Chat directly with sellers to ask questions, negotiate prices, and coordinate meetups."
            />
            <FeatureCard
              icon={<Wallet className="w-8 h-8" />}
              title="Escrow Protection"
              description="Payments are held securely until the buyer confirms receipt with a live verification photo."
            />
            <FeatureCard
              icon={<Handshake className="w-8 h-8" />}
              title="Campus Meetup Trade"
              description="All trades happen in person on campus. Verify items before completing the transaction."
            />
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-16">
            How It Works
          </h2>
          <div className="grid md:grid-cols-4 gap-8">
            <StepCard step={1} title="List Your Item" description="Take a live photo, set your price, and publish your listing." />
            <StepCard step={2} title="Negotiate & Pay" description="Buyers chat with you and pay via bKash. Money is held in escrow." />
            <StepCard step={3} title="Meet on Campus" description="Meet the buyer on campus for the physical exchange." />
            <StepCard step={4} title="Verify & Get Paid" description="Buyer takes a live verification photo. Funds released to your wallet." />
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-ewu-dark text-gray-400 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-sm">
            East West Marketplace &copy; {new Date().getFullYear()} — A capstone project for East West University
          </p>
          <p className="text-xs mt-2 text-gray-500">
            Built with Next.js, Supabase & bKash API
          </p>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="p-6 rounded-xl border border-gray-200 hover:border-blue-200 hover:shadow-md transition-all">
      <div className="text-ewu-blue mb-4">{icon}</div>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
      <p className="text-gray-600 text-sm leading-relaxed">{description}</p>
    </div>
  );
}

function StepCard({ step, title, description }: { step: number; title: string; description: string }) {
  return (
    <div className="text-center">
      <div className="w-12 h-12 bg-ewu-blue text-white rounded-full flex items-center justify-center font-bold text-lg mx-auto mb-4">
        {step}
      </div>
      <h3 className="font-semibold text-gray-900 mb-2">{title}</h3>
      <p className="text-gray-600 text-sm">{description}</p>
    </div>
  );
}
