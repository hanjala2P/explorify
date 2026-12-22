import React, { useCallback, useEffect, useRef, useState } from "react";
import AdminShell from "../../Components/Admin/AdminShell";
import { RoomDetailsDrawer } from "../../Components/Admin/RoomCard";

import OverviewTab from "../../Components/Admin/OverviewTab";
import RoomsTab from "../../Components/Admin/RoomsTab";
import PropertiesTab from "../../Components/Admin/PropertiesTab";
import CategoriesTab from "../../Components/Admin/CategoriesTab";
import BookingsTab from "../../Components/Admin/BookingsTab";
import StaffTasksTab from "../../Components/Admin/StaffTasksTab";
import { useDashboardData, getEntityId } from "../../hooks/useDashboardData";
import { useFrontDeskLedger } from "../../hooks/useFrontDeskLedger";
import GuestDetailsDrawer from "./GuestDetailsDrawer";

export default function ManagerDashboard() {
  const [activeNav, setActiveNav] = useState("overview");
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [selectedGuest, setSelectedGuest] = useState(null);
  const [toast, setToast] = useState(null);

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

  useEffect(() => {
    if (!selectedGuest) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setSelectedGuest(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedGuest]);

  const data = useDashboardData({ activeNav, showToast });
  const { cashLedger, walkIns } = useFrontDeskLedger();

  const bookingsCount = data.bookings.length || data.bookingsCount || 0;

  const navTabs = [
    { id: "overview", label: "Overview" },
    { id: "rooms", label: `Rooms (${data.rooms.length})` },
    { id: "properties", label: `Properties (${data.properties.length})` },
    { id: "categories", label: `Categories (${data.categories.length})` },
    { id: "bookings", label: `Bookings (${bookingsCount})` },
    { id: "tasks", label: "Staff Tasks" },
  ];

  return (
    <AdminShell
      activeNav={activeNav}
      onSelectNav={setActiveNav}
      showRoleManager={false}
      showStaffTasks={true}
      isLoading={data.isInitialLoading}
      counts={{
        rooms: data.rooms.length,
        properties: data.properties.length,
        categories: data.categories.length,
        bookings: bookingsCount,
      }}
      rightHeaderAction={
        <div className="flex items-center gap-2">
          <span className="badge badge-primary badge-sm">Manager Ops</span>
          <button
            type="button"
            onClick={() => data.refreshAll?.()}
            className="rounded-xl border border-base-300 bg-base-100 hover:border-primary px-3 py-2 text-xs font-medium text-base-content transition"
          >
            {data.isSyncing ? "Syncing..." : "Refresh"}
          </button>
        </div>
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
          rooms={data.rooms}
          properties={data.properties}
          categories={data.categories}
          bookings={data.bookings}
          bookingsCount={data.bookingsCount}
          showRoleManager={false}
          onNavigateTab={setActiveNav}
          onSelectRoom={setSelectedRoom}
        />
      )}

      {activeNav === "rooms" && (
        <RoomsTab
          rooms={data.rooms}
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
          bookings={data.bookings}
          isLoading={data.bookingsQuery.isLoading}
          onRefresh={data.bookingsQuery.refetch}
          onApprove={data.approveBooking}
          onReject={data.rejectBooking}
          onSelectGuest={setSelectedGuest}
        />
      )}

      {activeNav === "tasks" && <StaffTasksTab rooms={data.rooms} />}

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
        bookings={data.bookings}
        walkIns={walkIns}
        cashLedger={cashLedger}
        canConfirm={false}
        onClose={() => setSelectedGuest(null)}
      />
    </AdminShell>
  );
}
