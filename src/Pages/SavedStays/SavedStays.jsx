import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, MapPin, Star, Trash2, ArrowRight } from 'lucide-react';
import { useWishlist } from '../../hooks/useWishlist';

const SavedStays = () => {
  const { wishlist, removeFromWishlist } = useWishlist();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
            <Heart className="h-3.5 w-3.5 fill-primary text-primary" />
            Wishlist
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
            Saved Stays ({wishlist.length})
          </h1>
          <p className="mt-1 text-sm text-base-content/70">
            Rooms and hostel pods you bookmarked for your next trip.
          </p>
        </div>

        <Link to="/rooms" className="btn btn-outline btn-sm gap-1.5 border-base-300">
          Browse More
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {wishlist.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-base-300 bg-base-200/35 p-12 text-center">
          <Heart className="mx-auto h-10 w-10 text-base-content/30" />
          <h2 className="mt-3 text-lg font-semibold">No saved stays yet</h2>
          <p className="mt-1 text-sm text-base-content/65">
            Tap the heart icon on any hotel suite or hostel pod to save it here.
          </p>
          <Link to="/rooms" className="btn btn-primary btn-sm mt-5 font-semibold">
            Explore Rooms
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {wishlist.map((stay) => (
            <div
              key={stay.id}
              className="group overflow-hidden rounded-2xl border border-base-300 bg-base-200/45 shadow-sm transition hover:border-primary/45 hover:shadow-md"
            >
              <Link to={`/rooms/${stay.id}`} className="relative block h-48 overflow-hidden">
                <img
                  src={stay.image}
                  alt={stay.title}
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
                <span className="badge badge-neutral absolute left-3 top-3 text-xs">
                  {stay.type}
                </span>
              </Link>

              <div className="space-y-3 p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link
                      to={`/rooms/${stay.id}`}
                      className="text-base font-semibold hover:text-primary"
                    >
                      {stay.title}
                    </Link>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-base-content/65">
                      <MapPin className="h-3.5 w-3.5 text-primary" />
                      {stay.location}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-md bg-base-100 px-2 py-1 text-xs font-semibold">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {stay.rating || 4.8}
                  </span>
                </div>

                <div className="flex items-center justify-between border-t border-base-300/70 pt-3">
                  <div>
                    <span className="text-lg font-bold text-primary">${stay.price}</span>
                    <span className="text-xs text-base-content/60"> / night</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => removeFromWishlist(stay.id)}
                      className="btn btn-ghost btn-xs text-error"
                      title="Remove"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                    <Link to={`/rooms/${stay.id}`} className="btn btn-primary btn-xs">
                      Book Now
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SavedStays;
