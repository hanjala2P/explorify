import React from "react";

export default function OverviewTab({
  accounts,
  activeQueueCount,
  unpaidCashCount,
  checkedInCount,
  checkedOutCount,
  openTasksCount,
  workHistory,
  onNavigateTab,
}) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-base-300 bg-base-100 p-4">
          <p className="text-xs font-semibold uppercase text-base-content/60">
            Hand Cash Collected
          </p>
          <p className="mt-1 text-2xl font-bold text-success">
            ${accounts.handCash.toFixed(2)}
          </p>
          <p className="text-xs text-base-content/60">
            Today: ${accounts.todayCash.toFixed(2)}
          </p>
        </div>
        <div className="rounded-2xl border border-base-300 bg-base-100 p-4">
          <p className="text-xs font-semibold uppercase text-base-content/60">
            Active Queue
          </p>
          <p className="mt-1 text-2xl font-bold text-primary">{activeQueueCount}</p>
          <p className="text-xs text-base-content/60">{unpaidCashCount} pending cash</p>
        </div>
        <div className="rounded-2xl border border-base-300 bg-base-100 p-4">
          <p className="text-xs font-semibold uppercase text-base-content/60">
            Checked-In / Out
          </p>
          <p className="mt-1 text-2xl font-bold text-info">
            {checkedInCount} / {checkedOutCount}
          </p>
          <p className="text-xs text-base-content/60">Separate Stays page</p>
        </div>
        <div className="rounded-2xl border border-base-300 bg-base-100 p-4">
          <p className="text-xs font-semibold uppercase text-base-content/60">
            Open Tasks
          </p>
          <p className="mt-1 text-2xl font-bold text-warning">{openTasksCount}</p>
          <p className="text-xs text-base-content/60">Assigned to desk</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-base-300 bg-base-100 p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold">Recent Work History</h2>
            <button
              type="button"
              onClick={() => onNavigateTab("history")}
              className="btn btn-ghost btn-xs text-primary"
            >
              View all
            </button>
          </div>
          {workHistory.length === 0 ? (
            <p className="text-xs text-base-content/60">No history recorded yet.</p>
          ) : (
            <div className="space-y-2">
              {workHistory.slice(0, 5).map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-base-300/80 bg-base-200/35 p-3"
                >
                  <p className="text-sm font-semibold">{item.title}</p>
                  <p className="text-xs text-base-content/65">{item.subtitle}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-base-300 bg-base-100 p-5">
          <h2 className="mb-3 text-base font-bold">Quick Actions</h2>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigateTab("desk")}
              className="btn btn-primary btn-sm"
            >
              Walk-in & Queue Desk
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab("stays")}
              className="btn btn-outline btn-sm"
            >
              Checked-In / Out Page
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab("accounts")}
              className="btn btn-outline btn-sm"
            >
              Open Ledger
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
