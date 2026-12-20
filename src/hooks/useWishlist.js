import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';

const STORAGE_PREFIX = 'explorify_wishlist_v1_';
const WISHLIST_SYNC_EVENT = 'explorify:wishlist-updated';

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
    // Ignore storage quota or private-mode write errors
  }
};

export const useWishlist = () => {
  const { user } = useAuth();
  const storageKey = useMemo(() => getStorageKey(user?.email), [user?.email]);

  const [wishlist, setWishlist] = useState(() => readWishlist(storageKey));

  // Reload whenever the active user switches accounts
  useEffect(() => {
    setWishlist(readWishlist(storageKey));
  }, [storageKey]);

  // Keep multiple hook instances (Navbar, Profile, Cards, SavedStays) and tabs synced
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
    (id) => wishlist.some((item) => String(item.id) === String(id)),
    [wishlist]
  );

  const toggleWishlist = useCallback(
    (stay) => {
      if (!stay?.id) return;

      setWishlist((prev) => {
        const exists = prev.some((item) => String(item.id) === String(stay.id));
        const next = exists
          ? prev.filter((item) => String(item.id) !== String(stay.id))
          : [stay, ...prev];

        writeWishlist(storageKey, next);
        return next;
      });
    },
    [storageKey]
  );

  const removeFromWishlist = useCallback(
    (id) => {
      setWishlist((prev) => {
        const next = prev.filter((item) => String(item.id) !== String(id));
        writeWishlist(storageKey, next);
        return next;
      });
    },
    [storageKey]
  );

  const clearWishlist = useCallback(() => {
    setWishlist([]);
    writeWishlist(storageKey, []);
  }, [storageKey]);

  return {
    wishlist,
    isSaved,
    toggleWishlist,
    removeFromWishlist,
    clearWishlist,
  };
};
