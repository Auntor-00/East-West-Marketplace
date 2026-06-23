'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth';
import { Wallet, WalletTransaction } from '@/types';
import LoadingSpinner from '@/components/LoadingSpinner';
import { formatPrice, formatRelativeTime } from '@/lib/utils';
import { Wallet as WalletIcon, TrendingUp, TrendingDown, ArrowUpRight, ArrowDownLeft } from 'lucide-react';

export default function WalletPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      router.push('/auth');
      return;
    }
    fetchWallet();
  }, [user]);

  const fetchWallet = async () => {
    if (!user) return;
    try {
      const res = await fetch(`/api/wallet?user_id=${user.id}`);
      const data = await res.json();
      if (res.ok) {
        setWallet(data.wallet);
        setTransactions(data.transactions || []);
      }
    } catch (error) {
      console.error('Failed to fetch wallet:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!user) return null;

  if (loading) {
    return <LoadingSpinner size="lg" className="py-20" />;
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">My Wallet</h1>

      {/* Balance Card */}
      <div className="bg-gradient-to-br from-ewu-blue to-blue-700 rounded-2xl p-6 text-white mb-8">
        <div className="flex items-center gap-3 mb-4">
          <WalletIcon className="w-6 h-6 text-blue-200" />
          <span className="text-blue-200 text-sm font-medium">Available Balance</span>
        </div>
        <p className="text-4xl font-bold">{wallet ? formatPrice(wallet.balance) : '৳0'}</p>
        <div className="grid grid-cols-2 gap-4 mt-6">
          <div className="bg-white/10 backdrop-blur rounded-xl p-3">
            <div className="flex items-center gap-2 mb-1">
              <TrendingUp className="w-4 h-4 text-green-300" />
              <span className="text-xs text-blue-200">Total Earned</span>
            </div>
            <p className="font-semibold">{wallet ? formatPrice(wallet.total_earned) : '৳0'}</p>
          </div>
          <div className="bg-white/10 backdrop-blur rounded-xl p-3">
            <div className="flex items-center gap-2 mb-1">
              <TrendingDown className="w-4 h-4 text-orange-300" />
              <span className="text-xs text-blue-200">Total Withdrawn</span>
            </div>
            <p className="font-semibold">{wallet ? formatPrice(wallet.total_withdrawn) : '৳0'}</p>
          </div>
        </div>
      </div>

      {/* Transactions */}
      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Transaction History</h2>
        {transactions.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
            <WalletIcon className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">No transactions yet</p>
            <p className="text-sm text-gray-400 mt-1">Sell items to earn money!</p>
          </div>
        ) : (
          <div className="space-y-2">
            {transactions.map((tx) => (
              <div key={tx.id} className="flex items-center gap-4 p-4 bg-white border border-gray-200 rounded-xl">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                  tx.type === 'credit' ? 'bg-green-100' : 'bg-red-100'
                }`}>
                  {tx.type === 'credit' ? (
                    <ArrowDownLeft className="w-5 h-5 text-green-600" />
                  ) : (
                    <ArrowUpRight className="w-5 h-5 text-red-600" />
                  )}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">{tx.description}</p>
                  <p className="text-xs text-gray-400">{formatRelativeTime(tx.created_at)}</p>
                </div>
                <span className={`font-semibold ${tx.type === 'credit' ? 'text-green-600' : 'text-red-600'}`}>
                  {tx.type === 'credit' ? '+' : '-'}{formatPrice(tx.amount)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
