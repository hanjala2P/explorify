import React from "react";

export default function OverviewTab({
  roomCounts,
  openTasksCount,
  turnoverLogsCount,
  onNavigateTab,
  onSelectRoomFilter,
}) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-base-300 bg-base-100 p-4">
          <p className="text-xs font-semibold uppercase text-warning">Cleaning Queue</p>
          <p className="mt-1 text-2xl font-bold">{roomCounts.cleaning}</p>
          <p className="text-xs text-base-content/60">Locked from walk-ins</p>
        </div>
        <div className="rounded-2xl border border-base-300 bg-base-100 p-4">
          <p className="text-xs font-semibold uppercase text-error">Maintenance</p>
          <p className="mt-1 text-2xl font-bold">{roomCounts.maintenance}</p>
          <p className="text-xs text-base-content/60">Needs repair check</p>
        </div>
        <div className="rounded-2xl border border-base-300 bg-base-100 p-4">
          <p className="text-xs font-semibold uppercase text-success">Available Rooms</p>
          <p className="mt-1 text-2xl font-bold">{roomCounts.available}</p>
          <p className="text-xs text-base-content/60">Ready for booking</p>
        </div>
        <div className="rounded-2xl border border-base-300 bg-base-100 p-4">
          <p className="text-xs font-semibold uppercase text-primary">Open Tasks</p>
          <p className="mt-1 text-2xl font-bold">{openTasksCount}</p>
          <p className="text-xs text-base-content/60">
            {turnoverLogsCount} completed turnovers
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-base-300 bg-base-100 p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-bold">Priority Rooms</h2>
          <button
            type="button"
            onClick={() => onNavigateTab("rooms")}
            className="btn btn-primary btn-xs"
          >
            Open Rooms Queue
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              onSelectRoomFilter("CLEANING");
              onNavigateTab("rooms");
            }}
            className="btn btn-warning btn-xs"
          >
            Cleaning ({roomCounts.cleaning})
          </button>
          <button
            type="button"
            onClick={() => {
              onSelectRoomFilter("AVAILABLE");
              onNavigateTab("rooms");
            }}
            className="btn btn-outline btn-xs"
          >
            Available ({roomCounts.available})
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab("tasks")}
            className="btn btn-outline btn-xs"
          >
            Tasks ({openTasksCount})
          </button>
        </div>
      </div>
    </div>
  );
}
