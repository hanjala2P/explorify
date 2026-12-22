import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShieldX, ArrowLeft, LayoutDashboard } from 'lucide-react';


import { useAuth } from '../../context/AuthContext';
import { getRoleHomeRoute } from '../../routes/RoleRoute';

export default function UnauthorizedAccess({
  title = 'Unauthorized Access',
  message = 'You are not allowed to view this page or another user’s data.',
  requiredRoles = [],
}) {
  const { user } = useAuth();
  const location = useLocation();
  const homePath = user ? getRoleHomeRoute(user.role) : '/';

  return (
    <div className="mx-auto flex min-h-[65vh] max-w-xl items-center justify-center px-4 py-12">
      <div className="w-full rounded-2xl border border-error/30 bg-base-100 p-7 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-error/15 text-error">
          <ShieldX className="h-7 w-7" />
        </div>
        <p className="text-[11px] font-bold uppercase tracking-widest text-error">
          403 · Not Allowed
        </p>
        <h1 className="mt-1 text-2xl font-bold">{title}</h1>
        <p className="mt-2 text-sm text-base-content/70">{message}</p>

        {requiredRoles.length > 0 && (
          <p className="mt-3 text-xs text-base-content/60">
            Allowed role(s):{' '}
            <span className="font-semibold text-base-content">
              {requiredRoles.join(', ')}
            </span>
          </p>
        )}

        <p className="mt-2 font-mono text-[11px] text-base-content/50">
          Blocked path: {location.pathname}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <Link to={homePath} className="btn btn-primary btn-sm gap-1.5">
            <LayoutDashboard className="h-4 w-4" />
            My Workspace
          </Link>
          <Link to="/" className="btn btn-ghost btn-sm gap-1.5 border border-base-300">
            <ArrowLeft className="h-4 w-4" />
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}
