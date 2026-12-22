import React from 'react';
import { X, Calendar, Users, Baby, PawPrint } from 'lucide-react';

export default function BookingDetailsModal({ booking, onClose }) {
  if (!booking) return null;

  const id = booking?._id || booking?.id || '';
  const status = String(booking?.status || 'PENDING').toUpperCase();
  const extraAdults = Array.isArray(booking?.additionalAdults)
    ? booking.additionalAdults
    : [];
  const childGuests = Array.isArray(booking?.childGuests)
    ? booking.childGuests
    : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-base-300 bg-base-100 p-6 shadow-xl">
        <div className="flex items-start justify-between border-b border-base-300 pb-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Booking Receipt
            </p>
            <h2 className="text-lg font-bold">
              {booking?.room?.title || `Room #${booking?.room?.roomNumber || ''}`}
            </h2>
            <p className="font-mono text-xs text-base-content/60">
              #{String(id).slice(-8)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn btn-ghost btn-circle btn-sm"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-sm">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-base-content/75">
              <Calendar className="h-4 w-4 text-primary" />
              {String(booking?.checkIn || '').slice(0, 10)} →{' '}
              {String(booking?.checkOut || '').slice(0, 10)}
            </span>
            <span className="badge badge-outline badge-sm">{status}</span>
          </div>

          <div className="rounded-xl bg-base-200/60 p-3.5 text-xs space-y-1.5">
            <div className="flex items-center gap-1.5 font-semibold">
              <Users className="h-3.5 w-3.5 text-primary" />
              Primary Guest:{' '}
              {booking?.primaryGuest?.name || booking?.user?.name || 'Guest'}
            </div>
            {extraAdults.length > 0 && (
              <div className="pl-5 text-base-content/75">
                Extra Adults: {extraAdults.map((g) => g.fullName).filter(Boolean).join(', ')}
              </div>
            )}
            {childGuests.length > 0 && (
              <div className="flex items-center gap-1.5 pl-5 text-base-content/75">
                <Baby className="h-3.5 w-3.5 text-primary" />
                Children:{' '}
                {childGuests
                  .map((c) => `${c.fullName || 'Child'}${c.age ? ` (${c.age}y)` : ''}`)
                  .join(', ')}
              </div>
            )}
            {(booking?.pets ?? 0) > 0 && (
              <div className="flex items-center gap-1.5 pl-5 text-base-content/75">
                <PawPrint className="h-3.5 w-3.5 text-primary" />
                Pets: {booking.pets}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-base-300 pt-3">
            <div className="text-xs text-base-content/70">
              {booking?.paymentMethod || 'CASH'} · {booking?.paymentOption || 'FULL'}
            </div>
            <div className="text-lg font-bold text-primary">
              ${Number(booking?.totalAmount ?? booking?.totalPrice ?? 0)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
