import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { bookingApi } from '../api/bookingApi';
import { useAuth } from '../context/AuthContext';

const BOOKINGS_QUERY_KEY = ['bookings'];

const extractBookingsList = (res) => {
  const payload = res?.data?.data ?? res?.data ?? [];
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.bookings)) return payload.bookings;
  if (Array.isArray(payload?.items)) return payload.items;
  return [];
};

const normalizeBooking = (item) => {
  const room = item?.room || item?.roomId || {};
  const id = item?._id || item?.id;
  const roomId = typeof room === 'object' ? room?._id || room?.id : room;

  return {
    ...item,
    id,
    roomId,
    roomTitle: item?.roomTitle || room?.title || room?.name || 'Room Stay',
    location: item?.location || room?.location || room?.city || 'Explorify',
    checkIn: item?.checkIn || item?.checkInDate || '',
    checkOut: item?.checkOut || item?.checkOutDate || '',
    nights: Number(item?.nights || 1),
    guests: item?.guests || `${item?.adults || 1} Guests`,
    totalAmount: Number(item?.totalAmount ?? item?.totalPrice ?? 0),
    status: item?.status || 'Confirmed',
    paymentStatus: item?.paymentStatus || '',
  };
};

export const useBookings = (params) => {
  const { isAuthenticated } = useAuth();

  return useQuery({
    queryKey: [...BOOKINGS_QUERY_KEY, params || {}],
    enabled: Boolean(isAuthenticated),
    queryFn: async () => {
      const res = await bookingApi.getAllBookings(params);
      return extractBookingsList(res).map(normalizeBooking);
    },
  });
};

export const useCreateBooking = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (bookingPayload) => {
      const res = await bookingApi.createBooking(bookingPayload);
      return res?.data?.data ?? res?.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: BOOKINGS_QUERY_KEY });
    },
  });
};

export const useCancelBooking = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (bookingId) => {
      const res = await bookingApi.updateBookingStatus(bookingId, 'Cancelled');
      return res?.data?.data ?? res?.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: BOOKINGS_QUERY_KEY });
    },
  });
};
