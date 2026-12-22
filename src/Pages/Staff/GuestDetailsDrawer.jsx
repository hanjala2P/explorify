import React, { useMemo } from "react";
import { X, Mail, Phone, Star, Banknote, CalendarCheck, DoorOpen } from "lucide-react";
import { canGuestLeaveReview } from "../../utils/frontDeskStorage";

const getId = (item) => item?.id ?? item?._id ?? "";
const normalizeEmail = (val) => String(val || "").trim().toLowerCase();

export default function GuestDetailsDrawer({
  guest,
  bookings = [],
  walkIns = [],
  cashLedger = [],
  canConfirm = false,
  onClose,
  onConfirmBooking,
}) {
  const guestEmail = normalizeEmail(guest?.email);
  const guestName = guest?.name || guest?.email || "Guest";

  const guestBookings = useMemo(() => {
    if (!guest) return [];
    const list = Array.isArray(bookings) ? bookings : [];
    return list.filter((b) => {
      const bEmail = normalizeEmail(b?.user?.email || b?.guestEmail);
      const bName = String(b?.guestName || b?.user?.fullName || "").trim().toLowerCase();
      const bUserId = String(b?.user?.id ?? b?.user?._id ?? b?.userId ?? "");
      if (guest?.id && bUserId && bUserId === String(guest.id)) return true;
      if (guestEmail && bEmail && bEmail === guestEmail) return true;
      return bName && bName === guestName.toLowerCase();
    });
  }, [guest, bookings, guestEmail, guestName]);

  const guestWalkIns = useMemo(() => {
    if (!guest) return [];
    const list = Array.isArray(walkIns) ? walkIns : [];
    return list.filter((w) => {
      const wEmail = normalizeEmail(w?.guestEmail);
      const wName = String(w?.guestName || "").trim().toLowerCase();
      if (guestEmail && wEmail && wEmail === guestEmail) return true;
      return wName && wName === guestName.toLowerCase();
    });
  }, [guest, walkIns, guestEmail, guestName]);

  const guestCashEntries = useMemo(() => {
    if (!guest) return [];
    const bookingIds = new Set(guestBookings.map((b) => String(getId(b))));
    const walkInIds = new Set(guestWalkIns.map((w) => String(w.id)));
    return (Array.isArray(cashLedger) ? cashLedger : []).filter((c) => {
      const cName = String(c?.guestName || "").trim().toLowerCase();
      return (
        bookingIds.has(String(c?.bookingId || "")) ||
        walkInIds.has(String(c?.bookingId || "")) ||
        cName === guestName.toLowerCase()
      );
    });
  }, [guest, cashLedger, guestBookings, guestWalkIns, guestName]);

  const totalCashPaid = useMemo(
    () => guestCashEntries.reduce((sum, c) => sum + (Number(c?.amount) || 0), 0),
    [guestCashEntries]
  );

  if (!guest) return null;

  const isReviewUnlocked = canGuestLeaveReview({
    guestEmail,
    roomNumber: guestBookings[0]?.room?.roomNumber || guestWalkIns[0]?.roomNumber || "",
  });

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[1px]">
      <div className="flex h-full w-full max-w-xl flex-col border-l border-base-300 bg-base-100 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-base-300 px-5 py-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
              Guest Profile & History
            </p>
            <h2 className="text-lg font-bold">{guestName}</h2>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-base-content/70">
              {guest?.email && (
                <span className="inline-flex items-center gap-1">
                  <Mail className="h-3.5 w-3.5" />
                  {guest.email}
                </span>
              )}
              {guest?.phone && (
                <span className="inline-flex items-center gap-1">
                  <Phone className="h-3.5 w-3.5" />
                  {guest.phone}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close guest details"
            className="btn btn-ghost btn-sm btn-square rounded-xl"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2.5 border-b border-base-300 bg-base-200/40 px-5 py-3.5">
          <div className="rounded-xl border border-base-300 bg-base-100 p-3">
            <p className="text-[11px] text-base-content/60">Bookings</p>
            <p className="text-base font-bold">
              {guestBookings.length + guestWalkIns.length}
            </p>
          </div>
          <div className="rounded-xl border border-base-300 bg-base-100 p-3">
            <p className="text-[11px] text-base-content/60">Hand Cash</p>
            <p className="text-base font-bold text-success">${totalCashPaid.toFixed(2)}</p>
          </div>
          <div className="rounded-xl border border-base-300 bg-base-100 p-3">
            <p className="text-[11px] text-base-content/60">Review Access</p>
            <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-bold">
              <Star className="h-3.5 w-3.5 text-warning" />
              {isReviewUnlocked ? "Unlocked" : "Locked"}
            </p>
          </div>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          <section className="space-y-2.5">
            <div className="flex items-center gap-2">
              <CalendarCheck className="h-4 w-4 text-primary" />
              <h3 className="text-sm font-bold">Bookings ({guestBookings.length})</h3>
            </div>

            {guestBookings.length === 0 ? (
              <p className="rounded-xl border border-dashed border-base-300 p-4 text-xs text-base-content/60">
                No reservation records found for this guest.
              </p>
            ) : (
              guestBookings.map((b) => {
                const id = getId(b);
                const status = String(b?.status || "PENDING").toUpperCase();
                const amount = Number(b?.totalPrice ?? b?.amount ?? b?.price ?? 0);
                return (
                  <div
                    key={id}
                    className="rounded-xl border border-base-300/80 bg-base-200/35 p-3.5 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold">
                          Room #{b?.room?.roomNumber || b?.roomNumber || "—"}
                        </p>
                        <p className="text-[11px] text-base-content/60">
                          {b?.checkInDate ? `Check-in: ${String(b.checkInDate).slice(0, 10)}` : ""}
                          {b?.checkOutDate ? ` · Check-out: ${String(b.checkOutDate).slice(0, 10)}` : ""}
                        </p>
                      </div>
                      <span
                        className={`badge badge-xs ${
                          status === "CONFIRMED"
                            ? "badge-success"
                            : status === "REJECTED"
                              ? "badge-error"
                              : "badge-warning"
                        }`}
                      >
                        {status}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-base-content/80">
                        Amount: ${amount.toFixed(2)}
                      </span>
                      {canConfirm && status !== "CONFIRMED" && onConfirmBooking && (
                        <button
                          type="button"
                          onClick={() => onConfirmBooking(b)}
                          className="btn btn-success btn-xs text-white"
                        >
                          Confirm Booking
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </section>

          {guestWalkIns.length > 0 && (
            <section className="space-y-2.5">
              <div className="flex items-center gap-2">
                <DoorOpen className="h-4 w-4 text-info" />
                <h3 className="text-sm font-bold">
                  Walk-in Assignments ({guestWalkIns.length})
                </h3>
              </div>
              {guestWalkIns.map((w) => (
                <div
                  key={w.id}
                  className="flex items-center justify-between rounded-xl border border-base-300/80 bg-base-200/35 p-3 text-xs"
                >
                  <div>
                    <p className="font-semibold">Room #{w.roomNumber || "—"}</p>
                    <p className="text-base-content/60">
                      {w.paymentMethod} · {w.status}
                    </p>
                  </div>
                  <span className="font-bold text-success">
                    ${Number(w.amount || 0).toFixed(2)}
                  </span>
                </div>
              ))}
            </section>
          )}

          <section className="space-y-2.5">
            <div className="flex items-center gap-2">
              <Banknote className="h-4 w-4 text-success" />
              <h3 className="text-sm font-bold">
                Hand Cash Records ({guestCashEntries.length})
              </h3>
            </div>
            {guestCashEntries.length === 0 ? (
              <p className="rounded-xl border border-dashed border-base-300 p-4 text-xs text-base-content/60">
                No hand cash recorded yet.
              </p>
            ) : (
              guestCashEntries.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-xl border border-base-300/80 bg-base-200/35 p-3 text-xs"
                >
                  <div>
                    <p className="font-semibold">
                      {c.roomNumber ? `Room #${c.roomNumber}` : "Reception Cash"}
                    </p>
                    <p className="text-base-content/60">
                      Collected by {c.collectedBy || "Receptionist"}
                    </p>
                  </div>
                  <span className="font-bold text-success">
                    ${Number(c.amount || 0).toFixed(2)}
                  </span>
                </div>
              ))
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
