import axios from 'axios';
import axiosClient from '../api/axiosClient';

const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';
const STORAGE_KEY = 'explorify_mock_bookings_v1';

const mockClient = axios.create({
  baseURL: '',
  timeout: 10000,
});

const readLocalBookings = async () => {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    return JSON.parse(saved);
  }
  const { data } = await mockClient.get('/data/bookings.json');
  const initial = Array.isArray(data) ? data : [];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
  return initial;
};

const writeLocalBookings = (items) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  return items;
};

export const bookingService = {
  async getBookings() {
    if (USE_MOCK) {
      return readLocalBookings();
    }
    const { data } = await axiosClient.get('/bookings');
    return Array.isArray(data) ? data : data?.data || [];
  },

  async createBooking(payload) {
    if (USE_MOCK) {
      const current = await readLocalBookings();
      const newBooking = {
        id: `BK-${Math.floor(10000 + Math.random() * 90000)}`,
        status: 'Confirmed',
        ...payload,
      };
      const updated = [newBooking, ...current];
      writeLocalBookings(updated);
      return newBooking;
    }
    const { data } = await axiosClient.post('/bookings', payload);
    return data?.data || data;
  },

  async cancelBooking(bookingId) {
    if (USE_MOCK) {
      const current = await readLocalBookings();
      const updated = current.map((item) =>
        item.id === bookingId ? { ...item, status: 'Cancelled' } : item
      );
      writeLocalBookings(updated);
      return { id: bookingId, status: 'Cancelled' };
    }
    const { data } = await axiosClient.patch(`/bookings/${bookingId}/cancel`);
    return data?.data || data;
  },
};
