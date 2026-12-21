import React from "react";

const getEntityId = (item, fallback) => item?.id ?? item?._id ?? fallback;

export function PropertyGrid({ properties = [] }) {
  if (!Array.isArray(properties) || properties.length === 0) {
    return (
      <div className="rounded-2xl bg-base-100 text-base-content border border-base-300 p-6 text-sm text-base-content/70">
        No properties available.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {properties.map((p, idx) => {
        const locationText = [p?.city, p?.country].filter(Boolean).join(", ");
        return (
          <div
            key={getEntityId(p, idx)}
            className="rounded-2xl bg-base-100 text-base-content border border-base-300 p-5 space-y-1.5 shadow-sm transition-colors"
          >
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-semibold text-base text-base-content">
                {p?.name || "Untitled Property"}
              </h3>
              <span className="rounded-full bg-primary/15 text-primary border border-primary/30 px-2.5 py-0.5 text-[11px] font-medium shrink-0">
                {p?.isActive === false ? "Inactive" : "Active"}
              </span>
            </div>
            {locationText && (
              <p className="text-xs text-primary font-medium">{locationText}</p>
            )}
            {p?.address && (
              <p className="text-xs text-base-content/75">{p.address}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function CategoryGrid({ categories = [] }) {
  if (!Array.isArray(categories) || categories.length === 0) {
    return (
      <div className="rounded-2xl bg-base-100 text-base-content border border-base-300 p-6 text-sm text-base-content/70">
        No room categories available.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {categories.map((c, idx) => {
        const rawPrice = Number(c?.basePrice ?? c?.price ?? 0);
        const hasValidPrice = Number.isFinite(rawPrice) && rawPrice > 0;
        const maxGuests = Number(c?.maxGuests ?? 2);

        return (
          <div
            key={getEntityId(c, idx)}
            className="rounded-2xl bg-base-100 text-base-content border border-base-300 p-5 space-y-1.5 shadow-sm transition-colors"
          >
            <h3 className="font-semibold text-base text-base-content">
              {c?.name || "Untitled Category"}
            </h3>
            <p className="text-sm text-primary font-bold">
              {hasValidPrice ? `$${rawPrice}/night` : "Rate on request"}
            </p>
            <p className="text-xs text-base-content/75">
              Max guests: {Number.isFinite(maxGuests) && maxGuests > 0 ? maxGuests : 2}
            </p>
          </div>
        );
      })}
    </div>
  );
}
