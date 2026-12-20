import axiosInstance from './axiosInstance';

export const authApi = {
  register: (data) => axiosInstance.post('/auth/register', data),
  verifyOtp: (data) => axiosInstance.post('/auth/verify-otp', data),
  resendOtp: (data) => axiosInstance.post('/auth/resend-otp', data),
  login: (data) => axiosInstance.post('/auth/login', data),
  verifyLoginOtp: (data) => axiosInstance.post('/auth/verify-login-otp', data),
  googleLogin: (data) => axiosInstance.post('/auth/google', data),
  refreshToken: (data) => axiosInstance.post('/auth/refresh-token', data),
  forgotPassword: (data) => axiosInstance.post('/auth/forgot-password', data),
  verifyResetOtp: (data) => axiosInstance.post('/auth/verify-reset-otp', data),
  resetPassword: (data) => axiosInstance.post('/auth/reset-password', data),
  changePassword: (data) => axiosInstance.post('/auth/change-password', data),
  logout: () => axiosInstance.post('/auth/logout'),
  getMe: () => axiosInstance.get('/auth/me'),
};
