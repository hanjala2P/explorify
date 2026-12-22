import React from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ShieldX, ArrowLeft, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const ROLE_ALIASES = {
  'ROOM-KEEPER': 'HOUSEKEEPING',
  ROOM_KEEPER: 'HOUSEKEEPING',
  USER: 'GUEST',
};

export const ROLE_WORKSPACE_MAP = {
  ADMIN: '/admin',
  MANAGER: '/manager',
  RECEPTIONIST: '/receptionist',
  HOUSEKEEPING: '/housekeeping',
  GUEST: '/my-bookings',
};

export const canonicalizeRole = (rawRole) => {
  const normalized = String(rawRole || '').trim().toUpperCase();
  return ROLE_ALIASES[normalized] || normalized;
};

export const normalizeUserRole = (user) => {
  const raw =
    user?.role ||
    user?.userRole ||
    user?.data?.role ||
    (Array.isArray(user?.roles) ? user.roles[0] : '') ||
    '';
  return canonicalizeRole(raw);
};

export const getRoleHomeRoute = (userOrRole) => {
  const role =
    typeof userOrRole === 'string'
      ? canonicalizeRole(userOrRole)
      : normalizeUserRole(userOrRole);
  return ROLE_WORKSPACE_MAP[role] || '/';
};

export function UnauthorizedView({
  title = 'Unauthorized Access',
  message = 'Not allowed: you do not have permission to view this resource.',
}) {
  const { user } = useAuth();
  const homePath = getRoleHomeRoute(user);

  return (
    <div className="mx-auto flex min-h-[65vh] max-w-xl items-center justify-center px-4 py-12">
      <div className="w-full rounded-3xl border border-error/30 bg-base-100 p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-error/15 text-error">
          <ShieldX className="h-7 w-7" />
        </div>
        <p className="text-[11px] font-bold uppercase tracking-widest text-error">
          403 · Not Allowed
        </p>
        <h1 className="mt-1 text-2xl font-bold">{title}</h1>
        <p className="mt-2 text-sm text-base-content/70">{message}</p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <Link to={homePath} className="btn btn-primary btn-sm gap-1.5 rounded-xl">
            <LayoutDashboard className="h-4 w-4" />
            My Workspace
          </Link>
          <Link
            to="/"
            className="btn btn-ghost btn-sm gap-1.5 rounded-xl border border-base-300"
          >
            <ArrowLeft className="h-4 w-4" />
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function RoleRoute({
  allowedRoles = [],
  blockedRoles = [],
  requireOwner = null,
  children,
}) {
  const { user, isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <span className="loading loading-spinner loading-lg text-primary" />
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const role = normalizeUserRole(user);
  const blocked = blockedRoles.map(canonicalizeRole);
  const allowed = allowedRoles.map(canonicalizeRole);

  if (blocked.includes(role) || (allowed.length > 0 && !allowed.includes(role))) {
    return <UnauthorizedView />;
  }

  if (requireOwner && role !== 'ADMIN' && role !== 'MANAGER') {
    const currentId = String(user?.id ?? user?._id ?? '').trim();
    const currentEmail = String(user?.email ?? '').trim().toLowerCase();
    const ownerId = String(requireOwner?.ownerId ?? '').trim();
    const ownerEmail = String(requireOwner?.ownerEmail ?? '').trim().toLowerCase();

    const ok =
      (currentId && ownerId && currentId === ownerId) ||
      (currentEmail && ownerEmail && currentEmail === ownerEmail);

    if (!ok) {
      return (
        <UnauthorizedView
          title="Not Allowed"
          message="You can only access records that belong to your account."
        />
      );
    }
  }

  return children;
}
