import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';

const STORAGE_PREFIX = 'explorify_wishlist_v1_';
const WISHLIST_SYNC_EVENT = 'explorify:wishlist-updated';
const API_BASE =
  import.meta?.env?.VITE_API_BASE_URL ||
  import.meta?.env?.VITE_API_URL ||
  'https://hotel-backend-lemon-nine.vercel.app/api/v1';

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

const getEntityId = (obj) => {
  const raw =
    obj?.roomId ??
    obj?.stayId ??
    obj?.room?._id ??
    obj?.room?.id ??
    obj?._id ??
    obj?.id;
  return raw != null ? String(raw) : null;
};

const getStorageKey = (email) => {
  const normalized = email?.trim().toLowerCase();
  return `${STORAGE_PREFIX}${normalized || 'guest'}`;
};

const readWishlist = (storageKey) => {
  try {
    const saved = localStorage.getItem(storageKey);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeWishlist = (storageKey, items) => {
  try {
    localStorage.setItem(storageKey, JSON.stringify(items));
    window.dispatchEvent(
      new CustomEvent(WISHLIST_SYNC_EVENT, {
        detail: { storageKey, items },
      })
    );
  } catch {
    // Ignore storage quota errors
  }
};

const getToken = () =>
  localStorage.getItem('accessToken') ||
  localStorage.getItem('token') ||
  sessionStorage.getItem('accessToken') ||
  '';

const extractWishlistItems = (json) => {
  const rawList = Array.isArray(json)
    ? json
    : Array.isArray(json?.data)
      ? json.data
      : Array.isArray(json?.data?.items)
        ? json.data.items
        : Array.isArray(json?.items)
          ? json.items
          : [];

  return rawList
    .map((entry) => {
      const stay = entry?.room || entry?.stay || entry;
      const id = getEntityId(entry) ?? getEntityId(stay);
      if (!id) return null;
      return {
        ...stay,
        id,
        _id: stay?._id ?? id,
        wishlistItemId: entry?.id,
      };
    })
    .filter(Boolean);
};

export const useWishlist = () => {
  const { user } = useAuth();
  const storageKey = useMemo(() => getStorageKey(user?.email), [user?.email]);

  const [wishlist, setWishlist] = useState(() => readWishlist(storageKey));
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState(null);

  const wishlistRef = useRef(wishlist);
  wishlistRef.current = wishlist;

  const isAuthenticated = Boolean(user && getToken());

  const fetchWishlist = useCallback(async () => {
    const token = getToken();
    if (!user || !token) return;

    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/wishlist?page=1&limit=100`, {
        credentials: 'include',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.message || `Wishlist fetch failed (${res.status})`);
      }

      const json = await res.json();
      const normalized = extractWishlistItems(json);
      setWishlist(normalized);
      writeWishlist(storageKey, normalized);
    } catch (err) {
      setError(err?.message || 'Failed to load wishlist');
    } finally {
      setLoading(false);
    }
  }, [storageKey, user]);

  useEffect(() => {
    setWishlist(readWishlist(storageKey));
    fetchWishlist();
  }, [storageKey, fetchWishlist]);

  useEffect(() => {
    const handleCustomSync = (event) => {
      if (event.detail?.storageKey === storageKey) {
        setWishlist(event.detail.items);
      }
    };

    const handleStorageEvent = (event) => {
      if (event.key === storageKey) {
        setWishlist(readWishlist(storageKey));
      }
    };

    window.addEventListener(WISHLIST_SYNC_EVENT, handleCustomSync);
    window.addEventListener('storage', handleStorageEvent);

    return () => {
      window.removeEventListener(WISHLIST_SYNC_EVENT, handleCustomSync);
      window.removeEventListener('storage', handleStorageEvent);
    };
  }, [storageKey]);

  const isSaved = useCallback(
    (id) =>
      wishlist.some((item) => getEntityId(item) === String(id)),
    [wishlist]
  );

  const toggleWishlist = useCallback(
    async (stay) => {
      const id = getEntityId(stay);
      if (!id) return;

      const prev = wishlistRef.current;
      const exists = prev.some((item) => getEntityId(item) === id);
      const normalizedStay = { ...stay, id, _id: stay?._id ?? id };

      const next = exists
        ? prev.filter((item) => getEntityId(item) !== id)
        : [normalizedStay, ...prev];

      setWishlist(next);
      writeWishlist(storageKey, next);
      setError(null);

      const token = getToken();
      if (!user || !token || !OBJECT_ID_REGEX.test(id)) return;

      setSyncing(true);
      try {
        const res = await fetch(`${API_BASE}/wishlist/toggle`, {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ roomId: id }),
        });

        if (!res.ok) {
          const body = await res.json().catch(() => null);
          throw new Error(body?.message || 'Failed to sync wishlist');
        }

        const json = await res.json().catch(() => null);
        const serverItem = json?.data?.wishlistItem;
        if (json?.data?.action === 'added' && serverItem?.room) {
          const merged = [
            {
              ...serverItem.room,
              id: String(serverItem.room.id || id),
              _id: String(serverItem.room.id || id),
              wishlistItemId: serverItem.id,
            },
            ...next.filter((item) => getEntityId(item) !== id),
          ];
          setWishlist(merged);
          writeWishlist(storageKey, merged);
        }
      } catch (err) {
        setWishlist(prev);
        writeWishlist(storageKey, prev);
        setError(err?.message || 'Wishlist sync failed');
      } finally {
        setSyncing(false);
      }
    },
    [storageKey, user]
  );

  const removeFromWishlist = useCallback(
    async (id) => {
      const normalizedId = id != null ? String(id) : null;
      if (!normalizedId) return;

      const prev = wishlistRef.current;
      const next = prev.filter((item) => getEntityId(item) !== normalizedId);

      setWishlist(next);
      writeWishlist(storageKey, next);
      setError(null);

      const token = getToken();
      if (!user || !token || !OBJECT_ID_REGEX.test(normalizedId)) return;

      setSyncing(true);
      try {
        const res = await fetch(`${API_BASE}/wishlist/${normalizedId}`, {
          method: 'DELETE',
          credentials: 'include',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        if (!res.ok) {
          const body = await res.json().catch(() => null);
          throw new Error(body?.message || 'Failed to remove from wishlist');
        }
      } catch (err) {
        setWishlist(prev);
        writeWishlist(storageKey, prev);
        setError(err?.message || 'Failed to remove item');
      } finally {
        setSyncing(false);
      }
    },
    [storageKey, user]
  );

  const clearWishlist = useCallback(async () => {
    const prev = wishlistRef.current;
    setWishlist([]);
    writeWishlist(storageKey, []);
    setError(null);

    const token = getToken();
    if (!user || !token) return;

    const ids = prev
      .map((item) => getEntityId(item))
      .filter((id) => id && OBJECT_ID_REGEX.test(id));

    if (ids.length === 0) return;

    setSyncing(true);
    try {
      const results = await Promise.allSettled(
        ids.map((id) =>
          fetch(`${API_BASE}/wishlist/${id}`, {
            method: 'DELETE',
            credentials: 'include',
            headers: {
              Authorization: `Bearer ${token}`,
            },
          })
        )
      );

      const failed = results.some(
        (r) => r.status === 'rejected' || (r.status === 'fulfilled' && !r.value.ok)
      );
      if (failed) {
        throw new Error('Some wishlist items could not be removed');
      }
    } catch (err) {
      setWishlist(prev);
      writeWishlist(storageKey, prev);
      setError(err?.message || 'Failed to clear wishlist');
    } finally {
      setSyncing(false);
    }
  }, [storageKey, user]);

  return {
    wishlist,
    loading,
    syncing,
    error,
    isAuthenticated,
    isSaved,
    toggleWishlist,
    removeFromWishlist,
    clearWishlist,
    refreshWishlist: fetchWishlist,
  };
};
