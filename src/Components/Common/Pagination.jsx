import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export default function Pagination({
  page = 1,
  totalPages = 1,
  totalItems = 0,
  onPageChange,
  disabled = false,
}) {
  if (totalPages <= 1) return null;

  const pages = [];
  const start = Math.max(1, page - 2);
  const end = Math.min(totalPages, page + 2);
  for (let i = start; i <= end; i += 1) pages.push(i);

  return (
    <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-base-300/70 pt-5 sm:flex-row">
      <p className="text-xs text-base-content/65">
        Page <span className="font-semibold text-base-content">{page}</span> of{" "}
        <span className="font-semibold text-base-content">{totalPages}</span>
        {totalItems > 0 ? ` • ${totalItems} total` : ""}
      </p>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={disabled || page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="btn btn-sm btn-outline gap-1"
        >
          <ChevronLeft className="h-4 w-4" />
          Prev
        </button>

        {start > 1 && (
          <>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onPageChange(1)}
              className="btn btn-sm btn-ghost"
            >
              1
            </button>
            {start > 2 && <span className="px-1 text-xs opacity-60">…</span>}
          </>
        )}

        {pages.map((p) => (
          <button
            key={p}
            type="button"
            disabled={disabled}
            onClick={() => onPageChange(p)}
            className={`btn btn-sm ${p === page ? "btn-primary" : "btn-ghost"}`}
          >
            {p}
          </button>
        ))}

        {end < totalPages && (
          <>
            {end < totalPages - 1 && <span className="px-1 text-xs opacity-60">…</span>}
            <button
              type="button"
              disabled={disabled}
              onClick={() => onPageChange(totalPages)}
              className="btn btn-sm btn-ghost"
            >
              {totalPages}
            </button>
          </>
        )}

        <button
          type="button"
          disabled={disabled || page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="btn btn-sm btn-outline gap-1"
        >
          Next
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
