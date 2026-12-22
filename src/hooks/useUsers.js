import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { userApi } from "../api/userApi";

const USERS_KEY = ["admin-users"];

export const useAdminUsers = (params = "limit=100") =>
  useQuery({
    queryKey: [...USERS_KEY, params],
    queryFn: () => userApi.listUsers(params),
    staleTime: 30_000,
  });

export const useUpdateUserRole = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, role }) => userApi.updateUserRole(userId, role),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: USERS_KEY });
    },
  });
};
