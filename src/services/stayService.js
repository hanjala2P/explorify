import axios from 'axios';
import axiosClient from '../api/axiosClient';

const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';

// Mock মোডে যেন VITE_API_BASE_URL রিকোয়েস্ট আটকাতে না পারে, তাই আলাদা লোকাল ক্লায়েন্ট
const mockClient = axios.create({
  baseURL: '',
  timeout: 10000,
});

export const stayService = {
  async getAllStays() {
    const { data } = USE_MOCK
      ? await mockClient.get('/data/stays.json')
      : await axiosClient.get('/stays');
    return Array.isArray(data) ? data : data?.data || [];
  },

  async getStayById(id) {
    if (!USE_MOCK && id) {
      const { data } = await axiosClient.get(`/stays/${id}`);
      return data?.data || data;
    }
    const stays = await this.getAllStays();
    return stays.find((item) => item.id === id) || stays[0] || null;
  },

  async getDestinations() {
    const { data } = USE_MOCK
      ? await mockClient.get('/data/destinations.json')
      : await axiosClient.get('/destinations');
    return Array.isArray(data) ? data : data?.data || [];
  },

  async getPerks() {
    const { data } = USE_MOCK
      ? await mockClient.get('/data/perks.json')
      : await axiosClient.get('/perks');
    return Array.isArray(data) ? data : data?.data || [];
  },

  async getReviewsByRoomId(roomId) {
    const { data } = USE_MOCK
      ? await mockClient.get('/data/reviews.json')
      : await axiosClient.get(`/stays/${roomId}/reviews`);
    const list = Array.isArray(data) ? data : data?.data || [];
    return roomId ? list.filter((rev) => rev.roomId === roomId) : list;
  },
};
