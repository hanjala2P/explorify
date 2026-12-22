import React, { lazy, Suspense } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import RootLayout from '../Layout/RootLayout';
import RouteErrorBoundary from './RouteErrorBoundary';

// Public Pages
import Home from '../Pages/Home/Home';
import Rooms from '../Pages/Rooms/Rooms';
import RoomDetails from '../Pages/RoomDetails/RoomDetails';
import SavedStays from '../Pages/SavedStays/SavedStays';
import NotFound from '../Pages/NotFound/NotFound';

// Auth Pages
import Login from '../Pages/Auth/Login';
import Register from '../Pages/Auth/Register';

// Guards & Core Protected Pages
import ProtectedRoute from './ProtectedRoute';
import RoleRoute from './RoleRoute';
import Profile from '../Pages/Profile/Profile';
import Booking from '../Pages/Booking/Booking';
import MyBookings from '../Pages/MyBookings/MyBookings';
import BookingInvoice from '../Pages/Booking/BookingInvoice';

// Lazy-loaded Workspaces
const AdminDashboard = lazy(() => import('../Pages/Admin/AdminDashboard'));
const ManagerDashboard = lazy(() => import('../Pages/Staff/ManagerDashboard'));
const ReceptionistDashboard = lazy(() => import('../Pages/Staff/ReceptionistDashboard'));
const HousekeepingDashboard = lazy(() => import('../Pages/Staff/HousekeepingDashboard'));

const withSuspense = (node) => (
  <Suspense
    fallback={
      <div
        role="status"
        aria-live="polite"
        className="mx-auto max-w-5xl px-4 py-12 text-sm text-base-content/70"
      >
        Loading workspace...
      </div>
    }
  >
    {node}
  </Suspense>
);

export const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    errorElement: <RouteErrorBoundary />,
    children: [
      // Public Routes
      { index: true, element: <Home /> },
      { path: 'rooms', element: <Rooms /> },
      { path: 'rooms/:id', element: <RoomDetails /> },
      { path: 'saved', element: <SavedStays /> },
      { path: 'wishlist', element: <SavedStays /> },

      // Auth Routes
      { path: 'login', element: <Login /> },
      { path: 'register', element: <Register /> },

      // User Protected Routes
      {
        path: 'profile',
        element: (
          <ProtectedRoute>
            <Profile />
          </ProtectedRoute>
        ),
      },
      {
        path: 'booking',
        element: (
          <ProtectedRoute>
            <Booking />
          </ProtectedRoute>
        ),
      },
      {
        path: 'booking/:roomId',
        element: (
          <ProtectedRoute>
            <Booking />
          </ProtectedRoute>
        ),
      },
      {
        path: 'my-bookings',
        element: (
          <ProtectedRoute>
            <MyBookings />
          </ProtectedRoute>
        ),
      },
      {
        path: 'my-bookings/:bookingId/invoice',
        element: (
          <ProtectedRoute>
            <BookingInvoice />
          </ProtectedRoute>
        ),
      },

      // Staff & Admin Workspaces
      {
        path: 'admin',
        element: (
          <RoleRoute allowedRoles={['ADMIN']}>
            {withSuspense(<AdminDashboard />)}
          </RoleRoute>
        ),
      },
      {
        path: 'manager',
        element: (
          <RoleRoute allowedRoles={['ADMIN', 'MANAGER']}>
            {withSuspense(<ManagerDashboard />)}
          </RoleRoute>
        ),
      },
      {
        path: 'receptionist',
        element: (
          <RoleRoute allowedRoles={['ADMIN', 'MANAGER', 'RECEPTIONIST']}>
            {withSuspense(<ReceptionistDashboard />)}
          </RoleRoute>
        ),
      },
      {
        path: 'housekeeping',
        element: (
          <RoleRoute allowedRoles={['ADMIN', 'MANAGER', 'HOUSEKEEPING']}>
            {withSuspense(<HousekeepingDashboard />)}
          </RoleRoute>
        ),
      },

      // 404 Catch-All
      { path: '*', element: <NotFound /> },
    ],
  },
]);
