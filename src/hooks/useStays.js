import { useQuery } from '@tanstack/react-query';
import { stayService } from '../services/stayService';

export const useStays = () =>
  useQuery({
    queryKey: ['stays'],
    queryFn: stayService.getAllStays,
    staleTime: 1000 * 60 * 5,
  });

export const useFeaturedStays = () =>
  useQuery({
    queryKey: ['stays', 'featured'],
    queryFn: async () => {
      const all = await stayService.getAllStays();
      return all.filter((item) => item.featured);
    },
    staleTime: 1000 * 60 * 5,
  });

export const useRoomDetails = (id) =>
  useQuery({
    queryKey: ['stay', id],
    queryFn: () => stayService.getStayById(id),
    enabled: Boolean(id),
    staleTime: 1000 * 60 * 5,
  });

export const useDestinations = () =>
  useQuery({
    queryKey: ['destinations'],
    queryFn: stayService.getDestinations,
    staleTime: 1000 * 60 * 10,
  });

export const usePerks = () =>
  useQuery({
    queryKey: ['perks'],
    queryFn: stayService.getPerks,
    staleTime: 1000 * 60 * 10,
  });

export const useRoomReviews = (roomId) =>
  useQuery({
    queryKey: ['reviews', roomId],
    queryFn: () => stayService.getReviewsByRoomId(roomId),
    enabled: Boolean(roomId),
    staleTime: 1000 * 60 * 5,
  });
