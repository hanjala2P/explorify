import React, { useEffect, useMemo, useState } from "react";
import { Banknote, CalendarCheck, ChevronLeft, ChevronRight, DoorOpen, Wallet } from "lucide-react";
import { readCashLedger, readWalkInBookings } from "../../utils/frontDeskStorage";

const PAGE_SIZE = 8;

const formatEntryDate = (item) => {
  const raw = item?.createdAt ?? item?.date ?? item?.timestamp ?? item?.updatedAt;
  if (!raw) return "—";
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return String(raw);
  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export default function EarningsTab({
  bookings = [],
  cashLedger: cashLedgerProp,
  walkIns: walkInsProp,
}) {
  const [cashLedger, setCashLedger] = useState(() =>
    Array.isArray(cashLedgerProp) ? cashLedgerProp : readCashLedger()
  );
  const [walkIns, setWalkIns] = useState(() =>
    Array.isArray(walkInsProp) ? walkInsProp : readWalkInBookings()
  );
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    if (Array.isArray(cashLedgerProp)) setCashLedger(cashLedgerProp);
  }, [cashLedgerProp]);

  useEffect(() => {
    if (Array.isArray(walkInsProp)) setWalkIns(walkInsProp);
  }, [walkInsProp]);

  useEffect(() => {
    const sync = () => {
      setCashLedger(readCashLedger());
      setWalkIns(readWalkInBookings());
      setCurrentPage(1);
    };
    window.addEventListener("frontdesk:updated", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("frontdesk:updated", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const totalPages = Math.max(1, Math.ceil(cashLedger.length / PAGE_SIZE));

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const startOffset = (currentPage - 1) * PAGE_SIZE;

  const paginatedLedger = useMemo(
    () => cashLedger.slice(startOffset, startOffset + PAGE_SIZE),
    [cashLedger, startOffset]
  );

  const summary = useMemo(() => {
    const handCash = cashLedger.reduce((s, x) => s + (Number(x?.amount) || 0), 0);
    const walkInTotal = walkIns.reduce((s, x) => s + (Number(x?.amount) || 0), 0);
    const bookingRevenue = (Array.isArray(bookings) ? bookings : [])
      .filter((b) =>
        ["CONFIRMED", "COMPLETED", "PAID"].includes(
          String(b?.status || "").toUpperCase()
        )
      )
      .reduce(
        (s, b) =>
          s + (Number(b?.totalPrice ?? b?.totalAmount ?? b?.amount ?? b?.price ?? 0) || 0),
        0
      );

    return {
      handCash,
      walkInTotal,
      bookingRevenue,
      total: handCash + walkInTotal + bookingRevenue,
    };
  }, [cashLedger, walkIns, bookings]);

  const startIndex = cashLedger.length === 0 ? 0 : startOffset + 1;
  const endIndex = Math.min(cashLedger.length, currentPage * PAGE_SIZE);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-base-300 bg-base-100 p-5">
          <div className="flex items-center justify-between text-success">
            <span className="text-xs font-semibold uppercase">Hand Cash Collected</span>
            <Banknote className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-bold">${summary.handCash.toFixed(2)}</p>
          <p className="text-xs text-base-content/60">{cashLedger.length} reception entries</p>
        </div>

        <div className="rounded-2xl border border-base-300 bg-base-100 p-5">
          <div className="flex items-center justify-between text-primary">
            <span className="text-xs font-semibold uppercase">Walk-in Assignments</span>
            <DoorOpen className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-bold">${summary.walkInTotal.toFixed(2)}</p>
          <p className="text-xs text-base-content/60">{walkIns.length} instant check-ins</p>
        </div>

        <div className="rounded-2xl border border-base-300 bg-base-100 p-5">
          <div className="flex items-center justify-between text-info">
            <span className="text-xs font-semibold uppercase">Confirmed Bookings</span>
            <CalendarCheck className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-bold">${summary.bookingRevenue.toFixed(2)}</p>
          <p className="text-xs text-base-content/60">From booking records</p>
        </div>

        <div className="rounded-2xl border border-base-300 bg-base-100 p-5">
          <div className="flex items-center justify-between text-warning">
            <span className="text-xs font-semibold uppercase">Combined Total</span>
            <Wallet className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-bold">${summary.total.toFixed(2)}</p>
          <p className="text-xs text-base-content/60">Cash + walk-ins + bookings</p>
        </div>
      </div>

      <div className="rounded-2xl border border-base-300 bg-base-100 p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold">Hand Cash Ledger</h2>
          {cashLedger.length > 0 && (
            <span className="text-xs text-base-content/60">
              Showing {startIndex}–{endIndex} of {cashLedger.length}
            </span>
          )}
        </div>

        {cashLedger.length === 0 ? (
          <p className="text-xs text-base-content/60">No hand cash collected yet.</p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="table table-sm w-full">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Date</th>
                    <th>Guest</th>
                    <th>Room</th>
                    <th>Collected By</th>
                    <th>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedLedger.map((item, idx) => (
                    <tr key={item?.id ?? `${currentPage}-${idx}`}>
                      <td className="font-mono text-xs text-base-content/70">
                        {startOffset + idx + 1}
                      </td>
                      <td className="whitespace-nowrap text-xs text-base-content/75">
                        {formatEntryDate(item)}
                      </td>
                      <td className="font-medium">{item?.guestName || "—"}</td>
                      <td>{item?.roomNumber ? `Room #${item.roomNumber}` : "—"}</td>
                      <td className="text-xs text-base-content/70">
                        {item?.collectedBy || "—"}
                      </td>
                      <td className="font-bold text-success">
                        ${Number(item?.amount || 0).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-base-300/60 pt-3">
                <span className="text-xs text-base-content/60">
                  Page {currentPage} of {totalPages}
                </span>

                <div className="join">
                  <button
                    type="button"
                    className="btn join-item btn-xs sm:btn-sm"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Prev
                  </button>

                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                    <button
                      key={page}
                      type="button"
                      className={`btn join-item btn-xs sm:btn-sm ${
                        currentPage === page ? "btn-primary" : "btn-ghost"
                      }`}
                      onClick={() => setCurrentPage(page)}
                    >
                      {page}
                    </button>
                  ))}

                  <button
                    type="button"
                    className="btn join-item btn-xs sm:btn-sm"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
