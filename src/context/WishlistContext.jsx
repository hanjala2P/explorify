import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

const WishlistContext = createContext(null);
const STORAGE_KEY = "explorify_wishlist";
const API_BASE = String(import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");

function readLocal() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function getToken() {
  if (typeof window === "undefined") return "";
  try {
    return (
      localStorage.getItem("accessToken") ||
      localStorage.getItem("token") ||
      sessionStorage.getItem("accessToken") ||
      ""
    );
  } catch {
    return "";
  }
}

export function WishlistProvider({ children }) {
  const [items, setItems] = useState(readLocal);
  const [loading, setLoading] = useState(false);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  const persistLocal = useCallback((next) => {
    itemsRef.current = next;
    setItems(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  }, []);

  const fetchWishlist = useCallback(async () => {
    const token = getToken();
    if (!token || !API_BASE) return;

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/wishlist`, {
        headers: { Authorization: `Bearer ${token}` },
        credentials: "include",
      });
      if (!res.ok) return;
      const json = await res.json().catch(() => ({}));
      const list = Array.isArray(json?.data)
        ? json.data
        : Array.isArray(json)
          ? json
          : [];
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

      const currentItems = itemsRef.current;
      const exists = currentItems.some((item) => (item.roomId || item.id) === id);
      const next = exists
        ? currentItems.filter((item) => (item.roomId || item.id) !== id)
        : [
            { id, roomId: id, room, savedAt: new Date().toISOString() },
            ...currentItems,
          ];

      persistLocal(next);

      const token = getToken();
      if (!token || !API_BASE) return;

      try {
        await fetch(`${API_BASE}/wishlist/${exists ? id : ""}`, {
          method: exists ? "DELETE" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          credentials: "include",
          body: exists ? undefined : JSON.stringify({ roomId: id }),
        });
      } catch {
        // keep optimistic local state; user can refresh
      }
    },
    [persistLocal]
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
