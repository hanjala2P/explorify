import React, { useMemo, useState } from "react";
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

const FALLBACK_IMG =
  "https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=900&q=80";

const SavedStays = () => {
  const {
    wishlist,
    loading,
    syncing,
    error,
    isAuthenticated,
    removeFromWishlist,
    clearWishlist,
    refreshWishlist,
  } = useWishlist();

  const [query, setQuery] = useState("");
  const [clearing, setClearing] = useState(false);

  const items = Array.isArray(wishlist) ? wishlist : [];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((stay) => {
      const title = stay?.title || stay?.room?.title || "";
      const location =
        stay?.location ||
        stay?.property?.name ||
        [stay?.city, stay?.country].filter(Boolean).join(", ") ||
        "";
      const type = stay?.type || stay?.category?.name || "";
      return (
        String(title).toLowerCase().includes(q) ||
        String(location).toLowerCase().includes(q) ||
        String(type).toLowerCase().includes(q)
      );
    });
  }, [items, query]);

  const handleClearAll = async () => {
    setClearing(true);
    try {
      await clearWishlist();
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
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
            Saved Stays ({items.length})
          </h1>
          <p className="mt-1 text-sm text-base-content/70">
            Rooms and hostel pods you bookmarked for your next trip.
            {!isAuthenticated ? " Saved locally (sign in to sync)." : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="input input-bordered input-sm flex items-center gap-2 bg-base-200/60">
            <Search className="h-3.5 w-3.5 text-base-content/50" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search stays..."
              className="w-36 sm:w-44"
            />
          </label>

          {isAuthenticated && (
            <button
              type="button"
              onClick={refreshWishlist}
              disabled={loading || syncing}
              className="btn btn-outline btn-sm gap-1.5 border-base-300"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </button>
          )}

          {items.length > 0 && (
            <button
              type="button"
              onClick={handleClearAll}
              disabled={clearing || syncing}
              className="btn btn-error btn-outline btn-sm gap-1.5"
            >
              {clearing && <span className="loading loading-spinner loading-xs" />}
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

      {error && (
        <div
          role="alert"
          className="alert alert-error alert-soft mb-6 flex items-center justify-between gap-3 rounded-xl"
        >
          <span className="text-sm">{error}</span>
          {isAuthenticated && (
            <button
              type="button"
              onClick={refreshWishlist}
              className="btn btn-error btn-outline btn-xs shrink-0"
            >
              Retry
            </button>
          )}
        </div>
      )}

      {loading && items.length === 0 ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-80 rounded-2xl border border-base-300 bg-base-200/50 animate-pulse"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-base-300 bg-base-200/35 p-12 text-center">
          <Heart className="mx-auto h-10 w-10 text-base-content/30" />
          <h2 className="mt-3 text-lg font-semibold">
            {query.trim() ? "No matching saved stays" : "No saved stays yet"}
          </h2>
          <p className="mt-1 text-sm text-base-content/65">
            {query.trim()
              ? "Try a different search keyword."
              : "Tap the heart icon on any hotel suite or hostel pod to save it here."}
          </p>
          <Link to="/rooms" className="btn btn-primary btn-sm mt-5 font-semibold">
            Explore Rooms
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((stay, idx) => {
            const id = stay?.id ?? stay?.roomId;
            const image =
              stay?.image ||
              stay?.images?.[0] ||
              stay?.room?.images?.[0] ||
              FALLBACK_IMG;
            const title =
              stay?.title ||
              stay?.room?.title ||
              (stay?.roomNumber ? `Room #${stay.roomNumber}` : "Saved Stay");
            const type = stay?.type || stay?.category?.name || "Stay";
            const location =
              stay?.location ||
              stay?.property?.name ||
              [stay?.city, stay?.country].filter(Boolean).join(", ") ||
              "Explorify Stay";
            const price =
              stay?.price ??
              stay?.basePrice ??
              stay?.category?.basePrice ??
              stay?.room?.category?.basePrice ??
              0;

            return (
              <div
                key={id ?? idx}
                className="group overflow-hidden rounded-2xl border border-base-300 bg-base-200/45 shadow-sm transition hover:border-primary/45 hover:shadow-md"
              >
                <Link
                  to={id ? `/rooms/${id}` : "/rooms"}
                  className="relative block h-48 overflow-hidden bg-base-200"
                >
                  <img
                    src={image}
                    alt={title}
                    onError={(e) => {
                      e.currentTarget.src = FALLBACK_IMG;
                    }}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                  <span className="badge badge-neutral absolute left-3 top-3 text-xs">
                    {type}
                  </span>
                </Link>

                <div className="space-y-3 p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        to={id ? `/rooms/${id}` : "/rooms"}
                        className="block truncate text-base font-semibold hover:text-primary"
                      >
                        {title}
                      </Link>
                      <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-base-content/65">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
                        <span className="truncate">{location}</span>
                      </p>
                    </div>
                    <span className="badge badge-ghost shrink-0 gap-1 bg-base-100 text-xs font-semibold">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {stay?.rating || 4.8}
                    </span>
                  </div>

                  <div className="flex items-center justify-between border-t border-base-300/70 pt-3">
                    <div>
                      <span className="text-lg font-bold text-primary">
                        ${price}
                      </span>
                      <span className="text-xs text-base-content/60">
                        {" "}
                        / night
                      </span>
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
                        to={id ? `/rooms/${id}` : "/rooms"}
                        className="btn btn-primary btn-xs"
                      >
                        Book Now
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default SavedStays;
