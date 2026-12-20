import React, { useEffect, useState } from 'react';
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
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useBookings } from '../../hooks/useBookings';
import { useWishlist } from '../../hooks/useWishlist';
import ProfileEditForm from './ProfileEditForm';

const STAFF_ROLES = ['admin', 'manager', 'receptionist', 'room-keeper'];

const roleMetaMap = {
  admin: { label: 'Admin', badge: 'badge-error', access: 'Full access (Bookings, Rooms, Staff & Roles)' },
  manager: { label: 'Manager', badge: 'badge-primary', access: 'Manage bookings, rooms & daily operations' },
  receptionist: { label: 'Receptionist', badge: 'badge-info', access: 'Handle guest check-ins & booking statuses' },
  'room-keeper': { label: 'Room Keeper', badge: 'badge-warning', access: 'Oversee room readiness & housekeeping' },
  guest: { label: 'Guest', badge: 'badge-ghost', access: 'Book stays, manage wishlist & reviews' },
};

const Profile = () => {
  const { user, logout, updateProfile } = useAuth();
  const { data: bookings = [] } = useBookings();
  const { wishlist = [], removeFromWishlist } = useWishlist();

  const userRole = (user?.role || 'guest').toLowerCase();
  const isStaff = STAFF_ROLES.includes(userRole);
  const roleMeta = roleMetaMap[userRole] || roleMetaMap.guest;
  const displayName = user?.fullName || user?.name || 'Explorify Guest';

  const fallbackPhoto =
    typeof window !== 'undefined' ? sessionStorage.getItem('googlePhotoURL') || '' : '';
  const currentAvatar = user?.avatar || user?.photoURL || fallbackPhoto;
  const locationText = [user?.city, user?.country].filter(Boolean).join(', ') || user?.location || '';

  const [activeTab, setActiveTab] = useState('overview');
  const [isEditing, setIsEditing] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [toast, setToast] = useState(null); // { type: 'success' | 'error', message: string }

  const showToast = (type, message) => {
    setToast({ type, message });
  };

  useEffect(() => {
    setAvatarFailed(false);
  }, [currentAvatar]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const confirmedCount = bookings.filter((b) => b.status === 'Confirmed').length;
  const cancelledCount = bookings.filter((b) => b.status === 'Cancelled').length;
  const totalSpent = bookings
    .filter((b) => b.status === 'Confirmed')
    .reduce((sum, b) => sum + Number(b.totalAmount || 0), 0);

  const handleFormError = (message) => {
    setErrorMsg(message || '');
    if (message) {
      showToast('error', message);
    }
  };

  const handleSaveProfile = async (payload, avatarFile) => {
    await updateProfile(payload, avatarFile);
    setIsEditing(false);
    setErrorMsg('');
    setSuccessMsg('Profile updated successfully!');
    showToast('success', 'Profile updated successfully!');
  };

  const handleLogout = async () => {
    sessionStorage.removeItem('googlePhotoURL');
    await logout();
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Profile Header Card */}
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
                  {user?.provider === 'google' ? 'Google' : user?.isVerified ? 'Verified' : 'Email'}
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
                to="/admin"
                className="btn btn-primary btn-sm gap-1.5 rounded-xl font-semibold"
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                {userRole === 'admin' ? 'Admin Dashboard' : 'Staff Console'}
              </Link>
            ) : (
              <Link
                to="/saved"
                className="btn btn-outline btn-sm gap-1.5 rounded-xl border-base-300 font-semibold"
              >
                <Heart className="h-3.5 w-3.5 fill-rose-500 text-rose-500" />
                Wishlist ({wishlist.length})
              </Link>
            )}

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

        {/* Stats Grid */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-base-300 bg-base-200/40 p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-base-content/60">
                Active Stays
              </span>
              <BookmarkCheck className="h-5 w-5 text-primary" />
            </div>
            <p className="mt-2 text-3xl font-bold">{confirmedCount}</p>
            <p className="mt-0.5 text-xs text-base-content/65">Confirmed bookings</p>
          </div>

          <Link
            to={isStaff ? '/admin' : '/saved'}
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

          <div className="rounded-2xl border border-base-300 bg-base-200/40 p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-base-content/60">
                Cancelled
              </span>
              <XCircle className="h-5 w-5 text-error" />
            </div>
            <p className="mt-2 text-3xl font-bold">{cancelledCount}</p>
            <p className="mt-0.5 text-xs text-base-content/65">Past cancellations</p>
          </div>

          <div className="rounded-2xl border border-base-300 bg-base-200/40 p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-base-content/60">
                Total Spend
              </span>
              <ShieldCheck className="h-5 w-5 text-success" />
            </div>
            <p className="mt-2 text-3xl font-bold text-primary">${totalSpent}</p>
            <p className="mt-0.5 text-xs text-base-content/65">Across active stays</p>
          </div>
        </div>

        {/* Tabs */}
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
            Recent Bookings ({bookings.length})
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

        {/* Tab Content */}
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
                    <p className="text-xs font-medium text-base-content/60">Role & Permissions</p>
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
            <div className="space-y-3">
              {bookings.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-base-300 bg-base-200/30 p-8 text-center">
                  <p className="text-sm text-base-content/70">No bookings found yet.</p>
                  <Link to="/rooms" className="btn btn-primary btn-sm mt-4">
                    Explore Rooms
                  </Link>
                </div>
              ) : (
                bookings.slice(0, 5).map((booking) => (
                  <div
                    key={booking.id}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-base-300 bg-base-200/40 p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-base-content/60">
                          #{booking.id}
                        </span>
                        <span
                          className={`badge badge-xs font-semibold ${
                            booking.status === 'Cancelled'
                              ? 'badge-error badge-outline'
                              : 'badge-success'
                          }`}
                        >
                          {booking.status}
                        </span>
                      </div>
                      <h3 className="mt-1 font-semibold">{booking.roomTitle}</h3>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-base-content/70">
                        <Calendar className="h-3.5 w-3.5 text-primary" />
                        {booking.checkIn} → {booking.checkOut}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-lg font-bold text-primary">
                        ${booking.totalAmount}
                      </span>
                      <Link
                        to={isStaff ? '/admin' : '/my-bookings'}
                        className="btn btn-ghost btn-xs border border-base-300 gap-1"
                      >
                        Manage <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>
                ))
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
                wishlist.map((stay) => (
                  <div
                    key={stay.id}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-base-300 bg-base-200/40 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="flex items-center gap-3.5">
                      {stay.image && (
                        <img
                          src={stay.image}
                          alt={stay.title}
                          className="h-14 w-20 rounded-xl object-cover"
                        />
                      )}
                      <div>
                        <h3 className="font-semibold">{stay.title}</h3>
                        <p className="text-xs text-base-content/65">
                          {stay.location} •{' '}
                          <span className="font-semibold text-primary">${stay.price}/night</span>
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link to={`/rooms/${stay.id}`} className="btn btn-primary btn-xs">
                        Book Now
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeFromWishlist(stay.id)}
                        className="btn btn-ghost btn-xs text-error"
                        title="Remove from wishlist"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Floating Toast */}
        {toast && (
          <div className="toast toast-top toast-end z-50 mt-16">
            <div
              role="alert"
              className={`alert shadow-lg ${
                toast.type === 'success' ? 'alert-success text-white' : 'alert-error text-white'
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
