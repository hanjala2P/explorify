import React from "react";
import { RotateCcw } from "lucide-react";
import Pagination from "./Pagination";
import { formatDateTime } from "./receptionistHelpers";

export default function HistoryTab({
  historyTypeFilter,
  setHistoryTypeFilter,
  setHistoryPage,
  paginatedHistory,
  filteredHistory,
  safeHistoryPage,
  historyTotalPages,
  onSelectRefundTarget,
}) {
  return (
    <div className="space-y-4 rounded-2xl border border-base-300 bg-base-100 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-bold">Receptionist Work History</h2>
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "ALL", label: "All" },
            { id: "CASH", label: "Hand Cash" },
            { id: "WALKIN", label: "Walk-ins" },
            { id: "STAY", label: "Check-in/out" },
            { id: "TASK", label: "Tasks" },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => {
                setHistoryTypeFilter(f.id);
                setHistoryPage(1);
              }}
              className={`btn btn-xs rounded-lg ${
                historyTypeFilter === f.id
                  ? "btn-primary"
                  : "btn-ghost border border-base-300"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {paginatedHistory.length === 0 ? (
        <p className="text-xs text-base-content/60">No work history entries found.</p>
      ) : (
        <div className="space-y-2">
          {paginatedHistory.map((item) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-base-300/80 bg-base-200/35 p-3"
            >
              <div>
                <p className="text-sm font-semibold">{item.title}</p>
                <p className="text-xs text-base-content/65">{item.subtitle}</p>
              </div>
              <div className="flex items-center gap-2">
                {item.type === "CASH" && Number(item.raw?.amount || 0) > 0 && (
                  <button
                    type="button"
                    onClick={() => onSelectRefundTarget(item.raw)}
                    className="btn btn-ghost btn-xs gap-1 border border-base-300"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Adjust / Refund
                  </button>
                )}
                <span className="text-[11px] text-base-content/55">
                  {formatDateTime(item.time)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      <Pagination
        page={safeHistoryPage}
        totalPages={historyTotalPages}
        totalItems={filteredHistory.length}
        onPageChange={setHistoryPage}
      />
    </div>
  );
}
