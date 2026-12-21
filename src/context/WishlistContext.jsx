import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

const WishlistContext = createContext(null);
const STORAGE_KEY = "explorify_wishlist";
const API_BASE = import.meta?.env?.VITE_API_URL || "https://hotel-backend-lemon-nine.vercel.app/api/v1";

function readLocal() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function WishlistProvider({ children }) {
  const [items, setItems] = useState(readLocal);
  const [loading, setLoading] = useState(false);

  const persistLocal = useCallback((next) => {
    setItems(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  }, []);

  const fetchWishlist = useCallback(async () => {
    const token = localStorage.getItem("accessToken");
    if (!token) return;

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/wishlist`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const json = await res.json();
      const list = Array.isArray(json?.data) ? json.data : Array.isArray(json) ? json : [];
      persistLocal(list);
    } finally {
      setLoading(false);
    }
  }, [persistLocal]);

  useEffect(() => {
    fetchWishlist();
  }, [fetchWishlist]);

  const isWishlisted = useCallback(
    (id) => items.some((item) => (item.roomId || item.id) === id),
    [items]
  );

  const toggleWishlist = useCallback(
    async (room) => {
      const id = room?.roomId || room?.id;
      if (!id) return;

      const exists = isWishlisted(id);
      const next = exists
        ? items.filter((item) => (item.roomId || item.id) !== id)
        : [{ id, roomId: id, room, savedAt: new Date().toISOString() }, ...items];

      persistLocal(next);

      const token = localStorage.getItem("accessToken");
      if (!token) return;

      try {
        await fetch(`${API_BASE}/wishlist/${exists ? id : ""}`, {
          method: exists ? "DELETE" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: exists ? undefined : JSON.stringify({ roomId: id }),
        });
      } catch {
        // keep optimistic local state; user can refresh
      }
    },
    [items, isWishlisted, persistLocal]
  );

  const clearWishlist = useCallback(() => {
    persistLocal([]);
  }, [persistLocal]);

  const value = useMemo(
    () => ({
      items,
      count: items.length,
      loading,
      isWishlisted,
      toggleWishlist,
      clearWishlist,
      refreshWishlist: fetchWishlist,
    }),
    [items, loading, isWishlisted, toggleWishlist, clearWishlist, fetchWishlist]
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error("useWishlist must be used inside WishlistProvider");
  return ctx;
}
