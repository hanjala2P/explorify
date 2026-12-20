export const ADMIN_TABS = ['overview', 'bookings', 'rooms', 'staff'];

const ROLE_TAB_MAP = {
  admin: ['overview', 'bookings', 'rooms', 'staff'],
  manager: ['overview', 'bookings', 'rooms', 'staff'],
  receptionist: ['overview', 'bookings'],
  'room-keeper': ['overview', 'rooms'],
};

export const normalizeRole = (role) => (role || 'guest').toLowerCase();

export const getAllowedTabs = (role) => {
  const normalized = normalizeRole(role);
  return ROLE_TAB_MAP[normalized] || [];
};

export const getRoomPermissions = (role) => {
  const normalized = normalizeRole(role);
  return {
    canViewRooms: ['admin', 'manager', 'room-keeper'].includes(normalized),
    canAddRoom: ['admin', 'manager'].includes(normalized),
    canEditRoom: ['admin', 'manager'].includes(normalized),
    canDeleteRoom: ['admin', 'manager'].includes(normalized),
    canUpdateHousekeeping: ['admin', 'manager', 'room-keeper'].includes(normalized),
  };
};

export const getBookingPermissions = (role) => {
  const normalized = normalizeRole(role);
  return {
    canViewBookings: ['admin', 'manager', 'receptionist'].includes(normalized),
    canUpdateBookingStatus: ['admin', 'manager', 'receptionist'].includes(normalized),
  };
};

export const getStaffPermissions = (role) => {
  const normalized = normalizeRole(role);
  return {
    canManageStaff: ['admin', 'manager'].includes(normalized),
  };
};
