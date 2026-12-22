import React from "react";
import { X } from "lucide-react";

export function RefundModal({
  refundTarget,
  refundAmount,
  setRefundAmount,
  refundNote,
  setRefundNote,
  onSubmit,
  onClose,
}) {
  if (!refundTarget) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-sm space-y-4 rounded-2xl border border-base-300 bg-base-100 p-5 shadow-xl"
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase text-warning">Audit Trail</p>
            <h3 className="text-base font-bold">Cash Refund / Adjustment</h3>
            <p className="text-xs text-base-content/60">
              {refundTarget.guestName} · Room #{refundTarget.roomNumber || "—"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn btn-ghost btn-xs btn-square"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3">
          <input
            type="number"
            step="0.01"
            min="0.01"
            required
            value={refundAmount}
            onChange={(e) => setRefundAmount(e.target.value)}
            placeholder="Adjustment amount ($)"
            className="input input-bordered input-sm w-full bg-base-100"
          />
          <input
            type="text"
            required
            value={refundNote}
            onChange={(e) => setRefundNote(e.target.value)}
            placeholder="Reason / note (for Manager & Admin audit)"
            className="input input-bordered input-sm w-full bg-base-100"
          />
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="btn btn-ghost btn-xs border border-base-300"
          >
            Cancel
          </button>
          <button type="submit" className="btn btn-warning btn-xs">
            Record Adjustment
          </button>
        </div>
      </form>
    </div>
  );
}
