'use client';

import Link from 'next/link';
import { useAuthStore } from '@/store/auth';
import { useState } from 'react';
import {
  Menu,
  X,
  ShoppingBag,
  MessageCircle,
  Package,
  Wallet,
  PlusCircle,
  LogOut,
  User,
} from 'lucide-react';

export default function Navbar() {
  const { user, logout } = useAuthStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    window.location.href = '/';
  };

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link href="/" className="flex items-center gap-2">
              <ShoppingBag className="w-8 h-8 text-ewu-blue" />
              <span className="font-bold text-xl text-ewu-dark hidden sm:block">
                EWU Marketplace
              </span>
            </Link>
          </div>

          {user ? (
            <>
              {/* Desktop Navigation */}
              <div className="hidden md:flex items-center gap-1">
                <Link
                  href="/marketplace"
                  className="px-3 py-2 rounded-lg text-gray-600 hover:text-ewu-blue hover:bg-blue-50 transition-colors text-sm font-medium"
                >
                  Browse
                </Link>
                <Link
                  href="/listing/new"
                  className="px-3 py-2 rounded-lg text-gray-600 hover:text-ewu-blue hover:bg-blue-50 transition-colors text-sm font-medium flex items-center gap-1"
                >
                  <PlusCircle className="w-4 h-4" />
                  Sell
                </Link>
                <Link
                  href="/messages"
                  className="px-3 py-2 rounded-lg text-gray-600 hover:text-ewu-blue hover:bg-blue-50 transition-colors text-sm font-medium flex items-center gap-1"
                >
                  <MessageCircle className="w-4 h-4" />
                  Messages
                </Link>
                <Link
                  href="/orders"
                  className="px-3 py-2 rounded-lg text-gray-600 hover:text-ewu-blue hover:bg-blue-50 transition-colors text-sm font-medium flex items-center gap-1"
                >
                  <Package className="w-4 h-4" />
                  Orders
                </Link>
                <Link
                  href="/wallet"
                  className="px-3 py-2 rounded-lg text-gray-600 hover:text-ewu-blue hover:bg-blue-50 transition-colors text-sm font-medium flex items-center gap-1"
                >
                  <Wallet className="w-4 h-4" />
                  Wallet
                </Link>
                <div className="ml-3 flex items-center gap-2">
                  <Link
                    href="/dashboard"
                    className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 text-ewu-blue text-sm font-medium"
                  >
                    <User className="w-4 h-4" />
                    {user.full_name?.split(' ')[0] || 'Account'}
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="p-2 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                    title="Logout"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Mobile Menu Button */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="md:hidden p-2 rounded-lg text-gray-600"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </>
          ) : (
            <div className="flex items-center">
              <Link
                href="/auth"
                className="px-4 py-2 bg-ewu-blue text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
              >
                Sign In
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && user && (
        <div className="md:hidden border-t border-gray-200 bg-white">
          <div className="px-4 py-3 space-y-1">
            <Link href="/marketplace" className="block px-3 py-2 rounded-lg text-gray-700 hover:bg-gray-100" onClick={() => setMobileMenuOpen(false)}>
              Browse Marketplace
            </Link>
            <Link href="/listing/new" className="block px-3 py-2 rounded-lg text-gray-700 hover:bg-gray-100" onClick={() => setMobileMenuOpen(false)}>
              Sell an Item
            </Link>
            <Link href="/messages" className="block px-3 py-2 rounded-lg text-gray-700 hover:bg-gray-100" onClick={() => setMobileMenuOpen(false)}>
              Messages
            </Link>
            <Link href="/orders" className="block px-3 py-2 rounded-lg text-gray-700 hover:bg-gray-100" onClick={() => setMobileMenuOpen(false)}>
              My Orders
            </Link>
            <Link href="/wallet" className="block px-3 py-2 rounded-lg text-gray-700 hover:bg-gray-100" onClick={() => setMobileMenuOpen(false)}>
              Wallet
            </Link>
            <Link href="/dashboard" className="block px-3 py-2 rounded-lg text-gray-700 hover:bg-gray-100" onClick={() => setMobileMenuOpen(false)}>
              Dashboard
            </Link>
            <button
              onClick={handleLogout}
              className="w-full text-left px-3 py-2 rounded-lg text-red-600 hover:bg-red-50"
            >
              Logout
            </button>
          </div>
        </div>
      )}
    </nav>
  );
}
