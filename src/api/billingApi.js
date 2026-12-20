import axiosInstance from './axiosInstance';

export const billingApi = {
  generateOrSyncInvoice: (data) => axiosInstance.post('/billing/generate', data),
  addExtraChargeToInvoice: (bookingId, data) => axiosInstance.patch(`/billing/booking/${bookingId}/extra-charges`, data),
  getInvoiceByBooking: (bookingId) => axiosInstance.get(`/billing/booking/${bookingId}`),
  getAllInvoices: (params) => axiosInstance.get('/billing', { params }),
};