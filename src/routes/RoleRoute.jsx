import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const ROLE_HOME_MAP = {
  ADMIN: "/admin",
  MANAGER: "/manager",
  RECEPTIONIST: "/receptionist",
  HOUSEKEEPING: "/housekeeping",
  GUEST: "/",
};

export const getRoleHomeRoute = (role) => {
  const normalized = String(role || "GUEST").trim().toUpperCase();
  return ROLE_HOME_MAP[normalized] || "/";
};

export default function RoleRoute({ allowedRoles = [], children }) {
  const { user, loading, isAuthenticated } = useAuth();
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

  const userRole = String(user.role || "GUEST").trim().toUpperCase();
  const allowed = allowedRoles.map((r) => String(r).trim().toUpperCase());

  if (allowed.length > 0 && !allowed.includes(userRole)) {
    return <Navigate to={getRoleHomeRoute(userRole)} replace />;
  }

  return children;
}
