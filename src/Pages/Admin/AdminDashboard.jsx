import React, { useCallback, useEffect, useState } from "react";

import AdminShell from "../../Components/Admin/AdminShell";
import AddRoomForm from "../../Components/Admin/AddRoomForm";
import { RoomCard, RoomDetailsDrawer } from "../../Components/Admin/RoomCard";
import { CategoryGrid, PropertyGrid } from "../../Components/Admin/PropertyCategoryCards";

const API_BASE =
  import.meta?.env?.VITE_API_URL || "https://hotel-backend-lemon-nine.vercel.app/api/v1";

const getEntityId = (item) => item?.id ?? item?._id ?? "";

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

export default function AdminDashboard({
  properties: propProperties,
  categories: propCategories,
  rooms: propRooms,
  bookingsCount: propBookingsCount,
  onCreateRoom,
  onDeleteRoom,
}) {
  const [activeNav, setActiveNav] = useState("rooms");
  const [selectedRoom, setSelectedRoom] = useState(null);

  const [properties, setProperties] = useState(
    Array.isArray(propProperties) ? propProperties : []
  );
  const [categories, setCategories] = useState(
    Array.isArray(propCategories) ? propCategories : []
  );
  const [rooms, setRooms] = useState(Array.isArray(propRooms) ? propRooms : []);
  const [bookingsCount, setBookingsCount] = useState(
    typeof propBookingsCount === "number" ? propBookingsCount : 0
  );

  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (type, message) => {
    setToast({ type, message });
    window.clearTimeout(showToast._timer);
    showToast._timer = window.setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    if (Array.isArray(propProperties)) setProperties(propProperties);
  }, [propProperties]);

  useEffect(() => {
    if (Array.isArray(propCategories)) setCategories(propCategories);
  }, [propCategories]);

  useEffect(() => {
    if (Array.isArray(propRooms)) setRooms(propRooms);
  }, [propRooms]);

  useEffect(() => {
    if (typeof propBookingsCount === "number") {
      setBookingsCount(propBookingsCount);
    }
  }, [propBookingsCount]);

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("accessToken");
      const headers = {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };

      const [propRes, catRes, roomRes] = await Promise.all([
        fetch(`${API_BASE}/properties?limit=100`, { headers }),
        fetch(`${API_BASE}/room-categories?limit=100`, { headers }),
        fetch(`${API_BASE}/rooms?limit=100`, { headers }),
      ]);

      const [propJson, catJson, roomJson] = await Promise.all([
        propRes.ok ? propRes.json() : null,
        catRes.ok ? catRes.json() : null,
        roomRes.ok ? roomRes.json() : null,
      ]);

      if (propJson) {
        setProperties(extractList(propJson, ["properties", "items"]));
      }
      if (catJson) {
        setCategories(
          extractList(catJson, ["categories", "roomCategories", "items"])
        );
      }
      if (roomJson) {
        setRooms(extractList(roomJson, ["rooms", "items"]));
      }
    } catch (err) {
      showToast("error", err?.message || "Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const hasExternalData =
      Array.isArray(propRooms) &&
      propRooms.length > 0 &&
      Array.isArray(propProperties) &&
      propProperties.length > 0 &&
      Array.isArray(propCategories) &&
      propCategories.length > 0;

    if (!hasExternalData) {
      fetchDashboardData();
    }
  }, [fetchDashboardData, propCategories, propProperties, propRooms]);

  const handleCreateRoom = async ({ payload, files }) => {
    try {
      let created = null;

      if (onCreateRoom) {
        created = await onCreateRoom({ payload, files });
      } else {
        const token = localStorage.getItem("accessToken");
        const hasFiles = Array.isArray(files) && files.some(Boolean);
        const res = await fetch(`${API_BASE}/rooms`, {
          method: "POST",
          headers: {
            ...(hasFiles ? {} : { "Content-Type": "application/json" }),
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: hasFiles ? buildRoomFormData(payload, files) : JSON.stringify(payload),
        });
        const json = await res.json();
        if (!res.ok || json?.success === false) {
          throw new Error(json?.message || "Failed to create room");
        }
        created = json?.data ?? payload;
      }

      if (created) {
        setRooms((prev) => [created, ...prev]);
      }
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
        const token = localStorage.getItem("accessToken");
        const res = await fetch(`${API_BASE}/rooms/${roomId}`, {
          method: "DELETE",
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!res.ok) {
          const json = await res.json().catch(() => ({}));
          throw new Error(json?.message || "Failed to delete room");
        }
      }

      setRooms((prev) => prev.filter((r) => getEntityId(r) !== roomId));
      setSelectedRoom((prev) => (getEntityId(prev) === roomId ? null : prev));
      showToast("success", "Room deleted");
    } catch (err) {
      showToast("error", err?.message || "Could not delete room");
    }
  };

  const safeProperties = Array.isArray(properties) ? properties : [];
  const safeCategories = Array.isArray(categories) ? categories : [];
  const safeRooms = Array.isArray(rooms) ? rooms : [];
  const selectedRoomId = getEntityId(selectedRoom);

  return (
    <AdminShell
      activeNav={activeNav}
      onSelectNav={setActiveNav}
      counts={{
        rooms: safeRooms.length,
        properties: safeProperties.length,
        categories: safeCategories.length,
        bookings: bookingsCount ?? 0,
      }}
      rightHeaderAction={
        <button
          type="button"
          onClick={fetchDashboardData}
          className="rounded-xl border border-base-300 bg-base-100 hover:border-primary px-3 py-2 text-xs font-medium text-base-content transition"
        >
          {loading ? "Syncing..." : "Refresh"}
        </button>
      }
    >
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

      {activeNav === "rooms" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 xl:col-span-3 lg:sticky lg:top-24">
            <AddRoomForm
              properties={safeProperties}
              categories={safeCategories}
              onSubmit={handleCreateRoom}
            />
          </div>

          <div className="lg:col-span-8 xl:col-span-9 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-base-content/85">
                Click any room card to inspect details
              </h2>
              <span className="text-xs text-base-content/60">
                {safeRooms.length} total
              </span>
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
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {safeRooms.map((room, idx) => {
                  const roomId = getEntityId(room) || idx;
                  return (
                    <RoomCard
                      key={roomId}
                      room={room}
                      selected={selectedRoomId !== "" && selectedRoomId === getEntityId(room)}
                      onSelect={setSelectedRoom}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {activeNav === "properties" && <PropertyGrid properties={safeProperties} />}

      {activeNav === "categories" && <CategoryGrid categories={safeCategories} />}

      {activeNav === "bookings" && (
        <div className="rounded-2xl bg-base-100 text-base-content border border-base-300 p-6 text-sm text-base-content/75 shadow-sm transition-colors">
          Bookings list component slot ({bookingsCount ?? 0} bookings).
        </div>
      )}

      <RoomDetailsDrawer
        room={selectedRoom}
        onClose={() => setSelectedRoom(null)}
        onDelete={handleDeleteRoom}
      />
    </AdminShell>
  );
}
