import axiosInstance from './axiosInstance';

export const dashboardApi = {
  getOverviewStats: () => axiosInstance.get('/dashboard/overview'),
  getTodayOperations: () => axiosInstance.get('/dashboard/operations'),
  getRevenueReport: (params) => axiosInstance.get('/dashboard/revenue', { params }),
};