import React from 'react';
import { CreditCard, Smartphone, Wallet } from 'lucide-react';

const PAYMENT_METHODS = [
  {
    id: 'STRIPE',
    title: 'Stripe',
    subtitle: 'Hosted Checkout (Card / Apple Pay / Google Pay)',
    icon: CreditCard,
  },
  {
    id: 'MOBILE_BANKING',
    title: 'Mobile Banking',
    subtitle: 'bKash, Nagad, Rocket via SSLCommerz',
    icon: Smartphone,
  },
  {
    id: 'CASH',
    title: 'Hand Cash',
    subtitle: 'Pay at property during check-in',
    icon: Wallet,
  },
];

export default function BillingPayment({
  paymentOption,
  onPaymentOptionChange,
  paymentMethod,
  onPaymentMethodChange,
  payableNow,
}) {
  const isCash = paymentMethod === 'CASH';

  return (
    <div className="space-y-5 rounded-2xl border border-base-300 bg-base-100 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold">Payment Method</h2>
          <p className="text-xs text-base-content/70">
            Select how you want to complete your reservation
          </p>
        </div>
        <span className="badge badge-primary badge-outline font-semibold">
          {isCash ? 'Pay at Check-in' : `Payable: $${Number(payableNow || 0).toFixed(2)}`}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {PAYMENT_METHODS.map((method) => {
          const Icon = method.icon;
          const active = paymentMethod === method.id;

          return (
            <button
              key={method.id}
              type="button"
              onClick={() => {
                onPaymentMethodChange(method.id);
                if (method.id === 'CASH') {
                  onPaymentOptionChange('PAY_LATER');
                } else if (paymentOption === 'PAY_LATER') {
                  onPaymentOptionChange('FULL');
                }
              }}
              className={`flex flex-col items-start gap-2 rounded-xl border p-4 text-left transition ${
                active
                  ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                  : 'border-base-300 bg-base-100 hover:border-base-content/30'
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <Icon className={`h-5 w-5 ${active ? 'text-primary' : 'text-base-content/70'}`} />
                <span
                  className={`h-3.5 w-3.5 rounded-full border ${
                    active ? 'border-4 border-primary' : 'border-base-content/30'
                  }`}
                />
              </div>
              <div>
                <p className="text-sm font-bold">{method.title}</p>
                <p className="mt-0.5 text-[11px] leading-snug text-base-content/65">
                  {method.subtitle}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {!isCash && (
        <div className="space-y-2 pt-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-base-content/70">
            Payment Option
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <label
              className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-3 text-sm ${
                paymentOption === 'FULL'
                  ? 'border-primary bg-primary/5 font-semibold'
                  : 'border-base-300'
              }`}
            >
              <input
                type="radio"
                name="paymentOption"
                className="radio radio-primary radio-sm"
                checked={paymentOption === 'FULL'}
                onChange={() => onPaymentOptionChange('FULL')}
              />
              <span>Full Payment (100%)</span>
            </label>

            <label
              className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-3 text-sm ${
                paymentOption === 'ADVANCE_50'
                  ? 'border-primary bg-primary/5 font-semibold'
                  : 'border-base-300'
              }`}
            >
              <input
                type="radio"
                name="paymentOption"
                className="radio radio-primary radio-sm"
                checked={paymentOption === 'ADVANCE_50'}
                onChange={() => onPaymentOptionChange('ADVANCE_50')}
              />
              <span>Advance Payment (50%)</span>
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
