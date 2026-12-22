import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Heart,
  MapPin,
  Star,
  Trash2,
  ArrowRight,
  RefreshCw,
  Search,
} from "lucide-react";
import { useWishlist } from "../../hooks/useWishlist";
import { useRooms } from "../../hooks/useRooms";
import Pagination from "../../Components/Common/Pagination";

const PAGE_SIZE = 12;

const DEFAULT_STAY_IMAGE =
  "https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=900&q=80";

const getRoomId = (item) =>
  item?.roomId ?? item?.room?._id ?? item?.room?.id ?? item?._id ?? item?.id;

const getRoomImage = (room) => {
  if (Array.isArray(room?.images) && room.images[0]) return room.images[0];
  if (typeof room?.images === "string" && room.images) return room.images;
  return room?.image || room?.thumbnail || DEFAULT_STAY_IMAGE;
};

const parsePriceValue = (val) => {
  if (val == null || val === "") return null;
  if (typeof val === "number") return Number.isFinite(val) ? val : null;
  const cleaned = String(val).replace(/[^0-9.]/g, "");
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
};

const getRoomPrice = (room) => {
  const candidates = [
    room?.price,
    room?.basePrice,
    room?.pricePerNight,
    room?.nightlyRate,
    room?.ratePerNight,
    room?.category?.basePrice,
    room?.category?.pricePerNight,
    room?.category?.price,
    room?.roomCategory?.basePrice,
    room?.roomCategory?.pricePerNight,
    room?.roomCategory?.price,
    room?.property?.basePrice,
    room?.property?.pricePerNight,
  ];

  for (const candidate of candidates) {
    const parsed = parsePriceValue(candidate);
    if (parsed !== null && parsed > 0) return parsed;
  }

  for (const candidate of candidates) {
    const parsed = parsePriceValue(candidate);
    if (parsed !== null) return parsed;
  }

  return 0;
};

const WishlistSkeleton = () => (
  <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
    {[1, 2, 3].map((n) => (
      <div
        key={n}
        className="overflow-hidden rounded-2xl border border-base-300 bg-base-200/50"
      >
        <div className="h-48 w-full animate-pulse bg-base-300/70" />
        <div className="space-y-3 p-5">
          <div className="h-5 w-2/3 animate-pulse rounded bg-base-300/75" />
          <div className="h-3.5 w-1/2 animate-pulse rounded bg-base-300/60" />
          <div className="flex items-center justify-between border-t border-base-300/70 pt-3">
            <div className="h-6 w-20 animate-pulse rounded bg-base-300/75" />
            <div className="h-7 w-20 animate-pulse rounded bg-base-300/75" />
          </div>
        </div>
      </div>
    ))}
  </div>
);

export default function Wishlist() {
  const {
    wishlist,
    loading: wishlistLoading,
    syncing,
    error: wishlistError,
    isAuthenticated,
    isSaved,
    toggleWishlist,
    removeFromWishlist,
    clearWishlist,
    refreshWishlist,
  } = useWishlist();

  const {
    data: roomsResponse,
    isLoading: roomsLoading,
    error: roomsQueryError,
    refetch: refetchRooms,
  } = useRooms({ page: 1, limit: 100 });

  const rooms = useMemo(() => {
    if (Array.isArray(roomsResponse)) return roomsResponse;
    return Array.isArray(roomsResponse?.data) ? roomsResponse.data : [];
  }, [roomsResponse]);

  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const roomMap = useMemo(() => {
    const map = new Map();
    for (const room of rooms) {
      const id = getRoomId(room);
      if (id != null) map.set(String(id), room);
    }
    return map;
  }, [rooms]);

  const mergedItems = useMemo(() => {
    const list = Array.isArray(wishlist) ? wishlist : [];
    const seen = new Set();

    return list
      .map((entry) => {
        const id = getRoomId(entry);
        if (id == null) return null;
        const key = String(id);
        if (seen.has(key)) return null;
        seen.add(key);

        const liveRoom = roomMap.get(key);
        const embeddedRoom = entry?.room || entry;
        const room = liveRoom
          ? {
              ...embeddedRoom,
              ...liveRoom,
              category: liveRoom?.category ?? embeddedRoom?.category,
              roomCategory: liveRoom?.roomCategory ?? embeddedRoom?.roomCategory,
              property: liveRoom?.property ?? embeddedRoom?.property,
            }
          : embeddedRoom;
        return { id, room };
      })
      .filter(Boolean);
  }, [wishlist, roomMap]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return mergedItems;
    return mergedItems.filter(({ room }) => {
      const title =
        room?.title || (room?.roomNumber ? `Room #${room.roomNumber}` : "");
      const location =
        room?.location ||
        room?.property?.name ||
        [room?.city, room?.country].filter(Boolean).join(", ") ||
        "";
      const type =
        room?.type ||
        room?.category?.name ||
        room?.roomCategory?.name ||
        "";
      return (
        String(title).toLowerCase().includes(q) ||
        String(location).toLowerCase().includes(q) ||
        String(type).toLowerCase().includes(q)
      );
    });
  }, [mergedItems, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  useEffect(() => {
    if (page !== safePage) {
      setPage(safePage);
    }
  }, [page, safePage]);

  const paginatedItems = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, safePage]);

  const isLoading = wishlistLoading || roomsLoading;
  const combinedError = wishlistError || roomsQueryError?.message || null;

  const handlePageChange = (nextPage) => {
    const clamped = Math.min(Math.max(1, nextPage), totalPages);
    setPage(clamped);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleRefreshAll = async () => {
    await Promise.allSettled([
      typeof refreshWishlist === "function"
        ? refreshWishlist()
        : Promise.resolve(),
      typeof refetchRooms === "function" ? refetchRooms() : Promise.resolve(),
    ]);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 text-base-content">
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-base-300 pb-5 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
              <Heart className="h-3.5 w-3.5 fill-primary text-primary" />
              Wishlist
            </p>
            {syncing && (
              <span className="badge badge-primary badge-outline badge-sm gap-1">
                <span className="loading loading-spinner loading-xs" />
                Syncing
              </span>
            )}
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
            My Wishlist ({mergedItems.length})
          </h1>
          <p className="mt-1 text-sm text-base-content/70">
            {mergedItems.length} saved{" "}
            {mergedItems.length === 1 ? "stay" : "stays"}
            {!isAuthenticated ? " · Saved locally (sign in to sync)" : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="input input-bordered input-sm flex items-center gap-2 bg-base-200/60">
            <Search className="h-3.5 w-3.5 text-base-content/50" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search stays..."
              className="w-36 sm:w-44"
            />
          </label>

          <button
            type="button"
            onClick={handleRefreshAll}
            disabled={isLoading || syncing}
            className="btn btn-outline btn-sm gap-1.5 border-base-300"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`}
            />
            Refresh
          </button>

          {mergedItems.length > 0 && (
            <button
              type="button"
              onClick={() => {
                clearWishlist();
                setPage(1);
              }}
              disabled={syncing}
              className="btn btn-error btn-outline btn-sm"
            >
              Clear All
            </button>
          )}

          <Link
            to="/rooms"
            className="btn btn-outline btn-sm gap-1.5 border-base-300"
          >
            Browse More
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {combinedError && (
        <div
          role="alert"
          className="alert alert-error alert-soft mb-6 flex items-center justify-between gap-3 rounded-xl"
        >
          <span className="text-sm">{combinedError}</span>
          <button
            type="button"
            onClick={handleRefreshAll}
            className="btn btn-error btn-outline btn-xs shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {isLoading && mergedItems.length === 0 ? (
        <WishlistSkeleton />
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-base-300 bg-base-200/35 p-12 text-center">
          <Heart className="mx-auto h-10 w-10 text-base-content/30" />
          <h2 className="mt-3 text-lg font-semibold">
            {query.trim() ? "No matching saved stays" : "No saved stays yet"}
          </h2>
          <p className="mt-1 text-sm text-base-content/65">
            {query.trim()
              ? "Try clearing your search filter."
              : "Tap the heart icon on any room card to save it here."}
          </p>
          <Link to="/rooms" className="btn btn-primary btn-sm mt-5 font-semibold">
            Explore Rooms
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {paginatedItems.map(({ id, room }) => {
              const saved = isSaved(id);
              const image = getRoomImage(room);
              const title =
                room?.title ||
                (room?.roomNumber ? `Room #${room.roomNumber}` : `Room ${id}`);
              const type =
                room?.type ||
                room?.category?.name ||
                room?.roomCategory?.name ||
                "Hotel Suite";
              const location =
                room?.location ||
                room?.property?.name ||
                [room?.city, room?.country].filter(Boolean).join(", ") ||
                "";
              const price = getRoomPrice(room);
              const rating = room?.rating ?? room?.averageRating ?? 4.8;

              return (
                <article
                  key={id}
                  className="card group overflow-hidden rounded-2xl border border-base-300 bg-base-200/45 shadow-sm transition hover:border-primary/45 hover:shadow-md"
                >
                  <figure className="relative h-48 overflow-hidden bg-base-300/50">
                    <img
                      src={image}
                      alt={title}
                      onError={(e) => {
                        e.currentTarget.src = DEFAULT_STAY_IMAGE;
                      }}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />

                    <span className="badge badge-neutral absolute left-3 top-3 text-xs">
                      {type}
                    </span>

                    <button
                      type="button"
                      disabled={syncing}
                      onClick={() => toggleWishlist({ ...room, id })}
                      aria-label={
                        saved ? "Remove from wishlist" : "Add to wishlist"
                      }
                      className={`btn btn-circle btn-sm absolute right-3 top-3 border backdrop-blur ${
                        saved
                          ? "btn-error text-error-content"
                          : "bg-base-100/90 text-base-content border-base-300 hover:border-primary"
                      }`}
                    >
                      <Heart
                        className={`h-4 w-4 ${saved ? "fill-current" : ""}`}
                      />
                    </button>
                  </figure>

                  <div className="card-body space-y-3 p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          to={`/rooms/${id}`}
                          className="block truncate text-base font-semibold hover:text-primary"
                        >
                          {title}
                        </Link>
                        {location && (
                          <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-base-content/65">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
                            <span className="truncate">{location}</span>
                          </p>
                        )}
                      </div>

                      <span className="badge badge-ghost shrink-0 gap-1 bg-base-100 text-xs font-semibold">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {Number(rating).toFixed(1)}
                      </span>
                    </div>

                    <div className="card-actions items-center justify-between border-t border-base-300/70 pt-3">
                      <div>
                        <span className="text-lg font-bold text-primary">
                          {price > 0 ? `$${price}` : "Price on request"}
                        </span>
                        {price > 0 && (
                          <span className="text-xs text-base-content/60">
                            {" "}
                            / night
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={syncing}
                          onClick={() => removeFromWishlist(id)}
                          className="btn btn-ghost btn-xs text-error"
                          title="Remove"
                          aria-label="Remove from wishlist"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                        <Link
                          to={`/rooms/${id}`}
                          className="btn btn-primary btn-xs"
                        >
                          Explore
                        </Link>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <Pagination
            page={safePage}
            totalPages={totalPages}
            totalItems={filtered.length}
            onPageChange={handlePageChange}
            disabled={syncing}
          />
        </>
      )}
    </div>
  );
}
