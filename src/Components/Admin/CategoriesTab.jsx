import React, { useMemo, useState } from "react";
import { CategoryGrid } from "./PropertyCategoryCards";
import Pagination from "./Pagination";

const ITEMS_PER_PAGE = 12;

export default function CategoriesTab({ categories = [], onCreateCategory }) {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [maxGuests, setMaxGuests] = useState("2");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [page, setPage] = useState(1);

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
    if (name.trim().length < 3) return;

    const numPrice = Number(price);
    const numGuests = Number(maxGuests);

    const payload = {
      name: name.trim(),
      pricePerNight: Number.isFinite(numPrice) && numPrice > 0 ? numPrice : 0,
      basePrice: Number.isFinite(numPrice) && numPrice > 0 ? numPrice : 0,
      maxGuests: Number.isFinite(numGuests) && numGuests > 0 ? numGuests : 2,
      ...(description.trim() ? { description: description.trim() } : {}),
    };

    setSubmitting(true);
    try {
      const ok = await onCreateCategory(payload);
      if (ok !== false) {
        setName("");
        setPrice("");
        setMaxGuests("2");
        setDescription("");
        setPage(1);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-4 xl:col-span-3 lg:sticky lg:top-24">
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-base-300 bg-base-100 p-4 space-y-3"
        >
          <h3 className="text-sm font-bold text-base-content">Add New Category</h3>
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
          <button type="submit" disabled={submitting} className="btn btn-primary btn-sm w-full">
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
