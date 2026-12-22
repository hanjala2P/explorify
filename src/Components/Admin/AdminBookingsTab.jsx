import React, { useMemo, useState } from "react";
import { Calendar, CheckCircle2, Clock, XCircle, RefreshCw } from "lucide-react";
import Pagination from "../Common/Pagination";

const STATUS_OPTIONS = ["ALL", "PENDING", "CONFIRMED", "CHECKED_IN", "CANCELLED"];

const getBookingId = (b) => b?.id ?? b?._id ?? "";

const getStatusBadgeClass = (status) => {
  switch (String(status || "").toUpperCase()) {
    case "CONFIRMED":
    case "CHECKED_IN":
      return "badge-success badge-outline";
    case "CANCELLED":
      return "badge-error badge-outline";
    default:
      return "badge-warning badge-outline";
  }
};

export default function AdminBookingsTab({
  bookings = [],
  loading = false,
  onRefresh,
  onUpdateStatus,
  onStatusChange,
}) {
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState("");

  const updateStatusFn = onUpdateStatus || onStatusChange;

  const filtered = useMemo(() => {
    const list = Array.isArray(bookings) ? bookings : [];
    if (statusFilter === "ALL") return list;
    return list.filter(
      (b) => String(b?.status || "PENDING").toUpperCase() === statusFilter
    );
  }, [bookings, statusFilter]);

  const PAGE_SIZE = 8;
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const rows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleStatusChange = async (bookingId, nextStatus) => {
    if (!bookingId || !updateStatusFn) return;
    setBusyId(bookingId);
    try {
      await updateStatusFn(bookingId, nextStatus);
    } finally {
      setBusyId("");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-base-300 bg-base-100 p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_OPTIONS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setStatusFilter(st);
                setPage(1);
              }}
              className={`btn btn-xs sm:btn-sm rounded-lg ${
                statusFilter === st
                  ? "btn-primary"
                  : "btn-ghost border border-base-300"
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="btn btn-outline btn-sm gap-1.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        )}
      </div>

      {loading && bookings.length === 0 ? (
        <div className="h-56 animate-pulse rounded-2xl border border-base-300 bg-base-100" />
      ) : rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-base-300 bg-base-100 p-10 text-center text-sm text-base-content/65">
          No guest bookings found for this filter.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-base-300 bg-base-100 shadow-xs">
          <table className="table table-zebra text-xs sm:text-sm">
            <thead>
              <tr className="bg-base-200/70 text-xs uppercase tracking-wider text-base-content/70">
                <th>Booking ID</th>
                <th>Guest</th>
                <th>Room</th>
                <th>Dates</th>
                <th>Payment</th>
                <th>Amount</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((b, idx) => {
                const id = getBookingId(b) || idx;
                const status = String(b?.status || "PENDING").toUpperCase();
                const roomTitle =
                  b?.roomTitle ||
                  b?.room?.title ||
                  (b?.room?.roomNumber ? `Room #${b.room.roomNumber}` : "Room");
                const guestName =
                  b?.user?.name || b?.guestName || b?.user?.email || "Guest";
                const guestEmail = b?.user?.email || b?.guestEmail || "";
                const checkIn = b?.checkIn ? String(b.checkIn).slice(0, 10) : "—";
                const checkOut = b?.checkOut ? String(b.checkOut).slice(0, 10) : "—";
                const total = Number(b?.totalAmount ?? b?.totalPrice ?? 0);

                return (
                  <tr key={id}>
                    <td className="font-mono text-xs font-semibold">
                      #{String(id).slice(-6)}
                    </td>
                    <td>
                      <div className="font-medium">{guestName}</div>
                      {guestEmail && (
                        <div className="text-[11px] text-base-content/60">
                          {guestEmail}
                        </div>
                      )}
                      {b?.pets > 0 && (
                        <div className="text-[11px] text-base-content/60">
                          {b.pets} pet(s)
                        </div>
                      )}
                    </td>
                    <td>{roomTitle}</td>
                    <td className="whitespace-nowrap">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-primary" />
                        {checkIn} → {checkOut}
                      </span>
                    </td>
                    <td className="text-xs capitalize">
                      {(b?.paymentMethod || "PAY_LATER").replace("-", " ")}
                      {b?.paymentOption ? ` (${b.paymentOption})` : ""}
                    </td>
                    <td className="font-bold text-primary">${total}</td>
                    <td>
                      <span className={`badge badge-sm ${getStatusBadgeClass(status)}`}>
                        {status}
                      </span>
                    </td>
                    <td className="text-right">
                      <div className="inline-flex items-center gap-1">
                        {status !== "CONFIRMED" && status !== "CANCELLED" && (
                          <button
                            type="button"
                            disabled={busyId === id}
                            onClick={() => handleStatusChange(id, "CONFIRMED")}
                            className="btn btn-success btn-outline btn-xs gap-1"
                            title="Confirm"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Confirm
                          </button>
                        )}
                        {status !== "PENDING" && status !== "CANCELLED" && (
                          <button
                            type="button"
                            disabled={busyId === id}
                            onClick={() => handleStatusChange(id, "PENDING")}
                            className="btn btn-warning btn-outline btn-xs"
                            title="Mark Pending"
                          >
                            <Clock className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {status !== "CANCELLED" && (
                          <button
                            type="button"
                            disabled={busyId === id}
                            onClick={() => handleStatusChange(id, "CANCELLED")}
                            className="btn btn-error btn-outline btn-xs gap-1"
                            title="Cancel"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Cancel
                          </button>
                        )}
                        {status === "CANCELLED" && (
                          <span className="inline-flex items-center gap-1 text-xs text-base-content/50">
                            <Clock className="h-3.5 w-3.5" />
                            Closed
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Pagination
        page={safePage}
        totalPages={totalPages}
        totalItems={filtered.length}
        onPageChange={setPage}
      />
    </div>
  );
}
