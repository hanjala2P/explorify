import { normalizeRole } from "../api/userApi";

export const ROLE_HOME_ROUTE = {
  ADMIN: "/admin",
  MANAGER: "/manager",
  RECEPTIONIST: "/receptionist",
  HOUSEKEEPING: "/housekeeping",
  GUEST: "/",
};

export const ROLE_PERMISSIONS = {
  ADMIN: ["overview", "rooms", "properties", "categories", "bookings", "users"],
  MANAGER: ["overview", "rooms", "properties", "categories", "bookings"],
  RECEPTIONIST: ["overview", "bookings", "rooms"],
  HOUSEKEEPING: ["tasks", "rooms"],
  GUEST: ["bookings", "wishlist", "profile"],
};

export function getRoleHomeRoute(role) {
  const normalized = normalizeRole(role);
  return ROLE_HOME_ROUTE[normalized] || "/";
}

export function canAccessTab(role, tabId) {
  const normalized = normalizeRole(role);
  const allowed = ROLE_PERMISSIONS[normalized] || [];
  return allowed.includes(tabId);
}
