import axiosInstance from './axiosInstance';

export const roomApi = {
  getAllRooms: (params) => axiosInstance.get('/rooms', { params }),
  getSingleRoom: (id) => axiosInstance.get(`/rooms/${id}`),
  createRoom: (data, files) => {
    const formData = new FormData();
    // Append text fields
    Object.entries(data).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        formData.append(key, value);
      }
    });
    // Append files
    if (files) {
      files.forEach((file) => {
        formData.append('images', file);
      });
    }
    return axiosInstance.post('/', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
  updateRoom: (id, data, files) => {
    const formData = new FormData();
    // Append text fields
    Object.entries(data).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        formData.append(key, value);
      }
    });
    // Append files
    if (files) {
      files.forEach((file) => {
        formData.append('images', file);
      });
    }
return axiosInstance.post('/rooms', formData, {
  headers: {
    'Content-Type': 'multipart/form-data',
  },
});

  },
  deleteRoom: (id) => axiosInstance.delete(`/rooms/${id}`),
};