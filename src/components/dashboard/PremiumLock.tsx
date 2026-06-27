import React, { useState } from 'react';
import { ShieldAlert, Check, Ticket, Sparkles, Receipt, RefreshCw } from 'lucide-react';
import { useStore } from '@/lib/store';

interface PremiumLockProps {
  featureName: string;
  featureDesc: string;
  onUpgradeSuccess: () => void;
}

export default function PremiumLock({ featureName, featureDesc, onUpgradeSuccess }: PremiumLockProps) {
  const { currentUser, hydrateStore } = useStore();
  const [couponCode, setCouponCode] = useState('');
  const [couponApplied, setCouponApplied] = useState<any>(null);
  const [couponError, setCouponError] = useState('');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [isProcessing, setIsProcessing] = useState(false);
  const [checkoutMessage, setCheckoutMessage] = useState('');

  // Cost Variables
  const basePrice = billingCycle === 'yearly' ? 9990 : 999;
  let discount = 0;

  if (couponApplied) {
    if (couponApplied.percentage > 0) {
      discount = (basePrice * couponApplied.percentage) / 100;
    } else if (couponApplied.flat > 0) {
      discount = Math.min(couponApplied.flat, basePrice);
    }
  }

  const subtotal = basePrice - discount;
  const gst = subtotal * 0.18; // 18% GST
  const total = subtotal + gst;

  const handleApplyCoupon = async () => {
    setCouponError('');
    setCouponApplied(null);
    if (!couponCode.trim()) return;

    try {
      const res = await fetch(`/api/subscription/coupon?code=${couponCode.trim().toUpperCase()}`);
      const data = await res.json();
      if (data.success) {
        setCouponApplied(data.coupon);
      } else {
        setCouponError(data.error || 'Invalid coupon code');
      }
    } catch (err) {
      setCouponError('Failed to validate coupon code.');
    }
  };

  const handleCheckout = async () => {
    setIsProcessing(true);
    setCheckoutMessage('');
    try {
      const res = await fetch('/api/subscription/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planId: 'pro',
          billingCycle,
          couponCode: couponApplied?.code || null
        })
      });
      const data = await res.json();
      if (data.success) {
        setCheckoutMessage('Upgrade successful! Fetching updated session...');
        await hydrateStore();
        setTimeout(() => {
          onUpgradeSuccess();
        }, 1500);
      } else {
        setCheckoutMessage(`Upgrade failed: ${data.error}`);
      }
    } catch (err) {
      setCheckoutMessage('Connection failed. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto my-8 bg-gray-50 border border-gray-200/80 rounded-2xl p-6 md:p-10 shadow-xl flex flex-col md:flex-row gap-8 relative overflow-hidden select-none">
      <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none"></div>
      
      {/* Promotion Details */}
      <div className="flex-1 space-y-5 text-left">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold uppercase tracking-wider rounded-full">
          <ShieldAlert className="w-3.5 h-3.5" /> Premium Feature Locked
        </div>
        
        <div>
          <h2 className="text-2xl font-black text-gray-900 leading-none">Unlock {featureName}</h2>
          <p className="text-gray-500 text-xs mt-1.5 leading-relaxed">{featureDesc}</p>
        </div>

        <div className="border-t border-gray-200/60 my-4"></div>

        <div className="space-y-3">
          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block">Active Trader Pro Benefits</span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-gray-600 font-medium">
            <div className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-600 flex-shrink-0" /> Unlimited Broker Allocations</div>
            <div className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-600 flex-shrink-0" /> Full AI Coach Warnings</div>
            <div className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-600 flex-shrink-0" /> Drag-and-Drop Statement Sync</div>
            <div className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-600 flex-shrink-0" /> Vault File Storage</div>
          </div>
        </div>
      </div>

      {/* Checkout Sidebar Card */}
      <div className="w-full md:w-80 bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-4 text-left">
        <div className="flex justify-between items-center bg-gray-50 p-1.5 rounded-lg border border-gray-200/60">
          <button
            onClick={() => setBillingCycle('monthly')}
            className={`flex-1 py-1 text-center text-[10px] font-bold rounded uppercase tracking-wider transition-all ${
              billingCycle === 'monthly' ? 'bg-white text-gray-900 shadow-sm border border-gray-200' : 'text-gray-400'
            }`}
          >
            Monthly
          </button>
          <button
            onClick={() => setBillingCycle('yearly')}
            className={`flex-1 py-1 text-center text-[10px] font-bold rounded uppercase tracking-wider transition-all ${
              billingCycle === 'yearly' ? 'bg-white text-gray-900 shadow-sm border border-gray-200' : 'text-gray-400'
            }`}
          >
            Yearly (Save 16%)
          </button>
        </div>

        {/* Pricing breakdown */}
        <div className="space-y-2 border-b border-gray-100 pb-3">
          <div className="flex justify-between text-xs text-gray-500">
            <span>Base price</span>
            <span className="font-semibold text-gray-800">₹{basePrice.toFixed(2)}</span>
          </div>

          {couponApplied && (
            <div className="flex justify-between text-xs text-emerald-600">
              <span className="flex items-center gap-1 font-medium">
                <Sparkles className="w-3.5 h-3.5" /> Coupon Applied
              </span>
              <span>-₹{discount.toFixed(2)}</span>
            </div>
          )}

          <div className="flex justify-between text-xs text-gray-500">
            <span>GST (18%)</span>
            <span className="font-semibold text-gray-800">₹{gst.toFixed(2)}</span>
          </div>

          <div className="flex justify-between text-sm font-bold text-gray-900 border-t border-gray-100 pt-2">
            <span className="flex items-center gap-1">
              <Receipt className="w-4 h-4 text-emerald-600" /> Total Cost
            </span>
            <span>₹{total.toFixed(2)}</span>
          </div>
        </div>

        {/* Coupon Code Input */}
        <div className="space-y-1.5">
          <label className="block text-[10px] font-bold text-gray-400 uppercase">Promo Code</label>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="e.g. ZELLA30"
              className="flex-1 bg-gray-50 border border-gray-200 rounded-lg px-2 py-1.5 text-xs font-bold uppercase tracking-wider outline-none focus:border-emerald-600"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
            />
            <button
              onClick={handleApplyCoupon}
              className="px-3 py-1.5 bg-gray-100 border border-gray-200 text-gray-700 hover:bg-gray-200/60 rounded-lg text-xs font-bold cursor-pointer transition-all"
            >
              Apply
            </button>
          </div>
          {couponError && <p className="text-[10px] text-red-500 font-semibold">{couponError}</p>}
          {couponApplied && <p className="text-[10px] text-emerald-600 font-semibold">Success! {couponApplied.percentage}% discount applied.</p>}
        </div>

        {checkoutMessage && (
          <div className="p-2 bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] rounded-lg font-semibold leading-relaxed">
            {checkoutMessage}
          </div>
        )}

        <button
          onClick={handleCheckout}
          disabled={isProcessing}
          className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black shadow-md shadow-emerald-500/10 cursor-pointer flex items-center justify-center gap-2"
        >
          {isProcessing ? (
            <>
              <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Upgrading Workspace...
            </>
          ) : (
            'Unlock Active Trader Pro'
          )}
        </button>
      </div>
    </div>
  );
}
