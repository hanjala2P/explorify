import axiosInstance from './axiosInstance';

export const userApi = {
  getMyProfile: () => axiosInstance.get('/users/me'),
  updateMyProfile: (data) => axiosInstance.patch('/users/me', data),
  getAllUsers: (params) => axiosInstance.get('/users', { params }),
  getSingleUser: (id) => axiosInstance.get(`/users/${id}`),
  updateUserRoleOrStatus: (id, data) => axiosInstance.patch(`/users/${id}/status`, data),
  updateUserProfile: (data = {}, avatarFile = null) => {
    const formData = new FormData();

    Object.entries(data).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        formData.append(key, String(value));
      }
    });

    if (avatarFile) {
      formData.append('avatar', avatarFile);
    }

    return axiosInstance.patch('/users/profile', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
};
