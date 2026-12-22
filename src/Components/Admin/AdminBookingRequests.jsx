import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  XCircle,
  Search,
  Calendar,
  Phone,
  Mail,
  FileText,
  RefreshCw,
} from "lucide-react";

const STATUS_META = {
  PENDING: {
    label: "Pending",
    cls: "border-amber-400/50 bg-amber-950/80 text-amber-200",
  },
  CONFIRMED: {
    label: "Approved",
    cls: "border-emerald-400/50 bg-emerald-950/80 text-emerald-200",
  },
  APPROVED: {
    label: "Approved",
    cls: "border-emerald-400/50 bg-emerald-950/80 text-emerald-200",
  },
  REJECTED: {
    label: "Rejected",
    cls: "border-rose-400/50 bg-rose-950/80 text-rose-200",
  },
  CANCELLED: {
    label: "Cancelled",
    cls: "border-slate-400/40 bg-slate-800/90 text-slate-200",
  },
};

const getBookingId = (booking) =>
  booking?._id || booking?.id || booking?.bookingCode || "";

const formatDate = (raw) => {
  if (!raw) return "-";
  return String(raw).slice(0, 10);
};

const parseNotesParts = (notes = "") => {
  if (!notes || typeof notes !== "string") return [];
  return notes
    .split("|")
    .map((part) => part.trim())
    .filter(Boolean);
};

export default function AdminBookingRequests({
  bookings = [],
  isLoading = false,
  onRefresh,
  onApprove,
  onReject,
  onSelectGuest,
}) {
  const [statusFilter, setStatusFilter] = useState("PENDING");
  const [searchTerm, setSearchTerm] = useState("");
  const [busyId, setBusyId] = useState("");
  const [rejectReasonMap, setRejectReasonMap] = useState({});
  const [activeRejectId, setActiveRejectId] = useState("");
  const [actionError, setActionError] = useState("");

  const counts = useMemo(() => {
    const list = Array.isArray(bookings) ? bookings : [];
    return {
      ALL: list.length,
      PENDING: list.filter(
        (b) => String(b?.status || "").toUpperCase() === "PENDING"
      ).length,
      CONFIRMED: list.filter((b) =>
        ["CONFIRMED", "APPROVED"].includes(String(b?.status || "").toUpperCase())
      ).length,
      REJECTED: list.filter((b) =>
        ["REJECTED", "CANCELLED"].includes(String(b?.status || "").toUpperCase())
      ).length,
    };
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    const list = Array.isArray(bookings) ? bookings : [];
    const q = searchTerm.trim().toLowerCase();

    return list.filter((b) => {
      const status = String(b?.status || "PENDING").toUpperCase();
      const matchesStatus =
        statusFilter === "ALL"
          ? true
          : statusFilter === "CONFIRMED"
            ? status === "CONFIRMED" || status === "APPROVED"
            : statusFilter === "REJECTED"
              ? status === "REJECTED" || status === "CANCELLED"
              : status === statusFilter;

      if (!matchesStatus) return false;
      if (!q) return true;

      const haystack = [
        b?.bookingCode,
        b?.invoiceNumber,
        b?.guestName,
        b?.primaryGuest?.name,
        b?.guestPhone,
        b?.guestEmail,
        b?.roomTitle,
        b?.room?.title,
        b?.room?.roomNumber,
        b?.notes,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [bookings, statusFilter, searchTerm]);

  const handleAction = async (booking, actionType) => {
    const id = getBookingId(booking);
    if (!id) return;

    setActionError("");
    setBusyId(id);

    try {
      if (actionType === "APPROVE") {
        await onApprove?.(booking);
      } else {
        const reason = (rejectReasonMap[id] || "").trim();
        await onReject?.(booking, reason);
        setActiveRejectId("");
        setRejectReasonMap((prev) => {
          const next = { ...prev };
          delete next[id];
          return next;
        });
      }
    } catch (err) {
      setActionError(
        err?.message ||
          (actionType === "APPROVE"
            ? "Approve করা যায়নি।"
            : "Reject করা যায়নি।")
      );
    } finally {
      setBusyId("");
    }
  };

  return (
    <div className="space-y-4">
      {actionError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-rose-400/50 bg-rose-950/90 px-4 py-2.5 text-xs font-medium text-rose-100 sm:text-sm"
        >
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError("")}
            className="rounded px-1.5 py-0.5 text-xs hover:bg-white/10"
          >
            ✕
          </button>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-base-300 bg-base-100 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {[
            { key: "PENDING", label: "Pending" },
            { key: "CONFIRMED", label: "Approved" },
            { key: "REJECTED", label: "Rejected" },
            { key: "ALL", label: "All" },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`btn btn-sm gap-1.5 ${
                statusFilter === tab.key
                  ? "btn-primary"
                  : "btn-outline border-base-300"
              }`}
            >
              <span>{tab.label}</span>
              <span className="badge badge-xs">{counts[tab.key] ?? 0}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <label className="input input-bordered input-sm flex w-full items-center gap-2 sm:w-64">
            <Search className="h-3.5 w-3.5 opacity-60" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Name, phone, room, code..."
              className="w-full bg-transparent text-xs outline-none"
            />
          </label>

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isLoading}
              className="btn btn-outline btn-sm border-base-300"
              aria-label="Refresh bookings"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`}
              />
            </button>
          )}
        </div>
      </div>

      {/* Booking Rows */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-28 animate-pulse rounded-2xl border border-base-300 bg-base-100"
            />
          ))}
        </div>
      ) : filteredBookings.length === 0 ? (
        <div className="rounded-2xl border border-base-300 bg-base-100 p-10 text-center text-sm text-base-content/70">
          এই ফিল্টারে কোনো বুকিং রিকোয়েস্ট পাওয়া যায়নি।
        </div>
      ) : (
        <div className="space-y-3">
          {filteredBookings.map((booking, idx) => {
            const id = getBookingId(booking) || `booking-${idx}`;
            const status = String(booking?.status || "PENDING").toUpperCase();
            const badge = STATUS_META[status] || STATUS_META.PENDING;
            const isPending = status === "PENDING";
            const isBusy = busyId === id;

            const guestName =
              booking?.guestName ||
              booking?.primaryGuest?.name ||
              booking?.user?.fullName ||
              "Guest";
            const guestPhone =
              booking?.guestPhone ||
              booking?.primaryGuest?.phone ||
              booking?.user?.phone ||
              "No phone";
            const guestEmail =
              booking?.guestEmail ||
              booking?.primaryGuest?.email ||
              booking?.user?.email ||
              "";
            const guestUserId =
              booking?.user?.id ?? booking?.user?._id ?? booking?.userId ?? "";
            const roomTitle =
              booking?.roomTitle ||
              booking?.room?.title ||
              `Room ${booking?.room?.roomNumber || ""}`;

            const noteParts = parseNotesParts(booking?.notes);

            return (
              <div
                key={id}
                className="rounded-2xl border border-base-300 bg-base-100 p-4 sm:p-5 transition hover:border-base-content/25"
              >
                {/* Top Row: Big Guest Name + Big Phone + Amount/Status */}
                <div className="flex flex-col gap-3 border-b border-base-300/60 pb-3.5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          onSelectGuest?.({
                            id: guestUserId,
                            name: guestName,
                            email: guestEmail,
                            phone: guestPhone === "No phone" ? "" : guestPhone,
                          })
                        }
                        className="text-left text-lg sm:text-xl font-bold tracking-tight text-base-content transition hover:text-primary hover:underline"
                      >
                        {guestName}
                      </button>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                      <span className="rounded-lg bg-base-200 px-2.5 py-0.5 text-xs font-medium text-base-content/80">
                        {roomTitle}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/30 bg-sky-950/50 px-2.5 py-1 text-sm sm:text-base font-semibold text-sky-200">
                        <Phone className="h-4 w-4 text-sky-300" />
                        {guestPhone}
                      </span>
                      {guestEmail && (
                        <span className="inline-flex items-center gap-1 text-xs text-base-content/70">
                          <Mail className="h-3.5 w-3.5" />
                          {guestEmail}
                        </span>
                      )}
                      {(booking?.bookingCode || booking?.invoiceNumber) && (
                        <span className="text-xs text-base-content/55">
                          #{booking.bookingCode || booking.invoiceNumber}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-baseline justify-between gap-4 lg:flex-col lg:items-end lg:gap-0.5">
                    <div className="text-xl font-extrabold text-primary">
                      ${Number(booking?.totalAmount ?? booking?.totalPrice ?? 0).toFixed(2)}
                    </div>
                    <div className="text-xs text-base-content/65">
                      {booking?.paymentMethod || "CASH"} · Paid $
                      {Number(booking?.paidAmount || 0).toFixed(2)}
                    </div>
                  </div>
                </div>

                {/* Middle Compact Chips */}
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-base-200/70 px-3 py-1.5 font-medium text-base-content">
                    <Calendar className="h-3.5 w-3.5 text-base-content/65" />
                    {formatDate(booking?.checkInDate)} →{" "}
                    {formatDate(booking?.checkOutDate)} ({booking?.nights || 0}n)
                  </span>
                  <span className="rounded-lg bg-base-200/70 px-3 py-1.5 font-medium text-base-content">
                    {booking?.adults || 1} Adult(s)
                    {booking?.children ? `, ${booking.children} Child` : ""}
                    {booking?.pets ? `, ${booking.pets} Pet` : ""}
                  </span>
                </div>

                {/* Notes / Companions */}
                {noteParts.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center gap-1.5 rounded-xl bg-base-200/45 px-3 py-2 text-xs text-base-content/80">
                    <FileText className="h-3.5 w-3.5 shrink-0 text-base-content/60" />
                    {noteParts.map((line, i) => (
                      <span
                        key={i}
                        className="rounded-md border border-base-300/70 bg-base-100/80 px-2 py-0.5"
                      >
                        {line}
                      </span>
                    ))}
                  </div>
                )}

                {/* Actions */}
                {isPending && (
                  <div className="mt-3.5 space-y-2.5">
                    {activeRejectId === id && (
                      <input
                        type="text"
                        value={rejectReasonMap[id] || ""}
                        onChange={(e) =>
                          setRejectReasonMap((prev) => ({
                            ...prev,
                            [id]: e.target.value,
                          }))
                        }
                        placeholder="Reject করার কারণ (ঐচ্ছিক)..."
                        className="input input-bordered input-sm w-full bg-base-100"
                      />
                    )}

                    <div className="flex flex-wrap justify-end gap-2">
                      {activeRejectId === id ? (
                        <>
                          <button
                            type="button"
                            onClick={() => setActiveRejectId("")}
                            disabled={isBusy}
                            className="btn btn-ghost btn-sm"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAction(booking, "REJECT")}
                            disabled={isBusy}
                            className="btn btn-error btn-sm gap-1.5 text-white"
                          >
                            <XCircle className="h-4 w-4" />
                            {isBusy ? "Rejecting..." : "Confirm Reject"}
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => setActiveRejectId(id)}
                            disabled={isBusy}
                            className="btn btn-outline btn-error btn-sm gap-1.5"
                          >
                            <XCircle className="h-4 w-4" />
                            Reject
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAction(booking, "APPROVE")}
                            disabled={isBusy}
                            className="btn btn-success btn-sm gap-1.5 font-semibold text-slate-950"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                            {isBusy ? "Approving..." : "Approve"}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
