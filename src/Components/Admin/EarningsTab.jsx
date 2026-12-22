import React, { useEffect, useMemo, useState } from "react";
import { Banknote, CalendarCheck, DoorOpen, Wallet } from "lucide-react";
import { readCashLedger, readWalkInBookings } from "../../utils/frontDeskStorage";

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
    };
    window.addEventListener("frontdesk:updated", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("frontdesk:updated", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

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
        <h2 className="mb-3 text-base font-bold">Hand Cash Ledger</h2>
        {cashLedger.length === 0 ? (
          <p className="text-xs text-base-content/60">No hand cash collected yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="table table-sm w-full">
              <thead>
                <tr>
                  <th>Guest</th>
                  <th>Room</th>
                  <th>Collected By</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {cashLedger.map((item) => (
                  <tr key={item.id}>
                    <td className="font-medium">{item.guestName}</td>
                    <td>{item.roomNumber ? `Room #${item.roomNumber}` : "—"}</td>
                    <td className="text-xs text-base-content/70">{item.collectedBy}</td>
                    <td className="font-bold text-success">${Number(item.amount).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
