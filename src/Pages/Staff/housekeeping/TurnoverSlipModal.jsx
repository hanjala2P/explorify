import React from "react";
import { Building2, Printer, ShieldCheck, X } from "lucide-react";
import { formatDateTime } from "./housekeepingHelpers";

export function TurnoverSlipModal({ slipModal, onClose }) {
  if (!slipModal) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div
        id="explorify-hk-slip"
        className="w-full max-w-md overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-2xl"
      >
        <div className="flex items-start justify-between bg-primary px-6 py-4 text-primary-content">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-content/15">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest opacity-85">
                Explorify Housekeeping
              </p>
              <h3 className="text-base font-bold">Room Turnover Slip</h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn btn-ghost btn-xs btn-square no-print text-primary-content"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-6 text-xs">
          <div className="flex items-center justify-between rounded-xl border border-base-300/80 bg-base-200/40 px-3.5 py-2.5">
            <div>
              <p className="text-[10px] uppercase text-base-content/55">Slip No.</p>
              <p className="font-mono font-bold">{slipModal.slipNo}</p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full border border-success/40 bg-success/15 px-3 py-1 text-[11px] font-bold text-success">
              <ShieldCheck className="h-3.5 w-3.5" />
              {slipModal.toStatus}
            </span>
          </div>

          <div className="space-y-1.5 border-t border-dashed border-base-300 pt-3">
            <div className="flex justify-between">
              <span className="text-base-content/60">Room</span>
              <span className="font-semibold">
                Room #{slipModal.roomNumber} ({slipModal.roomTitle})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-base-content/60">Status Change</span>
              <span className="font-semibold">
                {slipModal.fromStatus} → {slipModal.toStatus}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-base-content/60">Verified By</span>
              <span>{slipModal.staffName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-base-content/60">Time</span>
              <span>{formatDateTime(slipModal.issuedAt)}</span>
            </div>
          </div>

          <div className="space-y-1 rounded-xl border border-base-300/70 bg-base-200/30 p-3">
            <p className="font-semibold">Turnover Checklist</p>
            <p>✓ Linens & towels replaced</p>
            <p>✓ Bathroom sanitized & restocked</p>
            <p>✓ AC, lights & lock inspected</p>
          </div>

          <div className="flex justify-end gap-2 no-print">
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
