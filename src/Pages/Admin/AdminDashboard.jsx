import React, { useCallback, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import AdminShell from "../../Components/Admin/AdminShell";
import { RoomDetailsDrawer } from "../../Components/Admin/RoomCard";
import RoleManager from "../../Components/Admin/RoleManager";
import OverviewTab from "../../Components/Admin/OverviewTab";
import RoomsTab from "../../Components/Admin/RoomsTab";
import PropertiesTab from "../../Components/Admin/PropertiesTab";
import CategoriesTab from "../../Components/Admin/CategoriesTab";
import BookingsTab from "../../Components/Admin/BookingsTab";
import { bookingApi } from "../../api/bookingApi";

const API_BASE =
  import.meta?.env?.VITE_API_URL ||
  "https://hotel-backend-lemon-nine.vercel.app/api/v1";

const DASHBOARD_STALE_TIME = 1000 * 60 * 5; // 5 minutes cache
const DASHBOARD_GC_TIME = 1000 * 60 * 15; // 15 minutes in memory

const getEntityId = (item) => item?.id ?? item?._id ?? "";

const getAuthHeaders = (isMultipart = false) => {
  const token =
    localStorage.getItem("accessToken") ||
    localStorage.getItem("token") ||
    sessionStorage.getItem("accessToken");
  return {
    ...(isMultipart ? {} : { "Content-Type": "application/json" }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

function extractList(responseJson, keys = []) {
  if (Array.isArray(responseJson)) return responseJson;
  const data = responseJson?.data;
  if (Array.isArray(data)) return data;
  for (const key of keys) {
    if (Array.isArray(data?.[key])) return data[key];
    if (Array.isArray(responseJson?.[key])) return responseJson[key];
  }
  return [];
}

function formatValidationError(json, fallback = "Request validation failed") {
  const details =
    json?.errors || json?.issues || json?.data?.errors || json?.data?.issues;
  if (Array.isArray(details) && details.length > 0) {
    return details
      .map((item) => {
        const rawPath = item?.path ?? item?.field ?? item?.param;
        const field = Array.isArray(rawPath) ? rawPath.join(".") : rawPath;
        const msg = item?.message || item?.msg || JSON.stringify(item);
        return field ? `${field}: ${msg}` : msg;
      })
      .join(" | ");
  }
  return json?.message || fallback;
}

function buildRoomFormData(payload, files) {
  const formData = new FormData();
  Object.entries(payload || {}).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    if (Array.isArray(value)) {
      value.forEach((item) => formData.append(key, String(item)));
    } else {
      formData.append(key, String(value));
    }
  });
  if (Array.isArray(files) && files.length > 0) {
    files.forEach((file) => {
      if (file) formData.append("images", file);
    });
  }
  return formData;
}

async function fetchJsonList(url, keys) {
  const res = await fetch(url, { headers: getAuthHeaders(false) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json?.success === false) {
    throw new Error(formatValidationError(json, `Failed to load ${url}`));
  }
  return extractList(json, keys);
}

export default function AdminDashboard({
  properties: propProperties,
  categories: propCategories,
  rooms: propRooms,
  bookingsCount: propBookingsCount,
  currentUserId,
  onCreateRoom,
  onDeleteRoom,
  onCreateProperty,
  onCreateCategory,
}) {
  const queryClient = useQueryClient();

  const [activeNav, setActiveNav] = useState("overview");
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((type, message) => {
    setToast({ type, message });
    window.clearTimeout(showToast._timer);
    showToast._timer = window.setTimeout(() => setToast(null), 4500);
  }, []);

  const sharedQueryOptions = {
    staleTime: DASHBOARD_STALE_TIME,
    gcTime: DASHBOARD_GC_TIME,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchInterval: false,
  };

  const propertiesQuery = useQuery({
    queryKey: ["admin-properties"],
    queryFn: () =>
      fetchJsonList(`${API_BASE}/properties?limit=100`, ["properties", "items"]),
    initialData: Array.isArray(propProperties) ? propProperties : undefined,
    ...sharedQueryOptions,
  });

  const categoriesQuery = useQuery({
    queryKey: ["admin-categories"],
    queryFn: () =>
      fetchJsonList(`${API_BASE}/room-categories?limit=100`, [
        "categories",
        "roomCategories",
        "items",
      ]),
    initialData: Array.isArray(propCategories) ? propCategories : undefined,
    ...sharedQueryOptions,
  });

  const roomsQuery = useQuery({
    queryKey: ["admin-rooms"],
    queryFn: () => fetchJsonList(`${API_BASE}/rooms?limit=100`, ["rooms", "items"]),
    initialData: Array.isArray(propRooms) ? propRooms : undefined,
    ...sharedQueryOptions,
  });

  const bookingsQuery = useQuery({
    queryKey: ["bookings", "admin-list"],
    queryFn: async () => {
      const json = await bookingApi.listBookings("limit=100");
      const list = extractList(json, ["bookings", "items"]);
      const totalFromMeta =
        json?.meta?.total ?? json?.data?.total ?? json?.total ?? list.length;
      return { list, total: Number(totalFromMeta) || list.length };
    },
    enabled: activeNav === "overview" || activeNav === "bookings",
    ...sharedQueryOptions,
  });

  const properties = propertiesQuery.data ?? [];
  const categories = categoriesQuery.data ?? [];
  const rooms = roomsQuery.data ?? [];
  const bookings = bookingsQuery.data?.list ?? [];
  const bookingsCount =
    bookingsQuery.data?.total ??
    (typeof propBookingsCount === "number" ? propBookingsCount : 0);

  const isSyncing =
    propertiesQuery.isFetching ||
    categoriesQuery.isFetching ||
    roomsQuery.isFetching ||
    bookingsQuery.isFetching;

  const isInitialLoading =
    propertiesQuery.isLoading ||
    categoriesQuery.isLoading ||
    roomsQuery.isLoading;

  const handleRefreshAll = useCallback(async () => {
    await Promise.allSettled([
      propertiesQuery.refetch(),
      categoriesQuery.refetch(),
      roomsQuery.refetch(),
      bookingsQuery.refetch(),
    ]);
  }, [propertiesQuery, categoriesQuery, roomsQuery, bookingsQuery]);

  const handleApproveBooking = async (booking) => {
    const id = getEntityId(booking);
    if (!id) return;
    try {
      await bookingApi.updateBookingStatus(id, { status: "CONFIRMED" });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["bookings"] }),
        bookingsQuery.refetch(),
      ]);
      showToast("success", "Booking request approved");
    } catch (err) {
      showToast("error", err?.message || "Could not approve booking");
      throw err;
    }
  };

  const handleRejectBooking = async (booking, reason) => {
    const id = getEntityId(booking);
    if (!id) return;
    try {
      await bookingApi.updateBookingStatus(id, {
        status: "REJECTED",
        ...(reason ? { reason } : {}),
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["bookings"] }),
        bookingsQuery.refetch(),
      ]);
      showToast("success", "Booking request rejected");
    } catch (err) {
      showToast("error", err?.message || "Could not reject booking");
      throw err;
    }
  };

  const handleCreateProperty = async (payload) => {
    try {
      let created = null;
      if (onCreateProperty) {
        created = await onCreateProperty(payload);
      } else {
        const res = await fetch(`${API_BASE}/properties`, {
          method: "POST",
          headers: getAuthHeaders(false),
          body: JSON.stringify(payload),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || json?.success === false) {
          throw new Error(formatValidationError(json, "Failed to create property"));
        }
        created = json?.data ?? payload;
      }

      if (created) {
        queryClient.setQueryData(["admin-properties"], (prev = []) => [
          created,
          ...(Array.isArray(prev) ? prev : []),
        ]);
      }
      await queryClient.invalidateQueries({ queryKey: ["admin-properties"] });
      showToast("success", `Property "${payload.name}" created`);
      return true;
    } catch (err) {
      showToast("error", err?.message || "Could not create property");
      return false;
    }
  };

  const handleCreateCategory = async (payload) => {
    try {
      let created = null;
      if (onCreateCategory) {
        created = await onCreateCategory(payload);
      } else {
        const res = await fetch(`${API_BASE}/room-categories`, {
          method: "POST",
          headers: getAuthHeaders(false),
          body: JSON.stringify(payload),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || json?.success === false) {
          console.warn(
            "POST /room-categories failed:",
            res.status,
            JSON.stringify(json)
          );
          throw new Error(formatValidationError(json, "Failed to create category"));
        }
        created = json?.data ?? payload;
      }

      if (created) {
        queryClient.setQueryData(["admin-categories"], (prev = []) => [
          created,
          ...(Array.isArray(prev) ? prev : []),
        ]);
      }
      await queryClient.invalidateQueries({ queryKey: ["admin-categories"] });
      showToast("success", `Category "${payload.name}" created`);
      return true;
    } catch (err) {
      showToast("error", err?.message || "Could not create category");
      return false;
    }
  };

  const handleCreateRoom = async ({ payload, files }) => {
    try {
      let created = null;
      if (onCreateRoom) {
        created = await onCreateRoom({ payload, files });
      } else {
        const hasFiles = Array.isArray(files) && files.some(Boolean);
        const res = await fetch(`${API_BASE}/rooms`, {
          method: "POST",
          headers: getAuthHeaders(hasFiles),
          body: hasFiles ? buildRoomFormData(payload, files) : JSON.stringify(payload),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || json?.success === false) {
          throw new Error(formatValidationError(json, "Failed to create room"));
        }
        created = json?.data ?? payload;
      }

      if (created) {
        queryClient.setQueryData(["admin-rooms"], (prev = []) => [
          created,
          ...(Array.isArray(prev) ? prev : []),
        ]);
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin-rooms"] }),
        queryClient.invalidateQueries({ queryKey: ["rooms"] }),
      ]);
      showToast("success", `Room #${payload.roomNumber} created`);
    } catch (err) {
      showToast("error", err?.message || "Could not create room");
      throw err;
    }
  };

  const handleDeleteRoom = async (roomId) => {
    if (!roomId) return;
    try {
      if (onDeleteRoom) {
        await onDeleteRoom(roomId);
      } else {
        const res = await fetch(`${API_BASE}/rooms/${roomId}`, {
          method: "DELETE",
          headers: getAuthHeaders(false),
        });
        if (!res.ok) {
          const json = await res.json().catch(() => ({}));
          throw new Error(formatValidationError(json, "Failed to delete room"));
        }
      }

      queryClient.setQueryData(["admin-rooms"], (prev = []) =>
        Array.isArray(prev) ? prev.filter((r) => getEntityId(r) !== roomId) : []
      );
      setSelectedRoom((prev) => (getEntityId(prev) === roomId ? null : prev));
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin-rooms"] }),
        queryClient.invalidateQueries({ queryKey: ["rooms"] }),
      ]);
      showToast("success", "Room deleted");
    } catch (err) {
      showToast("error", err?.message || "Could not delete room");
    }
  };

  const navTabs = [
    { id: "overview", label: "Overview" },
    { id: "rooms", label: `Rooms (${rooms.length})` },
    { id: "properties", label: `Properties (${properties.length})` },
    { id: "categories", label: `Categories (${categories.length})` },
    { id: "bookings", label: `Bookings (${bookings.length || bookingsCount || 0})` },
    { id: "users", label: "Roles & Staff" },
  ];

  return (
    <AdminShell
      activeNav={activeNav}
      onSelectNav={setActiveNav}
      counts={{
        rooms: rooms.length,
        properties: properties.length,
        categories: categories.length,
        bookings: bookings.length || bookingsCount || 0,
      }}
      rightHeaderAction={
        <button
          type="button"
          onClick={handleRefreshAll}
          className="rounded-xl border border-base-300 bg-base-100 hover:border-primary px-3 py-2 text-xs font-medium text-base-content transition"
        >
          {isSyncing ? "Syncing..." : "Refresh"}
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
          rooms={rooms}
          properties={properties}
          categories={categories}
          bookings={bookings}
          bookingsCount={bookingsCount}
          onNavigateTab={setActiveNav}
          onSelectRoom={setSelectedRoom}
        />
      )}

      {activeNav === "rooms" && (
        <RoomsTab
          rooms={rooms}
          properties={properties}
          categories={categories}
          loading={isInitialLoading}
          selectedRoomId={getEntityId(selectedRoom)}
          onSelectRoom={setSelectedRoom}
          onCreateRoom={handleCreateRoom}
        />
      )}

      {activeNav === "properties" && (
        <PropertiesTab
          properties={properties}
          onCreateProperty={handleCreateProperty}
        />
      )}

      {activeNav === "categories" && (
        <CategoriesTab
          categories={categories}
          onCreateCategory={handleCreateCategory}
        />
      )}

      {activeNav === "bookings" && (
        <BookingsTab
          bookings={bookings}
          isLoading={bookingsQuery.isLoading}
          onRefresh={bookingsQuery.refetch}
          onApprove={handleApproveBooking}
          onReject={handleRejectBooking}
        />
      )}

      {activeNav === "users" && <RoleManager currentUserId={currentUserId} />}

      <RoomDetailsDrawer
        room={selectedRoom}
        onClose={() => setSelectedRoom(null)}
        onDelete={handleDeleteRoom}
      />
    </AdminShell>
  );
}
