import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../config/firebase';
import { authApi } from '../api/authApi';
import { userApi } from '../api/userApi';

const AuthContext = createContext(null);
const GOOGLE_PHOTO_KEY = 'googlePhotoURL';

const extractPayload = (res) => res?.data?.data ?? res?.data ?? {};

const getErrorMessage = (err, fallback = 'Something went wrong. Please try again.') => {
  const data = err?.response?.data;
  const fieldErrors = Array.isArray(data?.errorSources)
    ? data.errorSources
        .map((item) => item?.message || item?.path)
        .filter(Boolean)
        .join(', ')
    : '';

  return fieldErrors || data?.message || err?.message || fallback;
};

const saveTokens = ({ accessToken, refreshToken }) => {
  if (accessToken) localStorage.setItem('accessToken', accessToken);
  if (refreshToken) localStorage.setItem('refreshToken', refreshToken);
};

const clearTokens = () => {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
};

const getSavedGooglePhoto = () => {
  if (typeof window === 'undefined') return '';
  return sessionStorage.getItem(GOOGLE_PHOTO_KEY) || '';
};

const saveGooglePhoto = (photoURL) => {
  if (typeof window === 'undefined') return;
  if (photoURL) {
    sessionStorage.setItem(GOOGLE_PHOTO_KEY, photoURL);
  }
};

const clearGooglePhoto = () => {
  if (typeof window === 'undefined') return;
  sessionStorage.removeItem(GOOGLE_PHOTO_KEY);
};

const normalizeRole = (role) => {
  if (!role) return 'GUEST';
  return String(role).trim().toUpperCase();
};

const normalizeUser = (rawUser, fallbackPhoto = '') => {
  if (!rawUser) return null;
  const resolvedPhoto = rawUser.avatar || rawUser.photoURL || fallbackPhoto || '';
  return {
    ...rawUser,
    role: normalizeRole(rawUser.role),
    fullName: rawUser.fullName || rawUser.name || '',
    avatar: resolvedPhoto,
  };
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const clearSession = useCallback(() => {
    clearTokens();
    clearGooglePhoto();
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem('accessToken');
    if (!token) {
      setUser(null);
      return null;
    }

    try {
      const res = await authApi.getMe();
      const payload = extractPayload(res);
      const currentUser = payload?.user ?? payload;
      const normalized = normalizeUser(currentUser, getSavedGooglePhoto());
      setUser(normalized);
      return normalized;
    } catch {
      clearSession();
      return null;
    }
  }, [clearSession]);

  useEffect(() => {
    const initAuth = async () => {
      try {
        await refreshUser();
      } finally {
        setLoading(false);
      }
    };
    initAuth();
  }, [refreshUser]);

  useEffect(() => {
    const handleForceLogout = () => {
      clearSession();
    };
    window.addEventListener('auth:logout', handleForceLogout);
    window.addEventListener('logout', handleForceLogout);
    return () => {
      window.removeEventListener('auth:logout', handleForceLogout);
      window.removeEventListener('logout', handleForceLogout);
    };
  }, [clearSession]);

  const login = async ({ email, password }) => {
    try {
      const res = await authApi.login({
        email: email.trim().toLowerCase(),
        password,
      });
      const payload = extractPayload(res);

      const accessToken = payload.accessToken || payload.token;
      const refreshToken = payload.refreshToken;
      const requiresOtp = Boolean(
        payload.requiresOtp ?? payload.otpRequired ?? payload.tempToken ?? !accessToken
      );

      if (accessToken) {
        saveTokens({ accessToken, refreshToken });
        const currentUser = payload.user || (await refreshUser());
        const normalized = normalizeUser(currentUser, getSavedGooglePhoto());
        setUser(normalized);
        return { requiresOtp: false, user: normalized, data: payload };
      }

      return { requiresOtp, user: null, data: payload };
    } catch (err) {
      throw new Error(getErrorMessage(err, 'Login failed. Please check your credentials.'));
    }
  };

  const verifyLoginOtp = async ({ email, otp }) => {
    try {
      const res = await authApi.verifyLoginOtp({
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
      });
      const payload = extractPayload(res);

      saveTokens({
        accessToken: payload.accessToken || payload.token,
        refreshToken: payload.refreshToken,
      });

      const currentUser = payload.user || (await refreshUser());
      const normalized = normalizeUser(currentUser, getSavedGooglePhoto());
      setUser(normalized);
      return normalized;
    } catch (err) {
      throw new Error(getErrorMessage(err, 'Invalid or expired OTP.'));
    }
  };

  const loginWithGoogle = async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const idToken = await result.user.getIdToken();
      const googlePhoto = result.user.photoURL || '';
      saveGooglePhoto(googlePhoto);

      const res = await authApi.googleLogin({
        idToken,
        email: result.user.email,
        fullName: result.user.displayName,
        avatar: googlePhoto,
      });

      const payload = extractPayload(res);
      const accessToken = payload.accessToken || payload.token;
      if (accessToken) {
        saveTokens({
          accessToken,
          refreshToken: payload.refreshToken,
        });
      }

      const rawUser = payload.user || (await refreshUser());
      const normalized = normalizeUser(
        {
          ...rawUser,
          provider: rawUser?.provider || 'google',
          avatar: rawUser?.avatar || rawUser?.photoURL || googlePhoto,
        },
        googlePhoto
      );
      setUser(normalized);
      return normalized;
    } catch (err) {
      if (err?.code === 'auth/popup-closed-by-user') {
        throw new Error('Google sign-in was cancelled.');
      }
      throw new Error(getErrorMessage(err, 'Google sign-in failed.'));
    }
  };

  const register = async ({ name, fullName, email, password, ...rest }) => {
    try {
      const resolvedName = (fullName || name || '').trim();
      const res = await authApi.register({
        fullName: resolvedName,
        email: email.trim().toLowerCase(),
        password,
        ...rest,
      });
      const payload = extractPayload(res);

      const accessToken = payload.accessToken || payload.token;
      if (accessToken) {
        saveTokens({
          accessToken,
          refreshToken: payload.refreshToken,
        });
        const currentUser = payload.user || (await refreshUser());
        const normalized = normalizeUser(currentUser, getSavedGooglePhoto());
        setUser(normalized);
        return { requiresOtp: false, user: normalized, data: payload };
      }

      return { requiresOtp: true, user: null, data: payload };
    } catch (err) {
      throw new Error(getErrorMessage(err, 'Registration failed.'));
    }
  };

  const verifyOtp = async ({ email, otp }) => {
    try {
      const res = await authApi.verifyOtp({
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
      });
      const payload = extractPayload(res);

      const accessToken = payload.accessToken || payload.token;
      if (accessToken) {
        saveTokens({
          accessToken,
          refreshToken: payload.refreshToken,
        });
        const currentUser = payload.user || (await refreshUser());
        const normalized = normalizeUser(currentUser, getSavedGooglePhoto());
        setUser(normalized);
        return normalized;
      }

      return payload;
    } catch (err) {
      throw new Error(getErrorMessage(err, 'OTP verification failed.'));
    }
  };

  const resendOtp = async (data) => {
    try {
      const res = await authApi.resendOtp(data);
      return extractPayload(res);
    } catch (err) {
      throw new Error(getErrorMessage(err, 'Could not resend OTP.'));
    }
  };

  const forgotPassword = async (email) => {
    try {
      const res = await authApi.forgotPassword({
        email: email.trim().toLowerCase(),
      });
      return extractPayload(res);
    } catch (err) {
      throw new Error(getErrorMessage(err, 'Failed to send reset OTP.'));
    }
  };

  const verifyResetOtp = async ({ email, otp }) => {
    try {
      const res = await authApi.verifyResetOtp({
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
      });
      return extractPayload(res);
    } catch (err) {
      throw new Error(getErrorMessage(err, 'Invalid reset OTP.'));
    }
  };

  const resetPassword = async (data) => {
    try {
      const normalizedEmail = data?.email ? data.email.trim().toLowerCase() : undefined;
      const payload = {
        ...data,
        ...(normalizedEmail ? { email: normalizedEmail } : {}),
        ...(data?.otp ? { otp: String(data.otp).trim() } : {}),
      };
      const res = await authApi.resetPassword(payload);
      return extractPayload(res);
    } catch (err) {
      throw new Error(getErrorMessage(err, 'Failed to reset password.'));
    }
  };

  const updateProfile = async (data, avatarFile = null) => {
    try {
      const res = avatarFile
        ? await userApi.updateUserProfile(data, avatarFile)
        : await userApi.updateMyProfile(data);

      const payload = extractPayload(res);
      const updatedUser = payload?.user ?? payload;
      const nextAvatar = updatedUser?.avatar || (typeof data?.avatar === 'string' ? data.avatar : '');

      if (nextAvatar && !nextAvatar.startsWith('data:')) {
        saveGooglePhoto(nextAvatar);
      }

      setUser((prev) =>
        normalizeUser(
          {
            ...prev,
            ...data,
            ...updatedUser,
            avatar: updatedUser?.avatar || prev?.avatar || '',
          },
          getSavedGooglePhoto()
        )
      );
      return updatedUser;
    } catch (err) {
      throw new Error(getErrorMessage(err, 'Failed to update profile.'));
    }
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch {
      // ব্যাকএন্ড এরর দিলেও লোকাল সেশন পরিষ্কার করে দেব
    } finally {
      clearSession();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('auth:session-cleared'));
      }
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        verifyLoginOtp,
        loginWithGoogle,
        register,
        verifyOtp,
        resendOtp,
        forgotPassword,
        verifyResetOtp,
        resetPassword,
        updateProfile,
        refreshUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
};
