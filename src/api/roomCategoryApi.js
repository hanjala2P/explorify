import axiosInstance from './axiosInstance';

export const roomCategoryApi = {
  getAllCategories: (params) => axiosInstance.get('/room-categories', { params }),
  getSingleCategory: (id) => axiosInstance.get(`/room-categories/${id}`),
  createCategory: (data) => axiosInstance.post('/room-categories', data),
  updateCategory: (id, data) => axiosInstance.patch(`/room-categories/${id}`, data),
  deleteCategory: (id) => axiosInstance.delete(`/room-categories/${id}`),
};
