import axiosInstance from './axiosInstance';

export const reviewApi = {
  createReview: (data) => axiosInstance.post('/reviews', data),
  getAllReviews: (params) => axiosInstance.get('/reviews', { params }),
  getReviewsByRoom: (roomId, params) => axiosInstance.get(`/reviews/room/${roomId}`, { params }),
  updateOwnReview: (id, data) => axiosInstance.patch(`/reviews/${id}`, data),
  replyToReview: (id, data) => axiosInstance.patch(`/reviews/${id}/reply`, data),
  deleteReview: (id) => axiosInstance.delete(`/reviews/${id}`),
};