import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Calendar,
  CheckCircle2,
  FileText,
  MapPin,
  Receipt,
  RefreshCw,
  Sparkles,
  Star,
  Users,
  Wallet,
} from 'lucide-react';
import { useBookings } from '../../hooks/useBookings';
import { useAuth } from '../../context/AuthContext';
import {
  hasPaidForRoom,
  markBookingPaidAndEligible,
} from '../../utils/frontDeskStorage';

const formatDate = (raw) => {
  if (!raw) return '—';
  const str = String(raw).slice(0, 10);
  const d = new Date(str);
  if (Number.isNaN(d.getTime())) return str;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const calcNights = (checkIn, checkOut) => {
  if (!checkIn || !checkOut) return 0;
  const start = new Date(checkIn);
  const end = new Date(checkOut);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  const diff = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
  return diff > 0 ? diff : 0;
};

const normalizeStatus = (raw) => String(raw || 'PENDING').toUpperCase();

const isConfirmedStatus = (s) =>
  s === 'CONFIRMED' || s === 'APPROVED' || s === 'PAID';
const isRejectedOrCancelled = (s) =>
  s === 'REJECTED' || s === 'CANCELLED' || s === 'DECLINED';

const getBucket = (status) => {
  const s = normalizeStatus(status);
  if (isConfirmedStatus(s)) return 'CONFIRMED';
  if (isRejectedOrCancelled(s)) return 'REJECTED';
  return 'PENDING';
};

const statusBadgeClass = (bucket) => {
  switch (bucket) {
    case 'CONFIRMED':
      return 'border-emerald-600/30 bg-emerald-100 text-emerald-900 dark:border-emerald-400/40 dark:bg-emerald-950/70 dark:text-emerald-200';
    case 'REJECTED':
      return 'border-rose-600/30 bg-rose-100 text-rose-900 dark:border-rose-400/40 dark:bg-rose-950/70 dark:text-rose-200';
    default:
      return 'border-amber-600/30 bg-amber-100 text-amber-950 dark:border-amber-400/40 dark:bg-amber-950/70 dark:text-amber-200';
  }
};

const extractBookingList = (data) => {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.bookings)) return data.bookings;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.data?.items)) return data.data.items;
  if (Array.isArray(data?.data?.bookings)) return data.data.bookings;
  return [];
};

const readCachedBookings = () => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = sessionStorage.getItem('my_bookings_cache');
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export default function MyBookings() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data, isLoading, isError, refetch } = useBookings();
  const [filter, setFilter] = useState('ALL');
  const [payingId, setPayingId] = useState('');
  const [ledgerTick, setLedgerTick] = useState(0);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const onSync = () => setLedgerTick((t) => t + 1);
    window.addEventListener('frontdesk:updated', onSync);
    window.addEventListener('storage', onSync);
    return () => {
      window.removeEventListener('frontdesk:updated', onSync);
      window.removeEventListener('storage', onSync);
    };
  }, []);

  const bookings = useMemo(() => {
    const live = extractBookingList(data);
    if (live.length > 0) return live;
    return isError ? readCachedBookings() : [];
  }, [data, isError]);

  useEffect(() => {
    if (!bookings.length || typeof window === 'undefined') return;
    try {
      sessionStorage.setItem('my_bookings_cache', JSON.stringify(bookings));
      bookings.forEach((b) => {
        const id = b?._id || b?.id;
        if (id) {
          sessionStorage.setItem(`pending_invoice_${id}`, JSON.stringify(b));
        }
      });
    } catch {
      // ignore storage quota errors
    }
  }, [bookings]);

  const grouped = useMemo(() => {
    const confirmed = [];
    const pending = [];
    const rejected = [];

    for (const b of bookings) {
      const bucket = getBucket(b?.status);
      if (bucket === 'CONFIRMED') confirmed.push(b);
      else if (bucket === 'REJECTED') rejected.push(b);
      else pending.push(b);
    }

    return {
      ALL: bookings,
      CONFIRMED: confirmed,
      PENDING: pending,
      REJECTED: rejected,
    };
  }, [bookings]);

  const stats = useMemo(() => {
    const totalCount = bookings.length;
    const totalSpend = bookings.reduce(
      (sum, b) => sum + Number(b?.totalAmount ?? b?.totalPrice ?? 0),
      0
    );
    return {
      totalCount,
      totalSpend,
      confirmedCount: grouped.CONFIRMED.length,
      pendingCount: grouped.PENDING.length,
      rejectedCount: grouped.REJECTED.length,
    };
  }, [bookings, grouped]);

  const handleOpenInvoice = (booking) => {
    const id = booking?._id || booking?.id;
    if (!id) return;
    try {
      sessionStorage.setItem(`pending_invoice_${id}`, JSON.stringify(booking));
    } catch {
      // ignore
    }
    navigate(`/my-bookings/${id}/invoice`, {
      state: { booking },
    });
  };

  const handlePayAndUnlockReview = (booking) => {
    const id = booking?._id || booking?.id || '';
    const roomId = booking?.room?._id || booking?.room?.id || booking?.roomId || '';
    const roomNumber = booking?.room?.roomNumber || booking?.roomNumber || '';
    const amount = Number(booking?.totalAmount ?? booking?.totalPrice ?? 0);

    setPayingId(id);
    try {
      markBookingPaidAndEligible({
        bookingId: id,
        roomId,
        roomNumber,
        guestEmail: user?.email || booking?.guestEmail || booking?.user?.email || '',
        guestName:
          user?.fullName ||
          user?.name ||
          booking?.guestName ||
          booking?.user?.fullName ||
          '',
        amount,
        method: 'ONLINE_PAID',
      });
      setLedgerTick((t) => t + 1);
      setNotice('Payment recorded! Review section is now unlocked for this room.');
    } finally {
      setPayingId('');
    }
  };

  const renderCards = (items, bucketOverride) => (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {items.map((b, idx) => {
        const id = b?._id || b?.id || b?.bookingCode || `booking-${idx}`;
        const roomId = b?.room?._id || b?.room?.id || b?.roomId || '';
        const roomNumber = b?.room?.roomNumber || b?.roomNumber || '';
        const rawStatus = normalizeStatus(b?.status);
        const bucket = bucketOverride || getBucket(rawStatus);
        const displayStatus =
          bucket === 'CONFIRMED'
            ? rawStatus === 'PAID'
              ? 'PAID'
              : 'CONFIRMED'
            : bucket === 'REJECTED'
              ? rawStatus === 'CANCELLED'
                ? 'CANCELLED'
                : 'REJECTED'
              : 'PENDING';

        const checkIn = b?.checkInDate || b?.checkIn;
        const checkOut = b?.checkOutDate || b?.checkOut;
        const nights = Number(b?.nights) || calcNights(checkIn, checkOut);
        const roomTitle =
          b?.room?.title ||
          b?.roomTitle ||
          `Room #${b?.room?.roomNumber || b?.roomNumber || ''}`;
        const locationText = b?.room?.location || b?.roomLocation || '';
        const total = Number(b?.totalAmount ?? b?.totalPrice ?? 0);
        const guests = Number(
          b?.guestsCount ?? (b?.adults || 1) + (b?.children || 0)
        );
        const rejectReason = b?.rejectReason || b?.cancelReason || b?.reason || '';

        const paidLocally =
          ledgerTick >= 0 &&
          hasPaidForRoom({
            bookingId: b?._id || b?.id,
            roomId,
            roomNumber,
            guestEmail: user?.email || b?.guestEmail || b?.user?.email,
          });
        const isPaidOrConfirmed = bucket === 'CONFIRMED' || paidLocally;

        return (
          <article
            key={id}
            className="group flex flex-col justify-between rounded-2xl border border-base-300/80 bg-base-100 p-5 transition hover:border-base-content/30 hover:shadow-sm"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-[11px] text-base-content/50">
                    {b?.bookingCode ||
                      (b?._id || b?.id
                        ? `#${String(b._id || b.id).slice(-8).toUpperCase()}`
                        : 'BOOKING')}
                  </p>
                  <h2 className="mt-0.5 text-lg font-bold tracking-tight text-base-content">
                    {roomTitle}
                  </h2>
                </div>

                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusBadgeClass(bucket)}`}
                >
                  {displayStatus}
                </span>
              </div>

              {locationText && (
                <p className="flex items-center gap-1.5 text-xs text-base-content/65">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-base-content/50" />
                  <span className="truncate">{locationText}</span>
                </p>
              )}

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-xl bg-base-200/60 px-3 py-2 text-xs text-base-content/80">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-base-content/60" />
                  {formatDate(checkIn)} → {formatDate(checkOut)}
                  {nights > 0 ? ` (${nights}n)` : ''}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5 text-base-content/60" />
                  {guests} guest{guests > 1 ? 's' : ''}
                </span>
              </div>

              <p className="inline-flex items-center gap-1.5 text-xs text-base-content/70">
                <Wallet className="h-3.5 w-3.5 text-base-content/55" />
                {b?.paymentMethod || 'CASH'} · {b?.paymentOption || 'FULL'}
                {paidLocally && (
                  <span className="ml-1 inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="h-3 w-3" /> Paid
                  </span>
                )}
              </p>

              {bucket === 'REJECTED' && rejectReason && (
                <p className="rounded-lg border border-rose-600/30 bg-rose-100 px-3 py-1.5 text-xs text-rose-900 dark:border-rose-400/30 dark:bg-rose-950/40 dark:text-rose-200">
                  Reason: {rejectReason}
                </p>
              )}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-base-300/70 pt-3.5">
              <div>
                <span className="block text-[11px] text-base-content/55">Total</span>
                <span className="text-xl font-bold tracking-tight">
                  ${total.toFixed(0)}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {bucket !== 'REJECTED' && !paidLocally && rawStatus !== 'PAID' && (
                  <button
                    type="button"
                    disabled={payingId === id}
                    onClick={() => handlePayAndUnlockReview(b)}
                    className="btn btn-primary btn-sm h-9 rounded-xl px-3.5 text-xs font-semibold"
                  >
                    {payingId === id ? 'Processing...' : 'Pay Now'}
                  </button>
                )}

                {isPaidOrConfirmed && roomId && (
                  <Link
                    to={`/rooms/${roomId}?review=1#reviews`}
                    className="btn btn-success btn-sm h-9 rounded-xl px-3.5 text-xs font-semibold text-slate-950"
                  >
                    <Star className="h-3.5 w-3.5" />
                    Leave Review
                  </Link>
                )}

                <button
                  type="button"
                  onClick={() => handleOpenInvoice(b)}
                  className="btn btn-sm h-9 rounded-xl border-base-300 bg-base-200/70 px-3.5 text-xs font-semibold text-base-content hover:bg-neutral hover:text-neutral-content"
                >
                  <FileText className="h-3.5 w-3.5" />
                  View Invoice
                </button>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );

  const sections = [
    {
      key: 'CONFIRMED',
      title: 'Confirmed / Approved',
      subtitle: 'Approved by admin',
      items: grouped.CONFIRMED,
      dotClass: 'bg-emerald-500',
    },
    {
      key: 'PENDING',
      title: 'Pending',
      subtitle: 'Awaiting admin approval',
      items: grouped.PENDING,
      dotClass: 'bg-amber-500',
    },
    {
      key: 'REJECTED',
      title: 'Rejected / Cancelled',
      subtitle: 'Declined or cancelled reservations',
      items: grouped.REJECTED,
      dotClass: 'bg-rose-500',
    },
  ];

  const visibleSections =
    filter === 'ALL'
      ? sections
      : sections.filter((sec) => sec.key === filter);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-7 flex flex-col justify-between gap-4 border-b border-base-300/80 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-base-content/60">
            <Receipt className="h-3.5 w-3.5" />
            Reservation History
          </p>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight sm:text-3xl">
            My Bookings
          </h1>
          <p className="mt-1 text-sm text-base-content/65">
            Track your stays, complete payment to unlock room reviews, and download invoices anytime.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => refetch()}
            className="btn btn-outline h-10 rounded-xl border-base-300 px-4 text-xs font-semibold"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <Link
            to="/rooms"
            className="btn bg-neutral text-neutral-content hover:bg-neutral/90 h-10 rounded-xl border-0 px-5 text-sm font-medium"
          >
            <Sparkles className="h-4 w-4" />
            Book Another Stay
          </Link>
        </div>
      </div>

      {notice && (
        <div className="mb-6 flex items-center justify-between gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-700 dark:text-emerald-300">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice('')}
            className="rounded px-2 py-0.5 text-xs hover:bg-black/10"
          >
            ✕
          </button>
        </div>
      )}

      {/* Summary Strip */}
      {!isLoading && bookings.length > 0 && (
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-base-300/80 bg-base-100 p-4">
            <p className="text-xs font-medium text-base-content/60">Confirmed</p>
            <p className="mt-1 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              {stats.confirmedCount}
            </p>
          </div>
          <div className="rounded-2xl border border-base-300/80 bg-base-100 p-4">
            <p className="text-xs font-medium text-base-content/60">Pending</p>
            <p className="mt-1 text-2xl font-bold text-amber-600 dark:text-amber-400">
              {stats.pendingCount}
            </p>
          </div>
          <div className="rounded-2xl border border-base-300/80 bg-base-100 p-4">
            <p className="text-xs font-medium text-base-content/60">Rejected</p>
            <p className="mt-1 text-2xl font-bold text-rose-600 dark:text-rose-400">
              {stats.rejectedCount}
            </p>
          </div>
          <div className="rounded-2xl border border-base-300/80 bg-base-100 p-4">
            <p className="text-xs font-medium text-base-content/60">Total Value</p>
            <p className="mt-1 text-2xl font-bold">${stats.totalSpend.toFixed(0)}</p>
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      {!isLoading && bookings.length > 0 && (
        <div className="mb-7 flex flex-wrap gap-2">
          {[
            { id: 'ALL', label: 'All', count: stats.totalCount },
            { id: 'CONFIRMED', label: 'Confirmed', count: stats.confirmedCount },
            { id: 'PENDING', label: 'Pending', count: stats.pendingCount },
            { id: 'REJECTED', label: 'Rejected', count: stats.rejectedCount },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                filter === tab.id
                  ? 'border-neutral bg-neutral text-neutral-content'
                  : 'border-base-300 bg-base-100 text-base-content/75 hover:bg-base-200/70'
              }`}
            >
              <span>{tab.label}</span>
              <span className="rounded-full bg-base-200 px-1.5 py-0.5 text-[10px] text-base-content">
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* States */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-48 animate-pulse rounded-2xl border border-base-300 bg-base-200/60"
            />
          ))}
        </div>
      ) : isError && bookings.length === 0 ? (
        <div className="flex items-center justify-between rounded-2xl border border-rose-300 bg-rose-50 px-5 py-4 text-sm text-rose-900 dark:border-rose-400/30 dark:bg-rose-950/50 dark:text-rose-200">
          <span>Could not load your bookings right now.</span>
          <button
            type="button"
            onClick={refetch}
            className="btn btn-sm border-rose-300 bg-white text-rose-800 hover:bg-rose-100"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-base-300 bg-base-100/60 p-12 text-center">
          <p className="text-base font-semibold">No bookings yet</p>
          <p className="mt-1 text-xs text-base-content/60">
            Explore available rooms to create a new reservation.
          </p>
          <Link to="/rooms" className="btn btn-neutral btn-sm mt-4 rounded-xl">
            Explore Rooms
          </Link>
        </div>
      ) : (
        <div className="space-y-9">
          {visibleSections.map((section) => (
            <section key={section.key} className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-base-300/70 pb-2.5">
                <div className="flex items-center gap-2">
                  <span className={`h-2.5 w-2.5 rounded-full ${section.dotClass}`} />
                  <h2 className="text-lg font-bold tracking-tight">
                    {section.title}
                  </h2>
                  <span className="rounded-full bg-base-200 px-2.5 py-0.5 text-xs font-semibold text-base-content">
                    {section.items.length}
                  </span>
                </div>
                <p className="text-xs text-base-content/60">{section.subtitle}</p>
              </div>

              {section.items.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-base-300/80 bg-base-100/40 px-4 py-6 text-center text-xs text-base-content/60">
                  No bookings in this category.
                </div>
              ) : (
                renderCards(section.items, section.key)
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
