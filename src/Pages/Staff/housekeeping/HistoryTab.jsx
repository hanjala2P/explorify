import React from "react";
import Pagination from "./Pagination";
import { formatDateTime } from "./housekeepingHelpers";

export default function HistoryTab({
  paginatedHistory,
  turnoverLogsCount,
  safeHistoryPage,
  historyTotalPages,
  setHistoryPage,
}) {
  return (
    <div className="space-y-3 rounded-2xl border border-base-300 bg-base-100 p-5">
      <h2 className="text-base font-bold">Room Turnover History</h2>
      {paginatedHistory.length === 0 ? (
        <p className="text-xs text-base-content/60">No turnover actions recorded yet.</p>
      ) : (
        <div className="space-y-2">
          {paginatedHistory.map((log) => (
            <div
              key={log.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-base-300/80 bg-base-200/35 p-3"
            >
              <div>
                <p className="text-sm font-semibold">
                  Room #{log.roomNumber}: {log.fromStatus} → {log.toStatus}
                </p>
                <p className="text-xs text-base-content/65">
                  By {log.staffName} ·{" "}
                  {log.synced ? "Synced with server" : "Local fallback"}
                </p>
              </div>
              <span className="text-[11px] text-base-content/60">
                {formatDateTime(log.createdAt)}
              </span>
            </div>
          ))}
        </div>
      )}

      <Pagination
        page={safeHistoryPage}
        totalPages={historyTotalPages}
        totalItems={turnoverLogsCount}
        onPageChange={setHistoryPage}
      />
    </div>
  );
}
