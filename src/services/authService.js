// src/services/authService.js
import { authApi } from '../api/authApi';

const extractTokens = (res) => {
  const payload = res?.data?.data ?? res?.data ?? {};
  return {
    accessToken: payload.accessToken || payload.token || null,
    refreshToken: payload.refreshToken || null,
    requiresOtp: Boolean(payload.requiresOtp ?? payload.otpRequired ?? payload.tempToken),
    user: payload.user || null,
    raw: payload,
  };
};

export const saveAuthSession = ({ accessToken, refreshToken }) => {
  if (accessToken) localStorage.setItem('accessToken', accessToken);
  if (refreshToken) localStorage.setItem('refreshToken', refreshToken);
};

export const clearAuthSession = () => {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
};

export const loginUser = async (credentials) => {
  const res = await authApi.login(credentials);
  const info = extractTokens(res);
  if (!info.requiresOtp) {
    saveAuthSession(info);
  }
  return info;
};

export const verifyLoginOtp = async (payload) => {
  const res = await authApi.verifyLoginOtp(payload);
  const info = extractTokens(res);
  saveAuthSession(info);
  return info;
};

export const resendOtp = (payload) => authApi.resendOtp(payload);
export const forgotPassword = (payload) => authApi.forgotPassword(payload);
export const verifyResetOtp = (payload) => authApi.verifyResetOtp(payload);
export const resetPassword = (payload) => authApi.resetPassword(payload);
export const fetchCurrentUser = () => authApi.getMe();

export const logoutUser = async () => {
  try {
    await authApi.logout();
  } finally {
    clearAuthSession();
  }
};
