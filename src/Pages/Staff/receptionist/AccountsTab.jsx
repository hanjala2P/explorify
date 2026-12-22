import React from "react";
import Pagination from "./Pagination";
import { formatDateTime } from "./receptionistHelpers";

export default function AccountsTab({
  accounts,
  cashLedger,
  paginatedLedger,
  safeLedgerPage,
  ledgerTotalPages,
  setLedgerPage,
  onSelectRefundTarget,
}) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-base-300 bg-base-100 p-4">
          <p className="text-xs font-semibold uppercase text-success">Hand Cash</p>
          <p className="mt-1 text-2xl font-bold">${accounts.handCash.toFixed(2)}</p>
          <p className="text-xs text-base-content/60">
            Today: ${accounts.todayCash.toFixed(2)}
          </p>
        </div>
        <div className="rounded-2xl border border-base-300 bg-base-100 p-4">
          <p className="text-xs font-semibold uppercase text-primary">Walk-in Total</p>
          <p className="mt-1 text-2xl font-bold">${accounts.walkInTotal.toFixed(2)}</p>
        </div>
        <div className="rounded-2xl border border-base-300 bg-base-100 p-4">
          <p className="text-xs font-semibold uppercase text-info">Confirmed Bookings</p>
          <p className="mt-1 text-2xl font-bold">
            ${accounts.confirmedBookingsRevenue.toFixed(2)}
          </p>
        </div>
        <div className="rounded-2xl border border-base-300 bg-base-100 p-4">
          <p className="text-xs font-semibold uppercase text-warning">Combined Ledger</p>
          <p className="mt-1 text-2xl font-bold">
            ${accounts.combinedTotal.toFixed(2)}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-base-300 bg-base-100 p-5">
        <h2 className="mb-3 text-base font-bold">Hand Cash Ledger</h2>
        {cashLedger.length === 0 ? (
          <p className="text-xs text-base-content/60">No hand cash records yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="table table-sm w-full">
              <thead>
                <tr>
                  <th>Guest</th>
                  <th>Room</th>
                  <th>Collected By</th>
                  <th>Time</th>
                  <th>Amount</th>
                  <th className="text-right">Audit</th>
                </tr>
              </thead>
              <tbody>
                {paginatedLedger.map((entry) => {
                  const amt = Number(entry.amount || 0);
                  return (
                    <tr key={entry.id}>
                      <td className="font-medium">{entry.guestName}</td>
                      <td>{entry.roomNumber ? `Room #${entry.roomNumber}` : "—"}</td>
                      <td className="text-xs text-base-content/70">
                        {entry.collectedBy}
                      </td>
                      <td className="text-xs text-base-content/60">
                        {formatDateTime(entry.createdAt)}
                      </td>
                      <td
                        className={`font-bold ${
                          amt < 0 ? "text-warning" : "text-success"
                        }`}
                      >
                        {amt < 0 ? `-$${Math.abs(amt).toFixed(2)}` : `$${amt.toFixed(2)}`}
                      </td>
                      <td className="text-right">
                        {amt > 0 && (
                          <button
                            type="button"
                            onClick={() => onSelectRefundTarget(entry)}
                            className="btn btn-ghost btn-xs border border-base-300"
                          >
                            Adjust
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <Pagination
          page={safeLedgerPage}
          totalPages={ledgerTotalPages}
          totalItems={cashLedger.length}
          onPageChange={setLedgerPage}
        />
      </div>
    </div>
  );
}
