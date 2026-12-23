import { useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { bookingApi } from "../api/bookingApi";

const API_BASE =
 import.meta.env.VITE_API_BASE_URL;

const DASHBOARD_STALE_TIME = 1000 * 60 * 5;
const DASHBOARD_GC_TIME = 1000 * 60 * 15;

const BOOKINGS_SYNC_EVENT = "explorify:bookings-updated";
const BOOKINGS_SYNC_STORAGE_KEY = "explorify_bookings_sync_ts";

const broadcastBookingsUpdate = () => {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(BOOKINGS_SYNC_EVENT));
  try {
    localStorage.setItem(BOOKINGS_SYNC_STORAGE_KEY, String(Date.now()));
  } catch {
    // Ignore storage errors
  }
};

export const getEntityId = (item) => item?.id ?? item?._id ?? "";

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

export function useDashboardData({ activeNav, bookingsCountProp = 0, showToast }) {
  const queryClient = useQueryClient();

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
    ...sharedQueryOptions,
  });

  const roomsQuery = useQuery({
    queryKey: ["admin-rooms"],
    queryFn: () => fetchJsonList(`${API_BASE}/rooms?limit=100`, ["rooms", "items"]),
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
  const bookingsCount = bookingsQuery.data?.total ?? bookingsCountProp ?? 0;

  const isSyncing =
    propertiesQuery.isFetching ||
    categoriesQuery.isFetching ||
    roomsQuery.isFetching ||
    bookingsQuery.isFetching;

  const isInitialLoading =
    propertiesQuery.isLoading ||
    categoriesQuery.isLoading ||
    roomsQuery.isLoading;

  const refreshAll = useCallback(async () => {
    await Promise.allSettled([
      propertiesQuery.refetch(),
      categoriesQuery.refetch(),
      roomsQuery.refetch(),
      bookingsQuery.refetch(),
    ]);
  }, [propertiesQuery, categoriesQuery, roomsQuery, bookingsQuery]);

  const approveBooking = async (booking) => {
    const id = getEntityId(booking);
    if (!id) return;
    try {
      await bookingApi.updateBookingStatus(id, { status: "CONFIRMED" });
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["bookings"],
          refetchType: "all",
        }),
        bookingsQuery.refetch(),
      ]);
      broadcastBookingsUpdate();
      showToast?.("success", "Booking request approved");
    } catch (err) {
      showToast?.("error", err?.message || "Could not approve booking");
      throw err;
    }
  };

  const rejectBooking = async (booking, reason) => {
    const id = getEntityId(booking);
    if (!id) return;
    try {
      await bookingApi.updateBookingStatus(id, {
        status: "REJECTED",
        ...(reason ? { reason } : {}),
      });
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["bookings"],
          refetchType: "all",
        }),
        bookingsQuery.refetch(),
      ]);
      broadcastBookingsUpdate();
      showToast?.("success", "Booking request rejected");
    } catch (err) {
      showToast?.("error", err?.message || "Could not reject booking");
      throw err;
    }
  };

  const createProperty = async (payload) => {
    try {
      const res = await fetch(`${API_BASE}/properties`, {
        method: "POST",
        headers: getAuthHeaders(false),
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json?.success === false) {
        throw new Error(formatValidationError(json, "Failed to create property"));
      }
      const created = json?.data ?? payload;
      queryClient.setQueryData(["admin-properties"], (prev = []) => [
        created,
        ...(Array.isArray(prev) ? prev : []),
      ]);
      await queryClient.invalidateQueries({ queryKey: ["admin-properties"] });
      showToast?.("success", `Property "${payload.name}" created`);
      return true;
    } catch (err) {
      showToast?.("error", err?.message || "Could not create property");
      return false;
    }
  };

  const createCategory = async (payload) => {
    try {
      const res = await fetch(`${API_BASE}/room-categories`, {
        method: "POST",
        headers: getAuthHeaders(false),
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json?.success === false) {
        throw new Error(formatValidationError(json, "Failed to create category"));
      }
      const created = json?.data ?? payload;
      queryClient.setQueryData(["admin-categories"], (prev = []) => [
        created,
        ...(Array.isArray(prev) ? prev : []),
      ]);
      await queryClient.invalidateQueries({ queryKey: ["admin-categories"] });
      showToast?.("success", `Category "${payload.name}" created`);
      return true;
    } catch (err) {
      showToast?.("error", err?.message || "Could not create category");
      return false;
    }
  };

  const createRoom = async ({ payload, files }) => {
    try {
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
      const created = json?.data ?? payload;
      queryClient.setQueryData(["admin-rooms"], (prev = []) => [
        created,
        ...(Array.isArray(prev) ? prev : []),
      ]);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin-rooms"] }),
        queryClient.invalidateQueries({ queryKey: ["rooms"] }),
      ]);
      showToast?.("success", `Room #${payload.roomNumber} created`);
    } catch (err) {
      showToast?.("error", err?.message || "Could not create room");
      throw err;
    }
  };

  const deleteRoom = async (roomId, onAfterDelete) => {
    if (!roomId) return;
    try {
      const res = await fetch(`${API_BASE}/rooms/${roomId}`, {
        method: "DELETE",
        headers: getAuthHeaders(false),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(formatValidationError(json, "Failed to delete room"));
      }
      queryClient.setQueryData(["admin-rooms"], (prev = []) =>
        Array.isArray(prev) ? prev.filter((r) => getEntityId(r) !== roomId) : []
      );
      onAfterDelete?.(roomId);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin-rooms"] }),
        queryClient.invalidateQueries({ queryKey: ["rooms"] }),
      ]);
      showToast?.("success", "Room deleted");
    } catch (err) {
      showToast?.("error", err?.message || "Could not delete room");
    }
  };

  return {
    properties,
    categories,
    rooms,
    bookings,
    bookingsCount,
    bookingsQuery,
    isSyncing,
    isInitialLoading,
    refreshAll,
    approveBooking,
    rejectBooking,
    createProperty,
    createCategory,
    createRoom,
    deleteRoom,
  };
}
