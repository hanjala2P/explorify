import React from 'react';
import { CreditCard, Smartphone, Banknote, Wallet } from 'lucide-react';

const paymentMethods = [
  {
    id: 'stripe',
    label: 'Stripe (Card)',
    subtitle: 'Visa, MasterCard, Debit/Credit',
    icon: CreditCard,
    accent: 'text-indigo-500',
  },
  {
    id: 'bkash',
    label: 'bKash',
    subtitle: 'Mobile banking payment',
    icon: Smartphone,
    accent: 'text-pink-500',
  },
  {
    id: 'nagad',
    label: 'Nagad',
    subtitle: 'Instant digital wallet',
    icon: Wallet,
    accent: 'text-orange-500',
  },
  {
    id: 'pay-later',
    label: 'Pay Later (Hand Cash)',
    subtitle: 'Pay at the hotel/hostel location on check-in',
    icon: Banknote,
    accent: 'text-emerald-500',
  },
];

const BillingPayment = ({
  paymentMethod,
  setPaymentMethod,
  paymentPlan,
  setPaymentPlan,
  accountNumber,
  setAccountNumber,
  transactionId,
  setTransactionId,
  totalAmount,
  stayLocation,
}) => {
  const isPayLater = paymentMethod === 'pay-later';

  return (
    <div className="rounded-2xl border border-base-300 bg-base-200/45 p-6">
      <h2 className="text-lg font-semibold">3. Billing & payment method</h2>
      <p className="mt-1 text-xs text-base-content/70">
        Pay online with Stripe, bKash, or Nagad — or select Pay Later to pay in hand cash at the location.
      </p>

      {/* Payment Method Grid */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {paymentMethods.map((method) => {
          const Icon = method.icon;
          const active = paymentMethod === method.id;
          return (
            <button
              key={method.id}
              type="button"
              onClick={() => setPaymentMethod(method.id)}
              className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                active
                  ? 'border-primary bg-primary/10 ring-1 ring-primary/40'
                  : 'border-base-300 bg-base-100 hover:border-primary/40'
              }`}
            >
              <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${method.accent}`} />
              <div>
                <p className="text-sm font-semibold">{method.label}</p>
                <p className="text-[11px] text-base-content/65">{method.subtitle}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Payment Plan (Only for Online Payments) */}
      {!isPayLater && (
        <div className="mt-5 rounded-xl border border-base-300/80 bg-base-100 p-4">
          <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-base-content/70">
            Choose Payment Plan
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setPaymentPlan('full')}
              className={`btn btn-sm justify-between rounded-xl ${
                paymentPlan === 'full' ? 'btn-primary' : 'btn-ghost border border-base-300'
              }`}
            >
              <span>Full Payment (100%)</span>
              <span>${totalAmount}</span>
            </button>
            <button
              type="button"
              onClick={() => setPaymentPlan('half')}
              className={`btn btn-sm justify-between rounded-xl ${
                paymentPlan === 'half' ? 'btn-primary' : 'btn-ghost border border-base-300'
              }`}
            >
              <span>Half Payment (50%)</span>
              <span>${Math.ceil(totalAmount / 2)}</span>
            </button>
          </div>
        </div>
      )}

      {/* Contextual Payment Inputs */}
      {isPayLater ? (
        <div className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-base-content/85">
          <p className="font-semibold text-emerald-600 dark:text-emerald-400">
            Hand Cash / Pay at Location Selected
          </p>
          <p className="mt-1">
            No online payment is required right now. Your room will be reserved and you can pay{' '}
            <span className="font-bold">${totalAmount}</span> in cash upon arrival at{' '}
            <span className="font-semibold">{stayLocation}</span>.
          </p>
        </div>
      ) : paymentMethod === 'stripe' ? (
        <div className="mt-4 space-y-3 rounded-xl border border-base-300/80 bg-base-100 p-4">
          <p className="text-xs font-semibold text-base-content/75">
            Stripe Card Details (Demo Mode)
          </p>
          <input
            type="text"
            value={accountNumber}
            onChange={(e) => setAccountNumber(e.target.value)}
            placeholder="Card Number (e.g. 4242 •••• •••• 4242)"
            className="input input-bordered input-sm w-full bg-base-200/40 text-sm"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              placeholder="MM / YY"
              className="input input-bordered input-sm w-full bg-base-200/40 text-sm"
            />
            <input
              type="text"
              placeholder="CVC"
              className="input input-bordered input-sm w-full bg-base-200/40 text-sm"
            />
          </div>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-base-300/80 bg-base-100 p-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-base-content/75">
              {paymentMethod === 'bkash' ? 'bKash' : 'Nagad'} Number *
            </label>
            <input
              type="tel"
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              placeholder="01XXXXXXXXX"
              className="input input-bordered input-sm w-full bg-base-200/40 text-sm"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-base-content/75">
              Transaction ID (Optional)
            </label>
            <input
              type="text"
              value={transactionId}
              onChange={(e) => setTransactionId(e.target.value)}
              placeholder="e.g. TXN8H9K2L"
              className="input input-bordered input-sm w-full bg-base-200/40 text-sm"
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default BillingPayment;
