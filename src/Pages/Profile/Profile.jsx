import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, MotionConfig } from 'framer-motion';
import {
  Mail,
  ShieldCheck,
  BookmarkCheck,
  CheckCircle2,
  XCircle,
  Calendar,
  ArrowRight,
  LogOut,
  User as UserIcon,
  Pencil,
  MapPin,
  Heart,
  Trash2,
  LayoutDashboard,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useBookings } from '../../hooks/useBookings';
import { useWishlist } from '../../hooks/useWishlist';
import ProfileEditForm from './ProfileEditForm';

const STAFF_CONSOLE_PATH = {
  admin: '/admin',
  manager: '/admin',
  receptionist: '/receptionist',
  'room-keeper': '/housekeeping',
};

const WISHLIST_PATH = '/wishlist';
const ITEMS_PER_PAGE = 5;

const ACTIVE_STAY_STATUSES = new Set(['CONFIRMED', 'PAID', 'CHECKED_IN']);
const COMPLETED_STATUSES = new Set(['CHECKED_OUT', 'COMPLETED']);
const SPEND_COUNTED_STATUSES = new Set([
  'CONFIRMED',
  'PAID',
  'CHECKED_IN',
  'CHECKED_OUT',
  'COMPLETED',
]);

const BOOKINGS_SYNC_EVENT = 'explorify:bookings-updated';
const BOOKINGS_SYNC_STORAGE_KEY = 'explorify_bookings_sync_ts';
const STAY_OVERRIDES_KEY = 'explorify_reception_stay_overrides_v1';

const roleMetaMap = {
  admin: {
    label: 'Admin',
    badge: 'badge-error',
    access: 'Full access (Bookings, Rooms, Staff & Roles)',
  },
  manager: {
    label: 'Manager',
    badge: 'badge-primary',
    access: 'Manage bookings, rooms & daily operations',
  },
  receptionist: {
    label: 'Receptionist',
    badge: 'badge-info',
    access: 'Handle guest check-ins & booking statuses',
  },
  'room-keeper': {
    label: 'Room Keeper',
    badge: 'badge-warning',
    access: 'Oversee room readiness & housekeeping',
  },
  guest: {
    label: 'Guest',
    badge: 'badge-ghost',
    access: 'Book stays, manage wishlist & reviews',
  },
};

const normalizeStatus = (status) => {
  const s = String(status || 'PENDING').toUpperCase();
  if (s === 'REJECT') return 'REJECTED';
  return s;
};

const readStayOverrides = () => {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(STAY_OVERRIDES_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

const extractApiErrorMessage = (err, fallback) => {
  const data = err?.response?.data ?? err?.data;
  if (typeof data === 'string' && data.trim()) return data.trim();
  if (Array.isArray(data?.errors) && data.errors.length > 0) {
    return data.errors
      .map((item) => item?.message || item?.msg || String(item))
      .filter(Boolean)
      .join(', ');
  }
  const message =
    data?.message ||
    data?.error ||
    err?.message ||
    fallback;
  const status = err?.response?.status ?? err?.status;
  if (status === 413) {
    return 'Profile photo is too large for the server (max upload limit exceeded).';
  }
  if (status === 415) {
    return 'Unsupported image format. Please upload JPG, PNG, or WebP.';
  }
  return message;
};

const StatSkeleton = () => (
  <div className="space-y-2 pt-1">
    <div className="h-8 w-20 animate-pulse rounded-lg bg-base-300/75" />
    <div className="h-3.5 w-28 animate-pulse rounded bg-base-300/60" />
  </div>
);

const Profile = () => {
  const { user, logout, updateProfile } = useAuth();
  const {
    data: bookingsData,
    isLoading: bookingsLoading,
    isFetching: bookingsFetching,
    refetch: refetchBookings,
  } = useBookings();
  const { wishlist = [], removeFromWishlist } = useWishlist();

  const [stayOverrides, setStayOverrides] = useState(() => readStayOverrides());

  const isBookingsPending = bookingsLoading || (!bookingsData && bookingsFetching);

  const bookings = useMemo(() => {
    const rawList = Array.isArray(bookingsData)
      ? bookingsData
      : Array.isArray(bookingsData?.items)
        ? bookingsData.items
        : Array.isArray(bookingsData?.bookings)
          ? bookingsData.bookings
          : Array.isArray(bookingsData?.data)
            ? bookingsData.data
            : Array.isArray(bookingsData?.data?.items)
              ? bookingsData.data.items
              : Array.isArray(bookingsData?.data?.bookings)
                ? bookingsData.data.bookings
                : [];

    if (!rawList.length) return [];

    return rawList.map((booking) => {
      const id = String(booking?.id ?? booking?._id ?? '').trim();
      const override = id ? stayOverrides[id] : null;
      if (!override?.status) return booking;

      const serverStatus = normalizeStatus(booking?.status);
      const overrideStatus = normalizeStatus(override.status);

      if (serverStatus !== 'PENDING' && serverStatus !== overrideStatus) {
        return booking;
      }

      return {
        ...booking,
        status: override.status,
      };
    });
  }, [bookingsData, stayOverrides]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const syncBookings = (e) => {
      if (
        e?.type === 'storage' &&
        e.key &&
        e.key !== BOOKINGS_SYNC_STORAGE_KEY &&
        e.key !== STAY_OVERRIDES_KEY
      ) {
        return;
      }
      setStayOverrides(readStayOverrides());
      refetchBookings?.();
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        setStayOverrides(readStayOverrides());
        refetchBookings?.();
      }
    };

    window.addEventListener('focus', syncBookings);
    window.addEventListener('storage', syncBookings);
    window.addEventListener(BOOKINGS_SYNC_EVENT, syncBookings);
    window.addEventListener('bookings:updated', syncBookings);
    window.addEventListener('frontdesk:updated', syncBookings);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.removeEventListener('focus', syncBookings);
      window.removeEventListener('storage', syncBookings);
      window.removeEventListener(BOOKINGS_SYNC_EVENT, syncBookings);
      window.removeEventListener('bookings:updated', syncBookings);
      window.removeEventListener('frontdesk:updated', syncBookings);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [refetchBookings]);

  const userRole = String(user?.role || 'guest').toLowerCase();
  const consolePath = STAFF_CONSOLE_PATH[userRole] || '';
  const isStaff = Boolean(consolePath);
  const roleMeta = roleMetaMap[userRole] || roleMetaMap.guest;
  const displayName = user?.fullName || user?.name || 'Explorify Guest';

  const fallbackPhoto = useMemo(() => {
    if (typeof window === 'undefined') return '';
    try {
      return sessionStorage.getItem('googlePhotoURL') || '';
    } catch {
      return '';
    }
  }, []);

  const currentAvatar = user?.avatar || user?.photoURL || fallbackPhoto;
  const locationText =
    [user?.city, user?.country].filter(Boolean).join(', ') || user?.location || '';

  const [activeTab, setActiveTab] = useState('overview');
  const [bookingFilter, setBookingFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [isEditing, setIsEditing] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [toast, setToast] = useState(null);

  const showToast = (type, message) => {
    setToast({ type, message });
  };

  useEffect(() => {
    setAvatarFailed(false);
  }, [currentAvatar]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    setCurrentPage(1);
  }, [bookingFilter, activeTab]);

  const confirmedBookings = useMemo(
    () => bookings.filter((b) => ACTIVE_STAY_STATUSES.has(normalizeStatus(b?.status))),
    [bookings]
  );
  const confirmedCount = confirmedBookings.length;

  const completedBookings = useMemo(
    () => bookings.filter((b) => COMPLETED_STATUSES.has(normalizeStatus(b?.status))),
    [bookings]
  );
  const completedCount = completedBookings.length;

  const pendingBookings = useMemo(
    () => bookings.filter((b) => normalizeStatus(b?.status) === 'PENDING'),
    [bookings]
  );

  const rejectedOrCancelledBookings = useMemo(
    () =>
      bookings.filter((b) => {
        const s = normalizeStatus(b?.status);
        return s === 'REJECTED' || s === 'CANCELLED';
      }),
    [bookings]
  );
  const rejectedCount = useMemo(
    () => bookings.filter((b) => normalizeStatus(b?.status) === 'REJECTED').length,
    [bookings]
  );
  const cancelledCount = useMemo(
    () => bookings.filter((b) => normalizeStatus(b?.status) === 'CANCELLED').length,
    [bookings]
  );

  const totalSpent = useMemo(
    () =>
      bookings.reduce((sum, b) => {
        const s = normalizeStatus(b?.status);
        if (!SPEND_COUNTED_STATUSES.has(s)) return sum;
        return sum + (Number(b?.totalAmount ?? b?.totalPrice ?? 0) || 0);
      }, 0),
    [bookings]
  );

  const filteredBookings = useMemo(() => {
    if (bookingFilter === 'CONFIRMED') return confirmedBookings;
    if (bookingFilter === 'COMPLETED') return completedBookings;
    if (bookingFilter === 'PENDING') return pendingBookings;
    if (bookingFilter === 'REJECTED_CANCELLED') return rejectedOrCancelledBookings;
    return bookings;
  }, [
    bookings,
    bookingFilter,
    confirmedBookings,
    completedBookings,
    pendingBookings,
    rejectedOrCancelledBookings,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredBookings.length / ITEMS_PER_PAGE));

  const paginatedBookings = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredBookings.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredBookings, currentPage]);

  const handleFormError = (message) => {
    const safeMsg = String(message || '').trim();
    setErrorMsg(safeMsg);
    if (safeMsg) {
      showToast('error', safeMsg);
    }
  };

  const handleSaveProfile = async (payload, avatarFile) => {
    try {
      const updated = await updateProfile(payload, avatarFile);
      setIsEditing(false);
      setErrorMsg('');
      setSuccessMsg('Profile updated successfully.');
      showToast('success', 'Profile updated successfully.');
      return updated;
    } catch (err) {
      const msg = extractApiErrorMessage(
        err,
        'Failed to update profile. Please try again.'
      );
      setSuccessMsg('');
      setErrorMsg(msg);
      showToast('error', msg);
      throw err instanceof Error ? err : new Error(msg);
    }
  };

  const handleLogout = async () => {
    try {
      sessionStorage.removeItem('googlePhotoURL');
    } catch {
      // Ignore storage errors
    }
    await logout();
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-base-300 bg-base-200/50 p-6 sm:flex-row sm:items-center sm:p-8"
        >
          <div className="flex items-center gap-4 sm:gap-5">
            <div className="relative">
              {currentAvatar && !avatarFailed ? (
                <img
                  src={currentAvatar}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className="h-20 w-20 rounded-2xl border-2 border-primary/40 object-cover shadow-sm"
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-primary/15 text-primary">
                  <UserIcon className="h-9 w-9" />
                </div>
              )}
              {user?.isVerified && (
                <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-base-100 bg-success text-white">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                </span>
              )}
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight">{displayName}</h1>
                <span className={`badge badge-sm font-semibold ${roleMeta.badge}`}>
                  {roleMeta.label}
                </span>
                <span className="badge badge-primary badge-outline badge-sm font-medium capitalize">
                  {user?.provider === 'google'
                    ? 'Google'
                    : user?.isVerified
                      ? 'Verified'
                      : 'Email'}
                </span>
              </div>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-base-content/70">
                <Mail className="h-4 w-4 text-primary" />
                {user?.email}
              </p>
              {locationText && (
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-base-content/65">
                  <MapPin className="h-3.5 w-3.5 text-primary" />
                  {locationText}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isStaff ? (
              <Link
                to={consolePath}
                className="btn btn-primary btn-sm gap-1.5 rounded-xl font-semibold"
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                {userRole === 'admin' ? 'Admin Dashboard' : 'Staff Console'}
              </Link>
            ) : (
              <Link
                to={WISHLIST_PATH}
                className="btn btn-outline btn-sm gap-1.5 rounded-xl border-base-300 font-semibold"
              >
                <Heart className="h-3.5 w-3.5 fill-rose-500 text-rose-500" />
                Wishlist ({wishlist.length})
              </Link>
            )}

            <button
              type="button"
              onClick={() => {
                setStayOverrides(readStayOverrides());
                refetchBookings?.();
              }}
              className="btn btn-outline btn-sm gap-1.5 rounded-xl border-base-300 font-semibold"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${bookingsFetching ? 'animate-spin' : ''}`}
              />
              {bookingsFetching ? 'Syncing...' : 'Sync'}
            </button>

            {!isEditing && (
              <button
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  setSuccessMsg('');
                  setActiveTab('overview');
                  setIsEditing(true);
                }}
                className="btn btn-outline btn-sm gap-1.5 rounded-xl border-base-300 font-semibold"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit Profile
              </button>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="btn btn-outline btn-error btn-sm gap-1.5 rounded-xl font-semibold"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </div>
        </motion.div>

        {successMsg && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm font-medium text-success">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-error/30 bg-error/10 px-4 py-3 text-sm font-medium text-error">
            <XCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <button
            type="button"
            onClick={() => {
              setActiveTab('recent');
              setBookingFilter('COMPLETED');
            }}
            className="rounded-2xl border border-base-300 bg-base-200/40 p-5 text-left transition hover:border-primary/50 hover:bg-base-200/70"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-base-content/60">
                Active / Completed
              </span>
              <BookmarkCheck className="h-5 w-5 text-primary" />
            </div>
            {isBookingsPending ? (
              <StatSkeleton />
            ) : (
              <>
                <p className="mt-2 text-3xl font-bold">
                  {confirmedCount > 0 ? confirmedCount : completedCount}
                </p>
                <p className="mt-0.5 text-xs text-base-content/65">
                  {confirmedCount} active • {completedCount} checked out
                </p>
              </>
            )}
          </button>

          <Link
            to={isStaff ? consolePath : WISHLIST_PATH}
            className="rounded-2xl border border-base-300 bg-base-200/40 p-5 transition hover:border-primary/50 hover:bg-base-200/70"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-base-content/60">
                {isStaff ? 'Role Level' : 'Saved Stays'}
              </span>
              {isStaff ? (
                <ShieldCheck className="h-5 w-5 text-primary" />
              ) : (
                <Heart className="h-5 w-5 fill-rose-500 text-rose-500" />
              )}
            </div>
            <p className="mt-2 text-2xl font-bold capitalize">
              {isStaff ? roleMeta.label : wishlist.length}
            </p>
            <p className="mt-0.5 text-xs text-base-content/65">
              {isStaff ? 'Open console' : 'Wishlist items'}
            </p>
          </Link>

          <button
            type="button"
            onClick={() => {
              setActiveTab('recent');
              setBookingFilter('REJECTED_CANCELLED');
            }}
            className="rounded-2xl border border-base-300 bg-base-200/40 p-5 text-left transition hover:border-error/50 hover:bg-base-200/70"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-base-content/60">
                Rejected / Cancelled
              </span>
              <XCircle className="h-5 w-5 text-error" />
            </div>
            {isBookingsPending ? (
              <StatSkeleton />
            ) : (
              <>
                <p className="mt-2 text-3xl font-bold">
                  {rejectedOrCancelledBookings.length}
                </p>
                <p className="mt-0.5 text-xs text-base-content/65">
                  {rejectedCount} rejected • {cancelledCount} cancelled
                </p>
              </>
            )}
          </button>

          <div className="rounded-2xl border border-base-300 bg-base-200/40 p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-base-content/60">
                Total Spend
              </span>
              <ShieldCheck className="h-5 w-5 text-success" />
            </div>
            {isBookingsPending ? (
              <StatSkeleton />
            ) : (
              <>
                <p className="mt-2 text-3xl font-bold text-primary">${totalSpent}</p>
                <p className="mt-0.5 text-xs text-base-content/65">
                  Confirmed & checked-out stays
                </p>
              </>
            )}
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-2 border-b border-base-300 pb-3">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`btn btn-sm rounded-xl ${
              activeTab === 'overview' ? 'btn-primary' : 'btn-ghost text-base-content/75'
            }`}
          >
            Account Overview
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('recent')}
            className={`btn btn-sm rounded-xl ${
              activeTab === 'recent' ? 'btn-primary' : 'btn-ghost text-base-content/75'
            }`}
          >
            {isBookingsPending
              ? 'Recent Bookings (Syncing...)'
              : `Recent Bookings (${bookings.length})`}
          </button>
          {!isStaff && (
            <button
              type="button"
              onClick={() => setActiveTab('wishlist')}
              className={`btn btn-sm rounded-xl ${
                activeTab === 'wishlist' ? 'btn-primary' : 'btn-ghost text-base-content/75'
              }`}
            >
              Wishlist ({wishlist.length})
            </button>
          )}
        </div>

        <div className="mt-6">
          {activeTab === 'overview' ? (
            <div className="space-y-4 rounded-2xl border border-base-300 bg-base-200/40 p-6">
              <h2 className="text-lg font-semibold">
                {isEditing ? 'Edit Profile Details' : 'Profile Details'}
              </h2>

              {isEditing ? (
                <ProfileEditForm
                  user={user}
                  currentAvatar={currentAvatar}
                  onSave={handleSaveProfile}
                  onCancel={() => {
                    setIsEditing(false);
                    setErrorMsg('');
                  }}
                  onError={handleFormError}
                />
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <div className="rounded-xl border border-base-300/70 bg-base-100 p-4">
                    <p className="text-xs font-medium text-base-content/60">Full Name</p>
                    <p className="mt-1 font-semibold">{displayName}</p>
                  </div>
                  <div className="rounded-xl border border-base-300/70 bg-base-100 p-4">
                    <p className="text-xs font-medium text-base-content/60">Email Address</p>
                    <p className="mt-1 truncate font-semibold">{user?.email}</p>
                  </div>
                  <div className="rounded-xl border border-base-300/70 bg-base-100 p-4">
                    <p className="text-xs font-medium text-base-content/60">
                      Role & Permissions
                    </p>
                    <p className="mt-1 font-semibold">{roleMeta.label}</p>
                    <p className="mt-0.5 text-xs text-base-content/60">{roleMeta.access}</p>
                  </div>
                  <div className="rounded-xl border border-base-300/70 bg-base-100 p-4">
                    <p className="text-xs font-medium text-base-content/60">Phone</p>
                    <p className="mt-1 font-semibold">{user?.phone || 'Not added yet'}</p>
                  </div>
                  <div className="rounded-xl border border-base-300/70 bg-base-100 p-4">
                    <p className="text-xs font-medium text-base-content/60">Location</p>
                    <p className="mt-1 font-semibold">{locationText || 'Not added yet'}</p>
                  </div>
                  <div className="rounded-xl border border-base-300/70 bg-base-100 p-4">
                    <p className="text-xs font-medium text-base-content/60">Address</p>
                    <p className="mt-1 font-semibold">{user?.address || 'Not added yet'}</p>
                  </div>
                </div>
              )}
            </div>
          ) : activeTab === 'recent' ? (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {[
                  {
                    id: 'ALL',
                    label: isBookingsPending ? 'All' : `All (${bookings.length})`,
                  },
                  {
                    id: 'CONFIRMED',
                    label: isBookingsPending
                      ? 'Confirmed'
                      : `Confirmed (${confirmedCount})`,
                  },
                  {
                    id: 'COMPLETED',
                    label: isBookingsPending
                      ? 'Checked Out'
                      : `Checked Out (${completedCount})`,
                  },
                  {
                    id: 'PENDING',
                    label: isBookingsPending
                      ? 'Pending'
                      : `Pending (${pendingBookings.length})`,
                  },
                  {
                    id: 'REJECTED_CANCELLED',
                    label: isBookingsPending
                      ? 'Rejected / Cancelled'
                      : `Rejected / Cancelled (${rejectedOrCancelledBookings.length})`,
                  },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setBookingFilter(f.id)}
                    className={`btn btn-xs rounded-lg ${
                      bookingFilter === f.id
                        ? 'btn-secondary'
                        : 'btn-outline border-base-300'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {isBookingsPending ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((row) => (
                    <div
                      key={row}
                      className="h-24 animate-pulse rounded-2xl border border-base-300 bg-base-200/50"
                    />
                  ))}
                </div>
              ) : filteredBookings.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-base-300 bg-base-200/30 p-8 text-center">
                  <p className="text-sm text-base-content/70">No bookings in this filter.</p>
                  <Link to="/rooms" className="btn btn-primary btn-sm mt-4">
                    Explore Rooms
                  </Link>
                </div>
              ) : (
                <>
                  <div className="space-y-3">
                    {paginatedBookings.map((booking, idx) => {
                      const bookingId = String(booking?.id || booking?._id || `row-${idx}`);
                      const status = normalizeStatus(booking?.status);
                      const total = Number(booking?.totalAmount ?? booking?.totalPrice ?? 0) || 0;
                      const roomTitle =
                        booking?.roomTitle ||
                        booking?.room?.title ||
                        `Room #${booking?.room?.roomNumber || ''}`;
                      const checkIn = String(
                        booking?.checkInDate || booking?.checkIn || ''
                      ).slice(0, 10);
                      const checkOut = String(
                        booking?.checkOutDate || booking?.checkOut || ''
                      ).slice(0, 10);
                      const rejectReason =
                        booking?.rejectReason ||
                        booking?.rejectionReason ||
                        booking?.reason ||
                        '';

                      return (
                        <div
                          key={bookingId}
                          className="flex flex-col justify-between gap-3 rounded-2xl border border-base-300 bg-base-200/40 p-4 sm:flex-row sm:items-center"
                        >
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs text-base-content/60">
                                #{bookingId.slice(-8).toUpperCase()}
                              </span>
                              <span
                                className={`badge badge-xs font-semibold ${
                                  status === 'REJECTED' || status === 'CANCELLED'
                                    ? 'badge-error badge-outline'
                                    : COMPLETED_STATUSES.has(status)
                                      ? 'badge-info badge-outline'
                                      : ACTIVE_STAY_STATUSES.has(status)
                                        ? 'badge-success'
                                        : 'badge-warning'
                                }`}
                              >
                                {status}
                              </span>
                            </div>
                            <h3 className="mt-1 font-semibold">{roomTitle}</h3>
                            <p className="mt-0.5 flex items-center gap-1 text-xs text-base-content/70">
                              <Calendar className="h-3.5 w-3.5 text-primary" />
                              {checkIn} → {checkOut}
                            </p>
                            {(status === 'REJECTED' || status === 'CANCELLED') &&
                              rejectReason && (
                                <p className="mt-1 text-xs font-medium text-error">
                                  Reason: {rejectReason}
                                </p>
                              )}
                          </div>
                          <div className="flex items-center gap-4">
                            <span className="text-lg font-bold text-primary">${total}</span>
                            <Link
                              to={isStaff ? consolePath : '/my-bookings'}
                              className="btn btn-ghost btn-xs gap-1 border border-base-300"
                            >
                              Manage <ArrowRight className="h-3 w-3" />
                            </Link>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {totalPages > 1 && (
                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-base-300 pt-4">
                      <p className="text-xs text-base-content/65">
                        Page <span className="font-semibold">{currentPage}</span> of{' '}
                        <span className="font-semibold">{totalPages}</span> (
                        {filteredBookings.length} bookings)
                      </p>
                      <div className="join">
                        <button
                          type="button"
                          disabled={currentPage === 1}
                          onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                          className="join-item btn btn-xs sm:btn-sm btn-outline"
                        >
                          Prev
                        </button>
                        {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
                          (page) => (
                            <button
                              key={page}
                              type="button"
                              onClick={() => setCurrentPage(page)}
                              className={`join-item btn btn-xs sm:btn-sm ${
                                currentPage === page ? 'btn-primary' : 'btn-outline'
                              }`}
                            >
                              {page}
                            </button>
                          )
                        )}
                        <button
                          type="button"
                          disabled={currentPage === totalPages}
                          onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                          className="join-item btn btn-xs sm:btn-sm btn-outline"
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {wishlist.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-base-300 bg-base-200/30 p-8 text-center">
                  <p className="text-sm text-base-content/70">Your wishlist is empty.</p>
                  <Link to="/rooms" className="btn btn-primary btn-sm mt-4">
                    Browse Rooms
                  </Link>
                </div>
              ) : (
                wishlist.map((stay, idx) => {
                  const stayId = String(stay?.id || stay?._id || `stay-${idx}`);
                  const price =
                    Number(stay?.price ?? stay?.pricePerNight ?? stay?.basePrice ?? 0) || 0;
                  return (
                    <div
                      key={stayId}
                      className="flex flex-col justify-between gap-3 rounded-2xl border border-base-300 bg-base-200/40 p-4 sm:flex-row sm:items-center"
                    >
                      <div className="flex items-center gap-3.5">
                        {stay?.image && (
                          <img
                            src={stay.image}
                            alt={stay.title}
                            className="h-14 w-20 rounded-xl object-cover"
                          />
                        )}
                        <div>
                          <h3 className="font-semibold">{stay?.title}</h3>
                          <p className="text-xs text-base-content/65">
                            {stay?.location} •{' '}
                            <span className="font-semibold text-primary">
                              ${price}/night
                            </span>
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Link to={`/rooms/${stayId}`} className="btn btn-primary btn-xs">
                          Book Now
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeFromWishlist(stayId)}
                          className="btn btn-ghost btn-xs text-error"
                          title="Remove from wishlist"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>

        {toast && (
          <div className="toast toast-top toast-end z-50 mt-16">
            <div
              role="alert"
              className={`alert shadow-lg ${
                toast.type === 'success'
                  ? 'alert-success text-white'
                  : 'alert-error text-white'
              }`}
            >
              {toast.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <XCircle className="h-4 w-4 shrink-0" />
              )}
              <span className="text-sm font-medium">{toast.message}</span>
              <button
                type="button"
                onClick={() => setToast(null)}
                className="btn btn-ghost btn-xs text-white"
                aria-label="Close toast"
              >
                ✕
              </button>
            </div>
          </div>
        )}
      </div>
    </MotionConfig>
  );
};

export default Profile;
