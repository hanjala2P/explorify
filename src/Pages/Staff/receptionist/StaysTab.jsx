import React from "react";
import { LogOut, Printer } from "lucide-react";
import Pagination from "./Pagination";
import { formatDateTime, getId } from "./receptionistHelpers";

export default function StaysTab({
  staysSubTab,
  setStaysSubTab,
  setStaysPage,
  checkedInCount,
  checkedOutCount,
  paginatedStays,
  currentStaysList,
  safeStaysPage,
  staysTotalPages,
  getEffectiveStatus,
  collectedByBookingId,
  stayOverrides,
  stayActionId,
  onCheckInOut,
  onOpenReceipt,
}) {
  return (
    <div className="space-y-4 rounded-2xl border border-base-300 bg-base-100 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold">Stays Archive & Active Guests</h2>
          <p className="text-xs text-base-content/60">
            Checked-out bookings are kept off the Front Desk queue to keep UX clean.
          </p>
        </div>

        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => {
              setStaysSubTab("CHECKED_IN");
              setStaysPage(1);
            }}
            className={`btn btn-xs rounded-lg ${
              staysSubTab === "CHECKED_IN"
                ? "btn-primary"
                : "btn-ghost border border-base-300"
            }`}
          >
            Checked-In ({checkedInCount})
          </button>
          <button
            type="button"
            onClick={() => {
              setStaysSubTab("CHECKED_OUT");
              setStaysPage(1);
            }}
            className={`btn btn-xs rounded-lg ${
              staysSubTab === "CHECKED_OUT"
                ? "btn-primary"
                : "btn-ghost border border-base-300"
            }`}
          >
            Checked-Out ({checkedOutCount})
          </button>
        </div>
      </div>

      {paginatedStays.length === 0 ? (
        <p className="text-xs text-base-content/60">
          No {staysSubTab === "CHECKED_IN" ? "checked-in" : "checked-out"} stays yet.
        </p>
      ) : (
        <div className="space-y-2.5">
          {paginatedStays.map((b, idx) => {
            const id = getId(b);
            const status = getEffectiveStatus(b);
            const collectedAmt = collectedByBookingId.get(String(id)) || 0;
            const guestName =
              b?.guestName ||
              b?.user?.fullName ||
              b?.user?.email ||
              `Booking #${id || idx + 1}`;
            const roomNum = b?.room?.roomNumber || b?.roomNumber || "—";
            const updatedAt = stayOverrides[String(id)]?.updatedAt;

            return (
              <div
                key={id || `stay-${idx}`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-base-300/80 bg-base-200/35 p-3.5"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold">{guestName}</p>
                    <span
                      className={`badge badge-xs ${
                        status === "CHECKED_IN"
                          ? "badge-info text-white"
                          : "badge-ghost border border-base-300"
                      }`}
                    >
                      {status}
                    </span>
                    {collectedAmt > 0 && (
                      <span className="badge badge-success badge-xs text-white">
                        Paid: ${collectedAmt.toFixed(0)}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-base-content/65">
                    Room #{roomNum}
                    {updatedAt ? ` · Updated ${formatDateTime(updatedAt)}` : ""}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {status === "CHECKED_IN" && (
                    <button
                      type="button"
                      disabled={!id || stayActionId === id}
                      onClick={() => onCheckInOut(b, "CHECKED_OUT")}
                      className="btn btn-warning btn-xs gap-1"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Check Out
                    </button>
                  )}
                  {collectedAmt > 0 && (
                    <button
                      type="button"
                      onClick={() => onOpenReceipt(b, collectedAmt, "Stay Receipt")}
                      className="btn btn-ghost btn-xs gap-1 border border-base-300"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      Receipt
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Pagination
        page={safeStaysPage}
        totalPages={staysTotalPages}
        totalItems={currentStaysList.length}
        onPageChange={setStaysPage}
      />
    </div>
  );
}
