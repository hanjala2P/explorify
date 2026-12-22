import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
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
  Lock,
} from 'lucide-react';
import { useRoomDetails, useRoomReviews } from '../../hooks/useRooms';
import { useAuth } from '../../context/AuthContext';
import { canGuestLeaveReview } from '../../utils/frontDeskStorage';
import WishlistButton from '../../Components/Common/WishlistButton';

const API_BASE =
  import.meta?.env?.VITE_API_URL ||
  'https://hotel-backend-lemon-nine.vercel.app/api/v1';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80';

const LOCAL_REVIEWS_KEY = 'explorify_room_reviews_v1';

const readLocalRoomReviews = (roomId) => {
  if (typeof window === 'undefined' || !roomId) return [];
  try {
    const raw = localStorage.getItem(LOCAL_REVIEWS_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    const list = parsed?.[String(roomId)];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};

const writeLocalRoomReview = (roomId, review) => {
  if (typeof window === 'undefined' || !roomId) return [];
  try {
    const raw = localStorage.getItem(LOCAL_REVIEWS_KEY);
    const parsed = raw && typeof raw === 'string' ? JSON.parse(raw) : {};
    const map = parsed && typeof parsed === 'object' ? parsed : {};
    const current = Array.isArray(map[String(roomId)]) ? map[String(roomId)] : [];
    const next = [review, ...current];
    map[String(roomId)] = next;
    localStorage.setItem(LOCAL_REVIEWS_KEY, JSON.stringify(map));
    return next;
  } catch {
    return [review];
  }
};

const getPositiveNumber = (...candidates) => {
  for (const val of candidates) {
    const num = Number(val);
    if (Number.isFinite(num) && num > 0) return num;
  }
  return 0;
};

const getRoomImage = (stay) => {
  const candidates = [
    stay?.image,
    stay?.imageUrl,
    ...(Array.isArray(stay?.images) ? stay.images : []),
    ...(Array.isArray(stay?.category?.images) ? stay.category.images : []),
  ];
  return (
    candidates.find((src) => typeof src === 'string' && src.trim().length > 0) ||
    FALLBACK_IMAGE
  );
};

const RoomDetailsSkeleton = () => (
  <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
    <div className="flex items-center justify-between">
      <div className="h-5 w-32 animate-pulse rounded bg-base-300/75" />
      <div className="h-6 w-24 animate-pulse rounded-full bg-base-300/75" />
    </div>

    <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
      <div className="space-y-3">
        <div className="h-9 w-72 max-w-full animate-pulse rounded-lg bg-base-300/80 sm:w-96" />
        <div className="flex flex-wrap gap-4">
          <div className="h-4 w-32 animate-pulse rounded bg-base-300/65" />
          <div className="h-4 w-36 animate-pulse rounded bg-base-300/65" />
          <div className="h-4 w-28 animate-pulse rounded bg-base-300/65" />
        </div>
      </div>
      <div className="flex items-center gap-2.5">
        <div className="h-10 w-10 animate-pulse rounded-full bg-base-300/75" />
        <div className="h-10 w-36 animate-pulse rounded-xl bg-base-300/75" />
      </div>
    </div>

    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-8">
        <div className="h-72 w-full animate-pulse rounded-2xl bg-base-300/70 sm:h-96 lg:h-[430px]" />

        <div className="space-y-4 rounded-2xl border border-base-300 bg-base-200/45 p-6">
          <div className="h-6 w-40 animate-pulse rounded bg-base-300/75" />
          <div className="h-4 w-full animate-pulse rounded bg-base-300/60" />
          <div className="h-4 w-5/6 animate-pulse rounded bg-base-300/60" />
          <div className="grid grid-cols-1 gap-3 pt-3 sm:grid-cols-2">
            <div className="h-16 animate-pulse rounded-xl bg-base-300/65" />
            <div className="h-16 animate-pulse rounded-xl bg-base-300/65" />
          </div>
        </div>

        <div className="space-y-4 rounded-2xl border border-base-300 bg-base-200/45 p-6">
          <div className="h-6 w-44 animate-pulse rounded bg-base-300/75" />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-11 animate-pulse rounded-xl bg-base-300/65" />
            ))}
          </div>
        </div>
      </div>

      <div className="lg:col-span-4">
        <div className="space-y-4 rounded-2xl border border-base-300 bg-base-200/60 p-6">
          <div className="flex items-center justify-between border-b border-base-300/70 pb-4">
            <div className="h-8 w-28 animate-pulse rounded bg-base-300/80" />
            <div className="h-4 w-24 animate-pulse rounded bg-base-300/65" />
          </div>
          <div className="h-12 w-full animate-pulse rounded-xl bg-base-300/70" />
          <div className="h-12 w-full animate-pulse rounded-xl bg-base-300/70" />
          <div className="h-12 w-full animate-pulse rounded-xl bg-base-300/70" />
          <div className="h-11 w-full animate-pulse rounded-xl bg-base-300/85" />
        </div>
      </div>
    </div>
  </div>
);

const RoomDetails = () => {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const reviewsSectionRef = useRef(null);

  const { user, isAuthenticated } = useAuth();
  const { data: stay, isLoading, isError } = useRoomDetails(id);
  const { data: apiReviews = [], refetch: refetchReviews } = useRoomReviews(id);

  const [checkInDate, setCheckInDate] = useState('');
  const [checkOutDate, setCheckOutDate] = useState('');
  const [guestCount, setGuestCount] = useState('2 Guests');
  const [bookingError, setBookingError] = useState('');

  const [localReviews, setLocalReviews] = useState(() => readLocalRoomReviews(id));
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [reviewNotice, setReviewNotice] = useState('');

  const stayId = stay?.id ?? stay?._id ?? id;
  const roomNumber = stay?.roomNumber || '';

  const [reviewEligible, setReviewEligible] = useState(() =>
    canGuestLeaveReview({
      roomId: stayId,
      roomNumber,
      guestEmail: user?.email,
    })
  );

  useEffect(() => {
    setLocalReviews(readLocalRoomReviews(stayId));
  }, [stayId]);

  useEffect(() => {
    const syncEligibility = () => {
      setReviewEligible(
        canGuestLeaveReview({
          roomId: stayId,
          roomNumber,
          guestEmail: user?.email,
        })
      );
    };
    syncEligibility();
    window.addEventListener('frontdesk:updated', syncEligibility);
    window.addEventListener('storage', syncEligibility);
    return () => {
      window.removeEventListener('frontdesk:updated', syncEligibility);
      window.removeEventListener('storage', syncEligibility);
    };
  }, [stayId, roomNumber, user?.email]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('review') === '1' || location.hash === '#reviews') {
      reviewsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [location.search, location.hash, stayId]);

  const combinedReviews = useMemo(() => {
    const baseApi = Array.isArray(apiReviews) ? apiReviews : [];
    const seen = new Set(
      baseApi.map((r) => String(r?.id ?? r?._id ?? `${r?.comment || ''}-${r?.date || ''}`))
    );
    const extras = localReviews.filter(
      (r) => !seen.has(String(r?.id ?? r?._id ?? `${r?.comment || ''}-${r?.date || ''}`))
    );
    return [...extras, ...baseApi];
  }, [apiReviews, localReviews]);

  const maxGuests =
    getPositiveNumber(
      stay?.guests,
      stay?.maxGuests,
      stay?.category?.maxGuests,
      stay?.roomCategory?.maxGuests
    ) || 2;
  const guestOptions = Array.from(
    { length: Math.max(4, maxGuests) },
    (_, idx) => `${idx + 1} ${idx === 0 ? 'Guest' : 'Guests'}`
  );
  const stayPrice = getPositiveNumber(
    stay?.price,
    stay?.basePrice,
    stay?.pricePerNight,
    stay?.category?.basePrice,
    stay?.roomCategory?.basePrice
  );
  const stayImage = getRoomImage(stay);
  const rawCategory = stay?.type || stay?.category || stay?.roomCategory;
  const stayType =
    typeof rawCategory === 'string'
      ? rawCategory
      : rawCategory?.name || 'Room';
  const stayRating = stay?.rating ?? stay?.averageRating ?? 4.8;
  const reviewsCount = Math.max(
    Number(stay?.reviewsCount || 0),
    combinedReviews.length
  );
  const stayLocation =
    stay?.location ||
    [stay?.property?.city, stay?.property?.country].filter(Boolean).join(', ') ||
    stay?.property?.name ||
    stay?.city ||
    'Location not specified';

  useEffect(() => {
    const count = getPositiveNumber(
      stay?.guests,
      stay?.maxGuests,
      stay?.category?.maxGuests,
      stay?.roomCategory?.maxGuests
    );
    if (count > 0) {
      setGuestCount(`${count} ${count > 1 ? 'Guests' : 'Guest'}`);
    }
  }, [stay]);

  const handleProceedBooking = (e) => {
    e.preventDefault();
    setBookingError('');
    if (!stay) return;

    if (checkInDate && checkOutDate && checkOutDate <= checkInDate) {
      setBookingError('Check-out date must be after check-in date.');
      return;
    }

    const normalizedStay = {
      ...stay,
      id: stayId,
      _id: stayId,
      price: stayPrice,
      pricePerNight: stayPrice,
      location: stayLocation,
      image: stayImage,
    };

    const params = new URLSearchParams();
    params.set('roomId', String(stayId));
    if (checkInDate) params.set('checkIn', checkInDate);
    if (checkOutDate) params.set('checkOut', checkOutDate);
    params.set('guests', guestCount);

    navigate(`/booking?${params.toString()}`, {
      state: {
        roomId: stayId,
        room: normalizedStay,
        price: stayPrice,
        checkIn: checkInDate,
        checkOut: checkOutDate,
        guests: guestCount,
      },
    });
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewEligible || !comment.trim() || reviewSubmitting) return;

    setReviewError('');
    setReviewNotice('');
    setReviewSubmitting(true);

    const authorName =
      user?.fullName || user?.name || user?.email || 'Verified Guest';
    const payload = {
      rating: Number(rating),
      comment: comment.trim(),
    };

    try {
      const token =
        localStorage.getItem('accessToken') ||
        localStorage.getItem('token') ||
        sessionStorage.getItem('accessToken');

      const res = await fetch(`${API_BASE}/rooms/${stayId}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });

      const localEntry = {
        id: `rev_${Date.now()}`,
        author: authorName,
        rating: payload.rating,
        comment: payload.comment,
        date: new Date().toISOString().slice(0, 10),
      };
      const updatedLocal = writeLocalRoomReview(stayId, localEntry);
      setLocalReviews(updatedLocal);

      if (res.ok) {
        await refetchReviews?.();
        setReviewNotice('Thank you! Your review has been published.');
      } else {
        setReviewNotice('Review saved locally for this room.');
      }

      setComment('');
      setRating(5);
    } catch {
      const localEntry = {
        id: `rev_${Date.now()}`,
        author: authorName,
        rating: payload.rating,
        comment: payload.comment,
        date: new Date().toISOString().slice(0, 10),
      };
      setLocalReviews(writeLocalRoomReview(stayId, localEntry));
      setComment('');
      setRating(5);
      setReviewNotice('Review saved locally for this room.');
    } finally {
      setReviewSubmitting(false);
    }
  };

  if (isLoading) {
    return <RoomDetailsSkeleton />;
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
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/rooms"
            className="inline-flex items-center gap-2 text-sm font-medium text-base-content/75 transition hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to all stays
          </Link>

          <span className="badge badge-primary badge-outline font-semibold">
            {stayType}
          </span>
        </div>

        <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-4xl">
              {stay.title}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-base-content/70">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-4 w-4 text-primary" />
                {stayLocation}
              </span>
              <span className="inline-flex items-center gap-1">
                <BedDouble className="h-4 w-4 text-primary" />
                {stay.beds || '1 Queen Bed'}
                {stay.size ? ` • ${stay.size}` : ''}
              </span>
              <span className="inline-flex items-center gap-1">
                <Users className="h-4 w-4 text-primary" />
                Up to {maxGuests} {maxGuests > 1 ? 'Guests' : 'Guest'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <WishlistButton
              stay={{ ...stay, id: stayId, price: stayPrice, location: stayLocation }}
            />
            <div className="flex items-center gap-2 rounded-xl border border-base-300 bg-base-200/60 px-3.5 py-2 text-sm">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              <span className="font-bold">{Number(stayRating).toFixed(1)}</span>
              <span className="text-base-content/65">
                ({reviewsCount} guest reviews)
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="space-y-8 lg:col-span-8"
          >
            <div className="overflow-hidden rounded-2xl border border-base-300 bg-base-200">
              <img
                src={stayImage}
                alt={stay.title}
                className="h-72 w-full object-cover sm:h-96 lg:h-[430px]"
              />
            </div>

            <div className="rounded-2xl border border-base-300 bg-base-200/45 p-6">
              <h2 className="text-xl font-semibold">About this stay</h2>
              <p className="mt-2.5 text-sm leading-relaxed text-base-content/80 sm:text-base">
                {stay.description ||
                  stay.property?.description ||
                  'Comfortable room managed via admin dashboard.'}
              </p>

              <div className="mt-5 grid grid-cols-1 gap-3 border-t border-base-300/70 pt-5 sm:grid-cols-2">
                <div className="rounded-xl border border-base-300/80 bg-base-100 p-3.5">
                  <p className="text-xs font-medium text-base-content/60">Check-in</p>
                  <p className="mt-0.5 text-sm font-semibold">
                    {stay.checkIn || '2:00 PM'} onwards
                  </p>
                </div>
                <div className="rounded-xl border border-base-300/80 bg-base-100 p-3.5">
                  <p className="text-xs font-medium text-base-content/60">Check-out</p>
                  <p className="mt-0.5 text-sm font-semibold">
                    Until {stay.checkOut || '12:00 PM'}
                  </p>
                </div>
              </div>
            </div>

            {stay.amenities?.length > 0 && (
              <div className="rounded-2xl border border-base-300 bg-base-200/45 p-6">
                <h2 className="text-xl font-semibold">Included amenities</h2>
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
                  {stay.amenities.map((amenity) => (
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
            )}

            {stay.highlights?.length > 0 && (
              <div className="rounded-2xl border border-base-300 bg-base-200/45 p-6">
                <h2 className="flex items-center gap-2 text-xl font-semibold">
                  <Sparkles className="h-5 w-5 text-primary" />
                  Why guests pick this stay
                </h2>
                <ul className="mt-4 space-y-2.5 text-sm text-base-content/80">
                  {stay.highlights.map((point) => (
                    <li key={point} className="flex items-start gap-2.5">
                      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div
              id="reviews"
              ref={reviewsSectionRef}
              className="rounded-2xl border border-base-300 bg-base-200/45 p-6 space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-xl font-semibold">
                  <MessageSquareQuote className="h-5 w-5 text-primary" />
                  Recent guest feedback ({combinedReviews.length})
                </h2>

                {reviewEligible && (
                  <span className="badge badge-success badge-sm gap-1">
                    <Star className="h-3 w-3" /> Paid · Review Unlocked
                  </span>
                )}
              </div>

              {!isAuthenticated ? (
                <div className="rounded-xl border border-dashed border-base-300 bg-base-100 p-4 text-xs text-base-content/75">
                  Please log in to check your payment status and leave a review.
                </div>
              ) : !reviewEligible ? (
                <div className="flex items-center gap-2.5 rounded-xl border border-base-300 bg-base-100 p-4 text-xs text-base-content/75">
                  <Lock className="h-4 w-4 shrink-0 text-base-content/60" />
                  <span>
                    Complete payment for this room (via My Bookings or hand cash at reception) to unlock the review form.
                  </span>
                </div>
              ) : (
                <form
                  onSubmit={handleReviewSubmit}
                  className="space-y-3 rounded-xl border border-base-300 bg-base-100 p-4"
                >
                  {reviewError && (
                    <p className="text-xs font-medium text-error">{reviewError}</p>
                  )}
                  {reviewNotice && (
                    <p className="text-xs font-medium text-success">{reviewNotice}</p>
                  )}

                  <div className="flex items-center gap-3">
                    <label className="text-xs font-semibold">Rating:</label>
                    <select
                      value={rating}
                      onChange={(e) => setRating(e.target.value)}
                      className="select select-bordered select-xs bg-base-100"
                    >
                      {[5, 4, 3, 2, 1].map((n) => (
                        <option key={n} value={n}>
                          {n} Stars
                        </option>
                      ))}
                    </select>
                  </div>

                  <textarea
                    rows={3}
                    required
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share your experience staying in this room..."
                    className="textarea textarea-bordered w-full bg-base-100 text-sm"
                  />

                  <button
                    type="submit"
                    disabled={reviewSubmitting}
                    className="btn btn-primary btn-sm"
                  >
                    {reviewSubmitting ? 'Submitting...' : 'Submit Review'}
                  </button>
                </form>
              )}

              {combinedReviews.length === 0 ? (
                <p className="text-sm text-base-content/70">
                  Verified guest feedback is being updated for this stay.
                </p>
              ) : (
                <div className="space-y-3">
                  {combinedReviews.map((rev, idx) => (
                    <div
                      key={rev.id ?? rev._id ?? idx}
                      className="rounded-xl border border-base-300/80 bg-base-100 p-4"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-base-content">
                          {rev.author || rev.user?.name || 'Guest'}
                        </span>
                        <span className="inline-flex items-center gap-1 text-base-content/70">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          {rev.rating || 5}
                          {rev.date ? ` • ${rev.date}` : ''}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-base-content/80">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>

          <div className="lg:col-span-4">
            <div className="sticky top-24 rounded-2xl border border-base-300 bg-base-200/60 p-6 shadow-sm">
              <div className="flex items-baseline justify-between border-b border-base-300/70 pb-4">
                <div>
                  <span className="text-2xl font-bold text-primary">${stayPrice}</span>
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
                    onChange={(e) => {
                      const nextIn = e.target.value;
                      setCheckInDate(nextIn);
                      setBookingError('');
                      if (checkOutDate && nextIn && checkOutDate <= nextIn) {
                        setCheckOutDate('');
                      }
                    }}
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
                    min={checkInDate || undefined}
                    value={checkOutDate}
                    onChange={(e) => {
                      setCheckOutDate(e.target.value);
                      setBookingError('');
                    }}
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
                    {guestOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                {bookingError && (
                  <p className="rounded-lg bg-error/10 px-3 py-2 text-xs font-medium text-error">
                    {bookingError}
                  </p>
                )}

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
