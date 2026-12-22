import React, { useMemo } from "react";
import {
  BedDouble,
  Building2,
  FolderKanban,
  CalendarCheck,
  ShieldCheck,
  ArrowUpRight,
  Plus,
} from "lucide-react";

const getEntityId = (item) => item?.id ?? item?._id ?? "";

const statusBadge = (status = "") => {
  const s = String(status).toUpperCase();
  if (s === "CONFIRMED" || s === "APPROVED") return "badge-success";
  if (s === "REJECTED" || s === "CANCELLED") return "badge-error";
  return "badge-warning";
};

export default function OverviewTab({
  rooms = [],
  properties = [],
  categories = [],
  bookings = [],
  bookingsCount = 0,
  showRoleManager = true,
  onNavigateTab,
  onSelectRoom,
}) {
  const totalBookings = bookings.length || bookingsCount || 0;

  const bookingStats = useMemo(() => {
    const list = Array.isArray(bookings) ? bookings : [];
    let pending = 0;
    let confirmed = 0;
    for (const b of list) {
      const s = String(b?.status || "").toUpperCase();
      if (s === "CONFIRMED" || s === "APPROVED") confirmed += 1;
      else if (s === "PENDING") pending += 1;
    }
    return { pending, confirmed };
  }, [bookings]);

  const kpiCards = [
    {
      id: "rooms",
      label: "Total Rooms",
      value: rooms.length,
      hint: "Active listings",
      icon: BedDouble,
    },
    {
      id: "properties",
      label: "Properties",
      value: properties.length,
      hint: "Registered stays",
      icon: Building2,
    },
    {
      id: "categories",
      label: "Categories",
      value: categories.length,
      hint: "Room tiers",
      icon: FolderKanban,
    },
    {
      id: "bookings",
      label: "Bookings",
      value: totalBookings,
      hint: `${bookingStats.pending} pending · ${bookingStats.confirmed} confirmed`,
      icon: CalendarCheck,
    },
  ];

  const recentBookings = useMemo(
    () => (Array.isArray(bookings) ? bookings.slice(0, 6) : []),
    [bookings]
  );

  const recentRooms = useMemo(
    () => (Array.isArray(rooms) ? rooms.slice(0, 4) : []),
    [rooms]
  );

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => onNavigateTab?.(card.id)}
              className="group rounded-2xl border border-base-300 bg-base-100 p-5 text-left transition hover:border-primary hover:shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
                  <Icon className="h-5 w-5" />
                </span>
                <ArrowUpRight className="h-4 w-4 text-base-content/40 transition group-hover:text-primary" />
              </div>
              <p className="mt-4 text-2xl font-bold tracking-tight">{card.value}</p>
              <p className="text-sm font-semibold text-base-content/85">{card.label}</p>
              <p className="mt-0.5 text-xs text-base-content/60">{card.hint}</p>
            </button>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-base-300 bg-base-100 p-4">
        <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-base-content/60">
          Quick Actions:
        </span>
        <button
          type="button"
          onClick={() => onNavigateTab?.("rooms")}
          className="btn btn-primary btn-sm rounded-xl gap-1.5"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Room
        </button>
        <button
          type="button"
          onClick={() => onNavigateTab?.("properties")}
          className="btn btn-outline btn-sm rounded-xl gap-1.5"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Property
        </button>
        <button
          type="button"
          onClick={() => onNavigateTab?.("categories")}
          className="btn btn-outline btn-sm rounded-xl gap-1.5"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Category
        </button>
        {showRoleManager && (
          <button
            type="button"
            onClick={() => onNavigateTab?.("users")}
            className="btn btn-outline btn-sm rounded-xl gap-1.5"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Roles & Staff
          </button>
        )}
      </div>

      {/* Recent Bookings & Recent Rooms */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-base-300 bg-base-100 p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-bold">Recent Bookings</h2>
            <button
              type="button"
              onClick={() => onNavigateTab?.("bookings")}
              className="text-xs font-semibold text-primary hover:underline"
            >
              Manage all
            </button>
          </div>

          {recentBookings.length === 0 ? (
            <p className="rounded-xl border border-dashed border-base-300 p-6 text-center text-xs text-base-content/60">
              No bookings available yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="table table-sm w-full">
                <thead>
                  <tr className="text-[11px] uppercase text-base-content/60">
                    <th>Guest / Ref</th>
                    <th>Room</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentBookings.map((b, idx) => {
                    const id = getEntityId(b) || idx;
                    const guest =
                      b?.guestName || b?.user?.fullName || b?.user?.email || `Booking #${id}`;
                    const roomLabel =
                      b?.room?.roomNumber ? `Room #${b.room.roomNumber}` : b?.roomTitle || "—";
                    return (
                      <tr key={id}>
                        <td className="font-medium">{guest}</td>
                        <td className="text-xs text-base-content/70">{roomLabel}</td>
                        <td>
                          <span className={`badge badge-xs ${statusBadge(b?.status)}`}>
                            {String(b?.status || "PENDING").toUpperCase()}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-base-300 bg-base-100 p-5 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-bold">Latest Rooms</h2>
            <button
              type="button"
              onClick={() => onNavigateTab?.("rooms")}
              className="text-xs font-semibold text-primary hover:underline"
            >
              View all
            </button>
          </div>

          {recentRooms.length === 0 ? (
            <p className="rounded-xl border border-dashed border-base-300 p-6 text-center text-xs text-base-content/60">
              No rooms added yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {recentRooms.map((room, idx) => {
                const id = getEntityId(room) || idx;
                const price =
                  room?.price ?? room?.basePrice ?? room?.pricePerNight ?? room?.category?.basePrice ?? 0;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      onSelectRoom?.(room);
                      onNavigateTab?.("rooms");
                    }}
                    className="flex w-full items-center justify-between rounded-xl border border-base-300/80 bg-base-200/40 px-3.5 py-2.5 text-left transition hover:border-primary"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">
                        {room?.title || (room?.roomNumber ? `Room #${room.roomNumber}` : `Room ${id}`)}
                      </p>
                      <p className="truncate text-xs text-base-content/60">
                        {room?.property?.name || room?.category?.name || "Explorify Stay"}
                      </p>
                    </div>
                    <span className="ml-3 shrink-0 text-sm font-bold text-primary">
                      ${price}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
