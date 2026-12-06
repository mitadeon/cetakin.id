// Who am I — resolves to null for guests (401) instead of throwing, so pages can branch on it.
import { useQuery } from "@tanstack/react-query";
import { ApiError, apiGet } from "./api";
import type { User } from "./types";

export function useMe() {
  return useQuery({
    queryKey: ["me"],
    queryFn: async (): Promise<User | null> => {
      try {
        return await apiGet<User>("/auth/me");
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) return null;
        throw error;
      }
    },
    staleTime: 60_000,
    retry: false,
  });
}
