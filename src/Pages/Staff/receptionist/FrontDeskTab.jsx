import React from "react";
import {
  CheckCircle2,
  DoorOpen,
  LogIn,
  LogOut,
  PlusCircle,
  Printer,
  Search,
  Star,
} from "lucide-react";
import { canAssignWalkIn } from "../../../utils/hotelSync";
import Pagination from "./Pagination";
import { getId, getRoomStatus, isRoomBlockedForWalkIn } from "./receptionistHelpers";

export default function FrontDeskTab({
  walkInGuest,
  setWalkInGuest,
  walkInEmail,
  setWalkInEmail,
  selectedRoomId,
  setSelectedRoomId,
  walkInAmount,
  setWalkInAmount,
  collectCashNow,
  setCollectCashNow,
  rooms,
  onInstantAssign,
  activeQueueCount,
  cashCounts,
  cashFilter,
  setCashFilter,
  bookingStatusFilter,
  setBookingStatusFilter,
  bookingSearch,
  setBookingSearch,
  setBookingPage,
  paginatedBookings,
  filteredBookings,
  safeBookingPage,
  bookingTotalPages,
  getEffectiveStatus,
  collectedByBookingId,
  confirmingId,
  collectingId,
  stayActionId,
  cashInputs,
  setCashInputs,
  onConfirmBooking,
  onCollectCashOnly,
  onCheckInOut,
  onOpenReceipt,
}) {
  return (
    <div className="space-y-6">
      <form
        onSubmit={onInstantAssign}
        className="space-y-4 rounded-2xl border border-base-300 bg-base-100 p-5"
      >
        <div className="flex items-center gap-2">
          <DoorOpen className="h-4 w-4 text-primary" />
          <h2 className="text-base font-bold">Instant Room Assignment (Walk-in)</h2>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <input
            type="text"
            required
            value={walkInGuest}
            onChange={(e) => setWalkInGuest(e.target.value)}
            placeholder="Guest full name *"
            className="input input-bordered input-sm bg-base-100"
          />
          <input
            type="email"
            value={walkInEmail}
            onChange={(e) => setWalkInEmail(e.target.value)}
            placeholder="Guest email (for review unlock)"
            className="input input-bordered input-sm bg-base-100"
          />
          <select
            required
            value={selectedRoomId}
            onChange={(e) => setSelectedRoomId(e.target.value)}
            className="select select-bordered select-sm bg-base-100"
          >
            <option value="">Select room *</option>
            {rooms.map((r) => {
              const roomNum = String(r?.roomNumber || "");
              const blocked =
                isRoomBlockedForWalkIn(r) ||
                (roomNum && !canAssignWalkIn(roomNum));
              const st = getRoomStatus(r);
              return (
                <option key={getId(r)} value={getId(r)} disabled={blocked}>
                  Room #{roomNum || getId(r)} — {r?.title || "Stay"} ({st})
                </option>
              );
            })}
          </select>
          <input
            type="number"
            min="0"
            value={walkInAmount}
            onChange={(e) => setWalkInAmount(e.target.value)}
            placeholder="Hand cash amount ($)"
            className="input input-bordered input-sm bg-base-100"
          />
          <button type="submit" className="btn btn-primary btn-sm">
            Assign Room Now
          </button>
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-base-content/75">
          <input
            type="checkbox"
            checked={collectCashNow}
            onChange={(e) => setCollectCashNow(e.target.checked)}
            className="checkbox checkbox-xs checkbox-primary"
          />
          Hand cash received at reception desk (checked-out rooms stay locked in
          CLEANING until Housekeeping marks AVAILABLE)
        </label>
      </form>

      <div className="rounded-2xl border border-base-300 bg-base-100 p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-bold">Active Bookings Queue</h2>
            {[
              { id: "ALL", label: `All (${activeQueueCount})` },
              { id: "COLLECTED", label: `Cash Collected (${cashCounts.collected})` },
              { id: "UNPAID", label: `Pending Cash (${cashCounts.unpaid})` },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  setCashFilter(f.id);
                  setBookingPage(1);
                }}
                className={`btn btn-xs rounded-lg ${
                  cashFilter === f.id
                    ? "btn-primary"
                    : "btn-ghost border border-base-300"
                }`}
              >
                {f.label}
              </button>
            ))}

            <select
              value={bookingStatusFilter}
              onChange={(e) => {
                setBookingStatusFilter(e.target.value);
                setBookingPage(1);
              }}
              className="select select-bordered select-xs bg-base-100"
            >
              <option value="ALL">Status: All</option>
              <option value="PENDING">PENDING</option>
              <option value="CONFIRMED">CONFIRMED</option>
              <option value="CHECKED_IN">CHECKED_IN</option>
            </select>
          </div>

          <label className="input input-bordered input-sm flex w-full max-w-xs items-center gap-2 bg-base-100">
            <Search className="h-3.5 w-3.5 text-base-content/50" />
            <input
              type="text"
              value={bookingSearch}
              onChange={(e) => {
                setBookingSearch(e.target.value);
                setBookingPage(1);
              }}
              placeholder="Search guest, room, status..."
              className="w-full text-xs"
            />
          </label>
        </div>

        <div className="space-y-2.5">
          {paginatedBookings.map((b, idx) => {
            const id = getId(b);
            const rowKey = id || `booking-${idx}`;
            const status = getEffectiveStatus(b);
            const isBusy =
              confirmingId === id || collectingId === id || stayActionId === id;
            const defaultPrice =
              b?.totalPrice ?? b?.totalAmount ?? b?.amount ?? b?.price ?? "";
            const collectedAmt = collectedByBookingId.get(String(id)) || 0;
            const isPaid = collectedAmt > 0;
            const guestName =
              b?.guestName ||
              b?.user?.fullName ||
              b?.user?.email ||
              `Booking #${id || idx + 1}`;
            const roomNum = b?.room?.roomNumber || b?.roomNumber || "";

            return (
              <div
                key={rowKey}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-base-300/80 bg-base-200/35 p-3.5"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold">{guestName}</p>
                    {isPaid ? (
                      <span className="badge badge-success badge-xs text-white">
                        Paid: ${collectedAmt.toFixed(0)}
                      </span>
                    ) : (
                      <span className="badge badge-warning badge-xs">Cash Pending</span>
                    )}
                  </div>
                  <p className="text-xs text-base-content/65">
                    Room #{roomNum || "—"} · Status:{" "}
                    <span className="font-semibold">{status}</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    disabled={isBusy || isPaid}
                    placeholder={defaultPrice ? `Cash $${defaultPrice}` : "Cash $"}
                    value={cashInputs[id] ?? ""}
                    onChange={(e) =>
                      setCashInputs((prev) => ({ ...prev, [id]: e.target.value }))
                    }
                    className="input input-bordered input-xs w-28 bg-base-100"
                  />

                  {status !== "CONFIRMED" && status !== "CHECKED_IN" ? (
                    <button
                      type="button"
                      disabled={!id || isBusy}
                      onClick={() => onConfirmBooking(b)}
                      className="btn btn-success btn-xs gap-1 text-white"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {confirmingId === id ? "Confirming..." : "Confirm & Cash"}
                    </button>
                  ) : (
                    <>
                      {isPaid ? (
                        <span
                          aria-disabled="true"
                          className="inline-flex cursor-default select-none items-center gap-1 rounded-lg border border-success/40 bg-success/15 px-2.5 py-1 text-xs font-semibold text-success"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Paid
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!id || isBusy}
                          onClick={() => onCollectCashOnly(b)}
                          className="btn btn-primary btn-xs gap-1"
                        >
                          <PlusCircle className="h-3.5 w-3.5" />
                          {collectingId === id ? "Saving..." : "Collect Hand Cash"}
                        </button>
                      )}

                      {status === "CONFIRMED" && (
                        <button
                          type="button"
                          disabled={!id || isBusy}
                          onClick={() => onCheckInOut(b, "CHECKED_IN")}
                          className="btn btn-info btn-xs gap-1 text-white"
                        >
                          <LogIn className="h-3.5 w-3.5" />
                          Check In
                        </button>
                      )}

                      {status === "CHECKED_IN" && (
                        <button
                          type="button"
                          disabled={!id || isBusy}
                          onClick={() => onCheckInOut(b, "CHECKED_OUT")}
                          className="btn btn-warning btn-xs gap-1"
                        >
                          <LogOut className="h-3.5 w-3.5" />
                          Check Out
                        </button>
                      )}

                      {isPaid && (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenReceipt(b, collectedAmt, "Official Cash Receipt")
                          }
                          className="btn btn-ghost btn-xs gap-1 border border-base-300"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          Receipt
                        </button>
                      )}

                      <span className="badge badge-success badge-sm gap-1">
                        <Star className="h-3 w-3" /> Review Unlocked
                      </span>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <Pagination
          page={safeBookingPage}
          totalPages={bookingTotalPages}
          totalItems={filteredBookings.length}
          onPageChange={setBookingPage}
        />
      </div>
    </div>
  );
}
