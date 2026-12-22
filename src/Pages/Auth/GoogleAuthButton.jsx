import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const ROLE_REDIRECT_MAP = {
  ADMIN: '/admin',
  MANAGER: '/manager',
  RECEPTIONIST: '/receptionist',
  HOUSEKEEPING: '/housekeeping',
  ROOM_KEEPER: '/housekeeping',
  'ROOM-KEEPER': '/housekeeping',
  GUEST: '/',
};

const STAFF_PREFIX_ROLES = {
  '/admin': ['ADMIN'],
  '/manager': ['ADMIN', 'MANAGER'],
  '/receptionist': ['ADMIN', 'MANAGER', 'RECEPTIONIST'],
  '/housekeeping': ['ADMIN', 'MANAGER', 'HOUSEKEEPING', 'ROOM_KEEPER', 'ROOM-KEEPER'],
};

const normalizeRole = (role) => String(role || 'GUEST').trim().toUpperCase();

const isSafeInternalPath = (path) =>
  typeof path === 'string' && path.startsWith('/') && !path.startsWith('//');

const resolveRedirectTarget = (explicitFrom, role) => {
  const normalizedRole = normalizeRole(role);
  const roleDefault = ROLE_REDIRECT_MAP[normalizedRole] || '/';

  if (!isSafeInternalPath(explicitFrom)) return roleDefault;

  const matchedStaffPrefix = Object.keys(STAFF_PREFIX_ROLES).find((prefix) =>
    explicitFrom.startsWith(prefix)
  );
  if (matchedStaffPrefix) {
    const allowedRoles = STAFF_PREFIX_ROLES[matchedStaffPrefix];
    return allowedRoles.includes(normalizedRole) ? explicitFrom : roleDefault;
  }

  return explicitFrom;
};

const GoogleAuthButton = ({
  label = 'Continue with Google',
  disabled = false,
  className = 'btn btn-outline w-full gap-2 font-semibold',
}) => {
  const { user, loginWithGoogle } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const explicitFrom = location.state?.from?.pathname;
  const [loading, setLoading] = useState(false);

  const handleGoogle = async () => {
    if (disabled || loading) return;
    setLoading(true);
    try {
      const res = await loginWithGoogle();
      const role =
        res?.user?.role ??
        res?.data?.user?.role ??
        res?.role ??
        user?.role;
      const target = resolveRedirectTarget(explicitFrom, role);
      toast.success('Signed in with Google!', 'Welcome');
      navigate(target, { replace: true });
    } catch {
      toast.error('Google sign-in failed. Please try again.', 'Google Auth Failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      disabled={disabled || loading}
      onClick={handleGoogle}
      className={className}
    >
      {loading ? 'Connecting Google...' : label}
    </button>
  );
};

export default GoogleAuthButton;
