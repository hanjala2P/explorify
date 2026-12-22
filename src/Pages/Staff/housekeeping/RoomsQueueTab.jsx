import React from "react";
import { CheckCircle2, Search, Sparkles, Wrench } from "lucide-react";
import Pagination from "./Pagination";
import { formatDateTime, getId, getRoomStatus } from "./housekeepingHelpers";

export default function RoomsQueueTab({
  roomsCount,
  roomCounts,
  roomStatusFilter,
  setRoomStatusFilter,
  setRoomPage,
  roomSearch,
  setRoomSearch,
  paginatedRooms,
  filteredRooms,
  safeRoomPage,
  roomTotalPages,
  busyRoomId,
  onRoomStatusChange,
}) {
  return (
    <div className="space-y-4 rounded-2xl border border-base-300 bg-base-100 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: "ACTION_NEEDED", label: `Action Needed (${roomCounts.actionNeeded})` },
            { id: "CLEANING", label: `Cleaning (${roomCounts.cleaning})` },
            { id: "MAINTENANCE", label: `Maintenance (${roomCounts.maintenance})` },
            { id: "AVAILABLE", label: `Available (${roomCounts.available})` },
            { id: "OCCUPIED", label: `Occupied (${roomCounts.occupied})` },
            { id: "ALL", label: `All (${roomsCount})` },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => {
                setRoomStatusFilter(f.id);
                setRoomPage(1);
              }}
              className={`btn btn-xs rounded-lg ${
                roomStatusFilter === f.id
                  ? "btn-primary"
                  : "btn-ghost border border-base-300"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <label className="input input-bordered input-sm flex w-full max-w-xs items-center gap-2 bg-base-100">
          <Search className="h-3.5 w-3.5 text-base-content/50" />
          <input
            type="text"
            value={roomSearch}
            onChange={(e) => {
              setRoomSearch(e.target.value);
              setRoomPage(1);
            }}
            placeholder="Search room #, type..."
            className="w-full text-xs"
          />
        </label>
      </div>

      {paginatedRooms.length === 0 ? (
        <p className="text-xs text-base-content/60">No rooms match this filter.</p>
      ) : (
        <div className="space-y-2.5">
          {paginatedRooms.map((room) => {
            const id = String(getId(room) || room?.roomNumber || "");
            const st = getRoomStatus(room);
            const isBusy = busyRoomId === id;

            return (
              <div
                key={id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-base-300/80 bg-base-200/35 p-3.5"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold">Room #{room?.roomNumber || id}</p>
                    <span
                      className={`badge badge-xs font-semibold ${
                        st === "AVAILABLE"
                          ? "badge-success text-white"
                          : st === "CLEANING"
                            ? "badge-warning"
                            : st === "OCCUPIED"
                              ? "badge-info text-white"
                              : "badge-error text-white"
                      }`}
                    >
                      {st}
                    </span>
                  </div>
                  <p className="text-xs text-base-content/65">
                    {room?.title || room?.type || "Standard Room"}
                    {room?.updatedAt ? ` · Updated ${formatDateTime(room.updatedAt)}` : ""}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {st !== "AVAILABLE" && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onRoomStatusChange(room, "AVAILABLE")}
                      className="btn btn-success btn-xs gap-1 text-white"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {isBusy ? "Saving..." : "Mark Available"}
                    </button>
                  )}
                  {st !== "CLEANING" && st !== "OCCUPIED" && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onRoomStatusChange(room, "CLEANING")}
                      className="btn btn-warning btn-xs gap-1"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Cleaning
                    </button>
                  )}
                  {st !== "MAINTENANCE" && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onRoomStatusChange(room, "MAINTENANCE")}
                      className="btn btn-ghost btn-xs gap-1 border border-base-300"
                    >
                      <Wrench className="h-3.5 w-3.5" />
                      Maintenance
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Pagination
        page={safeRoomPage}
        totalPages={roomTotalPages}
        totalItems={filteredRooms.length}
        onPageChange={setRoomPage}
      />
    </div>
  );
}
