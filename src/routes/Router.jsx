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
import Profile from '../Pages/Profile/Profile';
import Booking from '../Pages/Booking/Booking';
import MyBookings from '../Pages/MyBookings/MyBookings';
import AdminDashboard from '../Pages/Admin/AdminDashboard';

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
        path: 'my-bookings',
        element: (
          <ProtectedRoute>
            <MyBookings />
          </ProtectedRoute>
        ),
      },

      // Admin / Staff Protected Route
      {
        path: 'admin',
        element: (
          <AdminRoute>
            <AdminDashboard />
          </AdminRoute>
        ),
      },

      // 404 Catch-All
      { path: '*', element: <NotFound /> },
    ],
  },
]);
