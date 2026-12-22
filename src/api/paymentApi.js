import axiosInstance from './axiosInstance';

export const paymentApi = {
  createPayment: (data) => axiosInstance.post('/payments', data),

  // Stripe Hosted Checkout & Intent
  createStripeCheckoutSession: (data) =>
    axiosInstance.post('/payments/stripe/checkout-session', data),
  createStripeIntent: (data) =>
    axiosInstance.post('/payments/stripe/intent', data),

  // SSLCommerz
  initSslCommerzPayment: (data) =>
    axiosInstance.post('/payments/sslcommerz/init', data),
  handleSslCommerzSuccess: (data) =>
    axiosInstance.post('/payments/sslcommerz/success', data),
  handleSslCommerzFail: (data) =>
    axiosInstance.post('/payments/sslcommerz/fail', data),
  handleSslCommerzCancel: (data) =>
    axiosInstance.post('/payments/sslcommerz/cancel', data),

  // Queries & Admin / Hand Cash Sync
  getAllPayments: (params) => axiosInstance.get('/payments', { params }),
  getPaymentsByBooking: (bookingId) =>
    axiosInstance.get(`/payments/booking/${bookingId}`),
  updatePaymentStatus: (paymentId, data) =>
    axiosInstance.patch(`/payments/${paymentId}/status`, data),
};
