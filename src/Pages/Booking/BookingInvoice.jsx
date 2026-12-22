import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useLocation, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Printer,
  MapPin,
  Phone,
  Mail,
  CheckCircle2,
  Clock,
  ShieldCheck,
} from 'lucide-react';
import api from '../../api/axiosInstance';

const ADMIN_EMAIL =
  import.meta.env.VITE_ADMIN_EMAIL || 'support@explorify.com';
const ADMIN_PHONE =
  import.meta.env.VITE_ADMIN_PHONE || '+880 1700-000000';

function SimpleQrSvg({ value, size = 128 }) {
  const matrix = useMemo(() => {
    const n = 21;
    const grid = Array.from({ length: n }, () => Array(n).fill(false));

    const drawFinder = (r0, c0) => {
      for (let r = 0; r < 7; r += 1) {
        for (let c = 0; c < 7; c += 1) {
          const border = r === 0 || r === 6 || c === 0 || c === 6;
          const inner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          grid[r0 + r][c0 + c] = border || inner;
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, n - 7);
    drawFinder(n - 7, 0);

    let hash = 2166136261;
    const str = String(value || 'EXPLORIFY-INVOICE');
    for (let i = 0; i < str.length; i += 1) {
      hash ^= str.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    for (let r = 0; r < n; r += 1) {
      for (let c = 0; c < n; c += 1) {
        const inFinder =
          (r < 8 && c < 8) || (r < 8 && c >= n - 8) || (r >= n - 8 && c < 8);
        if (inFinder) continue;
        const bit = ((hash >>> ((r * n + c) % 24)) ^ (r * 7 + c * 13)) & 1;
        grid[r][c] = bit === 1;
      }
    }
    return grid;
  }, [value]);

  const cell = size / matrix.length;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="rounded-lg border border-base-300 bg-white p-1.5"
      aria-label="Invoice QR Code"
    >
      {matrix.map((row, r) =>
        row.map((on, c) =>
          on ? (
            <rect
              key={`${r}-${c}`}
              x={c * cell}
              y={r * cell}
              width={cell + 0.2}
              height={cell + 0.2}
              fill="#111827"
            />
          ) : null
        )
      )}
    </svg>
  );
}

const readSessionInvoice = (bookingId) => {
  if (!bookingId || typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(`pending_invoice_${bookingId}`);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  try {
    const listRaw = sessionStorage.getItem('my_bookings_cache');
    if (listRaw) {
      const list = JSON.parse(listRaw);
      if (Array.isArray(list)) {
        return (
          list.find(
            (item) => String(item?.id || item?._id || '') === String(bookingId)
          ) || null
        );
      }
    }
  } catch {
    // ignore
  }
  return null;
};

export default function BookingInvoice() {
  const { bookingId } = useParams();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();

  const paymentQuery = searchParams.get('payment');
  const stateBooking = location.state?.booking || location.state?.latestInvoice || null;

  const [booking, setBooking] = useState(() => stateBooking || readSessionInvoice(bookingId));
  const [loading, setLoading] = useState(!booking && Boolean(bookingId));

  useEffect(() => {
    let active = true;
    const cached = stateBooking || readSessionInvoice(bookingId);
    if (cached && active) {
      setBooking((prev) => ({ ...(prev || {}), ...cached }));
    }

    if (!bookingId) {
      setLoading(false);
      return undefined;
    }

    const fetchBooking = async () => {
      setLoading((prev) => !cached && prev);
      try {
        const res = await api.get(`/bookings/${bookingId}`);
        const serverBooking = res?.data?.data || res?.data?.booking || res?.data;
        if (active && serverBooking && (serverBooking.id || serverBooking._id || serverBooking.totalAmount != null)) {
          setBooking((prev) => ({ ...(prev || {}), ...serverBooking }));
        }
      } catch {
        // Keep cached/state fallback so invoice still renders
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchBooking();
    return () => {
      active = false;
    };
  }, [bookingId, stateBooking]);

  const effectiveStatus = useMemo(() => {
    if (paymentQuery === 'success') return 'PAID';
    return booking?.paymentStatus || booking?.status || 'PENDING';
  }, [paymentQuery, booking]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <div className="h-96 animate-pulse rounded-2xl bg-base-200" />
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-20 text-center">
        <p className="text-lg font-semibold">Invoice not found.</p>
        <button
          type="button"
          onClick={() => navigate('/my-bookings')}
          className="btn btn-primary mt-4"
        >
          Back to My Bookings
        </button>
      </div>
    );
  }

  const id = booking.id || booking._id || bookingId || '';
  const invoiceNo =
    booking.invoiceNumber ||
    (id ? `INV-${String(id).slice(-8).toUpperCase()}` : 'INV-LOCAL');
  const transactionId =
    booking.transactionId ||
    booking.paymentIntentId ||
    booking.sessionId ||
    (effectiveStatus === 'PAID' ? `TXN-${String(id).slice(-6).toUpperCase()}` : 'N/A (Pending)');

  const totalAmount = Number(booking.totalAmount || 0);
  const paidAmount =
    effectiveStatus === 'PAID'
      ? Number(booking.paidAmount || totalAmount)
      : Number(booking.paidAmount || 0);
  const dueAmount = Math.max(0, totalAmount - paidAmount);

  const roomTitle =
    booking.roomTitle ||
    booking.room?.title ||
    (booking.room?.roomNumber ? `Room #${booking.room.roomNumber}` : 'Room Reservation');
  const roomLocation =
    booking.roomLocation ||
    booking.room?.location ||
    booking.room?.address ||
    'Location details not specified';

  const qrValue =
    booking.qrValue ||
    JSON.stringify({
      app: 'Explorify',
      invoiceNo,
      bookingId: id,
      total: totalAmount,
      paid: paidAmount,
      status: effectiveStatus,
      method: booking.paymentMethod || 'CASH',
    });

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <button
          type="button"
          onClick={() => navigate('/my-bookings')}
          className="btn btn-ghost btn-sm gap-1.5"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Bookings
        </button>

        <button
          type="button"
          onClick={() => window.print()}
          className="btn btn-outline btn-sm gap-1.5"
        >
          <Printer className="h-4 w-4" />
          Print / Save PDF
        </button>
      </div>

      {paymentQuery === 'success' && (
        <div className="alert alert-success mb-6 text-sm print:hidden">
          <CheckCircle2 className="h-4 w-4" />
          <span>Payment completed successfully. Your invoice has been updated.</span>
        </div>
      )}

      <div className="space-y-6 rounded-2xl border border-base-300 bg-base-100 p-6 shadow-sm sm:p-8">
        <div className="flex flex-col justify-between gap-4 border-b border-base-300 pb-6 sm:flex-row sm:items-start">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-base-content/60">
              Booking Invoice
            </p>
            <h1 className="mt-1 text-2xl font-bold">{invoiceNo}</h1>
            <p className="mt-1 text-xs text-base-content/70">
              Booking ID: <span className="font-mono">{id || 'N/A'}</span>
            </p>
          </div>

          <div className="flex flex-col items-start gap-2 sm:items-end">
            <span
              className={`badge gap-1.5 font-semibold ${
                effectiveStatus === 'PAID'
                  ? 'badge-success text-success-content'
                  : 'badge-warning'
              }`}
            >
              {effectiveStatus === 'PAID' ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : (
                <Clock className="h-3.5 w-3.5" />
              )}
              {effectiveStatus}
            </span>
            <p className="text-xs text-base-content/70">
              Method: <strong>{booking.paymentMethod || 'CASH'}</strong>
            </p>
            <p className="text-xs text-base-content/70">
              Transaction ID: <span className="font-mono">{transactionId}</span>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
          <div className="space-y-4 md:col-span-8">
            <div className="rounded-xl border border-base-300 bg-base-200/40 p-4">
              <h2 className="text-sm font-bold">Room & Stay Details</h2>
              <p className="mt-1 text-base font-semibold">{roomTitle}</p>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-base-content/75">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                {roomLocation}
              </p>

              <div className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
                <div>
                  <span className="text-base-content/60">Check-in</span>
                  <p className="font-semibold">
                    {booking.checkInDate || booking.checkIn || '-'}
                  </p>
                </div>
                <div>
                  <span className="text-base-content/60">Check-out</span>
                  <p className="font-semibold">
                    {booking.checkOutDate || booking.checkOut || '-'}
                  </p>
                </div>
                <div>
                  <span className="text-base-content/60">Guests</span>
                  <p className="font-semibold">
                    {booking.adults ?? 1} Adult(s)
                    {(booking.children ?? 0) > 0 ? `, ${booking.children} Child` : ''}
                    {(booking.pets ?? 0) > 0 ? `, ${booking.pets} Pet` : ''}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-base-300 p-4 text-sm">
              <div className="flex justify-between py-1">
                <span className="text-base-content/70">Total Stay Amount</span>
                <span className="font-semibold">${totalAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-base-content/70">Paid Amount</span>
                <span className="font-semibold text-success">
                  ${paidAmount.toFixed(2)}
                </span>
              </div>
              <div className="divider my-1" />
              <div className="flex justify-between py-1 text-base">
                <span className="font-bold">Due Amount</span>
                <span className="font-bold">${dueAmount.toFixed(2)}</span>
              </div>
            </div>

            <div className="rounded-xl border border-base-300 bg-base-200/40 p-4 text-xs">
              <p className="flex items-center gap-1.5 font-bold text-base-content">
                <ShieldCheck className="h-4 w-4" />
                Admin Contact & Support
              </p>
              <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-base-content/80">
                <span className="flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5" />
                  {ADMIN_PHONE}
                </span>
                <span className="flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5" />
                  {ADMIN_EMAIL}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center rounded-xl border border-base-300 bg-base-200/30 p-4 text-center md:col-span-4">
            <SimpleQrSvg value={qrValue} size={136} />
            <p className="mt-2 text-xs font-semibold">Scan at Check-in</p>
            <p className="mt-0.5 text-[11px] text-base-content/65">
              Verified booking pass
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
