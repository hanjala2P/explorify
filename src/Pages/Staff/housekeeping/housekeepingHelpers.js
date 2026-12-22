import { STORAGE_KEYS as HOTEL_STORAGE_KEYS } from "../../../utils/hotelSync";

export const API_BASE =
  import.meta?.env?.VITE_API_URL ||
  "https://hotel-backend-lemon-nine.vercel.app/api/v1";

export const ROOM_OVERRIDES_KEY =
  HOTEL_STORAGE_KEYS?.ROOM_OVERRIDES || "explorify_housekeeping_room_overrides_v1";
export const LOGS_KEY = "explorify_housekeeping_logs_v1";

export const getId = (item) => item?.id ?? item?._id ?? "";

export const getAuthHeaders = () => {
  const token =
    localStorage.getItem("accessToken") ||
    localStorage.getItem("token") ||
    sessionStorage.getItem("accessToken");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

export const getRoomStatus = (room) =>
  String(room?.status || room?.roomStatus || "AVAILABLE").toUpperCase();

export const readJsonStorage = (key, fallback) => {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : fallback;
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
};

export const syncRoomStatusToBackend = async (roomId, status) => {
  if (!roomId) return { synced: false };
  const endpoints = [
    { url: `${API_BASE}/rooms/${roomId}`, method: "PATCH" },
    { url: `${API_BASE}/rooms/${roomId}/status`, method: "PATCH" },
  ];
  for (const ep of endpoints) {
    try {
      const res = await fetch(ep.url, {
        method: ep.method,
        headers: getAuthHeaders(),
        body: JSON.stringify({ status }),
      });
      if (res.ok) return { synced: true };
      if (res.status !== 404 && res.status !== 405) break;
    } catch {
      // Fallback to local override + broadcast
    }
  }
  return { synced: false };
};

export const syncTaskStatusToBackend = async (taskId, status) => {
  if (!taskId) return { synced: false };
  const endpoints = [
    `${API_BASE}/staff-tasks/${taskId}`,
    `${API_BASE}/tasks/${taskId}`,
  ];
  for (const url of endpoints) {
    try {
      const res = await fetch(url, {
        method: "PATCH",
        headers: getAuthHeaders(),
        body: JSON.stringify({ status, updatedAt: new Date().toISOString() }),
      });
      if (res.ok) return { synced: true };
      if (res.status !== 404 && res.status !== 405) break;
    } catch {
      // Fallback to local storage
    }
  }
  return { synced: false };
};

export const formatDateTime = (iso) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString();
};

export const broadcastHousekeepingSync = () => {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event("housekeeping:updated"));
  window.dispatchEvent(new Event("frontdesk:updated"));
  window.dispatchEvent(new Event("staff:tasks-updated"));
};
