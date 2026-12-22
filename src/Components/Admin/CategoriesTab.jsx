import React, { useEffect, useMemo, useState } from "react";
import Pagination from "./Pagination";

const ITEMS_PER_PAGE = 12;

const getEntityId = (item) => String(item?.id ?? item?._id ?? "").trim();

const getPropertyOptionId = (p, idx) => getEntityId(p) || `prop-${idx}`;

function CategoryGrid({ categories = [] }) {
  if (!Array.isArray(categories) || categories.length === 0) {
    return (
      <div className="rounded-2xl border border-base-300 bg-base-100 p-6 text-sm text-base-content/70">
        No room categories available.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {categories.map((c, idx) => {
        const rawPrice = Number(c?.basePrice ?? c?.pricePerNight ?? c?.price ?? 0);
        const hasValidPrice = Number.isFinite(rawPrice) && rawPrice > 0;
        const maxGuests = Number(c?.maxGuests ?? 2);

        return (
          <div
            key={getEntityId(c) || `cat-${idx}`}
            className="space-y-1.5 rounded-2xl border border-base-300 bg-base-100 p-5 text-base-content shadow-sm transition-colors"
          >
            <h3 className="text-base font-semibold text-base-content">
              {c?.name || "Untitled Category"}
            </h3>
            <p className="text-sm font-bold text-primary">
              {hasValidPrice ? `$${rawPrice}/night` : "Rate on request"}
            </p>
            <p className="text-xs text-base-content/75">
              Max guests: {Number.isFinite(maxGuests) && maxGuests > 0 ? maxGuests : 2}
            </p>
            {c?.description && (
              <p className="line-clamp-2 text-xs text-base-content/65">
                {c.description}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function CategoriesTab({
  categories = [],
  properties = [],
  onCreateCategory,
}) {
  const safeProperties = useMemo(
    () => (Array.isArray(properties) ? properties : []),
    [properties]
  );

  const [propertyId, setPropertyId] = useState("");
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [maxGuests, setMaxGuests] = useState("2");
  const [description, setDescription] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (propertyId) return;
    const firstId = safeProperties.map(getEntityId).find(Boolean);
    if (firstId) setPropertyId(firstId);
  }, [safeProperties, propertyId]);

  const safeCategories = useMemo(
    () => (Array.isArray(categories) ? categories : []),
    [categories]
  );

  const paginatedCategories = useMemo(() => {
    const maxPage = Math.max(1, Math.ceil(safeCategories.length / ITEMS_PER_PAGE));
    const current = Math.min(page, maxPage);
    const start = (current - 1) * ITEMS_PER_PAGE;
    return safeCategories.slice(start, start + ITEMS_PER_PAGE);
  }, [safeCategories, page]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    const cleanPropertyId = String(propertyId || "").trim();
    if (!cleanPropertyId) {
      setErrorMsg("Please select a property.");
      return;
    }

    if (name.trim().length < 3) {
      setErrorMsg("Category name must be at least 3 characters.");
      return;
    }

    const numPrice = Number(price);
    const numGuests = Number(maxGuests);

    if (!Number.isFinite(numPrice) || numPrice <= 0) {
      setErrorMsg("Please enter a valid price per night.");
      return;
    }

    const payload = {
      propertyId: cleanPropertyId,
      name: name.trim(),
      pricePerNight: numPrice,
      basePrice: numPrice,
      maxGuests: Number.isFinite(numGuests) && numGuests > 0 ? numGuests : 2,
      ...(description.trim() ? { description: description.trim() } : {}),
    };

    setSubmitting(true);
    try {
      const ok = await onCreateCategory?.(payload);
      if (ok !== false) {
        setName("");
        setPrice("");
        setMaxGuests("2");
        setDescription("");
        setPage(1);
      }
    } catch (err) {
      setErrorMsg(err?.message || "Failed to add category.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
      <div className="lg:sticky lg:top-24 lg:col-span-4 xl:col-span-3">
        <form
          onSubmit={handleSubmit}
          className="space-y-3 rounded-2xl border border-base-300 bg-base-100 p-4"
        >
          <h3 className="text-sm font-bold text-base-content">Add New Category</h3>

          {errorMsg && (
            <div className="rounded-xl border border-error/40 bg-error/10 px-3 py-2 text-xs text-error">
              {errorMsg}
            </div>
          )}

          <select
            value={propertyId}
            onChange={(e) => setPropertyId(e.target.value)}
            className="select select-bordered select-sm w-full"
            required
          >
            <option value="">Select property *</option>
            {safeProperties.map((p, idx) => {
              const realId = getEntityId(p);
              return (
                <option key={getPropertyOptionId(p, idx)} value={realId} disabled={!realId}>
                  {p?.name || `Property ${idx + 1}`}
                </option>
              );
            })}
          </select>

          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Category name (min 3 chars) *"
            minLength={3}
            className="input input-bordered input-sm w-full"
            required
          />
          <input
            type="number"
            min="1"
            step="any"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="Price per night ($) *"
            className="input input-bordered input-sm w-full"
            required
          />
          <input
            type="number"
            min="1"
            max="20"
            value={maxGuests}
            onChange={(e) => setMaxGuests(e.target.value)}
            placeholder="Max guests (e.g. 4)"
            className="input input-bordered input-sm w-full"
          />
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short description"
            className="textarea textarea-bordered w-full text-xs"
          />
          <button
            type="submit"
            disabled={submitting || safeProperties.length === 0}
            className="btn btn-primary btn-sm w-full"
          >
            {submitting ? "Adding..." : "+ Add Category"}
          </button>
        </form>
      </div>

      <div className="lg:col-span-8 xl:col-span-9">
        <CategoryGrid categories={paginatedCategories} />
        <Pagination
          currentPage={page}
          totalItems={safeCategories.length}
          pageSize={ITEMS_PER_PAGE}
          onPageChange={setPage}
          label="categories"
        />
      </div>
    </div>
  );
}
