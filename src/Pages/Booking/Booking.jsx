import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion, MotionConfig } from 'framer-motion';
import {
  ArrowLeft,
  Calendar,
  Users,
  User,
  Mail,
  Phone,
  FileText,
  Baby,
  PawPrint,
  AlertTriangle,
} from 'lucide-react';
import { useRoomDetails } from '../../hooks/useStays';
import { useBookings, useCreateBooking } from '../../hooks/useBookings';
import {
  findBookingDateConflicts,
  isValidDateRange,
  readStoredBookings,
} from '../../utils/bookingDateConflict';
import BillingPayment from './BillingPayment';
import BookingSummary from './BookingSummary';

const PET_FEE_PER_NIGHT = 10;

const calculateNights = (checkIn, checkOut) => {
  if (!isValidDateRange(checkIn, checkOut)) return 1;
  const start = new Date(`${checkIn}T00:00:00Z`);
  const end = new Date(`${checkOut}T00:00:00Z`);
  const diffDays = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
  return diffDays > 0 ? diffDays : 1;
};

const Booking = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const roomId = searchParams.get('roomId') || 'deluxe-king-suite';
  const { data: stay, isLoading, isError } = useRoomDetails(roomId);
  const { data: queryBookings = [] } = useBookings();
  const { mutateAsync: createBooking, isPending } = useCreateBooking();

  const [checkIn, setCheckIn] = useState(searchParams.get('checkIn') || '');
  const [checkOut, setCheckOut] = useState(searchParams.get('checkOut') || '');
  const [adults, setAdults] = useState(2);
  const [childrenCount, setChildrenCount] = useState(0);
  const [petsCount, setPetsCount] = useState(0);

  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [specialRequest, setSpecialRequest] = useState('');

  const [paymentMethod, setPaymentMethod] = useState('bkash');
  const [paymentPlan, setPaymentPlan] = useState('full');
  const [accountNumber, setAccountNumber] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!checkIn) {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      setCheckIn(tomorrow.toISOString().split('T')[0]);
    }
    if (!checkOut) {
      const threeDaysLater = new Date();
      threeDaysLater.setDate(threeDaysLater.getDate() + 3);
      setCheckOut(threeDaysLater.toISOString().split('T')[0]);
    }
  }, [checkIn, checkOut]);

  const allBookings = useMemo(() => {
    const stored = readStoredBookings();
    const byId = new Map();

    for (const item of queryBookings) {
      if (item?.id != null) byId.set(String(item.id), item);
    }
    for (const item of stored) {
      if (item?.id != null) byId.set(String(item.id), item);
    }

    return Array.from(byId.values());
  }, [queryBookings]);

  const conflictingBookings = useMemo(
    () =>
      findBookingDateConflicts({
        bookings: allBookings,
        roomId: stay?.id,
        roomTitle: stay?.title,
        checkIn,
        checkOut,
      }),
    [allBookings, stay?.id, stay?.title, checkIn, checkOut]
  );

  const hasDateConflict = conflictingBookings.length > 0;

  const nights = useMemo(() => calculateNights(checkIn, checkOut), [checkIn, checkOut]);
  const subtotal = useMemo(() => (stay ? stay.price * nights : 0), [stay, nights]);
  const petFee = useMemo(
    () => (petsCount > 0 ? petsCount * PET_FEE_PER_NIGHT * nights : 0),
    [petsCount, nights]
  );
  const serviceFee = useMemo(() => Math.round((subtotal + petFee) * 0.05), [subtotal, petFee]);
  const totalAmount = subtotal + petFee + serviceFee;

  const guestsSummary = useMemo(() => {
    const parts = [`${adults} ${adults > 1 ? 'Adults' : 'Adult'}`];
    if (childrenCount > 0) parts.push(`${childrenCount} ${childrenCount > 1 ? 'Children' : 'Child'}`);
    if (petsCount > 0) parts.push(`${petsCount} ${petsCount > 1 ? 'Pets' : 'Pet'}`);
    return parts.join(', ');
  }, [adults, childrenCount, petsCount]);

  const isPayLater = paymentMethod === 'pay-later';

  const { paidAmount, dueAmount, paymentStatus } = useMemo(() => {
    if (isPayLater) {
      return { paidAmount: 0, dueAmount: totalAmount, paymentStatus: 'Pay Later (Due at Location)' };
    }
    if (paymentPlan === 'half') {
      const half = Math.ceil(totalAmount / 2);
      return { paidAmount: half, dueAmount: totalAmount - half, paymentStatus: 'Half Paid (50% Advance)' };
    }
    return { paidAmount: totalAmount, dueAmount: 0, paymentStatus: 'Paid (Full)' };
  }, [isPayLater, paymentPlan, totalAmount]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!guestName.trim() || !guestEmail.trim()) {
      setErrorMsg('Please enter your full name and email address.');
      return;
    }
    if (!isValidDateRange(checkIn, checkOut)) {
      setErrorMsg('Check-out date must be after the check-in date.');
      return;
    }

    const latestConflicts = findBookingDateConflicts({
      bookings: allBookings,
      roomId: stay?.id,
      roomTitle: stay?.title,
      checkIn,
      checkOut,
    });

    if (latestConflicts.length > 0) {
      const first = latestConflicts[0];
      setErrorMsg(
        `Selected dates overlap with existing reservation #${first.id} (${first.checkIn} to ${first.checkOut}). Please choose different dates.`
      );
      return;
    }

    if ((paymentMethod === 'bkash' || paymentMethod === 'nagad') && !accountNumber.trim()) {
      setErrorMsg(`Please enter your ${paymentMethod === 'bkash' ? 'bKash' : 'Nagad'} mobile number.`);
      return;
    }

    try {
      await createBooking({
        roomId: stay.id,
        roomTitle: stay.title,
        location: stay.location,
        image: stay.image,
        checkIn,
        checkOut,
        guests: guestsSummary,
        adults,
        children: childrenCount,
        pets: petsCount,
        nights,
        petFee,
        totalAmount,
        paidAmount,
        dueAmount,
        paymentMethod,
        paymentPlan: isPayLater ? 'pay-later' : paymentPlan,
        paymentStatus,
        accountNumber: isPayLater ? '' : accountNumber.trim(),
        transactionId: isPayLater ? '' : transactionId.trim(),
        guestName: guestName.trim(),
        guestEmail: guestEmail.trim(),
        guestPhone: guestPhone.trim(),
        specialRequest: specialRequest.trim(),
      });
      navigate('/my-bookings', { state: { bookingSuccess: true } });
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to complete your booking. Please try again.');
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-8 w-48 animate-pulse rounded-lg bg-base-200" />
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="h-96 animate-pulse rounded-2xl bg-base-200 lg:col-span-7" />
          <div className="h-80 animate-pulse rounded-2xl bg-base-200 lg:col-span-5" />
        </div>
      </div>
    );
  }

  if (isError || !stay) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold">Room not found for booking</h1>
        <Link to="/rooms" className="btn btn-primary btn-sm mt-5">
          Browse Rooms
        </Link>
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <div className="mb-6">
          <Link
            to={`/rooms/${stay.id}`}
            className="inline-flex items-center gap-2 text-sm font-medium text-base-content/75 transition hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to {stay.title}
          </Link>
          <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
            Confirm your reservation
          </h1>
          <p className="mt-1 text-sm text-base-content/70">
            Review dates, guests (including children or pets), and payment options.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="space-y-6 lg:col-span-7"
          >
            {errorMsg && (
              <div className="rounded-xl border border-error/30 bg-error/10 p-3.5 text-sm text-error">
                {errorMsg}
              </div>
            )}

            {hasDateConflict && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-warning/40 bg-warning/15 p-3.5 text-xs text-warning-content"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                <div>
                  <p className="font-semibold">Date conflict detected</p>
                  <p className="mt-0.5 opacity-90">
                    This room already has an active reservation (#{conflictingBookings[0].id}) from{' '}
                    {conflictingBookings[0].checkIn} to {conflictingBookings[0].checkOut}. Choose
                    different dates to continue.
                  </p>
                </div>
              </div>
            )}

            {/* 1. Dates & Travelers */}
            <div className="rounded-2xl border border-base-300 bg-base-200/45 p-6">
              <h2 className="text-lg font-semibold">1. Trip dates & travelers</h2>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-base-content/75">
                    <Calendar className="h-3.5 w-3.5 text-primary" />
                    Check-in
                  </label>
                  <input
                    type="date"
                    value={checkIn}
                    onChange={(e) => setCheckIn(e.target.value)}
                    className="input input-bordered w-full bg-base-100 text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-base-content/75">
                    <Calendar className="h-3.5 w-3.5 text-primary" />
                    Check-out
                  </label>
                  <input
                    type="date"
                    value={checkOut}
                    onChange={(e) => setCheckOut(e.target.value)}
                    className="input input-bordered w-full bg-base-100 text-sm"
                    required
                  />
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-base-300/80 bg-base-100 p-3.5">
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-base-content/75">
                    <Users className="h-3.5 w-3.5 text-primary" />
                    Adults
                  </label>
                  <select
                    value={adults}
                    onChange={(e) => setAdults(Number(e.target.value))}
                    className="select select-bordered select-sm w-full bg-base-200/40 text-sm"
                  >
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <option key={n} value={n}>{n} {n > 1 ? 'Adults' : 'Adult'}</option>
                    ))}
                  </select>
                </div>

                <div className="rounded-xl border border-base-300/80 bg-base-100 p-3.5">
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-base-content/75">
                    <Baby className="h-3.5 w-3.5 text-primary" />
                    Children
                  </label>
                  <select
                    value={childrenCount}
                    onChange={(e) => setChildrenCount(Number(e.target.value))}
                    className="select select-bordered select-sm w-full bg-base-200/40 text-sm"
                  >
                    {[0, 1, 2, 3, 4].map((n) => (
                      <option key={n} value={n}>
                        {n === 0 ? 'No Children' : `${n} ${n > 1 ? 'Children' : 'Child'}`}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="rounded-xl border border-base-300/80 bg-base-100 p-3.5">
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-base-content/75">
                    <PawPrint className="h-3.5 w-3.5 text-primary" />
                    Pets
                  </label>
                  <select
                    value={petsCount}
                    onChange={(e) => setPetsCount(Number(e.target.value))}
                    className="select select-bordered select-sm w-full bg-base-200/40 text-sm"
                  >
                    {[0, 1, 2, 3].map((n) => (
                      <option key={n} value={n}>
                        {n === 0 ? 'No Pets' : `${n} ${n > 1 ? 'Pets' : 'Pet'}`}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1 text-[10px] text-base-content/60">
                    ${PET_FEE_PER_NIGHT} / night per pet
                  </p>
                </div>
              </div>
            </div>

            {/* 2. Guest Information */}
            <div className="rounded-2xl border border-base-300 bg-base-200/45 p-6">
              <h2 className="text-lg font-semibold">2. Guest information</h2>
              <div className="mt-4 space-y-4">
                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-base-content/75">
                    <User className="h-3.5 w-3.5 text-primary" />
                    Full Name *
                  </label>
                  <input
                    type="text"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="e.g. Tanvir Hasan"
                    className="input input-bordered w-full bg-base-100 text-sm"
                    required
                  />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-base-content/75">
                      <Mail className="h-3.5 w-3.5 text-primary" />
                      Email Address *
                    </label>
                    <input
                      type="email"
                      value={guestEmail}
                      onChange={(e) => setGuestEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="input input-bordered w-full bg-base-100 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-base-content/75">
                      <Phone className="h-3.5 w-3.5 text-primary" />
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={guestPhone}
                      onChange={(e) => setGuestPhone(e.target.value)}
                      placeholder="+880 1XXX-XXXXXX"
                      className="input input-bordered w-full bg-base-100 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-base-content/75">
                    <FileText className="h-3.5 w-3.5 text-primary" />
                    Special Requests (Cribs, Pet Bowl, Quiet Floor...)
                  </label>
                  <textarea
                    rows={2}
                    value={specialRequest}
                    onChange={(e) => setSpecialRequest(e.target.value)}
                    placeholder="Baby crib, pet bed/bowl, early check-in..."
                    className="textarea textarea-bordered w-full bg-base-100 text-sm"
                  />
                </div>
              </div>
            </div>

            {/* 3. Billing & Payment Component */}
            <BillingPayment
              paymentMethod={paymentMethod}
              setPaymentMethod={setPaymentMethod}
              paymentPlan={paymentPlan}
              setPaymentPlan={setPaymentPlan}
              accountNumber={accountNumber}
              setAccountNumber={setAccountNumber}
              transactionId={transactionId}
              setTransactionId={setTransactionId}
              totalAmount={totalAmount}
              stayLocation={stay.location}
            />
          </motion.div>

          {/* Right Summary Component */}
          <div className="lg:col-span-5">
            <BookingSummary
              stay={stay}
              guestsSummary={guestsSummary}
              nights={nights}
              subtotal={subtotal}
              petFee={petFee}
              petsCount={petsCount}
              petFeePerNight={PET_FEE_PER_NIGHT}
              serviceFee={serviceFee}
              totalAmount={totalAmount}
              paymentMethod={paymentMethod}
              paidAmount={paidAmount}
              dueAmount={dueAmount}
              isPayLater={isPayLater}
              isPending={isPending || hasDateConflict}
            />
          </div>
        </form>
      </div>
    </MotionConfig>
  );
};

export default Booking;
