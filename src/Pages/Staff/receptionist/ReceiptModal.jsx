import React from "react";
import { Building2, Printer, ShieldCheck, X } from "lucide-react";
import { formatDateTime, formatShortDate } from "./receptionistHelpers";

export function ReceiptModal({ receiptSlip, onClose }) {
  if (!receiptSlip) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div
        id="explorify-receipt-print"
        className="w-full max-w-md overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-2xl"
      >
        <div className="flex items-start justify-between bg-primary px-6 py-4 text-primary-content">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-content/15">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest opacity-85">
                Explorify Hotels & Resorts
              </p>
              <h3 className="text-base font-bold leading-tight">{receiptSlip.title}</h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close receipt"
            className="btn btn-ghost btn-xs btn-square no-print text-primary-content hover:bg-primary-content/15"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-6">
          <div className="flex items-center justify-between gap-2 rounded-xl border border-base-300/80 bg-base-200/40 px-3.5 py-2.5">
            <div>
              <p className="text-[10px] uppercase text-base-content/55">Receipt No.</p>
              <p className="font-mono text-xs font-bold">{receiptSlip.receiptNo}</p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full border border-success/40 bg-success/15 px-3 py-1 text-[11px] font-bold tracking-wider text-success">
              <ShieldCheck className="h-3.5 w-3.5" />
              PAID IN FULL
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border border-base-300/60 p-3">
              <p className="text-[10px] uppercase text-base-content/55">Guest</p>
              <p className="mt-0.5 text-sm font-semibold">{receiptSlip.guestName}</p>
              <p className="truncate text-[11px] text-base-content/60">
                {receiptSlip.guestEmail}
              </p>
            </div>
            <div className="rounded-xl border border-base-300/60 p-3">
              <p className="text-[10px] uppercase text-base-content/55">Accommodation</p>
              <p className="mt-0.5 text-sm font-semibold">
                Room #{receiptSlip.roomNumber}
              </p>
              <p className="truncate text-[11px] text-base-content/60">
                {receiptSlip.roomTitle}
              </p>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-base-300/80">
            <table className="table table-xs w-full">
              <thead className="bg-base-200/70">
                <tr>
                  <th>Description</th>
                  <th className="text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Room Charge (Room #{receiptSlip.roomNumber})</td>
                  <td className="text-right font-medium">
                    ${receiptSlip.subtotal.toFixed(2)}
                  </td>
                </tr>
                <tr>
                  <td className="text-base-content/70">Service & VAT (Included)</td>
                  <td className="text-right text-base-content/70">
                    ${receiptSlip.tax.toFixed(2)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="space-y-1.5 border-t border-dashed border-base-300 pt-3 text-xs">
            <div className="flex justify-between">
              <span className="text-base-content/60">Booking Ref</span>
              <span className="font-mono">{receiptSlip.bookingId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-base-content/60">Payment Method</span>
              <span className="font-semibold">{receiptSlip.paymentMethod}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-base-content/60">Received By</span>
              <span>{receiptSlip.collectedBy}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-base-content/60">Issued Date</span>
              <span>{formatDateTime(receiptSlip.issuedAt)}</span>
            </div>
            {(receiptSlip.checkIn || receiptSlip.checkOut) && (
              <div className="flex justify-between">
                <span className="text-base-content/60">Stay Window</span>
                <span>
                  {formatShortDate(receiptSlip.checkIn)} →{" "}
                  {formatShortDate(receiptSlip.checkOut)}
                </span>
              </div>
            )}

            <div className="mt-2 flex items-center justify-between rounded-xl bg-success/10 px-3.5 py-2.5 text-base font-bold text-success">
              <span>Total Paid</span>
              <span>${Number(receiptSlip.amount || 0).toFixed(2)}</span>
            </div>
          </div>

          <p className="text-center text-[11px] text-base-content/60">
            {receiptSlip.note}
          </p>

          <div className="flex justify-end gap-2 pt-1 no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="btn btn-primary btn-sm gap-1.5"
            >
              <Printer className="h-4 w-4" />
              Print Slip
            </button>
            <button
              type="button"
              onClick={onClose}
              className="btn btn-ghost btn-sm border border-base-300"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
