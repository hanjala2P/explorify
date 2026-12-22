import React from "react";

export default function Pagination({
  currentPage,
  totalItems,
  pageSize = 12,
  onPageChange,
  label = "items",
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems <= pageSize) return null;

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

  return (
    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-base-300 pt-4">
      <p className="text-xs text-base-content/65">
        Page <span className="font-semibold text-base-content">{currentPage}</span> of{" "}
        <span className="font-semibold text-base-content">{totalPages}</span> ({totalItems} {label})
      </p>
      <div className="join">
        <button
          type="button"
          disabled={currentPage === 1}
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          className="join-item btn btn-xs sm:btn-sm btn-outline"
        >
          Prev
        </button>
        {pages.map((page) => (
          <button
            key={page}
            type="button"
            onClick={() => onPageChange(page)}
            className={`join-item btn btn-xs sm:btn-sm ${
              currentPage === page ? "btn-primary" : "btn-outline"
            }`}
          >
            {page}
          </button>
        ))}
        <button
          type="button"
          disabled={currentPage === totalPages}
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          className="join-item btn btn-xs sm:btn-sm btn-outline"
        >
          Next
        </button>
      </div>
    </div>
  );
}
