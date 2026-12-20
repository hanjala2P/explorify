import axiosInstance from './axiosInstance';

export const bookingApi = {
  createBooking: (data) => axiosInstance.post('/bookings', data),
  getAllBookings: (params) => axiosInstance.get('/bookings', { params }),
  getSingleBooking: (id) => axiosInstance.get(`/bookings/${id}`),
  updateBookingStatus: (id, status) => axiosInstance.patch(`/bookings/${id}/status`, { status }),
};