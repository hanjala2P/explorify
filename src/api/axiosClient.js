import axios from 'axios';
const axiosClient = axios.create({
  baseURL:
    import.meta.env.VITE_API_BASE_URL ||
    'https://hotel-backend-a545oqu0n-disentra.vercel.app/api/v1',
  timeout: 10000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});


axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error?.response?.data?.message ||
      error?.message ||
      'Something went wrong while fetching data.';
    return Promise.reject(new Error(message));
  }
);

export default axiosClient;
