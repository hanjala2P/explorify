import axiosInstance from './axiosInstance';

const hasFiles = (files) => Boolean(files && Array.from(files).some(Boolean));

const buildRoomPayload = (data = {}, files, fileField = 'images') => {
  const cleanData = Object.fromEntries(
    Object.entries(data).filter(
      ([, value]) => value !== undefined && value !== null && value !== ''
    )
  );

  if (!hasFiles(files)) {
    return { payload: cleanData, isMultipart: false };
  }

  const formData = new FormData();

  Object.entries(cleanData).forEach(([key, value]) => {
    if (Array.isArray(value)) {
      value.forEach((item) => {
        if (item !== undefined && item !== null && item !== '') {
          formData.append(key, String(item));
        }
      });
    } else if (typeof value === 'object' && !(value instanceof File)) {
      formData.append(key, JSON.stringify(value));
    } else {
      formData.append(key, String(value));
    }
  });

  Array.from(files).forEach((file) => {
    if (file) formData.append(fileField, file);
  });

  return { payload: formData, isMultipart: true };
};

const sendRoomRequest = (method, url, data, files) => {
  const { payload, isMultipart } = buildRoomPayload(data, files);
  const config = isMultipart
    ? {
        headers: {
          'Content-Type': undefined,
        },
        transformRequest: [
          (body, headers) => {
            if (body instanceof FormData && headers) {
              delete headers['Content-Type'];
              delete headers['content-type'];
            }
            return body;
          },
        ],
      }
    : undefined;

  return axiosInstance[method](url, payload, config);
};

export const roomApi = {
  getAllRooms: (params) => axiosInstance.get('/rooms', { params }),
  getSingleRoom: (id) => axiosInstance.get(`/rooms/${id}`),

  createRoom: (data, files) => {
    console.log('SENDING ROOM DATA:', data, 'FILES:', files);
    return sendRoomRequest('post', '/rooms', data, files);
  },

  updateRoom: (id, data, files) =>
    sendRoomRequest('patch', `/rooms/${id}`, data, files),

  deleteRoom: (id) => axiosInstance.delete(`/rooms/${id}`),
};
