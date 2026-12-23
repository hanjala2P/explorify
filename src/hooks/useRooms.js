import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { roomApi } from '../api/roomApi';
import axiosClient from '../api/axiosClient';

const ROOMS_QUERY_KEY = ['rooms'];
const STAYS_QUERY_KEY = ['stays'];
const FEATURED_STAYS_KEY = ['stays', 'featured'];

const extractList = (res, keys = ['rooms', 'items', 'data']) => {
  const payload = res?.data?.data ?? res?.data ?? [];
  if (Array.isArray(payload)) return payload;
  for (const key of keys) {
    if (Array.isArray(payload?.[key])) return payload[key];
  }
  return [];
};

const extractMeta = (res, fallbackCount = 0, params = {}) => {
  const rawMeta = res?.data?.meta ?? res?.data?.data?.meta ?? {};
  const page = Math.max(1, Number(rawMeta?.page ?? params?.page ?? 1) || 1);
  const limit = Math.max(1, Number(rawMeta?.limit ?? params?.limit ?? 9) || 9);
  const total = Math.max(
    fallbackCount,
    Number(rawMeta?.total ?? fallbackCount) || fallbackCount
  );
  const totalPage = Math.max(
    1,
    Number(rawMeta?.totalPage ?? Math.ceil(total / limit)) || 1
  );

  return { page, limit, total, totalPage };
};

const getPositiveNumber = (...candidates) => {
  for (const val of candidates) {
    const num = Number(val);
    if (Number.isFinite(num) && num > 0) return num;
  }
  return 0;
};

const normalizeRoom = (item) => {
  const id = item?._id || item?.id || '';
  const images = Array.isArray(item?.images)
    ? item.images
        .map((img) => (typeof img === 'string' ? img : img?.url))
        .filter(Boolean)
    : Array.isArray(item?.category?.images)
      ? item.category.images.filter(Boolean)
      : item?.image
        ? [item.image]
        : [];

  const price = getPositiveNumber(
    item?.price,
    item?.pricePerNight,
    item?.basePrice,
    item?.category?.basePrice,
    item?.roomCategory?.basePrice
  );

  const location =
    item?.location ||
    [item?.property?.city, item?.property?.country].filter(Boolean).join(', ') ||
    item?.property?.name ||
    item?.city ||
    '';

  return {
    ...item,
    id,
    _id: id,
    title:
      item?.title ||
      item?.name ||
      `Room #${item?.roomNumber || ''}`.trim() ||
      'Untitled Room',
    location,
    price,
    pricePerNight: price,
    images,
    image: images[0] || '',
    featured: Boolean(item?.featured ?? item?.isFeatured),
  };
};

const invalidateRoomQueries = (queryClient, id) => {
  queryClient.invalidateQueries({ queryKey: ROOMS_QUERY_KEY });
  queryClient.invalidateQueries({ queryKey: STAYS_QUERY_KEY });
  queryClient.invalidateQueries({ queryKey: FEATURED_STAYS_KEY });
  if (id) {
    queryClient.invalidateQueries({ queryKey: ['stay', id] });
    queryClient.invalidateQueries({ queryKey: ['reviews', id] });
  }
};

const fetchRoomsPage = async (params) => {
  const res = await roomApi.getAllRooms(params);
  const data = extractList(res).map(normalizeRoom);
  return {
    data,
    meta: extractMeta(res, data.length, params),
  };
};

export const useRooms = (params) =>
  useQuery({
    queryKey: [...ROOMS_QUERY_KEY, params || {}],
    queryFn: () => fetchRoomsPage(params),
    staleTime: 1000 * 60 * 2,
  });

export const useStays = (params) =>
  useQuery({
    queryKey: [...STAYS_QUERY_KEY, params || {}],
    queryFn: () => fetchRoomsPage(params),
    staleTime: 1000 * 60 * 2,
    placeholderData: (prev) => prev,
  });

export const useFeaturedStays = () =>
  useQuery({
    queryKey: FEATURED_STAYS_KEY,
    queryFn: async () => {
      const res = await roomApi.getAllRooms({ page: 1, limit: 12 });
      const rooms = extractList(res).map(normalizeRoom);
      const featuredOnly = rooms.filter((item) => item.featured);
      return featuredOnly.length > 0 ? featuredOnly : rooms;
    },
    staleTime: 1000 * 60 * 2,
  });

export const useRoomDetails = (id) =>
  useQuery({
    queryKey: ['stay', id],
    queryFn: async () => {
      const res = await roomApi.getSingleRoom(id);
      const raw = res?.data?.data ?? res?.data;
      if (!raw || !(raw._id || raw.id)) {
        throw new Error('Room not found');
      }
      return normalizeRoom(raw);
    },
    enabled: Boolean(id),
    staleTime: 1000 * 60 * 2,
  });

export const useCreateRoom = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ data, files }) => {
      const res = await roomApi.createRoom(data, files);
      return normalizeRoom(res?.data?.data ?? res?.data ?? {});
    },
    onSuccess: (created) => {
      invalidateRoomQueries(queryClient, created?.id);
    },
  });
};

export const useUpdateRoom = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data, files }) => {
      const res = await roomApi.updateRoom(id, data, files);
      return normalizeRoom(res?.data?.data ?? res?.data ?? {});
    },
    onSuccess: (updated, variables) => {
      invalidateRoomQueries(queryClient, updated?.id || variables?.id);
    },
  });
};

export const useDeleteRoom = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id) => {
      const res = await roomApi.deleteRoom(id);
      return res?.data?.data ?? res?.data;
    },
    onSuccess: (_, id) => {
      invalidateRoomQueries(queryClient, id);
    },
  });
};

export const useDestinations = () =>
  useQuery({
    queryKey: ['destinations'],
    queryFn: async () => {
      const res = await axiosClient.get('/destinations');
      return extractList(res, ['destinations', 'items', 'data']);
    },
    staleTime: 1000 * 60 * 10,
  });

export const usePerks = () =>
  useQuery({
    queryKey: ['perks'],
    queryFn: async () => {
      const res = await axiosClient.get('/perks');
      return extractList(res, ['perks', 'items', 'data']);
    },
    staleTime: 1000 * 60 * 10,
  });

export const useRoomReviews = (roomId) =>
  useQuery({
    queryKey: ['reviews', roomId],
    queryFn: async () => {
      const safeId = encodeURIComponent(String(roomId));
      const res = await axiosClient.get(`/rooms/${safeId}/reviews`);
      return extractList(res, ['reviews', 'items', 'data']);
    },
    enabled: Boolean(roomId),
    staleTime: 1000 * 60 * 5,
  });
