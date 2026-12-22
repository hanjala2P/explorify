import { STORAGE_KEYS as HOTEL_STORAGE_KEYS } from "../../../utils/hotelSync";

export const API_BASE =
  import.meta?.env?.VITE_API_URL ||
  "https://hotel-backend-lemon-nine.vercel.app/api/v1";

export const STAY_OVERRIDES_KEY =
  HOTEL_STORAGE_KEYS?.STAY_OVERRIDES || "explorify_reception_stay_overrides_v1";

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

export const readStayOverrides = () => {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(STAY_OVERRIDES_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
};

export const readHotelRoomOverrides = () => {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(HOTEL_STORAGE_KEYS.ROOM_OVERRIDES);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
};

export const getRoomStatus = (room) =>
  String(room?.status || room?.roomStatus || "AVAILABLE").toUpperCase();

export const isRoomBlockedForWalkIn = (room) =>
  ["CLEANING", "MAINTENANCE", "OCCUPIED", "OUT_OF_SERVICE"].includes(
    getRoomStatus(room)
  );

export const syncCashToBackend = async ({
  bookingId,
  amount,
  roomNumber,
  guestName,
  note,
  type = "HAND_CASH",
}) => {
  if (!bookingId || Number(amount) === 0) return { synced: false };
  const endpoints = [
    `${API_BASE}/bookings/${bookingId}/collect-cash`,
    `${API_BASE}/payments/hand-cash`,
  ];

  for (const url of endpoints) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          bookingId,
          amount,
          roomNumber,
          guestName,
          method: type,
          note,
        }),
      });
      if (res.ok) return { synced: true };
      if (res.status !== 404 && res.status !== 405) break;
    } catch {
      // Fallback to local ledger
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
      // Fallback to local storage sync
    }
  }
  return { synced: false };
};

export const syncRoomStatusToBackend = async (roomId, status) => {
  if (!roomId) return { synced: false };
  try {
    const res = await fetch(`${API_BASE}/rooms/${roomId}`, {
      method: "PATCH",
      headers: getAuthHeaders(),
      body: JSON.stringify({ status }),
    });
    return { synced: res.ok };
  } catch {
    return { synced: false };
  }
};

export const taskMatchesCurrentUser = (task, user) => {
  if (!task?.assigneeId && !task?.assigneeEmail) return true;
  const userId = String(user?.id ?? user?._id ?? "").trim();
  const userEmail = String(user?.email ?? "").trim().toLowerCase();
  if (userId && task.assigneeId && String(task.assigneeId) === userId) return true;
  if (
    userEmail &&
    task.assigneeEmail &&
    String(task.assigneeEmail).toLowerCase() === userEmail
  ) {
    return true;
  }
  return false;
};

export const formatDateTime = (iso) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString();
};

export const formatShortDate = (iso) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString();
};

export const isSameLocalDay = (iso) => {
  if (!iso) return false;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return false;
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
};

export const broadcastFrontDeskSync = () => {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event("frontdesk:updated"));
  window.dispatchEvent(new Event("staff:tasks-updated"));
};
