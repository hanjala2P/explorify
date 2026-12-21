import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion, MotionConfig } from 'framer-motion';
import {
  Search,
  SlidersHorizontal,
  Star,
  Users,
  MapPin,
  RotateCcw,
} from 'lucide-react';
import { useStays } from '../../hooks/useRooms';
import WishlistButton from '../../Components/Common/WishlistButton';
import Pagination from '../../Components/Common/Pagination';

const PAGE_SIZE = 9;

const STAY_TYPE_OPTIONS = [
  { label: 'All', values: [] },
  { label: 'Hotel Suite', values: ['hotel suite', 'hotel'] },
  { label: 'Hostel Stay', values: ['hostel stay', 'hostel'] },
  { label: 'Boutique Stay', values: ['boutique stay', 'boutique'] },
];

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80';

const getRoomId = (room) => room?.id ?? room?._id;

const getRoomPrice = (room) => {
  const candidates = [
    room?.price,
    room?.basePrice,
    room?.pricePerNight,
    room?.category?.basePrice,
    room?.roomCategory?.basePrice,
  ];
  for (const val of candidates) {
    const num = Number(val);
    if (Number.isFinite(num) && num > 0) return num;
  }
  return 0;
};

const getRoomImage = (room) => {
  const candidates = [
    room?.image,
    room?.imageUrl,
    ...(Array.isArray(room?.images) ? room.images : []),
    ...(Array.isArray(room?.category?.images) ? room.category.images : []),
  ];
  return candidates.find((src) => typeof src === 'string' && src.trim().length > 0) || FALLBACK_IMAGE;
};

const getRoomType = (room) =>
  room?.type || room?.category?.name || room?.category || 'Hotel Suite';

const getRoomLocation = (room) =>
  room?.location ||
  [room?.property?.city, room?.property?.country].filter(Boolean).join(', ') ||
  room?.property?.name ||
  room?.city ||
  'Location not specified';

const getRoomGuests = (room) =>
  Number(room?.guests ?? room?.maxGuests ?? room?.category?.maxGuests ?? 2);

const RoomCardSkeleton = () => (
  <div className="flex flex-col justify-between overflow-hidden rounded-2xl border border-base-300 bg-base-200/45 shadow-sm">
    <div>
      <div className="relative h-48 w-full animate-pulse bg-base-300/70">
        <div className="absolute left-3 top-3 h-5 w-20 rounded-full bg-base-100/70" />
        <div className="absolute right-3 top-3 h-8 w-8 rounded-full bg-base-100/70" />
      </div>

      <div className="space-y-3 p-5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 space-y-2">
            <div className="h-5 w-3/4 animate-pulse rounded bg-base-300/80" />
            <div className="h-3.5 w-1/2 animate-pulse rounded bg-base-300/60" />
          </div>
          <div className="h-6 w-12 animate-pulse rounded-md bg-base-300/70" />
        </div>

        <div className="flex items-center gap-4 pt-1">
          <div className="h-3.5 w-20 animate-pulse rounded bg-base-300/60" />
          <div className="h-3.5 w-20 animate-pulse rounded bg-base-300/60" />
        </div>

        <div className="flex gap-1.5 pt-1">
          <div className="h-5 w-14 animate-pulse rounded-md bg-base-300/60" />
          <div className="h-5 w-16 animate-pulse rounded-md bg-base-300/60" />
          <div className="h-5 w-12 animate-pulse rounded-md bg-base-300/60" />
        </div>
      </div>
    </div>

    <div className="flex items-center justify-between border-t border-base-300/70 px-5 py-3.5">
      <div className="h-6 w-24 animate-pulse rounded bg-base-300/75" />
      <div className="h-8 w-24 animate-pulse rounded-lg bg-base-300/75" />
    </div>
  </div>
);

const Rooms = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialLocation = searchParams.get('location') || '';
  const initialPage = Math.max(1, Number(searchParams.get('page')) || 1);

  const [page, setPage] = useState(initialPage);
  const [query, setQuery] = useState(initialLocation);
  const [selectedType, setSelectedType] = useState('All');
  const [maxPrice, setMaxPrice] = useState(500);
  const [sortBy, setSortBy] = useState('featured');
  const [wishlistToast, setWishlistToast] = useState('');

  const {
    data: staysResponse,
    isLoading,
    isFetching,
    isError,
  } = useStays({ page, limit: PAGE_SIZE });

  const roomsData = staysResponse?.data ?? [];
  const meta = staysResponse?.meta ?? {
    page,
    limit: PAGE_SIZE,
    total: roomsData.length,
    totalPage: 1,
  };

  const maxAvailablePrice = useMemo(() => {
    const prices = roomsData
      .map(getRoomPrice)
      .filter((p) => Number.isFinite(p) && p > 0);
    if (prices.length === 0) return 500;
    return Math.max(200, Math.ceil(Math.max(...prices) / 50) * 50);
  }, [roomsData]);

  useEffect(() => {
    setMaxPrice((prev) =>
      prev < maxAvailablePrice && prev === 500
        ? maxAvailablePrice
        : Math.min(prev, maxAvailablePrice)
    );
  }, [maxAvailablePrice]);

  useEffect(() => {
    const urlLocation = searchParams.get('location') || '';
    const urlPage = Math.max(1, Number(searchParams.get('page')) || 1);
    setQuery(urlLocation);
    setPage(urlPage);
  }, [searchParams]);

  useEffect(() => {
    if (!wishlistToast) return;
    const timer = setTimeout(() => setWishlistToast(''), 2000);
    return () => clearTimeout(timer);
  }, [wishlistToast]);

  const syncParams = (nextPage, nextLocation = query) => {
    const nextParams = new URLSearchParams(searchParams);
    if (nextLocation.trim()) {
      nextParams.set('location', nextLocation);
    } else {
      nextParams.delete('location');
    }
    if (nextPage > 1) {
      nextParams.set('page', String(nextPage));
    } else {
      nextParams.delete('page');
    }
    setSearchParams(nextParams, { replace: true });
  };

  const handleQueryChange = (value) => {
    setQuery(value);
    setPage(1);
    syncParams(1, value);
  };

  const handlePageChange = (nextPage) => {
    const clamped = Math.min(Math.max(1, nextPage), meta.totalPage || 1);
    setPage(clamped);
    syncParams(clamped);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const filteredRooms = useMemo(() => {
    const q = query.trim().toLowerCase();
    const activeOption = STAY_TYPE_OPTIONS.find((opt) => opt.label === selectedType);

    const list = roomsData.filter((room) => {
      const rawType = String(getRoomType(room)).toLowerCase();
      const matchesType =
        selectedType === 'All' ||
        activeOption?.values.some((v) => rawType === v || rawType.includes(v));

      const price = getRoomPrice(room);
      const matchesPrice = !Number.isFinite(price) || price <= Number(maxPrice);

      const loc = getRoomLocation(room).toLowerCase();
      const matchesQuery =
        !q ||
        room.title?.toLowerCase().includes(q) ||
        loc.includes(q) ||
        rawType.includes(q);

      return matchesType && matchesPrice && matchesQuery;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => getRoomPrice(a) - getRoomPrice(b));
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => getRoomPrice(b) - getRoomPrice(a));
    }
    if (sortBy === 'rating') {
      return [...list].sort(
        (a, b) =>
          Number(b.rating ?? b.averageRating ?? 0) -
          Number(a.rating ?? a.averageRating ?? 0)
      );
    }
    return list;
  }, [roomsData, query, selectedType, maxPrice, sortBy]);

  const handleReset = () => {
    setQuery('');
    setSelectedType('All');
    setMaxPrice(maxAvailablePrice);
    setSortBy('featured');
    setPage(1);
    setSearchParams({});
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {wishlistToast && (
          <div className="toast toast-top toast-end z-50">
            <div className="alert alert-info py-2 px-4 text-xs font-semibold shadow-md">
              <span>{wishlistToast}</span>
            </div>
          </div>
        )}

        <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Rooms & Dormitories
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-4xl">
              Find your perfect room
            </h1>
            <p className="mt-1 text-sm text-base-content/70">
              Compare hotel suites, boutique rooms, and social hostel pods for your dates.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-base-content/70">Sort by:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="select select-bordered select-sm bg-base-100"
            >
              <option value="featured">Recommended</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
            </select>
          </div>
        </div>

        <div className="mb-8 rounded-2xl border border-base-300 bg-base-200/60 p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-center">
            <div className="relative lg:col-span-4">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-base-content/50" />
              <input
                type="text"
                value={query}
                onChange={(e) => handleQueryChange(e.target.value)}
                placeholder="Search destination or room name..."
                className="input input-bordered w-full bg-base-100 pl-10 text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 lg:col-span-5">
              <span className="mr-1 inline-flex items-center gap-1 text-xs font-semibold text-base-content/70">
                <SlidersHorizontal className="h-3.5 w-3.5 text-primary" />
                Type:
              </span>
              {STAY_TYPE_OPTIONS.map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => {
                    setSelectedType(opt.label);
                    setPage(1);
                    syncParams(1);
                  }}
                  className={`btn btn-xs sm:btn-sm rounded-lg ${
                    selectedType === opt.label
                      ? 'btn-primary'
                      : 'btn-ghost border border-base-300 bg-base-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-3 lg:col-span-3">
              <div className="flex-1">
                <div className="mb-1 flex justify-between text-xs font-medium">
                  <span>Max / night</span>
                  <span className="font-semibold text-primary">${maxPrice}</span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={maxAvailablePrice}
                  step={10}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                  className="range range-primary range-xs w-full"
                />
              </div>

              <button
                type="button"
                onClick={handleReset}
                title="Reset filters"
                className="btn btn-ghost btn-sm border border-base-300 bg-base-100"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <RoomCardSkeleton key={n} />
            ))}
          </div>
        ) : isError ? (
          <div className="rounded-2xl border border-error/30 bg-error/10 p-6 text-sm text-error">
            Unable to load rooms data. Please verify your API connection or rooms endpoint.
          </div>
        ) : (
          <>
            <p className="mb-5 text-sm text-base-content/70">
              Showing{' '}
              <span className="font-semibold text-base-content">
                {filteredRooms.length}
              </span>{' '}
              {filteredRooms.length === 1 ? 'stay' : 'stays'} on page{' '}
              <span className="font-semibold text-base-content">{meta.page}</span> of{' '}
              <span className="font-semibold text-base-content">{meta.totalPage}</span>
            </p>

            {filteredRooms.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-base-300 bg-base-200/40 p-10 text-center">
                <h2 className="text-lg font-semibold">No matching rooms found</h2>
                <p className="mt-1 text-sm text-base-content/70">
                  Try adjusting your destination search, stay type, or nightly price range.
                </p>
                <button
                  type="button"
                  onClick={handleReset}
                  className="btn btn-primary btn-sm mt-4"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filteredRooms.map((room, index) => {
                  const roomId = getRoomId(room) ?? index;
                  const roomPrice = getRoomPrice(room);
                  const roomType = getRoomType(room);
                  const roomLocation = getRoomLocation(room);
                  const roomGuests = getRoomGuests(room);

                  return (
                    <motion.article
                      key={roomId}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25, delay: index * 0.04 }}
                      className="flex flex-col justify-between overflow-hidden rounded-2xl border border-base-300 bg-base-200/45 shadow-sm transition hover:shadow-md"
                    >
                      <div>
                        <div className="relative h-48 overflow-hidden">
                          <Link to={`/rooms/${roomId}`} className="block h-full w-full">
                            <img
                              src={getRoomImage(room)}
                              alt={room.title}
                              className="h-full w-full object-cover transition duration-300 hover:scale-105"
                            />
                          </Link>
                          <span className="badge badge-neutral absolute left-3 top-3 text-xs">
                            {roomType}
                          </span>
                          <div
                            title="Add to wishlist"
                            aria-label="Add to wishlist"
                            onClick={() => setWishlistToast('Add to wishlist')}
                            className="absolute right-3 top-3 z-10"
                          >
                            <WishlistButton
                              stay={{
                                ...room,
                                id: roomId,
                                price: roomPrice,
                                location: roomLocation,
                              }}
                            />
                          </div>
                        </div>

                        <div className="space-y-3 p-5">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <Link
                                to={`/rooms/${roomId}`}
                                className="text-lg font-semibold hover:text-primary"
                              >
                                {room.title}
                              </Link>
                              <p className="mt-0.5 flex items-center gap-1 text-xs text-base-content/70">
                                <MapPin className="h-3.5 w-3.5 text-primary" />
                                {roomLocation}
                              </p>
                            </div>

                            <span className="inline-flex items-center gap-1 rounded-md bg-base-100 px-2 py-1 text-xs font-semibold">
                              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                              {Number(room.rating ?? room.averageRating ?? 4.8).toFixed(1)}
                            </span>
                          </div>

                          <div className="flex items-center gap-4 text-xs text-base-content/75">
                            <span>{room.beds || '1 Queen Bed'}</span>
                            <span className="inline-flex items-center gap-1">
                              <Users className="h-3.5 w-3.5 text-primary" />
                              Up to {roomGuests}
                            </span>
                          </div>

                          {room.amenities?.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {room.amenities.slice(0, 3).map((item) => (
                                <span
                                  key={item}
                                  className="rounded-md border border-base-300 bg-base-100 px-2 py-0.5 text-[11px] text-base-content/75"
                                >
                                  {item}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between border-t border-base-300/70 px-5 py-3.5">
                        <div>
                          <span className="text-lg font-bold text-primary">
                            ${roomPrice}
                          </span>
                          <span className="text-xs text-base-content/65"> / night</span>
                        </div>

                        <Link
                          to={`/rooms/${roomId}`}
                          className="btn btn-primary btn-sm"
                        >
                          View Details
                        </Link>
                      </div>
                    </motion.article>
                  );
                })}
              </div>
            )}

            <Pagination
              page={meta.page}
              totalPages={meta.totalPage}
              totalItems={meta.total}
              onPageChange={handlePageChange}
              disabled={isFetching}
            />
          </>
        )}
      </div>
    </MotionConfig>
  );
};

export default Rooms;
