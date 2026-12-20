import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion, MotionConfig } from 'framer-motion';
import {
  ArrowLeft,
  Star,
  MapPin,
  Users,
  BedDouble,
  CheckCircle2,
  Calendar,
  ShieldCheck,
  Sparkles,
  MessageSquareQuote,
} from 'lucide-react';
import { useRoomDetails, useRoomReviews } from '../../hooks/useStays';
import WishlistButton from '../../Components/Common/WishlistButton';

const RoomDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data: stay, isLoading, isError } = useRoomDetails(id);
  const { data: reviews = [] } = useRoomReviews(id);

  const [checkInDate, setCheckInDate] = useState('');
  const [checkOutDate, setCheckOutDate] = useState('');
  const [guestCount, setGuestCount] = useState('2 Guests');

  useEffect(() => {
    if (stay?.guests) {
      setGuestCount(`${stay.guests} ${stay.guests > 1 ? 'Guests' : 'Guest'}`);
    }
  }, [stay]);

  const handleProceedBooking = (e) => {
    e.preventDefault();
    if (!stay) return;

    const params = new URLSearchParams();
    params.set('roomId', stay.id);
    if (checkInDate) params.set('checkIn', checkInDate);
    if (checkOutDate) params.set('checkOut', checkOutDate);
    params.set('guests', guestCount);

    navigate(`/booking?${params.toString()}`);
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-8 w-44 animate-pulse rounded-lg bg-base-200" />
        <div className="h-96 animate-pulse rounded-2xl bg-base-200" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="h-64 animate-pulse rounded-2xl bg-base-200 lg:col-span-8" />
          <div className="h-64 animate-pulse rounded-2xl bg-base-200 lg:col-span-4" />
        </div>
      </div>
    );
  }

  if (isError || !stay) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold">Stay not found</h1>
        <p className="mt-2 text-sm text-base-content/70">
          We couldn’t find details for this room. Browse all available stays below.
        </p>
        <Link to="/rooms" className="btn btn-primary btn-sm mt-5">
          Back to Rooms
        </Link>
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        {/* Top Back & Type Badge */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/rooms"
            className="inline-flex items-center gap-2 text-sm font-medium text-base-content/75 transition hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to all stays
          </Link>

          <span className="badge badge-primary badge-outline font-semibold">
            {stay.type}
          </span>
        </div>

        {/* Title & Rating Header */}
        <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-4xl">
              {stay.title}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-base-content/70">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-4 w-4 text-primary" />
                {stay.location}
              </span>
              <span className="inline-flex items-center gap-1">
                <BedDouble className="h-4 w-4 text-primary" />
                {stay.beds} • {stay.size}
              </span>
              <span className="inline-flex items-center gap-1">
                <Users className="h-4 w-4 text-primary" />
                Up to {stay.guests} {stay.guests > 1 ? 'Guests' : 'Guest'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <WishlistButton stay={stay} />
            <div className="flex items-center gap-2 rounded-xl border border-base-300 bg-base-200/60 px-3.5 py-2 text-sm">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              <span className="font-bold">{stay.rating}</span>
              <span className="text-base-content/65">
                ({stay.reviewsCount} guest reviews)
              </span>
            </div>
          </div>
        </div>

        {/* Main 8 + 4 Grid */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left 8 Columns */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="space-y-8 lg:col-span-8"
          >
            {/* Hero Photo */}
            <div className="overflow-hidden rounded-2xl border border-base-300 bg-base-200">
              <img
                src={stay.image}
                alt={stay.title}
                className="h-72 w-full object-cover sm:h-96 lg:h-[430px]"
              />
            </div>

            {/* Description & Check-in/out */}
            <div className="rounded-2xl border border-base-300 bg-base-200/45 p-6">
              <h2 className="text-xl font-semibold">About this stay</h2>
              <p className="mt-2.5 text-sm leading-relaxed text-base-content/80 sm:text-base">
                {stay.description}
              </p>

              <div className="mt-5 grid grid-cols-1 gap-3 border-t border-base-300/70 pt-5 sm:grid-cols-2">
                <div className="rounded-xl border border-base-300/80 bg-base-100 p-3.5">
                  <p className="text-xs font-medium text-base-content/60">Check-in</p>
                  <p className="mt-0.5 text-sm font-semibold">{stay.checkIn} onwards</p>
                </div>
                <div className="rounded-xl border border-base-300/80 bg-base-100 p-3.5">
                  <p className="text-xs font-medium text-base-content/60">Check-out</p>
                  <p className="mt-0.5 text-sm font-semibold">Until {stay.checkOut}</p>
                </div>
              </div>
            </div>

            {/* Amenities */}
            <div className="rounded-2xl border border-base-300 bg-base-200/45 p-6">
              <h2 className="text-xl font-semibold">Included amenities</h2>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
                {stay.amenities?.map((amenity) => (
                  <div
                    key={amenity}
                    className="flex items-center gap-2.5 rounded-xl border border-base-300/70 bg-base-100 px-3.5 py-2.5 text-sm"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                    <span>{amenity}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Highlights */}
            <div className="rounded-2xl border border-base-300 bg-base-200/45 p-6">
              <h2 className="flex items-center gap-2 text-xl font-semibold">
                <Sparkles className="h-5 w-5 text-primary" />
                Why guests pick this stay
              </h2>
              <ul className="mt-4 space-y-2.5 text-sm text-base-content/80">
                {stay.highlights?.map((point) => (
                  <li key={point} className="flex items-start gap-2.5">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Guest Reviews */}
            <div className="rounded-2xl border border-base-300 bg-base-200/45 p-6">
              <h2 className="flex items-center gap-2 text-xl font-semibold">
                <MessageSquareQuote className="h-5 w-5 text-primary" />
                Recent guest feedback
              </h2>

              {reviews.length === 0 ? (
                <p className="mt-3 text-sm text-base-content/70">
                  Verified guest feedback is being updated for this stay.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="rounded-xl border border-base-300/80 bg-base-100 p-4"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-base-content">
                          {rev.author}
                        </span>
                        <span className="inline-flex items-center gap-1 text-base-content/70">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          {rev.rating} • {rev.date}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-base-content/80">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>

          {/* Right 4 Columns: Sticky Booking Card */}
          <div className="lg:col-span-4">
            <div className="sticky top-24 rounded-2xl border border-base-300 bg-base-200/60 p-6 shadow-sm">
              <div className="flex items-baseline justify-between border-b border-base-300/70 pb-4">
                <div>
                  <span className="text-2xl font-bold text-primary">${stay.price}</span>
                  <span className="text-xs text-base-content/70"> / night</span>
                </div>
                <span className="text-xs font-medium text-base-content/70">
                  Instant confirmation
                </span>
              </div>

              <form onSubmit={handleProceedBooking} className="mt-5 space-y-4">
                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-base-content/75">
                    <Calendar className="h-3.5 w-3.5 text-primary" />
                    Check-in Date
                  </label>
                  <input
                    type="date"
                    value={checkInDate}
                    onChange={(e) => setCheckInDate(e.target.value)}
                    className="input input-bordered w-full bg-base-100 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-base-content/75">
                    <Calendar className="h-3.5 w-3.5 text-primary" />
                    Check-out Date
                  </label>
                  <input
                    type="date"
                    value={checkOutDate}
                    onChange={(e) => setCheckOutDate(e.target.value)}
                    className="input input-bordered w-full bg-base-100 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-base-content/75">
                    <Users className="h-3.5 w-3.5 text-primary" />
                    Guests
                  </label>
                  <select
                    value={guestCount}
                    onChange={(e) => setGuestCount(e.target.value)}
                    className="select select-bordered w-full bg-base-100 text-sm"
                  >
                    <option value="1 Guest">1 Guest</option>
                    <option value="2 Guests">2 Guests</option>
                    <option value="3 Guests">3 Guests</option>
                    <option value="4 Guests">4 Guests</option>
                  </select>
                </div>

                <button type="submit" className="btn btn-primary w-full font-semibold">
                  Reserve This Stay
                </button>
              </form>

              <p className="mt-4 text-center text-xs text-base-content/65">
                Review full price breakdown on the next step before confirming.
              </p>
            </div>
          </div>
        </div>
      </div>
    </MotionConfig>
  );
};

export default RoomDetails;
