import React, { useEffect, useMemo, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { LayoutDashboard, CheckCircle2, Pencil } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useBookings } from '../../hooks/useBookings';
import AdminStats from '../../Components/Admin/AdminStats';
import AdminBookingsTab from '../../Components/Admin/AdminBookingsTab';
import AdminRoomsTab from '../../Components/Admin/AdminRoomsTab';
import AdminRolesTab from '../../Components/Admin/AdminRolesTab';
import {
  getAllowedTabs,
  getBookingPermissions,
  getRoomPermissions,
  getStaffPermissions,
  normalizeRole,
} from '../../utils/adminPermissions';
import RoomEditModal from './RoomEditModal';

const ADMIN_ROOMS_KEY = 'explorify-admin-rooms';
const ADMIN_STAFF_KEY = 'explorify-admin-staff';

const defaultRooms = [
  {
    id: 'deluxe-king-suite',
    title: 'Deluxe King Suite',
    type: 'Hotel Suite',
    location: 'Dhaka, Bangladesh',
    price: 120,
    guests: 2,
    beds: '1 King Bed',
    rating: 4.9,
    available: true,
    housekeepingStatus: 'Clean',
    image:
      'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'social-hostel-pod',
    title: 'Social Hostel Pod',
    type: 'Hostel Stay',
    location: 'Chattogram, Bangladesh',
    price: 28,
    guests: 1,
    beds: '1 Pod Bunk',
    rating: 4.7,
    available: true,
    housekeepingStatus: 'Clean',
    image:
      'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80',
  },
];

const defaultStaff = [
  { id: 'st-1', name: 'MD Hanjala', email: 'mdhanjala016pc@gmail.com', role: 'admin' },
  { id: 'st-2', name: 'Sadia Islam', email: 'sadia@explorify.stay', role: 'manager' },
  { id: 'st-3', name: 'Mehedi Hasan', email: 'mehedi@explorify.stay', role: 'receptionist' },
  { id: 'st-4', name: 'Rony Mia', email: 'rony@explorify.stay', role: 'room-keeper' },
];

const TAB_META = {
  bookings: { label: 'Bookings', countKey: 'bookings' },
  rooms: { label: 'Manage Rooms', countKey: 'rooms' },
  roles: { label: 'Staff & Roles', countKey: 'roles' },
};

const loadFromStorage = (key, fallback) => {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
};

const AdminDashboard = () => {
  const { user } = useAuth();
  const { data: bookings = [] } = useBookings();

  const role = normalizeRole(user?.role);
  const allowedTabs = useMemo(
    () => getAllowedTabs(role).filter((tab) => tab !== 'overview'),
    [role]
  );
  const bookingPerms = useMemo(() => getBookingPermissions(role), [role]);
  const roomPerms = useMemo(() => getRoomPermissions(role), [role]);
  const staffPerms = useMemo(() => getStaffPermissions(role), [role]);

  const [activeTab, setActiveTab] = useState(() => allowedTabs[0] || 'bookings');
  const [rooms, setRooms] = useState(() => loadFromStorage(ADMIN_ROOMS_KEY, defaultRooms));
  const [members, setMembers] = useState(() => loadFromStorage(ADMIN_STAFF_KEY, defaultStaff));
  const [bookingOverrides, setBookingOverrides] = useState({});
  const [editingRoom, setEditingRoom] = useState(null);
  const [toastMsg, setToastMsg] = useState('');

  useEffect(() => {
    if (allowedTabs.length > 0 && !allowedTabs.includes(activeTab)) {
      setActiveTab(allowedTabs[0]);
    }
  }, [allowedTabs, activeTab]);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 2500);
  };

  const mergedBookings = useMemo(
    () =>
      bookings.map((b) =>
        bookingOverrides[b.id] ? { ...b, status: bookingOverrides[b.id] } : b
      ),
    [bookings, bookingOverrides]
  );

  const stats = useMemo(() => {
    const confirmed = mergedBookings.filter((b) => b.status === 'Confirmed').length;
    const revenue = mergedBookings
      .filter((b) => b.status !== 'Cancelled')
      .reduce((sum, b) => sum + Number(b.totalAmount || 0), 0);
    return {
      totalRooms: rooms.length,
      totalBookings: mergedBookings.length,
      confirmed,
      revenue,
    };
  }, [rooms, mergedBookings]);

  const handleStatusChange = (bookingId, newStatus) => {
    if (!bookingPerms.canUpdateBookingStatus) return;

    setBookingOverrides((prev) => ({ ...prev, [bookingId]: newStatus }));
    try {
      const saved = JSON.parse(localStorage.getItem('explorify-bookings') || '[]');
      if (Array.isArray(saved) && saved.length > 0) {
        const updated = saved.map((b) =>
          b.id === bookingId ? { ...b, status: newStatus } : b
        );
        localStorage.setItem('explorify-bookings', JSON.stringify(updated));
      }
    } catch {
      // keep UI override
    }
    showToast(`Booking #${bookingId} marked as ${newStatus}`);
  };

  const handleAddRoom = (newRoom) => {
    if (!roomPerms.canAddRoom) return;
    const normalizedRoom = {
      available: true,
      housekeepingStatus: 'Clean',
      ...newRoom,
    };
    const updated = [normalizedRoom, ...rooms];
    setRooms(updated);
    localStorage.setItem(ADMIN_ROOMS_KEY, JSON.stringify(updated));
    showToast('New room added successfully!');
  };

  const handleSaveEditedRoom = (roomId, updatedRoom) => {
    if (!roomPerms.canEditRoom && !roomPerms.canUpdateHousekeeping) return;
    const updated = rooms.map((r) =>
      String(r.id) === String(roomId) ? { ...r, ...updatedRoom } : r
    );
    setRooms(updated);
    localStorage.setItem(ADMIN_ROOMS_KEY, JSON.stringify(updated));
    setEditingRoom(null);
    showToast(
      roomPerms.canEditRoom
        ? `Updated ${updatedRoom.title || 'room'}.`
        : `Housekeeping updated to ${updatedRoom.housekeepingStatus}.`
    );
  };

  const handleDeleteRoom = (id) => {
    if (!roomPerms.canDeleteRoom) return;
    const updated = rooms.filter((r) => r.id !== id);
    setRooms(updated);
    localStorage.setItem(ADMIN_ROOMS_KEY, JSON.stringify(updated));
    showToast('Room removed.');
  };

  const handleRoleChange = (memberId, newRole) => {
    if (!staffPerms.canManageStaff) return;
    const updated = members.map((m) => (m.id === memberId ? { ...m, role: newRole } : m));
    setMembers(updated);
    localStorage.setItem(ADMIN_STAFF_KEY, JSON.stringify(updated));
    showToast(`Role updated to ${newRole.replace('-', ' ')}`);
  };

  const handleAddMember = (newMember) => {
    if (!staffPerms.canManageStaff) return;
    const updated = [newMember, ...members];
    setMembers(updated);
    localStorage.setItem(ADMIN_STAFF_KEY, JSON.stringify(updated));
    showToast(`${newMember.name} assigned as ${newMember.role.replace('-', ' ')}`);
  };

  const handleRemoveMember = (id) => {
    if (!staffPerms.canManageStaff) return;
    const updated = members.filter((m) => m.id !== id);
    setMembers(updated);
    localStorage.setItem(ADMIN_STAFF_KEY, JSON.stringify(updated));
    showToast('Team member removed.');
  };

  const getTabCount = (countKey) => {
    if (countKey === 'bookings') return mergedBookings.length;
    if (countKey === 'rooms') return rooms.length;
    if (countKey === 'roles') return members.length;
    return 0;
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
                <LayoutDashboard className="h-3.5 w-3.5" />
                Host & Admin Console
              </p>
              <span className="badge badge-outline badge-sm capitalize">{role.replace('-', ' ')}</span>
            </div>
            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
              Explorify Dashboard
            </h1>
            <p className="mt-1 text-sm text-base-content/70">
              Manage bookings, listed rooms, and staff roles based on your assigned permissions.
            </p>
          </div>

          {toastMsg && (
            <div className="inline-flex items-center gap-2 rounded-xl border border-success/30 bg-success/10 px-4 py-2 text-xs font-semibold text-success">
              <CheckCircle2 className="h-4 w-4" />
              {toastMsg}
            </div>
          )}
        </div>

        <AdminStats {...stats} />

        {/* Role-Based Navigation Tabs */}
        <div className="mt-8 flex flex-wrap gap-2 border-b border-base-300 pb-3">
          {allowedTabs.map((tab) => {
            const meta = TAB_META[tab];
            if (!meta) return null;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`btn btn-sm rounded-xl ${
                  activeTab === tab ? 'btn-primary' : 'btn-ghost text-base-content/75'
                }`}
              >
                {meta.label} ({getTabCount(meta.countKey)})
              </button>
            );
          })}
        </div>

        <div className="mt-6">
          {activeTab === 'bookings' && bookingPerms.canViewBookings && (
            <AdminBookingsTab
              bookings={mergedBookings}
              onStatusChange={handleStatusChange}
              canUpdateStatus={bookingPerms.canUpdateBookingStatus}
            />
          )}

          {activeTab === 'rooms' && roomPerms.canViewRooms && (
            <div className="space-y-6">
              <AdminRoomsTab
                rooms={rooms}
                onAddRoom={handleAddRoom}
                onDeleteRoom={handleDeleteRoom}
                canAddRoom={roomPerms.canAddRoom}
                canDeleteRoom={roomPerms.canDeleteRoom}
              />

              {/* Quick Edit & Housekeeping Strip (works even if AdminRoomsTab doesn't render an edit button yet) */}
              {(roomPerms.canEditRoom || roomPerms.canUpdateHousekeeping) && rooms.length > 0 && (
                <div className="rounded-2xl border border-base-300 bg-base-200/40 p-5">
                  <h2 className="text-sm font-semibold uppercase tracking-wider text-base-content/70">
                    {roomPerms.canEditRoom ? 'Edit Room Details' : 'Housekeeping Readiness'}
                  </h2>
                  <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                    {rooms.map((room) => (
                      <div
                        key={room.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-base-300/80 bg-base-100 p-3.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold">{room.title}</p>
                          <p className="text-xs text-base-content/65">
                            ${room.price}/night • {room.housekeepingStatus || 'Clean'} •{' '}
                            {room.available === false ? 'Unavailable' : 'Available'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setEditingRoom(room)}
                          className="btn btn-outline btn-xs gap-1 shrink-0"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          {roomPerms.canEditRoom ? 'Edit' : 'Cleaning'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'roles' && staffPerms.canManageStaff && (
            <AdminRolesTab
              members={members}
              onRoleChange={handleRoleChange}
              onAddMember={handleAddMember}
              onRemoveMember={handleRemoveMember}
              canManageStaff={staffPerms.canManageStaff}
            />
          )}
        </div>

        <RoomEditModal
          room={editingRoom}
          isOpen={Boolean(editingRoom)}
          canEditFullDetails={roomPerms.canEditRoom}
          onClose={() => setEditingRoom(null)}
          onSave={handleSaveEditedRoom}
        />
      </div>
    </MotionConfig>
  );
};

export default AdminDashboard;
