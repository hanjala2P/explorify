import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AdminShell from "../../Components/Admin/AdminShell";
import { RoomDetailsDrawer } from "../../Components/Admin/RoomCard";

import RoleManager from "../../Components/Admin/RoleManager";
import EarningsTab from "../../Components/Admin/EarningsTab";
import OverviewTab from "../../Components/Admin/OverviewTab";
import RoomsTab from "../../Components/Admin/RoomsTab";
import PropertiesTab from "../../Components/Admin/PropertiesTab";
import CategoriesTab from "../../Components/Admin/CategoriesTab";
import BookingsTab from "../../Components/Admin/BookingsTab";
import { useDashboardData, getEntityId } from "../../hooks/useDashboardData";
import { useFrontDeskLedger } from "../../hooks/useFrontDeskLedger";
import GuestDetailsDrawer from "../Staff/GuestDetailsDrawer";

const HK_ROOM_OVERRIDES_KEY = "explorify_housekeeping_room_overrides_v1";
const STAY_OVERRIDES_KEY = "explorify_reception_stay_overrides_v1";

const readJsonStorage = (key, fallback) => {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : fallback;
    return parsed && typeof parsed === "object" ? parsed : fallback;
  } catch {
    return fallback;
  }
};

export default function AdminDashboard({ currentUserId, bookingsCount: bookingsCountProp }) {
  const [activeNav, setActiveNav] = useState("overview");
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [selectedGuest, setSelectedGuest] = useState(null);
  const [toast, setToast] = useState(null);

  const [hkRoomOverrides, setHkRoomOverrides] = useState(() =>
    readJsonStorage(HK_ROOM_OVERRIDES_KEY, {})
  );
  const [stayOverrides, setStayOverrides] = useState(() =>
    readJsonStorage(STAY_OVERRIDES_KEY, {})
  );

  const toastTimerRef = useRef(null);

  const showToast = useCallback((type, message) => {
    setToast({ type, message });
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => setToast(null), 4500);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const data = useDashboardData({ activeNav, bookingsCountProp, showToast });
  const { cashLedger, walkIns } = useFrontDeskLedger();
  const refreshAllRef = useRef(data.refreshAll);

  useEffect(() => {
    refreshAllRef.current = data.refreshAll;
  }, [data.refreshAll]);

  // Keep Admin synced with Receptionist & Housekeeping updates
  useEffect(() => {
    const syncCrossRole = () => {
      setHkRoomOverrides(readJsonStorage(HK_ROOM_OVERRIDES_KEY, {}));
      setStayOverrides(readJsonStorage(STAY_OVERRIDES_KEY, {}));
      refreshAllRef.current?.();
    };

    window.addEventListener("frontdesk:updated", syncCrossRole);
    window.addEventListener("housekeeping:updated", syncCrossRole);
    window.addEventListener("staff:tasks-updated", syncCrossRole);
    window.addEventListener("storage", syncCrossRole);

    return () => {
      window.removeEventListener("frontdesk:updated", syncCrossRole);
      window.removeEventListener("housekeeping:updated", syncCrossRole);
      window.removeEventListener("staff:tasks-updated", syncCrossRole);
      window.removeEventListener("storage", syncCrossRole);
    };
  }, []);

  const mergedRooms = useMemo(() => {
    const raw = Array.isArray(data.rooms) ? data.rooms : [];
    const seen = new Set();
    const out = [];

    for (const r of raw) {
      const id = String(getEntityId(r) || "").trim();
      const num = String(r?.roomNumber || "").trim();
      const key = id || `room-${num}`;
      if (!key || seen.has(key)) continue;
      seen.add(key);

      const ov = id ? hkRoomOverrides[id] : null;
      out.push(
        ov?.status ? { ...r, status: ov.status, updatedAt: ov.updatedAt } : r
      );
    }
    return out;
  }, [data.rooms, hkRoomOverrides]);

  const mergedBookings = useMemo(() => {
    const raw = Array.isArray(data.bookings) ? data.bookings : [];
    const seen = new Set();
    const out = [];

    for (const b of raw) {
      const id = String(getEntityId(b) || "").trim();
      const guest = String(
        b?.guestName || b?.user?.fullName || b?.user?.email || ""
      ).trim();
      const room = String(b?.room?.roomNumber || b?.roomNumber || "").trim();
      const checkIn = String(b?.checkIn || b?.checkInDate || "").trim();
      const key = id || `${guest}|${room}|${checkIn}|${b?.status || ""}`;
      if (seen.has(key)) continue;
      seen.add(key);

      const ovStatus = id ? stayOverrides[id]?.status : "";
      out.push(ovStatus ? { ...b, status: ovStatus } : b);
    }
    return out;
  }, [data.bookings, stayOverrides]);

  useEffect(() => {
    if (!selectedGuest) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setSelectedGuest(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedGuest]);

  const bookingsTotal = mergedBookings.length || data.bookingsCount || 0;

  const navTabs = [
    { id: "overview", label: "Overview" },
    { id: "rooms", label: `Rooms (${mergedRooms.length})` },
    { id: "properties", label: `Properties (${data.properties.length})` },
    { id: "categories", label: `Categories (${data.categories.length})` },
    { id: "bookings", label: `Bookings (${bookingsTotal})` },
    { id: "earnings", label: "Earnings" },
    { id: "users", label: "Roles & Staff" },
  ];

  return (
    <AdminShell
      activeNav={activeNav}
      onSelectNav={setActiveNav}
      showRoleManager={true}
      showStaffTasks={true}
      isLoading={data.isInitialLoading}
      counts={{
        rooms: mergedRooms.length,
        properties: data.properties.length,
        categories: data.categories.length,
        bookings: bookingsTotal,
      }}
      rightHeaderAction={
        <button
          type="button"
          onClick={() => data.refreshAll?.()}
          className="rounded-xl border border-base-300 bg-base-100 hover:border-primary px-3 py-2 text-xs font-medium text-base-content transition"
        >
          {data.isSyncing ? "Syncing..." : "Refresh"}
        </button>
      }
    >
      <div className="mb-5 flex flex-wrap gap-2 border-b border-base-300 pb-3">
        {navTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveNav(tab.id)}
            className={`rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition ${
              activeNav === tab.id
                ? "border-primary bg-primary text-primary-content"
                : "border-base-300 bg-base-100 text-base-content/75 hover:bg-base-200"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {toast && (
        <div
          className={`mb-4 rounded-xl border px-4 py-2.5 text-xs sm:text-sm font-medium ${
            toast.type === "error"
              ? "bg-error/15 border-error/40 text-error"
              : "bg-success/15 border-success/40 text-success"
          }`}
        >
          {toast.message}
        </div>
      )}

      {activeNav === "overview" && (
        <OverviewTab
          rooms={mergedRooms}
          properties={data.properties}
          categories={data.categories}
          bookings={mergedBookings}
          bookingsCount={data.bookingsCount}
          showRoleManager={true}
          onNavigateTab={setActiveNav}
          onSelectRoom={setSelectedRoom}
        />
      )}

      {activeNav === "rooms" && (
        <RoomsTab
          rooms={mergedRooms}
          properties={data.properties}
          categories={data.categories}
          loading={data.isInitialLoading}
          selectedRoomId={getEntityId(selectedRoom)}
          onSelectRoom={setSelectedRoom}
          onCreateRoom={data.createRoom}
        />
      )}

      {activeNav === "properties" && (
        <PropertiesTab
          properties={data.properties}
          onCreateProperty={data.createProperty}
        />
      )}

      {activeNav === "categories" && (
        <CategoriesTab
          categories={data.categories}
          properties={data.properties}
          onCreateCategory={data.createCategory}
        />
      )}

      {activeNav === "bookings" && (
        <BookingsTab
          bookings={mergedBookings}
          isLoading={data.bookingsQuery.isLoading}
          onRefresh={data.bookingsQuery.refetch}
          onApprove={data.approveBooking}
          onReject={data.rejectBooking}
          onSelectGuest={setSelectedGuest}
        />
      )}

      {activeNav === "earnings" && (
        <EarningsTab
          bookings={mergedBookings}
          cashLedger={cashLedger}
          walkIns={walkIns}
        />
      )}

      {activeNav === "users" && <RoleManager currentUserId={currentUserId} />}

      <RoomDetailsDrawer
        room={selectedRoom}
        onClose={() => setSelectedRoom(null)}
        onDelete={(id) =>
          data.deleteRoom(id, (deletedId) => {
            setSelectedRoom((prev) => (getEntityId(prev) === deletedId ? null : prev));
          })
        }
      />

      <GuestDetailsDrawer
        guest={selectedGuest}
        bookings={mergedBookings}
        walkIns={walkIns}
        cashLedger={cashLedger}
        canConfirm={false}
        onClose={() => setSelectedGuest(null)}
      />
    </AdminShell>
  );
}
