import React, { useMemo } from 'react';

const PAYMENT_OPTION_LABELS = {
  FULL: 'full',
  ADVANCE_50: 'advance 50%',
  PAY_LATER: 'pay later',
};

const getNightlyPrice = (room) => {
  const candidates = [
    room?.price,
    room?.pricePerNight,
    room?.basePrice,
    room?.nightlyPrice,
    room?.nightlyRate,
    room?.rate,
    room?.category?.basePrice,
    room?.roomCategory?.basePrice,
  ];
  for (const val of candidates) {
    const num = Number(val);
    if (Number.isFinite(num) && num > 0) return num;
  }
  return 0;
};

const formatMoney = (value) => {
  const num = Number(value) || 0;
  return Number.isInteger(num) ? `$${num}` : `$${num.toFixed(2)}`;
};

export default function BookingSummary({
  room,
  nights = 0,
  adults = 1,
  childrenCount = 0,
  pets = 0,
  petFeePerNight = 15,
  paymentOption = 'FULL',
}) {
  const breakdown = useMemo(() => {
    const nightlyPrice = getNightlyPrice(room);
    const safeNights = Math.max(0, Number(nights) || 0);
    const safeAdults = Math.max(1, Number(adults) || 1);
    const safeChildren = Math.max(0, Number(childrenCount) || 0);
    const safePets = Math.max(0, Number(pets) || 0);
    const safePetFee = Math.max(0, Number(petFeePerNight) || 0);

    const roomSubtotal = safeNights * nightlyPrice;
    const petSubtotal = safePets > 0 ? safeNights * safePets * safePetFee : 0;
    const totalAmount = roomSubtotal + petSubtotal;

    const normalizedOption = String(paymentOption || 'FULL').toUpperCase();
    const payableNow =
      normalizedOption === 'PAY_LATER'
        ? 0
        : normalizedOption === 'ADVANCE_50'
          ? Math.round(totalAmount * 0.5)
          : totalAmount;

    const dueLabel =
      PAYMENT_OPTION_LABELS[normalizedOption] ||
      normalizedOption.replace(/_/g, ' ').toLowerCase();

    return {
      nightlyPrice,
      safeNights,
      safeAdults,
      safeChildren,
      safePets,
      safePetFee,
      roomSubtotal,
      petSubtotal,
      totalAmount,
      payableNow,
      dueLabel,
    };
  }, [room, nights, adults, childrenCount, pets, petFeePerNight, paymentOption]);

  return (
    <div className="space-y-3 rounded-2xl border border-base-300 bg-base-100 p-5 text-sm shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base font-bold tracking-tight">Fare Summary</h3>
        {breakdown.nightlyPrice <= 0 && (
          <span className="badge badge-warning badge-outline badge-xs">
            Rate pending
          </span>
        )}
      </div>

      <div className="flex justify-between text-xs sm:text-sm">
        <span className="text-base-content/80">
          {formatMoney(breakdown.nightlyPrice)} × {breakdown.safeNights}{' '}
          {breakdown.safeNights === 1 ? 'night' : 'nights'}
        </span>
        <span className="font-medium">{formatMoney(breakdown.roomSubtotal)}</span>
      </div>

      {breakdown.safePets > 0 && (
        <div className="flex justify-between text-xs sm:text-sm">
          <span className="text-base-content/80">
            Pet fee ({breakdown.safePets} × {formatMoney(breakdown.safePetFee)} ×{' '}
            {breakdown.safeNights}n)
          </span>
          <span className="font-medium">{formatMoney(breakdown.petSubtotal)}</span>
        </div>
      )}

      <div className="flex justify-between text-xs text-base-content/70">
        <span>Guests</span>
        <span>
          {breakdown.safeAdults} adult(s)
          {breakdown.safeChildren > 0 ? `, ${breakdown.safeChildren} child(ren)` : ''}
        </span>
      </div>

      <div className="flex justify-between border-t border-base-300 pt-3 text-base font-bold">
        <span>Total</span>
        <span className="text-primary">{formatMoney(breakdown.totalAmount)}</span>
      </div>

      <div className="flex justify-between text-xs text-base-content/75">
        <span>Due today ({breakdown.dueLabel})</span>
        <span className="font-semibold">{formatMoney(breakdown.payableNow)}</span>
      </div>
    </div>
  );
}
