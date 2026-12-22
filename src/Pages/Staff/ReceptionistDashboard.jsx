import React, { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarCheck, CheckCircle2, XCircle, DoorOpen, RefreshCw } from "lucide-react";
import { bookingApi } from "../../api/bookingApi";

const API_BASE =
  import.meta?.env?.VITE_API_URL ||
  "https://hotel-backend-lemon-nine.vercel.app/api/v1";

const getId = (item) => item?.id ?? item?._id ?? "";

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

const extractList = (res, keys = []) => {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data)) return res.data;
  for (const k of keys) {
    if (Array.isArray(res?.data?.[k])) return res.data[k];
    if (Array.isArray(res?.[k])) return res[k];
  }
  return [];
};

export default function ReceptionistDashboard() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState("ALL"); // ALL | PENDING | CONFIRMED
  const [busyId, setBusyId] = useState(null);
  const [toast, setToast] = useState(null);

  const notify = (type, message) => {
    setToast({ type, message });
    window.clearTimeout(notify._t);
    notify._t = window.setTimeout(() => setToast(null), 3500);
  };

  const queryConfig = {
    staleTime: 1000 * 60 * 3,
    gcTime: 1000 * 60 * 15,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  };

  const bookingsQuery = useQuery({
    queryKey: ["staff-bookings"],
    queryFn: async () => {
      const json = await bookingApi.listBookings("limit=100");
      return extractList(json, ["bookings", "items"]);
    },
    ...queryConfig,
  });

  const roomsQuery = useQuery({
    queryKey: ["staff-rooms"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/rooms?limit=100`, { headers: getHeaders() });
      const json = await res.json().catch(() => ({}));
      return extractList(json, ["rooms", "items"]);
    },
    ...queryConfig,
  });

  const bookings = bookingsQuery.data ?? [];
  const rooms = roomsQuery.data ?? [];

  const stats = useMemo(() => {
    const pending = bookings.filter((b) => String(b?.status).toUpperCase() === "PENDING").length;
    const confirmed = bookings.filter((b) =>
      ["CONFIRMED", "APPROVED"].includes(String(b?.status).toUpperCase())
    ).length;
    const availableRooms = rooms.filter(
      (r) => String(r?.status || "AVAILABLE").toUpperCase() === "AVAILABLE"
    ).length;
    return { pending, confirmed, availableRooms, totalRooms: rooms.length };
  }, [bookings, rooms]);

  const filteredBookings = useMemo(() => {
    if (filter === "ALL") return bookings;
    return bookings.filter((b) => String(b?.status || "").toUpperCase() === filter);
  }, [bookings, filter]);

  const handleStatusChange = async (booking, nextStatus) => {
    const id = getId(booking);
    if (!id || busyId === id) return;
    setBusyId(id);
    try {
      await bookingApi.updateBookingStatus(id, { status: nextStatus });
      await queryClient.invalidateQueries({ queryKey: ["staff-bookings"] });
      await queryClient.invalidateQueries({ queryKey: ["bookings"] });
      notify("success", `Booking marked as ${nextStatus}`);
    } catch (err) {
      notify("error", err?.message || "Failed to update booking status");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-primary">
            Front Desk Operations
          </p>
          <h1 className="text-2xl font-bold tracking-tight">Receptionist Workspace</h1>
        </div>
        <button
          type="button"
          onClick={() => {
            bookingsQuery.refetch();
            roomsQuery.refetch();
          }}
          className="btn btn-outline btn-sm gap-1.5"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${bookingsQuery.isFetching ? "animate-spin" : ""}`} />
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-base-300 bg-base-100 p-5">
          <div className="flex items-center justify-between text-xs text-base-content/65">
            <span>Pending Check-ins</span>
            <CalendarCheck className="h-4 w-4 text-warning" />
          </div>
          <p className="mt-2 text-2xl font-bold">{stats.pending}</p>
        </div>
        <div className="rounded-2xl border border-base-300 bg-base-100 p-5">
          <div className="flex items-center justify-between text-xs text-base-content/65">
            <span>Confirmed Stays</span>
            <CheckCircle2 className="h-4 w-4 text-success" />
          </div>
          <p className="mt-2 text-2xl font-bold">{stats.confirmed}</p>
        </div>
        <div className="rounded-2xl border border-base-300 bg-base-100 p-5">
          <div className="flex items-center justify-between text-xs text-base-content/65">
            <span>Available Rooms</span>
            <DoorOpen className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 text-2xl font-bold">
            {stats.availableRooms} / {stats.totalRooms}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-base-300 bg-base-100 p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold">Reservations Queue</h2>
          <div className="flex gap-2">
            {["ALL", "PENDING", "CONFIRMED"].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`btn btn-xs rounded-lg ${
                  filter === tab ? "btn-primary" : "btn-ghost border border-base-300"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {bookingsQuery.isLoading ? (
          <div className="py-10 text-center text-sm text-base-content/60">Loading bookings...</div>
        ) : filteredBookings.length === 0 ? (
          <div className="rounded-xl border border-dashed border-base-300 p-8 text-center text-sm text-base-content/60">
            No bookings in this filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table table-sm w-full">
              <thead>
                <tr>
                  <th>Guest</th>
                  <th>Room</th>
                  <th>Dates</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredBookings.map((b, idx) => {
                  const id = getId(b) || idx;
                  const status = String(b?.status || "PENDING").toUpperCase();
                  return (
                    <tr key={id}>
                      <td className="font-medium">
                        {b?.guestName || b?.user?.fullName || b?.user?.email || `Booking #${id}`}
                      </td>
                      <td>{b?.room?.roomNumber ? `Room #${b.room.roomNumber}` : b?.roomTitle || "—"}</td>
                      <td className="text-xs text-base-content/70">
                        {b?.checkIn ? String(b.checkIn).slice(0, 10) : "—"} →{" "}
                        {b?.checkOut ? String(b.checkOut).slice(0, 10) : "—"}
                      </td>
                      <td>
                        <span
                          className={`badge badge-xs ${
                            status === "CONFIRMED" || status === "APPROVED"
                              ? "badge-success"
                              : status === "REJECTED"
                                ? "badge-error"
                                : "badge-warning"
                          }`}
                        >
                          {status}
                        </span>
                      </td>
                      <td className="text-right">
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            disabled={busyId === id || status === "CONFIRMED"}
                            onClick={() => handleStatusChange(b, "CONFIRMED")}
                            className="btn btn-success btn-xs gap-1"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Check-in
                          </button>
                          <button
                            type="button"
                            disabled={busyId === id || status === "REJECTED"}
                            onClick={() => handleStatusChange(b, "REJECTED")}
                            className="btn btn-error btn-outline btn-xs gap-1"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Cancel
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
