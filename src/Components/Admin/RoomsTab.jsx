import React, { useMemo, useState } from "react";
import AddRoomForm from "./AddRoomForm";
import { RoomCard } from "./RoomCard";
import Pagination from "./Pagination";

const ITEMS_PER_PAGE = 12;
const getEntityId = (item) => item?.id ?? item?._id ?? "";

export default function RoomsTab({
  rooms = [],
  properties = [],
  categories = [],
  loading = false,
  selectedRoomId = "",
  onSelectRoom,
  onCreateRoom,
}) {
  const [page, setPage] = useState(1);

  const safeRooms = useMemo(() => (Array.isArray(rooms) ? rooms : []), [rooms]);
  const paginatedRooms = useMemo(() => {
    const maxPage = Math.max(1, Math.ceil(safeRooms.length / ITEMS_PER_PAGE));
    const current = Math.min(page, maxPage);
    const start = (current - 1) * ITEMS_PER_PAGE;
    return safeRooms.slice(start, start + ITEMS_PER_PAGE);
  }, [safeRooms, page]);

  const handleCreate = async (data) => {
    await onCreateRoom(data);
    setPage(1);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-4 xl:col-span-3 lg:sticky lg:top-24">
        <AddRoomForm
          properties={properties}
          categories={categories}
          onSubmit={handleCreate}
        />
      </div>

      <div className="lg:col-span-8 xl:col-span-9 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-base-content/85">
            Click any room card to inspect details
          </h2>
          <span className="text-xs text-base-content/60">{safeRooms.length} total</span>
        </div>

        {loading && safeRooms.length === 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-56 rounded-2xl bg-base-100 border border-base-300 animate-pulse"
              />
            ))}
          </div>
        ) : safeRooms.length === 0 ? (
          <div className="rounded-2xl bg-base-100 border border-base-300 p-8 text-center text-sm text-base-content/70">
            No rooms found yet. Add your first room from the left panel.
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {paginatedRooms.map((room, idx) => {
                const roomId = getEntityId(room) || idx;
                return (
                  <RoomCard
                    key={roomId}
                    room={room}
                    selected={selectedRoomId !== "" && selectedRoomId === getEntityId(room)}
                    onSelect={onSelectRoom}
                  />
                );
              })}
            </div>
            <Pagination
              currentPage={page}
              totalItems={safeRooms.length}
              pageSize={ITEMS_PER_PAGE}
              onPageChange={setPage}
              label="rooms"
            />
          </>
        )}
      </div>
    </div>
  );
}
