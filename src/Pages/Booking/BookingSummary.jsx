import React from 'react';
import { MapPin, ShieldCheck, CheckCircle2 } from 'lucide-react';

const BookingSummary = ({
  stay,
  guestsSummary,
  nights,
  subtotal,
  petFee,
  petsCount,
  petFeePerNight,
  serviceFee,
  totalAmount,
  paymentMethod,
  paidAmount,
  dueAmount,
  isPayLater,
  isPending,
}) => {
  return (
    <div className="sticky top-24 rounded-2xl border border-base-300 bg-base-200/60 p-6 shadow-sm">
      <div className="flex gap-4 border-b border-base-300/70 pb-4">
        <img
          src={stay.image}
          alt={stay.title}
          className="h-20 w-24 shrink-0 rounded-xl object-cover"
        />
        <div>
          <span className="badge badge-primary badge-outline badge-xs mb-1">
            {stay.type}
          </span>
          <h3 className="font-semibold leading-snug">{stay.title}</h3>
          <p className="mt-1 flex items-center gap-1 text-xs text-base-content/70">
            <MapPin className="h-3.5 w-3.5 text-primary" />
            {stay.location}
          </p>
          <p className="mt-1 text-[11px] font-medium text-base-content/70">
            {guestsSummary}
          </p>
        </div>
      </div>

      <div className="mt-4 space-y-2.5 border-b border-base-300/70 pb-4 text-sm">
        <div className="flex justify-between">
          <span className="text-base-content/75">
            ${stay.price} × {nights} {nights > 1 ? 'nights' : 'night'}
          </span>
          <span className="font-medium">${subtotal}</span>
        </div>

        {petFee > 0 && (
          <div className="flex justify-between">
            <span className="text-base-content/75">
              Pet fee ({petsCount} × ${petFeePerNight} × {nights}n)
            </span>
            <span className="font-medium">${petFee}</span>
          </div>
        )}

        <div className="flex justify-between">
          <span className="text-base-content/75">Service & taxes (5%)</span>
          <span className="font-medium">${serviceFee}</span>
        </div>

        <div className="flex justify-between pt-1 font-semibold">
          <span>Total Amount</span>
          <span>${totalAmount}</span>
        </div>
      </div>

      <div className="mt-4 space-y-2 rounded-xl border border-base-300/80 bg-base-100 p-4 text-sm">
        <div className="flex justify-between">
          <span className="text-base-content/70">Method</span>
          <span className="font-semibold capitalize">
            {paymentMethod.replace('-', ' ')}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-base-content/70">Pay Now</span>
          <span className="font-bold text-primary">${paidAmount}</span>
        </div>
        <div className="flex justify-between border-t border-base-300/70 pt-2">
          <span className="text-base-content/70">Due at Check-in</span>
          <span className="font-semibold text-base-content">${dueAmount}</span>
        </div>
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="btn btn-primary mt-6 w-full font-semibold"
      >
        {isPending
          ? 'Confirming...'
          : isPayLater
            ? 'Confirm Booking (Pay at Location)'
            : `Pay $${paidAmount} & Confirm Stay`}
      </button>

      <div className="mt-4 flex items-start gap-2 rounded-xl bg-base-100 p-3 text-xs text-base-content/70">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" />
        <span>
          Free cancellation or date changes up to 24 hours before check-in.
        </span>
      </div>
      <div className="mt-2 flex items-center justify-center gap-1.5 text-xs text-success">
        <CheckCircle2 className="h-3.5 w-3.5" />
        <span>Instant digital confirmation</span>
      </div>
    </div>
  );
};

export default BookingSummary;
