import axiosInstance from './axiosInstance';

const appendProfileFormData = (formData, data = {}, avatarFile = null) => {
  Object.entries(data || {}).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    if (Array.isArray(value) || (typeof value === 'object' && !(value instanceof File))) {
      formData.append(key, JSON.stringify(value));
    } else {
      formData.append(key, value);
    }
  });

  if (avatarFile) {
    formData.append('avatar', avatarFile);
  }
};

export const userApi = {
  getMyProfile: () => axiosInstance.get('/users/profile'),
  updateMyProfile: (data) => axiosInstance.patch('/users/profile', data),
  updateUserProfile: (data, avatarFile) => {
    const formData = new FormData();
    appendProfileFormData(formData, data, avatarFile);
    return axiosInstance.patch('/users/profile', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  uploadAvatar: (file) => {
    const formData = new FormData();
    if (file) {
      formData.append('avatar', file);
    }
    return axiosInstance.patch('/users/profile', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

export default userApi;
