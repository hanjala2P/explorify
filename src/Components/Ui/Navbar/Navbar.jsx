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

const STAFF_ROLES = ['admin', 'manager', 'receptionist', 'room-keeper', 'housekeeping'];
const WISHLIST_PATH = '/wishlist';

const getDashboardPath = (role) => {
  switch ((role || '').toLowerCase()) {
    case 'admin':
      return '/admin';
    case 'manager':
      return '/manager';
    case 'receptionist':
      return '/receptionist';
    case 'room-keeper':
    case 'housekeeping':
      return '/housekeeping';
    default:
      return '/';
  }
};

const getRoleBadge = (role) => {
  switch (role) {
    case 'admin':
      return { label: 'Admin', className: 'badge-error' };
    case 'manager':
      return { label: 'Manager', className: 'badge-primary' };
    case 'receptionist':
      return { label: 'Receptionist', className: 'badge-info' };
    case 'room-keeper':
    case 'housekeeping':
      return { label: 'Room Keeper', className: 'badge-warning' };
    default:
      return { label: 'Guest', className: 'badge-ghost' };
  }
};

const getNavLinksByRole = (role) => {
  const normalized = (role || 'guest').toLowerCase();
  const dashboardPath = getDashboardPath(normalized);

  if (normalized === 'admin' || normalized === 'manager') {
    return [
      { name: 'Home', path: '/', icon: Home },
      { name: 'Dashboard', path: dashboardPath, icon: LayoutDashboard },
      { name: 'Rooms', path: '/rooms', icon: BedDouble },
      { name: 'Bookings', path: '/my-bookings', icon: BookmarkCheck },
    ];
  }

  if (
    normalized === 'receptionist' ||
    normalized === 'room-keeper' ||
    normalized === 'housekeeping'
  ) {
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
  const [theme, setTheme] = useState(() => localStorage.getItem('explorify-theme') || 'light');

  const userRole = (user?.role || 'guest').toLowerCase();
  const isStaff = isAuthenticated && STAFF_ROLES.includes(userRole);
  const dashboardPath = getDashboardPath(userRole);
  const roleBadge = getRoleBadge(userRole);
  const navLinks = getNavLinksByRole(isAuthenticated ? userRole : 'guest');
  const wishlistCount = Array.isArray(wishlist) ? wishlist.length : 0;

  const displayName = user?.fullName || user?.name || user?.email?.split('@')[0] || 'User';
  const fallbackPhoto =
    typeof window !== 'undefined' ? sessionStorage.getItem('googlePhotoURL') || '' : '';
  const avatarUrl = user?.avatar || user?.photoURL || fallbackPhoto;
  const initials = displayName.charAt(0).toUpperCase();

  useEffect(() => {
    setAvatarFailed(false);
  }, [avatarUrl]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('explorify-theme', theme);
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
    sessionStorage.removeItem('googlePhotoURL');
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="sticky top-0 z-50 border-b border-base-300/70 bg-base-100/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand Logo */}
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

        {/* Desktop Nav Links (Role-Based) */}
        <nav className="hidden items-center gap-2 md:flex">
          {navLinks.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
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

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          {/* Quick Search */}
          <button
            type="button"
            onClick={() => {
              setSearchOpen((prev) => !prev);
              setMobileMenuOpen(false);
              setProfileOpen(false);
            }}
            aria-label="Search stays"
            className={`btn btn-ghost btn-sm gap-1.5 rounded-xl border ${
              searchOpen
                ? 'border-primary bg-primary/10 text-primary'
                : 'border-base-300 bg-base-200/60'
            }`}
          >
            <Search className="h-4 w-4" />
            <span className="hidden text-xs font-medium sm:inline">Search</span>
          </button>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="btn btn-ghost btn-sm btn-square rounded-xl border border-base-300 bg-base-200/60"
          >
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>

          {/* Auth / Profile Menu */}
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
                <div className="absolute right-0 z-50 mt-2 w-60 rounded-2xl border border-base-300 bg-base-100 p-2 shadow-xl">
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
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 hover:bg-base-200"
                    >
                      <UserIcon className="h-4 w-4 text-primary" />
                      Profile
                    </Link>

                    {isStaff ? (
                      <Link
                        to={dashboardPath}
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
                          onClick={() => setProfileOpen(false)}
                          className="flex items-center gap-2 rounded-xl px-3 py-2 hover:bg-base-200"
                        >
                          <BookmarkCheck className="h-4 w-4 text-primary" />
                          My Bookings
                        </Link>
                        <Link
                          to={WISHLIST_PATH}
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

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen((prev) => !prev);
              setSearchOpen(false);
              setProfileOpen(false);
            }}
            aria-label="Toggle menu"
            className="btn btn-ghost btn-sm btn-square rounded-xl md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Expandable Search Bar */}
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

      {/* Mobile Nav Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-base-300/70 bg-base-100 px-4 py-4 md:hidden">
          <div className="flex flex-col gap-1.5">
            {navLinks.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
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
