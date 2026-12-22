import React, { useMemo, useState } from "react";
import { PropertyGrid } from "./PropertyCategoryCards";
import Pagination from "./Pagination";

const ITEMS_PER_PAGE = 12;

const toSlug = (text = "") =>
  String(text)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

export default function PropertiesTab({ properties = [], onCreateProperty }) {
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("Bangladesh");
  const [address, setAddress] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [page, setPage] = useState(1);

  const safeProperties = useMemo(
    () => (Array.isArray(properties) ? properties : []),
    [properties]
  );

  const paginatedProperties = useMemo(() => {
    const maxPage = Math.max(1, Math.ceil(safeProperties.length / ITEMS_PER_PAGE));
    const current = Math.min(page, maxPage);
    const start = (current - 1) * ITEMS_PER_PAGE;
    return safeProperties.slice(start, start + ITEMS_PER_PAGE);
  }, [safeProperties, page]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    const trimmedName = name.trim();
    const payload = {
      name: trimmedName,
      slug: toSlug(trimmedName),
      ...(city.trim() ? { city: city.trim() } : {}),
      ...(country.trim() ? { country: country.trim() } : {}),
      ...(address.trim() ? { address: address.trim() } : {}),
      ...(description.trim() ? { description: description.trim() } : {}),
    };

    setSubmitting(true);
    try {
      const ok = await onCreateProperty(payload);
      if (ok !== false) {
        setName("");
        setCity("");
        setAddress("");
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
          <h3 className="text-sm font-bold text-base-content">Add New Property</h3>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Property name *"
            className="input input-bordered input-sm w-full"
            required
          />
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="City (e.g. Dhaka)"
            className="input input-bordered input-sm w-full"
          />
          <input
            type="text"
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            placeholder="Country (e.g. Bangladesh)"
            className="input input-bordered input-sm w-full"
          />
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Address"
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
            {submitting ? "Adding..." : "+ Add Property"}
          </button>
        </form>
      </div>

      <div className="lg:col-span-8 xl:col-span-9">
        <PropertyGrid properties={paginatedProperties} />
        <Pagination
          currentPage={page}
          totalItems={safeProperties.length}
          pageSize={ITEMS_PER_PAGE}
          onPageChange={setPage}
          label="properties"
        />
      </div>
    </div>
  );
}
