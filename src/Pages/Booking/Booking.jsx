import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useLocation, useSearchParams } from 'react-router-dom';
import { Calendar, ArrowLeft, XCircle, CheckCircle2, Info } from 'lucide-react';
import { useRoomDetails } from '../../hooks/useRooms';
import { useCreateBooking } from '../../hooks/useBookings';
import { paymentApi } from '../../api/paymentApi';

import BookingSummary from './BookingSummary';
import BillingPayment from './BillingPayment';
import GuestDetailsSection from './GuestDetailsSection';
import PaymentConfirmModal from './PaymentConfirmModal';

const getPositivePrice = (...candidates) => {
  for (const val of candidates) {
    const num = Number(val);
    if (Number.isFinite(num) && num > 0) return num;
  }
  return 0;
};

const calcNights = (checkIn, checkOut) => {
  if (!checkIn || !checkOut) return 0;
  const start = new Date(checkIn);
  const end = new Date(checkOut);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  const diff = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
  return diff > 0 ? diff : 0;
};

const parseGuestCount = (rawGuests) => {
  const num = parseInt(String(rawGuests ?? ''), 10);
  return Number.isFinite(num) && num > 0 ? num : 1;
};

const toDateOnly = (raw) => {
  if (!raw) return '';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return String(raw).slice(0, 10);
  return d.toISOString().slice(0, 10);
};

const getBookingRanges = (room) => [
  ...(Array.isArray(room?.bookedRanges) ? room.bookedRanges : []),
  ...(Array.isArray(room?.bookedDates) ? room.bookedDates : []),
  ...(Array.isArray(room?.bookings) ? room.bookings : []),
];

const findNextAvailableDate = (room, checkIn, checkOut, explicitDate = '') => {
  if (explicitDate) return toDateOnly(explicitDate);

  const ranges = getBookingRanges(room);
  const reqStart = new Date(checkIn);
  const reqEnd = new Date(checkOut);
  if (Number.isNaN(reqStart.getTime()) || Number.isNaN(reqEnd.getTime())) return '';

  let latestEnd = '';

  for (const r of ranges) {
    const status = String(r?.status || '').toUpperCase();
    if (status === 'CANCELLED' || status === 'REJECTED') continue;

    const startRaw = r?.checkInDate || r?.checkIn || r?.startDate || r?.from;
    const endRaw = r?.checkOutDate || r?.checkOut || r?.endDate || r?.to;
    if (!startRaw || !endRaw) continue;

    const s = new Date(startRaw);
    const e = new Date(endRaw);
    if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) continue;

    if (s < reqEnd && e > reqStart) {
      const candidate = toDateOnly(e);
      if (!latestEnd || candidate > latestEnd) {
        latestEnd = candidate;
      }
    }
  }

  return latestEnd || (checkOut ? toDateOnly(checkOut) : '');
};

const buildUnavailableToast = (room, checkIn, checkOut, apiMessage = '', explicitDate = '') => {
  const nextAvailable = findNextAvailableDate(room, checkIn, checkOut, explicitDate);
  const datePart = nextAvailable
    ? ` ${nextAvailable} তারিখ থেকে আবার available হবে।`
    : '';
  const base =
    apiMessage && !/already booked/i.test(apiMessage)
      ? `${apiMessage} — এই রুমটি এখন available নেই।`
      : 'এই রুমটি already booked (available নেই) নির্বাচিত তারিখের জন্য।';

  return `${base}${datePart} অনুগ্রহ করে অন্য রুম বুক করুন।`;
};

const readStoredUser = () => {
  if (typeof window === 'undefined') return null;
  const keys = [
    'user',
    'currentUser',
    'authUser',
    'profile',
    'explorify_user',
    'auth',
  ];

  for (const key of keys) {
    try {
      const raw = localStorage.getItem(key) || sessionStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      const u =
        parsed?.data?.user ||
        parsed?.user ||
        parsed?.profile ||
        parsed?.data ||
        parsed;

      const fullName =
        u?.fullName ||
        u?.name ||
        [u?.firstName, u?.lastName].filter(Boolean).join(' ') ||
        '';
      const email = u?.email || '';
      const phone = u?.phone || u?.phoneNumber || u?.mobile || '';

      if (email || u?.id || u?._id || fullName || phone) {
        return { name: fullName, email, phone };
      }
    } catch {
      // ignore invalid json
    }
  }

  const hasToken = Boolean(
    localStorage.getItem('accessToken') ||
      localStorage.getItem('token') ||
      sessionStorage.getItem('accessToken')
  );
  return hasToken ? { name: '', email: '', phone: '' } : null;
};

const buildInvoiceQrValue = ({
  bookingId,
  bookingCode,
  invoiceNo,
  totalAmount,
  paidAmount,
  method,
  paymentStatus,
}) =>
  JSON.stringify({
    app: 'Explorify',
    bookingId: bookingId || '',
    bookingCode: bookingCode || '',
    invoiceNo: invoiceNo || '',
    total: Number(totalAmount || 0),
    paid: Number(paidAmount || 0),
    method: method || 'CASH',
    paymentStatus: paymentStatus || 'PENDING',
  });

export default function Booking({ currentUser: propUser }) {
  const { roomId: paramId } = useParams();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();

  const state = location.state || {};
  const storedUser = useMemo(() => readStoredUser(), []);
  const currentUser = useMemo(() => {
    if (!propUser) return storedUser;
    return {
      name:
        propUser.fullName ||
        propUser.name ||
        [propUser.firstName, propUser.lastName].filter(Boolean).join(' ') ||
        storedUser?.name ||
        '',
      email: propUser.email || storedUser?.email || '',
      phone: propUser.phone || propUser.phoneNumber || storedUser?.phone || '',
    };
  }, [propUser, storedUser]);

  const roomId =
    paramId ||
    searchParams.get('roomId') ||
    state.roomId ||
    state.room?._id ||
    state.room?.id ||
    '';

  const { data: fetchedRoom, isLoading } = useRoomDetails(roomId);

  const room = useMemo(() => {
    const base = state.room || fetchedRoom || null;
    const price = getPositivePrice(
      base?.price,
      base?.pricePerNight,
      base?.basePrice,
      base?.category?.basePrice,
      base?.roomCategory?.basePrice,
      fetchedRoom?.price,
      fetchedRoom?.pricePerNight,
      fetchedRoom?.basePrice,
      fetchedRoom?.category?.basePrice,
      state.price,
      state.nightlyPrice
    );

    if (!base && !price) return null;

    return {
      ...(fetchedRoom || {}),
      ...(base || {}),
      price,
      pricePerNight: price,
      basePrice: price,
    };
  }, [state.room, state.price, state.nightlyPrice, fetchedRoom]);

  const createBookingMutation = useCreateBooking();

  const initialCheckIn = state.checkIn || searchParams.get('checkIn') || '';
  const initialCheckOut = state.checkOut || searchParams.get('checkOut') || '';
  const initialGuests = parseGuestCount(
    state.guests ?? searchParams.get('guests') ?? 1
  );

  const [checkIn, setCheckIn] = useState(initialCheckIn);
  const [checkOut, setCheckOut] = useState(initialCheckOut);
  const [adults, setAdults] = useState(initialGuests);
  const [childrenCount, setChildrenCount] = useState(0);
  const [pets, setPets] = useState(0);

  const [primaryGuest, setPrimaryGuest] = useState(() => ({
    name: currentUser?.name || '',
    email: currentUser?.email || '',
    phone: currentUser?.phone || '',
  }));
  const [extraAdults, setExtraAdults] = useState(() =>
    Array.from({ length: Math.max(0, initialGuests - 1) }, () => ({
      fullName: '',
      phone: '',
      idType: 'NID',
      idNumber: '',
    }))
  );
  const [childGuests, setChildGuests] = useState([]);

  const [paymentOption, setPaymentOption] = useState('FULL');
  const [paymentMethod, setPaymentMethod] = useState('STRIPE');
  const [specialRequests, setSpecialRequests] = useState('');
  const [toast, setToast] = useState(null);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [isProcessingGateway, setIsProcessingGateway] = useState(false);

  const showToast = (type, message, options = {}) => {
    if (!message) return;
    setToast({
      type,
      message,
      showRoomsCta: Boolean(options.showRoomsCta),
    });
  };

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5500);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!currentUser) return;
    setPrimaryGuest((prev) => ({
      name: prev.name || currentUser.name || '',
      email: prev.email || currentUser.email || '',
      phone: prev.phone || currentUser.phone || '',
    }));
  }, [currentUser?.name, currentUser?.email, currentUser?.phone]);

  const maxGuests = Number(
    room?.maxGuests ?? room?.guests ?? room?.category?.maxGuests ?? 6
  );

  useEffect(() => {
    const clampedAdults = Math.max(1, Math.min(maxGuests || 6, adults));
    const neededExtra = Math.max(0, clampedAdults - 1);
    setExtraAdults((prev) => {
      if (prev.length === neededExtra) return prev;
      if (prev.length > neededExtra) return prev.slice(0, neededExtra);
      return [
        ...prev,
        ...Array.from({ length: neededExtra - prev.length }, () => ({
          fullName: '',
          phone: '',
          idType: 'NID',
          idNumber: '',
        })),
      ];
    });
  }, [adults, maxGuests]);

  const nights = useMemo(() => calcNights(checkIn, checkOut), [checkIn, checkOut]);
  const nightlyPrice = getPositivePrice(
    room?.price,
    room?.pricePerNight,
    room?.basePrice,
    room?.category?.basePrice,
    state.price
  );
  const petFeePerNight = Number(room?.petFeePerNight ?? 15);
  const petFee = pets > 0 ? nights * pets * petFeePerNight : 0;
  const totalAmount = nights * nightlyPrice + petFee;

  const payableNow = useMemo(() => {
    if (paymentOption === 'PAY_LATER' || paymentMethod === 'CASH') return 0;
    if (paymentOption === 'ADVANCE_50') return Math.round(totalAmount * 0.5);
    return totalAmount;
  }, [totalAmount, paymentOption, paymentMethod]);

  const handlePaymentMethodChange = (nextMethod) => {
    setPaymentMethod(nextMethod);
    if (nextMethod === 'CASH') {
      setPaymentOption('PAY_LATER');
      showToast(
        'info',
        'হ্যান্ড ক্যাশ (চেক-ইনের সময় পেমেন্ট) সিলেক্ট করা হয়েছে। নিশ্চিত করতে "Review & Confirm Cash" চাপুন।'
      );
    }
  };

  const handleCancelPayment = () => {
    handlePaymentMethodChange('CASH');
  };

  const validateBeforeModal = () => {
    if (!roomId) {
      showToast('error', 'রুম আইডি পাওয়া যায়নি। অনুগ্রহ করে আবার একটি রুম সিলেক্ট করুন।');
      return false;
    }

    if (!checkIn || !checkOut || new Date(checkOut) <= new Date(checkIn)) {
      showToast('error', 'সঠিক চেক-ইন এবং চেক-আউট তারিখ নির্বাচন করুন।');
      return false;
    }

    if (nights <= 0) {
      showToast('error', 'কমপক্ষে ১ রাতের বুকিং হতে হবে।');
      return false;
    }

    const ranges = getBookingRanges(room);
    if (ranges.length > 0) {
      const reqStart = new Date(checkIn);
      const reqEnd = new Date(checkOut);
      const overlapsAny = ranges.some((r) => {
        const status = String(r?.status || '').toUpperCase();
        if (status === 'CANCELLED' || status === 'REJECTED') return false;
        const s = new Date(r?.checkInDate || r?.checkIn || r?.startDate || r?.from);
        const e = new Date(r?.checkOutDate || r?.checkOut || r?.endDate || r?.to);
        if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return false;
        return s < reqEnd && e > reqStart;
      });

      if (overlapsAny) {
        const conflictDate = findNextAvailableDate(room, checkIn, checkOut);
        showToast(
          'error',
          buildUnavailableToast(room, checkIn, checkOut, '', conflictDate),
          { showRoomsCta: true }
        );
        return false;
      }
    }

    return true;
  };

  const handleOpenConfirmModal = (e) => {
    e.preventDefault();
    if (!validateBeforeModal()) return;
    setIsConfirmModalOpen(true);
  };

  const handleConfirmBookingAndPayment = async () => {
    if (!validateBeforeModal()) {
      setIsConfirmModalOpen(false);
      return;
    }

    const guestEmail = (primaryGuest.email || currentUser?.email || '').trim() || undefined;
    const guestName = (primaryGuest.name || currentUser?.name || '').trim() || undefined;
    const guestPhone = (primaryGuest.phone || currentUser?.phone || '').trim() || undefined;

    const sanitizedExtraAdults = extraAdults
      .slice(0, Math.max(0, adults - 1))
      .map((a) => ({
        fullName: (a?.fullName || '').trim(),
        phone: (a?.phone || '').trim(),
        idType: a?.idType || 'NID',
        idNumber: (a?.idNumber || '').trim(),
      }))
      .filter((a) => a.fullName || a.phone || a.idNumber);

    const sanitizedChildren = childGuests
      .slice(0, childrenCount)
      .map((c) => ({
        name: (c?.name || '').trim(),
        age: c?.age === '' || c?.age === undefined ? '' : Number(c.age),
      }))
      .filter((c) => c.name || c.age !== '');

    const isCash = paymentMethod === 'CASH' || paymentOption === 'PAY_LATER';
    const effectiveMethod = isCash ? 'CASH' : paymentMethod;
    const effectiveOption = isCash ? 'PAY_LATER' : paymentOption;

    const companionNotes = [];
    if (sanitizedExtraAdults.length > 0) {
      companionNotes.push(
        `Extra Adults: ${sanitizedExtraAdults
          .map((a) => {
            const parts = [a.fullName || 'Guest'];
            if (a.phone) parts.push(`phone: ${a.phone}`);
            if (a.idNumber) parts.push(`${a.idType || 'ID'}: ${a.idNumber}`);
            return parts.join(' · ');
          })
          .join(', ')}`
      );
    }
    if (childrenCount > 0) {
      const childDetails = sanitizedChildren.map(
        (c) => `${c.name || 'Child'}${c.age !== '' ? ` (age ${c.age})` : ''}`
      );
      companionNotes.push(
        childDetails.length > 0
          ? `Children (${childrenCount}): ${childDetails.join(', ')}`
          : `Children: ${childrenCount}`
      );
    }
    if (pets > 0) {
      companionNotes.push(`Pets: ${pets} (Fee: $${petFee})`);
    }
    if (specialRequests.trim()) {
      companionNotes.push(`Requests: ${specialRequests.trim()}`);
    }

    const payload = {
      roomId,
      checkInDate: checkIn,
      checkOutDate: checkOut,
      nights,
      adults,
      children: childrenCount,
      pets,
      petFee,
      guestsCount: adults + childrenCount,
      guestName,
      guestEmail,
      guestPhone,
      paymentOption: effectiveOption,
      paymentMethod: effectiveMethod,
      totalAmount,
      notes: companionNotes.join(' | ') || undefined,
    };

    setIsProcessingGateway(true);

    try {
      const created = await createBookingMutation.mutateAsync(payload);
      const booking = created?.data || created?.booking || created || {};
      const bookingId = booking?.id || booking?._id || '';
      const bookingCode = booking?.bookingCode || '';
      const invoiceNo =
        booking?.invoiceNumber ||
        (bookingId ? `INV-${String(bookingId).slice(-8).toUpperCase()}` : `INV-${Date.now()}`);

      const paidAmount = isCash ? 0 : Number(booking?.paidAmount ?? 0);
      const paymentStatus = booking?.paymentStatus || 'PENDING';

      const invoicePayload = {
        ...payload,
        ...booking,
        id: bookingId,
        _id: bookingId,
        bookingCode,
        invoiceNumber: invoiceNo,
        roomTitle: room?.title || `Room ${room?.roomNumber || ''}`,
        roomNumber: booking?.room?.roomNumber || room?.roomNumber || '',
        roomLocation: room?.location || room?.address || '',
        primaryGuest: {
          name: guestName || '',
          email: guestEmail || '',
          phone: guestPhone || '',
        },
        extraAdults: sanitizedExtraAdults,
        childGuests: sanitizedChildren,
        paidAmount,
        paymentStatus,
        qrValue: buildInvoiceQrValue({
          bookingId,
          bookingCode,
          invoiceNo,
          totalAmount: booking?.totalAmount ?? totalAmount,
          paidAmount,
          method: effectiveMethod,
          paymentStatus,
        }),
      };

      const origin = window.location.origin;
      const amountToCharge = payableNow > 0 ? payableNow : totalAmount;

      if (!isCash && effectiveMethod === 'STRIPE' && bookingId) {
        const checkoutRes = await paymentApi.createStripeCheckoutSession({
          bookingId,
          amount: amountToCharge,
          currency: 'usd',
          title: room?.title || `Room ${room?.roomNumber || ''} Reservation`,
          customerEmail: guestEmail,
          successUrl: `${origin}/my-bookings/${bookingId}/invoice?payment=success`,
          cancelUrl: `${origin}/my-bookings/${bookingId}/invoice?payment=cancelled`,
        });

        const checkoutUrl =
          checkoutRes?.data?.data?.checkoutUrl ||
          checkoutRes?.data?.data?.url ||
          checkoutRes?.data?.checkoutUrl ||
          booking?.checkoutUrl;

        if (checkoutUrl) {
          sessionStorage.setItem(
            `pending_invoice_${bookingId}`,
            JSON.stringify(invoicePayload)
          );
          setIsConfirmModalOpen(false);
          window.location.assign(checkoutUrl);
          return;
        }
      }

      if (!isCash && effectiveMethod === 'MOBILE_BANKING' && bookingId) {
        const sslRes = await paymentApi.initSslCommerzPayment({
          bookingId,
          amount: amountToCharge,
          currency: 'BDT',
          customerName: guestName || 'Guest',
          customerEmail: guestEmail || 'guest@example.com',
          customerPhone: guestPhone || '01700000000',
          successUrl: `${origin}/my-bookings/${bookingId}/invoice?payment=success`,
          failUrl: `${origin}/my-bookings/${bookingId}/invoice?payment=failed`,
          cancelUrl: `${origin}/my-bookings/${bookingId}/invoice?payment=cancelled`,
        });

        const gatewayUrl =
          sslRes?.data?.data?.gatewayUrl ||
          sslRes?.data?.data?.GatewayPageURL ||
          sslRes?.data?.gatewayUrl;

        if (gatewayUrl) {
          sessionStorage.setItem(
            `pending_invoice_${bookingId}`,
            JSON.stringify(invoicePayload)
          );
          setIsConfirmModalOpen(false);
          window.location.assign(gatewayUrl);
          return;
        }
      }

      setIsConfirmModalOpen(false);

      if (bookingId) {
        sessionStorage.setItem(
          `pending_invoice_${bookingId}`,
          JSON.stringify(invoicePayload)
        );
        navigate(`/my-bookings/${bookingId}/invoice`, {
          replace: true,
          state: { booking: invoicePayload, bookingSuccess: true },
        });
      } else {
        navigate('/my-bookings', {
          state: { bookingSuccess: true, latestInvoice: invoicePayload },
        });
      }
    } catch (err) {
      setIsConfirmModalOpen(false);
      const status = err?.response?.status;
      const errData = err?.response?.data || {};
      const rawMsg =
        errData?.message || err?.message || 'বুকিং সম্পন্ন করা যায়নি।';
      const explicitDate =
        errData?.nextAvailableDate || errData?.availableFrom || '';

      const isBookedConflict =
        status === 409 ||
        /already booked|not available|unavailable|overlap/i.test(rawMsg);

      if (isBookedConflict) {
        showToast(
          'error',
          buildUnavailableToast(room, checkIn, checkOut, rawMsg, explicitDate),
          { showRoomsCta: true }
        );
      } else {
        showToast('error', rawMsg);
      }
    } finally {
      setIsProcessingGateway(false);
    }
  };

  if (isLoading && !room) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="h-80 animate-pulse rounded-2xl bg-base-200" />
      </div>
    );
  }

  const isSubmitting = createBookingMutation.isPending || isProcessingGateway;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {toast && (
        <div className="toast toast-top toast-end fixed inset-x-3 top-20 z-50 sm:inset-x-auto sm:right-6 sm:max-w-md">
          <div
            role="alert"
            className={`flex flex-col items-start gap-2.5 rounded-xl border px-4 py-3 shadow-2xl backdrop-blur-md ${
              toast.type === 'error'
                ? 'border-rose-400/60 bg-rose-950/95 text-rose-50'
                : toast.type === 'success'
                  ? 'border-emerald-400/60 bg-emerald-950/95 text-emerald-50'
                  : 'border-sky-400/60 bg-slate-900/95 text-sky-50'
            }`}
          >
            <div className="flex w-full items-start gap-2.5">
              {toast.type === 'error' ? (
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
              ) : toast.type === 'success' ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
              ) : (
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" />
              )}
              <span className="flex-1 text-xs font-medium leading-relaxed sm:text-sm">
                {toast.message}
              </span>
              <button
                type="button"
                onClick={() => setToast(null)}
                className="rounded-md px-1.5 py-0.5 text-xs text-white/75 transition hover:bg-white/10 hover:text-white"
                aria-label="Close notification"
              >
                ✕
              </button>
            </div>

            {toast.showRoomsCta && (
              <div className="flex w-full justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setToast(null);
                    navigate('/rooms', {
                      state: {
                        checkIn,
                        checkOut,
                        guests: adults + childrenCount,
                      },
                    });
                  }}
                  className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-amber-300"
                >
                  অন্য রুম দেখুন
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => navigate(-1)}
        className="btn btn-ghost btn-sm mb-6 gap-1.5"
      >
        <ArrowLeft className="h-4 w-4" />
        Back
      </button>

      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-base-content/60">
          Complete Reservation
        </p>
        <h1 className="mt-1 text-2xl font-bold sm:text-3xl">
          {room?.title || 'Book Your Stay'}
        </h1>
        {room?.location && (
          <p className="mt-1 text-sm text-base-content/70">{room.location}</p>
        )}
      </div>

      <form
        onSubmit={handleOpenConfirmModal}
        className="grid grid-cols-1 gap-8 lg:grid-cols-12"
      >
        <div className="space-y-6 lg:col-span-7">
          <div className="space-y-4 rounded-2xl border border-base-300 bg-base-100 p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-base font-bold">
              <Calendar className="h-4 w-4 text-base-content/70" />
              Dates & Guests
            </h2>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-base-content/80">
                  Check-in
                </span>
                <input
                  type="date"
                  required
                  value={checkIn}
                  onChange={(e) => {
                    const nextIn = e.target.value;
                    setCheckIn(nextIn);
                    if (checkOut && nextIn && checkOut <= nextIn) {
                      setCheckOut('');
                    }
                  }}
                  className="input input-bordered input-sm h-10 bg-base-100"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-base-content/80">
                  Check-out
                </span>
                <input
                  type="date"
                  required
                  min={checkIn || undefined}
                  value={checkOut}
                  onChange={(e) => setCheckOut(e.target.value)}
                  className="input input-bordered input-sm h-10 bg-base-100"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="flex flex-col gap-1 rounded-xl border border-base-300 bg-base-200/50 p-3">
                <span className="text-xs font-semibold text-base-content/80">Adults</span>
                <input
                  type="number"
                  min={1}
                  max={maxGuests || 6}
                  value={adults}
                  onChange={(e) => setAdults(Math.max(1, Number(e.target.value) || 1))}
                  className="input input-bordered input-sm bg-base-100"
                />
              </label>
              <label className="flex flex-col gap-1 rounded-xl border border-base-300 bg-base-200/50 p-3">
                <span className="text-xs font-semibold text-base-content/80">Children</span>
                <input
                  type="number"
                  min={0}
                  max={6}
                  value={childrenCount}
                  onChange={(e) => setChildrenCount(Math.max(0, Number(e.target.value) || 0))}
                  className="input input-bordered input-sm bg-base-100"
                />
              </label>
              <label className="flex flex-col gap-1 rounded-xl border border-base-300 bg-base-200/50 p-3">
                <span className="text-xs font-semibold text-base-content/80">
                  Pets (${petFeePerNight}/night)
                </span>
                <input
                  type="number"
                  min={0}
                  max={4}
                  value={pets}
                  onChange={(e) => setPets(Math.max(0, Number(e.target.value) || 0))}
                  className="input input-bordered input-sm bg-base-100"
                />
              </label>
            </div>

            <GuestDetailsSection
              currentUser={currentUser}
              primaryGuest={primaryGuest}
              setPrimaryGuest={setPrimaryGuest}
              adults={adults}
              setAdults={setAdults}
              childrenCount={childrenCount}
              setChildrenCount={setChildrenCount}
              pets={pets}
              setPets={setPets}
              extraAdults={extraAdults}
              setExtraAdults={setExtraAdults}
              childGuests={childGuests}
              setChildGuests={setChildGuests}
              maxGuests={maxGuests}
            />
          </div>

          <BillingPayment
            paymentOption={paymentOption}
            onPaymentOptionChange={setPaymentOption}
            paymentMethod={paymentMethod}
            onPaymentMethodChange={handlePaymentMethodChange}
            payableNow={payableNow}
          />

          <div className="rounded-2xl border border-base-300 bg-base-100 p-5 sm:p-6">
            <label className="flex flex-col gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-base-content/75">
                Special Requests (optional)
              </span>
              <textarea
                rows={3}
                value={specialRequests}
                onChange={(e) => setSpecialRequests(e.target.value)}
                placeholder="Early check-in, extra pillow, baby crib..."
                className="textarea textarea-bordered w-full rounded-xl bg-base-100 text-sm"
              />
            </label>
          </div>
        </div>

        <div className="space-y-4 lg:col-span-5 lg:sticky lg:top-24 lg:self-start">
          <BookingSummary
            room={room}
            nights={nights}
            adults={adults}
            childrenCount={childrenCount}
            pets={pets}
            petFeePerNight={petFeePerNight}
            paymentOption={paymentOption}
          />

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={handleCancelPayment}
              disabled={isSubmitting}
              className="btn btn-outline border-base-300 gap-1.5 sm:w-2/5"
            >
              <XCircle className="h-4 w-4" />
              Hand Cash
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="btn bg-neutral text-neutral-content hover:bg-neutral/90 font-semibold sm:w-3/5"
            >
              {isSubmitting
                ? 'Processing...'
                : paymentMethod === 'CASH' || paymentOption === 'PAY_LATER'
                  ? 'Review & Confirm Cash'
                  : `Review & Pay $${payableNow}`}
            </button>
          </div>
        </div>
      </form>

      <PaymentConfirmModal
        isOpen={isConfirmModalOpen}
        onClose={() => !isSubmitting && setIsConfirmModalOpen(false)}
        onConfirm={handleConfirmBookingAndPayment}
        isSubmitting={isSubmitting}
        room={room}
        checkIn={checkIn}
        checkOut={checkOut}
        nights={nights}
        adults={adults}
        childrenCount={childrenCount}
        pets={pets}
        totalAmount={totalAmount}
        payableNow={payableNow}
        paymentOption={paymentOption}
        paymentMethod={paymentMethod}
      />
    </div>
  );
}
