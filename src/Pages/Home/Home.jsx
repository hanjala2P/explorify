import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, MotionConfig } from 'framer-motion';
import { useQueryClient } from '@tanstack/react-query';
import {
  Search,
  Calendar,
  Users,
  MapPin,
  Wifi,
  Coffee,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  Star,
  CreditCard,
  Banknote,
  PawPrint,
  Check,
  Send,
  BedDouble,
  Heart,
} from 'lucide-react';
import { useFeaturedStays, usePerks } from '../../hooks/useRooms';
import { useWishlist } from '../../hooks/useWishlist';
import GuestReviews from './GuestReviews';
import AboutUs from '../../Components/Common/AboutUs';
import FaqSection from '../../Components/Common/FaqSection';
import ContactUs from '../../Components/Common/ContactUs';

const iconMap = {
  Wifi,
  Coffee,
  ShieldCheck,
  Sparkles,
};

const FALLBACK_ROOM_IMAGE =
  'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=80';

const heroSlides = [
  {
    id: 'suite',
    badge: 'Boutique Suites & Escapes',
    title: 'Find a place that feels like your kind of escape.',
    subtitle:
      'Book comfortable hotel suites or budget-friendly hostel beds with clear dates, half payment or pay-later cash options, and smooth check-ins.',
    image:
      'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1600&q=80',
    tag: 'Private Suites • Family & Pet Ready',
    presetGuests: '2 Guests',
  },
  {
    id: 'hostel',
    badge: 'Social Hostel Pods & Lounges',
    title: 'Meet fellow travelers without giving up comfort.',
    subtitle:
      'Clean pods, high-speed workspace corners, and flexible billing via Stripe, bKash, Nagad, or hand cash at check-in.',
    image:
      'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1600&q=80',
    tag: 'Solo & Backpacker Friendly',
    presetGuests: '1 Guest',
  },
  {
    id: 'getaway',
    badge: 'Weekend Getaways & Retreats',
    title: 'Slow mornings, scenic views, zero booking friction.',
    subtitle:
      'Filter by city, bring children or pets effortlessly, and manage every reservation from your personal profile.',
    image:
      'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1600&q=80',
    tag: 'Flexible Dates • Free 24h Cancellation',
    presetGuests: '3 Guests',
  },
];

const dummyCuratedStays = [
  {
    id: 'dummy-1',
    tag: 'POPULAR PICK',
    title: 'Oceanview Deluxe Suite',
    subtitle: 'King bed · Balcony · Breakfast included',
    price: '$145 / night',
    to: '/rooms',
  },
  {
    id: 'dummy-2',
    tag: 'FAMILY CHOICE',
    title: 'Garden Courtyard Loft',
    subtitle: '2 bedrooms · Quiet lane · Late checkout',
    price: '$190 / night',
    to: '/rooms',
  },
  {
    id: 'dummy-3',
    tag: 'EXPRESS STAY',
    title: 'City Center Studio',
    subtitle: 'Workspace · Fast Wi-Fi · Instant invoice',
    price: '$95 / night',
    to: '/rooms',
  },
];

const bookingSteps = [
  {
    step: '01',
    title: 'Customize dates, guests & pets',
    desc: 'Pick check-in/out dates and specify adults, children, or pets so room readiness and pet fees stay transparent.',
    icon: PawPrint,
  },
  {
    step: '02',
    title: 'Pay your way—online or at location',
    desc: 'Pay in full or 50% advance via Stripe, bKash, or Nagad—or choose Pay Later to pay in hand cash on arrival.',
    icon: CreditCard,
  },
  {
    step: '03',
    title: 'Track & manage in one click',
    desc: 'Inspect full booking receipts in My Bookings, update your traveler profile, or cancel cleanly if plans shift.',
    icon: Banknote,
  },
];

const getStayLocation = (stay) =>
  stay?.location ||
  [stay?.property?.city, stay?.property?.country].filter(Boolean).join(', ') ||
  stay?.property?.name ||
  stay?.city ||
  'Location not specified';

const getStayPrice = (stay) => {
  const candidates = [
    stay?.price,
    stay?.basePrice,
    stay?.pricePerNight,
    stay?.category?.basePrice,
    stay?.roomCategory?.basePrice,
  ];
  for (const val of candidates) {
    const num = Number(val);
    if (Number.isFinite(num) && num > 0) return num;
  }
  return 0;
};

const getStayImage = (stay) => {
  const candidates = [
    stay?.image,
    stay?.imageUrl,
    ...(Array.isArray(stay?.images) ? stay.images : []),
    ...(Array.isArray(stay?.category?.images) ? stay.category.images : []),
  ];
  return candidates.find((src) => typeof src === 'string' && src.trim().length > 0) || '';
};

const Home = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [destination, setDestination] = useState('');
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [guests, setGuests] = useState('2 Guests');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [pendingWishlistId, setPendingWishlistId] = useState(null);

  const { isSaved, toggleWishlist, refreshWishlist, syncing } = useWishlist();

  const activeSlide = heroSlides[activeSlideIndex];

  useEffect(() => {
    if (isPaused || heroSlides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveSlideIndex((prev) => (prev + 1) % heroSlides.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [isPaused]);

  const {
    data: featuredStays = [],
    isLoading: staysLoading,
    isError: staysError,
  } = useFeaturedStays();

  const { data: perks = [] } = usePerks();

  const handleToggleWishlistIcon = async (e, payload, stayId) => {
    e.preventDefault();
    e.stopPropagation();
    if (!stayId || pendingWishlistId === stayId) return;

    setPendingWishlistId(stayId);
    try {
      await toggleWishlist(payload);
      await queryClient.invalidateQueries({ queryKey: ['wishlist'] });
      if (typeof refreshWishlist === 'function') {
        await refreshWishlist();
      }
    } finally {
      setPendingWishlistId(null);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (destination.trim()) params.set('location', destination.trim());
    if (checkIn) params.set('checkIn', checkIn);
    if (checkOut) params.set('checkOut', checkOut);
    if (guests) params.set('guests', guests);

    navigate(`/rooms${params.toString() ? `?${params.toString()}` : ''}`);
  };

  const handleSelectSlide = (idx) => {
    setActiveSlideIndex(idx);
    setGuests(heroSlides[idx].presetGuests);
  };

  const handleNewsletterSubmit = (e) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubscribed(true);
    setNewsletterEmail('');
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="bg-base-100 text-base-content">
        {/* Animated Motion Hero & Search Bar */}
        <section
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          className="relative overflow-hidden border-b border-base-300/60 bg-slate-950 text-white"
        >
          <motion.img
            key={activeSlide.id}
            src={activeSlide.image}
            alt={activeSlide.title}
            initial={{ scale: 1.04, opacity: 0.25 }}
            animate={{ scale: [1.04, 1.12, 1.06], opacity: 0.42 }}
            transition={{
              scale: { duration: 16, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' },
              opacity: { duration: 0.6 },
            }}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          />

          <motion.div
            animate={{ x: [0, 25, 0], y: [0, -15, 0] }}
            transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-primary/25 blur-3xl"
          />
          <motion.div
            animate={{ x: [0, -20, 0], y: [0, 20, 0] }}
            transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute -right-20 bottom-10 h-80 w-80 rounded-full bg-amber-400/15 blur-3xl"
          />

          <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
            <div className="grid grid-cols-1 items-end gap-8 lg:grid-cols-12">
              <motion.div
                key={`copy-${activeSlide.id}`}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: 'easeOut' }}
                className="space-y-4 lg:col-span-8"
              >
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/15 px-3.5 py-1 text-xs font-semibold text-amber-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  {activeSlide.badge}
                </span>

                <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">
                  {activeSlide.title}
                </h1>

                <p className="max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
                  {activeSlide.subtitle}
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {heroSlides.map((slide, idx) => (
                    <button
                      key={slide.id}
                      type="button"
                      onClick={() => handleSelectSlide(idx)}
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                        idx === activeSlideIndex
                          ? 'border-primary bg-primary text-primary-content shadow-sm'
                          : 'border-white/20 bg-white/10 text-slate-200 hover:border-white/40 hover:bg-white/15'
                      }`}
                    >
                      {slide.id === 'suite'
                        ? 'Boutique Suites'
                        : slide.id === 'hostel'
                          ? 'Hostel Pods'
                          : 'Scenic Getaways'}
                    </button>
                  ))}
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.4, delay: 0.1 }}
                className="hidden rounded-2xl border border-white/15 bg-slate-900/75 p-4 backdrop-blur-md lg:block lg:col-span-4"
              >
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span className="font-semibold text-amber-300">{activeSlide.tag}</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-white">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    4.8
                  </span>
                </div>
                <p className="mt-2 text-sm font-medium text-white">
                  Stripe, bKash, Nagad & Hand Cash ready
                </p>
                <p className="mt-1 text-xs text-slate-300/85">
                  Pay 50% advance or settle at the front desk upon check-in.
                </p>
              </motion.div>
            </div>

            <motion.form
              onSubmit={handleSearch}
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.12, ease: 'easeOut' }}
              className="mt-8 grid grid-cols-1 gap-3 rounded-2xl border border-base-300/40 bg-base-100 p-3 text-base-content shadow-xl transition hover:shadow-2xl sm:grid-cols-2 lg:grid-cols-12 lg:items-end lg:p-4"
            >
              <div className="lg:col-span-4">
                <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-base-content/70">
                  <MapPin className="h-3.5 w-3.5 text-primary" />
                  Destination or Stay
                </label>
                <input
                  type="text"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="Where are you heading?"
                  className="input input-bordered w-full bg-base-100 text-sm transition focus:border-primary"
                />
              </div>

              <div className="lg:col-span-2">
                <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-base-content/70">
                  <Calendar className="h-3.5 w-3.5 text-primary" />
                  Check-in
                </label>
                <input
                  type="date"
                  value={checkIn}
                  onChange={(e) => setCheckIn(e.target.value)}
                  className="input input-bordered w-full bg-base-100 text-sm transition focus:border-primary"
                />
              </div>

              <div className="lg:col-span-2">
                <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-base-content/70">
                  <Calendar className="h-3.5 w-3.5 text-primary" />
                  Check-out
                </label>
                <input
                  type="date"
                  value={checkOut}
                  onChange={(e) => setCheckOut(e.target.value)}
                  className="input input-bordered w-full bg-base-100 text-sm transition focus:border-primary"
                />
              </div>

              <div className="lg:col-span-2">
                <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-base-content/70">
                  <Users className="h-3.5 w-3.5 text-primary" />
                  Guests
                </label>
                <select
                  value={guests}
                  onChange={(e) => setGuests(e.target.value)}
                  className="select select-bordered w-full bg-base-100 text-sm transition focus:border-primary"
                >
                  <option value="1 Guest">1 Guest</option>
                  <option value="2 Guests">2 Guests</option>
                  <option value="3 Guests">3 Guests</option>
                  <option value="4+ Guests">4+ Guests</option>
                </select>
              </div>

              <div className="sm:col-span-2 lg:col-span-2">
                <motion.button
                  type="submit"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="btn btn-primary flex w-full items-center justify-center gap-2 text-sm font-semibold shadow-sm"
                >
                  <Search className="h-4 w-4" />
                  Search Stays
                </motion.button>
              </div>
            </motion.form>
          </div>
        </section>

        {/* Featured Stays (max 6 cards from backend rooms API) */}
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                Handpicked Rooms & Dorms
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                Stays worth traveling for
              </h2>
            </div>

            <Link
              to="/rooms"
              className="group inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
            >
              View all rooms
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
          </div>

          {staysLoading ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="h-80 animate-pulse rounded-2xl border border-base-300 bg-base-200/70"
                />
              ))}
            </div>
          ) : staysError ? (
            <div className="rounded-2xl border border-error/30 bg-error/10 p-6 text-sm text-error">
              Unable to load rooms right now. Please try again.
            </div>
          ) : featuredStays.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-base-300 bg-base-200/40 p-10 text-center">
              <p className="text-sm font-medium text-base-content/75">
                No rooms available yet. Rooms created in Admin Dashboard will appear here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {featuredStays.slice(0, 6).map((stay, index) => {
                const stayId = stay.id || stay._id;
                const stayImage = getStayImage(stay) || FALLBACK_ROOM_IMAGE;
                const rawCategory = stay.type || stay.category || stay.roomCategory;
                const stayType =
                  typeof rawCategory === 'string'
                    ? rawCategory
                    : rawCategory?.name || 'Room';
                const stayPrice = getStayPrice(stay);
                const stayRating = stay.rating ?? stay.averageRating;
                const stayLocation = getStayLocation(stay);
                const saved = isSaved(stayId);
                const isBusy = syncing || pendingWishlistId === stayId;

                const wishlistPayload = {
                  ...stay,
                  id: stayId,
                  price: stayPrice,
                  location: stayLocation,
                  image: stayImage,
                };

                return (
                  <motion.article
                    key={stayId}
                    initial={{ opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    whileHover={{ y: -6 }}
                    viewport={{ once: true, amount: 'some' }}
                    transition={{ duration: 0.28, delay: index * 0.06 }}
                    className="group overflow-hidden rounded-2xl border border-base-300 bg-base-200/50 shadow-sm transition duration-300 hover:border-primary/50 hover:shadow-xl"
                  >
                    <div className="relative h-52 overflow-hidden bg-base-300/50">
                      <Link to={`/rooms/${stayId}`} className="block h-full w-full">
                        <img
                          src={stayImage}
                          alt={stay.title}
                          onError={(e) => {
                            if (e.currentTarget.src !== FALLBACK_ROOM_IMAGE) {
                              e.currentTarget.src = FALLBACK_ROOM_IMAGE;
                            }
                          }}
                          className="h-full w-full object-cover transition duration-500 ease-out group-hover:scale-110"
                        />
                      </Link>
                      <span className="badge badge-neutral absolute left-3 top-3 text-xs font-medium shadow-xs">
                        {stayType}
                      </span>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={(e) =>
                          handleToggleWishlistIcon(e, wishlistPayload, stayId)
                        }
                        aria-label={
                          saved ? 'Remove from wishlist' : 'Add to wishlist'
                        }
                        className={`btn btn-circle btn-sm absolute right-3 top-3 z-10 border backdrop-blur ${
                          saved
                            ? 'btn-error text-error-content'
                            : 'border-base-300 bg-base-100/90 text-base-content hover:border-primary'
                        }`}
                      >
                        <Heart
                          className={`h-4 w-4 ${saved ? 'fill-current' : ''}`}
                        />
                      </button>
                    </div>

                    <div className="space-y-3 p-5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <Link
                            to={`/rooms/${stayId}`}
                            className="block truncate text-lg font-semibold transition-colors group-hover:text-primary"
                          >
                            {stay.title}
                          </Link>
                          <p className="truncate text-xs text-base-content/70">
                            {stayLocation}
                          </p>
                        </div>
                        {stayRating != null && (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-base-300/70 bg-base-100 px-2 py-1 text-xs font-semibold">
                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                            {Number(stayRating).toFixed(1)}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between border-t border-base-300/70 pt-3">
                        <div>
                          <span className="text-lg font-bold text-primary">${stayPrice}</span>
                          <span className="text-xs text-base-content/65"> / night</span>
                        </div>
                        <Link
                          to={`/rooms/${stayId}`}
                          className="btn btn-sm btn-outline border-base-300 transition hover:btn-primary"
                        >
                          Explore
                        </Link>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}
        </section>

        {/* Dummy Curated Stays Section */}
        <section className="border-y border-base-300/60 bg-base-200/60 py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
                  <Sparkles className="h-3.5 w-3.5" />
                  Curated Picks
                </p>
                <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                  Handpicked stays for your next trip
                </h2>
              </div>

              <Link
                to="/rooms"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
              >
                View all rooms
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {dummyCuratedStays.map((item, index) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  whileHover={{ y: -5 }}
                  viewport={{ once: true, amount: 'some' }}
                  transition={{ duration: 0.28, delay: index * 0.06 }}
                >
                  <Link
                    to={item.to}
                    className="group flex h-full flex-col justify-between rounded-2xl border border-base-300 bg-base-100 p-5 shadow-sm transition duration-300 hover:border-primary/60 hover:shadow-lg"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-base-200 px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-base-content/70">
                          {item.tag}
                        </span>
                        <BedDouble className="h-4 w-4 text-base-content/45 transition group-hover:text-primary" />
                      </div>

                      <div>
                        <h3 className="text-lg font-bold tracking-tight text-base-content">
                          {item.title}
                        </h3>
                        <p className="mt-1 text-xs text-base-content/65">{item.subtitle}</p>
                      </div>
                    </div>

                    <div className="mt-6 flex items-center justify-between border-t border-base-300/70 pt-3.5">
                      <span className="text-sm font-bold text-base-content">{item.price}</span>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                        Book now
                        <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                      </span>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Stay Essentials / Perks */}
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {perks.map((perk, index) => {
              const Icon = iconMap[perk.icon] || ShieldCheck;
              return (
                <motion.div
                  key={perk.id || perk.title}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  whileHover={{ y: -4 }}
                  viewport={{ once: true, amount: 'some' }}
                  transition={{ duration: 0.25, delay: index * 0.06 }}
                  className="group rounded-2xl border border-base-300 bg-base-200/40 p-6 transition duration-300 hover:border-primary/45 hover:bg-base-200/75 hover:shadow-md"
                >
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary transition duration-300 group-hover:scale-110 group-hover:bg-primary group-hover:text-primary-content">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-semibold transition-colors group-hover:text-primary">
                    {perk.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-base-content/70">{perk.desc}</p>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* How Booking & Flexible Payment Works */}
        <section className="border-y border-base-300/60 bg-base-200/45 py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-10 max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                Simple & Flexible
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                How booking with Explorify works
              </h2>
              <p className="mt-1.5 text-sm text-base-content/70">
                Built around real travel habits—bring family or pets and pay the way that suits you best.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {bookingSteps.map((item, index) => {
                const Icon = item.icon;
                return (
                  <motion.div
                    key={item.step}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    whileHover={{ y: -5 }}
                    viewport={{ once: true, amount: 'some' }}
                    transition={{ duration: 0.28, delay: index * 0.08 }}
                    className="group rounded-2xl border border-base-300 bg-base-100 p-6 shadow-xs transition duration-300 hover:border-primary/50 hover:shadow-lg"
                  >
                    <div className="mb-4 flex items-center justify-between">
                      <span className="rounded-lg bg-primary/10 px-2.5 py-1 font-mono text-xs font-bold text-primary">
                        STEP {item.step}
                      </span>
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-base-200 text-primary transition duration-300 group-hover:bg-primary group-hover:text-primary-content">
                        <Icon className="h-5 w-5" />
                      </div>
                    </div>
                    <h3 className="text-base font-semibold">{item.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-base-content/70">
                      {item.desc}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        <AboutUs />

        <section>
          <GuestReviews />
        </section>

        <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 0.35 }}
            className="flex flex-col justify-between gap-6 rounded-3xl border border-base-300 bg-base-200/70 p-6 sm:p-8 lg:flex-row lg:items-center"
          >
            <div className="max-w-xl space-y-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                Member Drops
              </span>
              <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
                Get early alerts on weekend pods & suite discounts
              </h2>
              <p className="text-sm text-base-content/70">
                No spam—only occasional seasonal offers and new property openings.
              </p>
            </div>

            {subscribed ? (
              <div className="inline-flex items-center gap-2 rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm font-semibold text-success">
                <Check className="h-4 w-4" />
                You're on the list for upcoming stay perks!
              </div>
            ) : (
              <form
                onSubmit={handleNewsletterSubmit}
                className="flex w-full flex-col gap-2.5 sm:flex-row lg:w-auto"
              >
                <input
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="input input-bordered w-full bg-base-100 text-sm sm:w-64"
                />
                <motion.button
                  type="submit"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="btn btn-primary gap-1.5 font-semibold"
                >
                  <Send className="h-3.5 w-3.5" />
                  Notify Me
                </motion.button>
              </form>
            )}
          </motion.div>
        </section>

        <FaqSection />
        <ContactUs />
      </div>
    </MotionConfig>
  );
};

export default Home;
