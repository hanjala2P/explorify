import { createBrowserRouter } from 'react-router-dom';
import RootLayout from '../Layout/RootLayout';

// Public Pages
import Home from '../Pages/Home/Home';
import Rooms from '../Pages/Rooms/Rooms';
import RoomDetails from '../Pages/RoomDetails/RoomDetails';
import SavedStays from '../Pages/SavedStays/SavedStays';
import NotFound from '../Pages/NotFound/NotFound';

// Auth Pages
import Login from '../Pages/Auth/Login';
import Register from '../Pages/Auth/Register';

// Route Guards & Protected Pages
import ProtectedRoute from './ProtectedRoute';
import AdminRoute from './AdminRoute';
import RoleRoute from './RoleRoute';
import Profile from '../Pages/Profile/Profile';
import AdminDashboard from '../Pages/Admin/AdminDashboard';
import Booking from '../Pages/Booking/Booking';
import MyBookings from '../Pages/MyBookings/MyBookings';
import BookingInvoice from '../Pages/Booking/BookingInvoice';

// Staff Workspaces
import ManagerDashboard from '../Pages/Staff/ManagerDashboard';
import ReceptionistDashboard from '../Pages/Staff/ReceptionistDashboard';
import HousekeepingDashboard from '../Pages/Staff/HousekeepingDashboard';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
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

      // Admin Protected Route
      {
        path: 'admin',
        element: (
          <AdminRoute>
            <RoleRoute allowedRoles={['ADMIN']}>
              <AdminDashboard />
            </RoleRoute>
          </AdminRoute>
        ),
      },

      // Role-Based Staff Routes
      {
        path: 'manager',
        element: (
          <RoleRoute allowedRoles={['ADMIN', 'MANAGER']}>
            <ManagerDashboard />
          </RoleRoute>
        ),
      },
      {
        path: 'receptionist',
        element: (
          <RoleRoute allowedRoles={['ADMIN', 'MANAGER', 'RECEPTIONIST']}>
            <ReceptionistDashboard />
          </RoleRoute>
        ),
      },
      {
        path: 'housekeeping',
        element: (
          <RoleRoute allowedRoles={['ADMIN', 'MANAGER', 'HOUSEKEEPING']}>
            <HousekeepingDashboard />
          </RoleRoute>
        ),
      },

      // 404 Catch-All
      { path: '*', element: <NotFound /> },
    ],
  },
]);
