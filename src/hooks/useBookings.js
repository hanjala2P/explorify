import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { bookingApi } from '../api/bookingApi';

const BOOKINGS_KEY = ['bookings'];
const BOOKINGS_SYNC_EVENT = 'explorify:bookings-updated';

const broadcastBookingsUpdate = () => {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(BOOKINGS_SYNC_EVENT));
  try {
    localStorage.setItem('explorify_bookings_sync_ts', String(Date.now()));
  } catch {
    // Ignore storage errors
  }
};

export const useBookings = (params = {}) => {
  const queryClient = useQueryClient();
  const paramsKey = JSON.stringify(params || {});

  const query = useQuery({
    queryKey: [...BOOKINGS_KEY, paramsKey],
    queryFn: async () => {
      if (typeof bookingApi.getBookings === 'function') {
        return bookingApi.getBookings(params);
      }
      if (typeof bookingApi.listMyBookings === 'function') {
        return bookingApi.listMyBookings(params);
      }
      return bookingApi.listBookings(params);
    },
    staleTime: 1000 * 15,
    refetchOnWindowFocus: 'always',
    refetchOnReconnect: 'always',
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleSync = (e) => {
      if (e?.type === 'storage' && e.key !== 'explorify_bookings_sync_ts') {
        return;
      }
      queryClient.invalidateQueries({
        queryKey: BOOKINGS_KEY,
        refetchType: 'all',
      });
    };

    window.addEventListener(BOOKINGS_SYNC_EVENT, handleSync);
    window.addEventListener('storage', handleSync);

    return () => {
      window.removeEventListener(BOOKINGS_SYNC_EVENT, handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, [queryClient]);

  return query;
};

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
      queryClient.invalidateQueries({
        queryKey: BOOKINGS_KEY,
        refetchType: 'all',
      });
      broadcastBookingsUpdate();
    },
  });
};

export const useUpdateBookingStatus = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => bookingApi.updateBookingStatus(id, payload),
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({
        queryKey: BOOKINGS_KEY,
        refetchType: 'all',
      });
      if (vars?.id) {
        queryClient.invalidateQueries({
          queryKey: ['booking', vars.id],
          refetchType: 'all',
        });
      }
      broadcastBookingsUpdate();
    },
  });
};
