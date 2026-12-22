import React from 'react';
import { X, ShieldCheck, Building2, CreditCard, Smartphone, Wallet } from 'lucide-react';

const methodMeta = {
  STRIPE: {
    label: 'Stripe Hosted Checkout',
    badge: 'Redirect to Stripe',
    icon: CreditCard,
    note: 'Confirm করলে Stripe-এর নিরাপদ পেমেন্ট পেজে নিয়ে যাবে। পেমেন্ট শেষ হলে Transaction ID ও QR কোডসহ ইনভয়েস পাবেন।',
  },
  MOBILE_BANKING: {
    label: 'Mobile Banking (SSLCommerz)',
    badge: 'bKash / Nagad / Rocket',
    icon: Smartphone,
    note: 'Confirm করলে Mobile Banking পেমেন্ট গেটওয়েতে নিয়ে যাবে। সফল হলে ইনভয়েস ও QR কোড আপডেট হবে।',
  },
  CASH: {
    label: 'Hand Cash (Pay at Property)',
    badge: 'Pay at Check-in',
    icon: Wallet,
    note: 'Confirm করলে বুকিং ও ইনভয়েস তৈরি হবে (Payment Status: PENDING)। চেক-ইনের সময় ক্যাশ পরিশোধ করতে পারবেন।',
  },
};

export default function PaymentConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  isSubmitting = false,
  room,
  checkIn,
  checkOut,
  nights,
  adults,
  childrenCount,
  pets,
  totalAmount,
  payableNow,
  paymentOption,
  paymentMethod,
}) {
  if (!isOpen) return null;

  const meta = methodMeta[paymentMethod] || methodMeta.CASH;
  const Icon = meta.icon;
  const safeNights = Number(nights || 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-md rounded-2xl border border-base-300 bg-base-100 p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold">Confirm Booking & Payment</h3>
              <p className="text-xs text-base-content/70">{meta.badge}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="btn btn-ghost btn-sm btn-circle"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-3 rounded-xl border border-base-300 bg-base-200/50 p-4 text-sm">
          <div className="flex items-start justify-between gap-2">
            <span className="text-base-content/70">Room</span>
            <span className="text-right font-semibold">
              {room?.title || `Room ${room?.roomNumber || ''}`}
            </span>
          </div>

          {room?.location && (
            <div className="flex items-start justify-between gap-2">
              <span className="flex items-center gap-1 text-base-content/70">
                <Building2 className="h-3.5 w-3.5" />
                Location
              </span>
              <span className="text-right text-xs font-medium">{room.location}</span>
            </div>
          )}

          <div className="flex justify-between gap-2">
            <span className="text-base-content/70">Dates</span>
            <span className="font-medium">
              {checkIn || '-'} → {checkOut || '-'} ({safeNights}{' '}
              {safeNights === 1 ? 'night' : 'nights'})
            </span>
          </div>

          <div className="flex justify-between gap-2">
            <span className="text-base-content/70">Guests</span>
            <span className="font-medium">
              {adults} Adult{adults > 1 ? 's' : ''}
              {childrenCount > 0 ? `, ${childrenCount} Child` : ''}
              {pets > 0 ? `, ${pets} Pet` : ''}
            </span>
          </div>

          <div className="flex justify-between gap-2">
            <span className="text-base-content/70">Method</span>
            <span className="font-semibold">{meta.label}</span>
          </div>

          <div className="divider my-1" />

          <div className="flex justify-between gap-2">
            <span className="text-base-content/70">Total Stay Amount</span>
            <span className="font-semibold">${Number(totalAmount || 0).toFixed(2)}</span>
          </div>

          <div className="flex items-center justify-between gap-2 text-base">
            <span className="font-bold">
              {paymentMethod === 'CASH' ? 'Due at Check-in' : 'Payable Now'}
            </span>
            <span className="font-bold text-primary">
              ${Number(paymentMethod === 'CASH' ? totalAmount : payableNow).toFixed(2)}
            </span>
          </div>

          {paymentMethod !== 'CASH' && paymentOption === 'ADVANCE_50' && (
            <p className="text-[11px] text-base-content/65">
              50% advance selected. Remaining balance will be due later.
            </p>
          )}
        </div>

        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-sky-400/35 bg-sky-950/70 p-3 text-xs leading-relaxed text-sky-100">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" />
          <span>{meta.note}</span>
        </div>

        <div className="mt-6 flex gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="btn btn-outline flex-1"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isSubmitting}
            className="btn btn-primary flex-1 font-semibold"
          >
            {isSubmitting
              ? 'Processing...'
              : paymentMethod === 'CASH'
                ? 'Confirm & View Invoice'
                : 'Confirm & Continue'}
          </button>
        </div>
      </div>
    </div>
  );
}
