import React, { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Sparkles, Wrench, CheckCircle2, RefreshCw } from "lucide-react";

const API_BASE =
  import.meta?.env?.VITE_API_URL ||
  "https://hotel-backend-lemon-nine.vercel.app/api/v1";

const getId = (r) => r?.id ?? r?._id ?? "";

const getHeaders = () => {
  const token =
    localStorage.getItem("accessToken") ||
    localStorage.getItem("token") ||
    sessionStorage.getItem("accessToken");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const extractRooms = (res) => {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.data?.rooms)) return res.data.rooms;
  if (Array.isArray(res?.rooms)) return res.rooms;
  return [];
};

export default function HousekeepingDashboard() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [busyId, setBusyId] = useState(null);
  const [toast, setToast] = useState(null);

  const notify = (type, message) => {
    setToast({ type, message });
    window.clearTimeout(notify._t);
    notify._t = window.setTimeout(() => setToast(null), 3000);
  };

  const roomsQuery = useQuery({
    queryKey: ["housekeeping-rooms"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/rooms?limit=100`, { headers: getHeaders() });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.message || "Failed to load rooms");
      return extractRooms(json);
    },
    staleTime: 1000 * 60 * 3,
    gcTime: 1000 * 60 * 15,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });

  const rooms = roomsQuery.data ?? [];

  const filteredRooms = useMemo(() => {
    if (statusFilter === "ALL") return rooms;
    return rooms.filter(
      (r) => String(r?.status || "AVAILABLE").toUpperCase() === statusFilter
    );
  }, [rooms, statusFilter]);

  const updateRoomStatus = async (room, nextStatus) => {
    const id = getId(room);
    if (!id || busyId === id) return;
    setBusyId(id);
    try {
      const res = await fetch(`${API_BASE}/rooms/${id}`, {
        method: "PATCH",
        headers: getHeaders(),
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json?.success === false) {
        throw new Error(json?.message || "Could not update room status");
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["housekeeping-rooms"] }),
        queryClient.invalidateQueries({ queryKey: ["admin-rooms"] }),
      ]);
      notify("success", `Room #${room?.roomNumber || id} → ${nextStatus}`);
    } catch (err) {
      notify("error", err?.message || "Status update failed");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-primary">
            Room Readiness
          </p>
          <h1 className="text-2xl font-bold tracking-tight">Housekeeping Board</h1>
        </div>
        <button
          type="button"
          onClick={() => roomsQuery.refetch()}
          className="btn btn-outline btn-sm gap-1.5"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${roomsQuery.isFetching ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {toast && (
        <div
          className={`rounded-xl border px-4 py-2.5 text-sm font-medium ${
            toast.type === "error"
              ? "border-error/40 bg-error/15 text-error"
              : "border-success/40 bg-success/15 text-success"
          }`}
        >
          {toast.message}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {["ALL", "AVAILABLE", "CLEANING", "MAINTENANCE"].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`btn btn-xs sm:btn-sm rounded-xl ${
              statusFilter === st ? "btn-primary" : "btn-ghost border border-base-300 bg-base-100"
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {roomsQuery.isLoading ? (
        <div className="py-12 text-center text-sm text-base-content/60">Loading rooms...</div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredRooms.map((room, idx) => {
            const id = getId(room) || idx;
            const status = String(room?.status || "AVAILABLE").toUpperCase();
            return (
              <div
                key={id}
                className="flex flex-col justify-between rounded-2xl border border-base-300 bg-base-100 p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-bold">
                      {room?.roomNumber ? `Room #${room.roomNumber}` : room?.title || `Room ${id}`}
                    </h3>
                    <span
                      className={`badge badge-sm ${
                        status === "AVAILABLE"
                          ? "badge-success"
                          : status === "CLEANING"
                            ? "badge-warning"
                            : "badge-error"
                      }`}
                    >
                      {status}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-base-content/65">
                    {room?.property?.name || room?.category?.name || "Explorify Stay"}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap gap-2 border-t border-base-300/70 pt-3">
                  <button
                    type="button"
                    disabled={busyId === id || status === "CLEANING"}
                    onClick={() => updateRoomStatus(room, "CLEANING")}
                    className="btn btn-warning btn-outline btn-xs gap-1"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Cleaning
                  </button>
                  <button
                    type="button"
                    disabled={busyId === id || status === "AVAILABLE"}
                    onClick={() => updateRoomStatus(room, "AVAILABLE")}
                    className="btn btn-success btn-outline btn-xs gap-1"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Ready
                  </button>
                  <button
                    type="button"
                    disabled={busyId === id || status === "MAINTENANCE"}
                    onClick={() => updateRoomStatus(room, "MAINTENANCE")}
                    className="btn btn-error btn-outline btn-xs gap-1"
                  >
                    <Wrench className="h-3.5 w-3.5" />
                    Maintenance
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
