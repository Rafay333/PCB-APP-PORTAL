import { useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../store/authStore';

/** Reload the signed-in person and every open list, so a deleted face disappears. */
export function useLiveRefresh() {
  const queryClient = useQueryClient();
  const refreshUser = useAuthStore((s) => s.refreshUser);
  const [refreshing, setRefreshing] = useState(false);
  const lock = useRef(false);

  const refresh = async (after?: () => Promise<void>) => {
    if (lock.current) return;
    lock.current = true;
    setRefreshing(true);
    try {
      await refreshUser();
      await queryClient.invalidateQueries();
      if (after) await after();
    } finally {
      lock.current = false;
      setRefreshing(false);
    }
  };

  return { refreshing, refresh };
}
