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
import { useStays } from '../../hooks/useStays';
import WishlistButton from '../../Components/Common/WishlistButton';

const stayTypes = ['All', 'Hotel Suite', 'Hostel Stay', 'Boutique Stay'];

const Rooms = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialLocation = searchParams.get('location') || '';

  const { data: roomsData = [], isLoading, isError } = useStays();

  const [query, setQuery] = useState(initialLocation);
  const [selectedType, setSelectedType] = useState('All');
  const [maxPrice, setMaxPrice] = useState(200);
  const [sortBy, setSortBy] = useState('featured');

  useEffect(() => {
    const urlLocation = searchParams.get('location') || '';
    setQuery(urlLocation);
  }, [searchParams]);

  const handleQueryChange = (value) => {
    setQuery(value);
    const nextParams = new URLSearchParams(searchParams);
    if (value.trim()) {
      nextParams.set('location', value);
    } else {
      nextParams.delete('location');
    }
    setSearchParams(nextParams, { replace: true });
  };

  const filteredRooms = useMemo(() => {
    const q = query.trim().toLowerCase();

    const list = roomsData.filter((room) => {
      const matchesType = selectedType === 'All' || room.type === selectedType;
      const matchesPrice = Number(room.price) <= Number(maxPrice);
      const matchesQuery =
        !q ||
        room.title?.toLowerCase().includes(q) ||
        room.location?.toLowerCase().includes(q) ||
        room.type?.toLowerCase().includes(q);

      return matchesType && matchesPrice && matchesQuery;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    if (sortBy === 'rating') {
      return [...list].sort((a, b) => b.rating - a.rating);
    }
    return list;
  }, [roomsData, query, selectedType, maxPrice, sortBy]);

  const handleReset = () => {
    setQuery('');
    setSelectedType('All');
    setMaxPrice(200);
    setSortBy('featured');
    setSearchParams({});
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Header */}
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

        {/* Filter Bar */}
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
              {stayTypes.map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setSelectedType(type)}
                  className={`btn btn-xs sm:btn-sm rounded-lg ${
                    selectedType === type
                      ? 'btn-primary'
                      : 'btn-ghost border border-base-300 bg-base-100'
                  }`}
                >
                  {type}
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
                  max={200}
                  step={5}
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

        {/* Loading / Error / Results */}
        {isLoading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-88 animate-pulse rounded-2xl border border-base-300 bg-base-200/70"
              />
            ))}
          </div>
        ) : isError ? (
          <div className="rounded-2xl border border-error/30 bg-error/10 p-6 text-sm text-error">
            Unable to load rooms data. Please verify <code>public/data/stays.json</code> or your API connection.
          </div>
        ) : (
          <>
            <p className="mb-5 text-sm text-base-content/70">
              Showing{' '}
              <span className="font-semibold text-base-content">
                {filteredRooms.length}
              </span>{' '}
              {filteredRooms.length === 1 ? 'stay' : 'stays'}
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
                {filteredRooms.map((room, index) => (
                  <motion.article
                    key={room.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, delay: index * 0.04 }}
                    className="flex flex-col justify-between overflow-hidden rounded-2xl border border-base-300 bg-base-200/45 shadow-sm transition hover:shadow-md"
                  >
                    <div>
                      <div className="relative h-48 overflow-hidden">
                        <Link to={`/rooms/${room.id}`} className="block h-full w-full">
                          <img
                            src={room.image}
                            alt={room.title}
                            className="h-full w-full object-cover transition duration-300 hover:scale-105"
                          />
                        </Link>
                        <span className="badge badge-neutral absolute left-3 top-3 text-xs">
                          {room.type}
                        </span>
                        <WishlistButton stay={room} className="absolute right-3 top-3 z-10" />
                      </div>

                      <div className="space-y-3 p-5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <Link
                              to={`/rooms/${room.id}`}
                              className="text-lg font-semibold hover:text-primary"
                            >
                              {room.title}
                            </Link>
                            <p className="mt-0.5 flex items-center gap-1 text-xs text-base-content/70">
                              <MapPin className="h-3.5 w-3.5 text-primary" />
                              {room.location}
                            </p>
                          </div>

                          <span className="inline-flex items-center gap-1 rounded-md bg-base-100 px-2 py-1 text-xs font-semibold">
                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                            {room.rating}
                          </span>
                        </div>

                        <div className="flex items-center gap-4 text-xs text-base-content/75">
                          <span>{room.beds}</span>
                          <span className="inline-flex items-center gap-1">
                            <Users className="h-3.5 w-3.5 text-primary" />
                            Up to {room.guests}
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {room.amenities?.slice(0, 3).map((item) => (
                            <span
                              key={item}
                              className="rounded-md border border-base-300 bg-base-100 px-2 py-0.5 text-[11px] text-base-content/75"
                            >
                              {item}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-base-300/70 px-5 py-3.5">
                      <div>
                        <span className="text-lg font-bold text-primary">
                          ${room.price}
                        </span>
                        <span className="text-xs text-base-content/65"> / night</span>
                      </div>

                      <Link
                        to={`/rooms/${room.id}`}
                        className="btn btn-primary btn-sm"
                      >
                        View Details
                      </Link>
                    </div>
                  </motion.article>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </MotionConfig>
  );
};

export default Rooms;
