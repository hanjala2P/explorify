import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Compass,
  Menu,
  X,
  Sun,
  Moon,
  Search,
  ArrowRight,
  LogOut,
  BookmarkCheck,
  User as UserIcon,
  Heart,
  LayoutDashboard,
  Home,
  BedDouble,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { useWishlist } from '../../../hooks/useWishlist';

const WISHLIST_PATH = '/wishlist';
const GOOGLE_PHOTO_KEY = 'googlePhotoURL';

const ROLE_ALIASES = {
  'ROOM-KEEPER': 'HOUSEKEEPING',
  ROOM_KEEPER: 'HOUSEKEEPING',
  USER: 'GUEST',
};

const STAFF_ROLES = new Set(['ADMIN', 'MANAGER', 'RECEPTIONIST', 'HOUSEKEEPING']);

const canonicalRole = (role) => {
  const normalized = String(role || 'GUEST').trim().toUpperCase();
  return ROLE_ALIASES[normalized] || normalized;
};

const isSafeHttpUrl = (value) => {
  if (typeof value !== 'string' || !value.trim()) return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

const getSavedGooglePhoto = () => {
  if (typeof window === 'undefined') return '';
  try {
    const raw = sessionStorage.getItem(GOOGLE_PHOTO_KEY) || '';
    return isSafeHttpUrl(raw) ? raw : '';
  } catch {
    return '';
  }
};

const clearSavedGooglePhoto = () => {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.removeItem(GOOGLE_PHOTO_KEY);
  } catch {
    // Ignore storage errors
  }
};

const getDashboardPath = (role) => {
  switch (canonicalRole(role)) {
    case 'ADMIN':
      return '/admin';
    case 'MANAGER':
      return '/manager';
    case 'RECEPTIONIST':
      return '/receptionist';
    case 'HOUSEKEEPING':
      return '/housekeeping';
    default:
      return '/';
  }
};

const getRoleBadge = (role) => {
  switch (canonicalRole(role)) {
    case 'ADMIN':
      return { label: 'Admin', className: 'badge-error' };
    case 'MANAGER':
      return { label: 'Manager', className: 'badge-primary' };
    case 'RECEPTIONIST':
      return { label: 'Receptionist', className: 'badge-info' };
    case 'HOUSEKEEPING':
      return { label: 'Room Keeper', className: 'badge-warning' };
    default:
      return { label: 'Guest', className: 'badge-ghost' };
  }
};

const getNavLinksByRole = (role) => {
  const normalized = canonicalRole(role);
  const dashboardPath = getDashboardPath(normalized);

  if (normalized === 'ADMIN' || normalized === 'MANAGER') {
    return [
      { name: 'Home', path: '/', icon: Home },
      { name: 'Dashboard', path: dashboardPath, icon: LayoutDashboard },
      { name: 'Rooms', path: '/rooms', icon: BedDouble },
      { name: 'Bookings', path: '/my-bookings', icon: BookmarkCheck },
    ];
  }

  if (normalized === 'RECEPTIONIST' || normalized === 'HOUSEKEEPING') {
    return [
      { name: 'Home', path: '/', icon: Home },
      { name: 'Staff Panel', path: dashboardPath, icon: ShieldCheck },
      { name: 'Rooms', path: '/rooms', icon: BedDouble },
    ];
  }

  return [
    { name: 'Home', path: '/', icon: Home },
    { name: 'Rooms', path: '/rooms', icon: BedDouble },
    { name: 'Wishlist', path: WISHLIST_PATH, icon: Heart, hasCount: true },
    { name: 'My Bookings', path: '/my-bookings', icon: BookmarkCheck },
  ];
};

const Navbar = () => {
  const navigate = useNavigate();
  const searchInputRef = useRef(null);
  const profileRef = useRef(null);

  const { user, isAuthenticated, loading, logout } = useAuth();
  const { wishlist = [], syncing = false } = useWishlist();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('explorify-theme') || 'light';
    } catch {
      return 'light';
    }
  });

  const userRole = canonicalRole(user?.role);
  const isStaff = isAuthenticated && STAFF_ROLES.has(userRole);
  const dashboardPath = getDashboardPath(userRole);
  const roleBadge = getRoleBadge(userRole);
  const navLinks = getNavLinksByRole(isAuthenticated ? userRole : 'GUEST');
  const wishlistCount = Array.isArray(wishlist) ? wishlist.length : 0;

  const displayName = user?.fullName || user?.name || user?.email?.split('@')[0] || 'User';
  const candidateAvatar = user?.avatar || user?.photoURL || getSavedGooglePhoto();
  const avatarUrl = isSafeHttpUrl(candidateAvatar) ? candidateAvatar : '';
  const initials = displayName.charAt(0).toUpperCase();

  useEffect(() => {
    setAvatarFailed(false);
  }, [avatarUrl]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('explorify-theme', theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setMobileMenuOpen(false);
        setProfileOpen(false);
      }
    };
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = searchTerm.trim();
    setSearchOpen(false);
    setMobileMenuOpen(false);
    if (trimmed) {
      navigate(`/rooms?location=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/rooms');
    }
  };

  const handleLogout = async () => {
    setProfileOpen(false);
    setMobileMenuOpen(false);
    clearSavedGooglePhoto();
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="sticky top-0 z-50 border-b border-base-300/70 bg-base-100/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2 text-lg font-bold tracking-tight">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-content">
            <Compass className="h-5 w-5" />
          </span>
          <span>Explorify</span>
          {isStaff && (
            <span className={`badge badge-xs font-semibold ${roleBadge.className}`}>
              {roleBadge.label}
            </span>
          )}
        </Link>

        <nav className="hidden items-center gap-2 md:flex">
          {navLinks.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={`${item.path}-${item.name}`}
                to={item.path}
                end={item.path === '/'}
                className={({ isActive }) =>
                  `inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-primary/10 font-semibold text-primary'
                      : 'text-base-content/75 hover:bg-base-200/70 hover:text-primary'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.name}</span>
                {item.hasCount && (
                  <span className="ml-1 inline-flex items-center gap-1">
                    {syncing && (
                      <span className="loading loading-ring loading-xs text-primary" />
                    )}
                    <span
                      className={`badge badge-xs font-semibold ${
                        wishlistCount > 0 ? 'badge-primary' : 'badge-ghost'
                      }`}
                    >
                      {wishlistCount}
                    </span>
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSearchOpen((prev) => !prev);
              setMobileMenuOpen(false);
              setProfileOpen(false);
            }}
            aria-label="Search stays"
            aria-expanded={searchOpen}
            className={`btn btn-ghost btn-sm gap-1.5 rounded-xl border ${
              searchOpen
                ? 'border-primary bg-primary/10 text-primary'
                : 'border-base-300 bg-base-200/60'
            }`}
          >
            <Search className="h-4 w-4" />
            <span className="hidden text-xs font-medium sm:inline">Search</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="btn btn-ghost btn-sm btn-square rounded-xl border border-base-300 bg-base-200/60"
          >
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>

          {loading ? (
            <div className="h-9 w-24 animate-pulse rounded-xl bg-base-300" />
          ) : !isAuthenticated ? (
            <div className="hidden items-center gap-2 sm:flex">
              <Link to="/login" className="btn btn-ghost btn-sm rounded-xl">
                Login
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm rounded-xl">
                Register
              </Link>
            </div>
          ) : (
            <div ref={profileRef} className="relative">
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={profileOpen}
                onClick={() => {
                  setProfileOpen((prev) => !prev);
                  setSearchOpen(false);
                }}
                className="flex items-center gap-2 rounded-xl border border-base-300 bg-base-200/70 px-2.5 py-1.5 text-sm font-medium transition hover:border-primary/50"
              >
                {avatarUrl && !avatarFailed ? (
                  <img
                    src={avatarUrl}
                    alt={displayName}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarFailed(true)}
                    className="h-6 w-6 rounded-lg object-cover"
                  />
                ) : (
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-primary text-xs font-bold text-primary-content">
                    {initials}
                  </span>
                )}
                <span className="hidden max-w-[120px] truncate sm:inline">{displayName}</span>
              </button>

              {profileOpen && (
                <div
                  role="menu"
                  className="absolute right-0 z-50 mt-2 w-60 rounded-2xl border border-base-300 bg-base-100 p-2 shadow-xl"
                >
                  <div className="border-b border-base-200 px-3 py-2.5">
                    <p className="truncate text-sm font-semibold">{displayName}</p>
                    <p className="truncate text-xs text-base-content/65">{user?.email}</p>
                    <span className={`badge badge-xs mt-1.5 font-semibold ${roleBadge.className}`}>
                      {roleBadge.label}
                    </span>
                  </div>

                  <div className="mt-1 flex flex-col gap-1 text-sm">
                    <Link
                      to="/profile"
                      role="menuitem"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 hover:bg-base-200"
                    >
                      <UserIcon className="h-4 w-4 text-primary" />
                      Profile
                    </Link>

                    {isStaff ? (
                      <Link
                        to={dashboardPath}
                        role="menuitem"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2 rounded-xl px-3 py-2 hover:bg-base-200"
                      >
                        <LayoutDashboard className="h-4 w-4 text-primary" />
                        Dashboard
                      </Link>
                    ) : (
                      <>
                        <Link
                          to="/my-bookings"
                          role="menuitem"
                          onClick={() => setProfileOpen(false)}
                          className="flex items-center gap-2 rounded-xl px-3 py-2 hover:bg-base-200"
                        >
                          <BookmarkCheck className="h-4 w-4 text-primary" />
                          My Bookings
                        </Link>
                        <Link
                          to={WISHLIST_PATH}
                          role="menuitem"
                          onClick={() => setProfileOpen(false)}
                          className="flex items-center justify-between rounded-xl px-3 py-2 hover:bg-base-200"
                        >
                          <span className="flex items-center gap-2">
                            <Heart className="h-4 w-4 text-rose-500" />
                            Wishlist
                          </span>
                          <span className="ml-auto flex items-center gap-1.5">
                            {syncing && (
                              <span className="loading loading-spinner loading-xs text-primary" />
                            )}
                            <span className="badge badge-primary badge-xs font-semibold">
                              {wishlistCount}
                            </span>
                          </span>
                        </Link>
                      </>
                    )}

                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-left text-error hover:bg-error/10"
                    >
                      <LogOut className="h-4 w-4" />
                      Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen((prev) => !prev);
              setSearchOpen(false);
              setProfileOpen(false);
            }}
            aria-label="Toggle menu"
            aria-expanded={mobileMenuOpen}
            className="btn btn-ghost btn-sm btn-square rounded-xl md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {searchOpen && (
        <div className="border-t border-base-300/70 bg-base-100 px-4 py-3 sm:px-6 lg:px-8">
          <form onSubmit={handleSearchSubmit} className="mx-auto flex max-w-2xl gap-2">
            <input
              ref={searchInputRef}
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search city, hotel, or destination..."
              className="input input-bordered input-sm flex-1 rounded-xl"
            />
            <button type="submit" className="btn btn-primary btn-sm gap-1 rounded-xl">
              Go <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}

      {mobileMenuOpen && (
        <div className="border-t border-base-300/70 bg-base-100 px-4 py-4 md:hidden">
          <div className="flex flex-col gap-1.5">
            {navLinks.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={`${item.path}-${item.name}`}
                  to={item.path}
                  end={item.path === '/'}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center rounded-xl px-3 py-2 text-sm font-medium ${
                      isActive ? 'bg-primary/10 text-primary' : 'hover:bg-base-200'
                    }`
                  }
                >
                  <span className="flex items-center gap-2">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.name}</span>
                  </span>
                  {item.hasCount && (
                    <span className="ml-auto flex items-center gap-1.5">
                      {syncing && (
                        <span className="loading loading-spinner loading-xs text-primary" />
                      )}
                      <span
                        className={`badge badge-xs font-semibold ${
                          wishlistCount > 0 ? 'badge-primary' : 'badge-ghost'
                        }`}
                      >
                        {wishlistCount}
                      </span>
                    </span>
                  )}
                </NavLink>
              );
            })}

            {!isAuthenticated ? (
              <div className="mt-2 flex gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="btn btn-ghost btn-sm flex-1 rounded-xl border border-base-300"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="btn btn-primary btn-sm flex-1 rounded-xl"
                >
                  Register
                </Link>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleLogout}
                className="btn btn-outline btn-error btn-sm mt-2 rounded-xl"
              >
                Logout
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
