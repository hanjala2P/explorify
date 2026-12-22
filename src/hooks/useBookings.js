import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { bookingApi } from '../api/bookingApi';

const BOOKINGS_KEY = ['bookings'];

export const useBookings = (params = {}) =>
  useQuery({
    queryKey: [...BOOKINGS_KEY, params],
    queryFn: async () => {
      if (typeof bookingApi.getBookings === 'function') {
        return bookingApi.getBookings(params);
      }
      if (typeof bookingApi.listMyBookings === 'function') {
        return bookingApi.listMyBookings(params);
      }
      return bookingApi.listBookings(params);
    },
    staleTime: 1000 * 60,
  });

export const useBookingDetails = (id) =>
  useQuery({
    queryKey: ['booking', id],
    queryFn: () => bookingApi.getSingleBooking(id),
    enabled: Boolean(id),
  });

export const useCreateBooking = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => bookingApi.createBooking(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: BOOKINGS_KEY });
    },
  });
};

export const useUpdateBookingStatus = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => bookingApi.updateBookingStatus(id, payload),
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: BOOKINGS_KEY });
      if (vars?.id) {
        queryClient.invalidateQueries({ queryKey: ['booking', vars.id] });
      }
    },
  });
};
