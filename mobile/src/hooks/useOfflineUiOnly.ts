import { config } from '../config';
import { useAuthStore } from '../store/authStore';

export function useOfflineUiOnly() {
  const isBypassSession = useAuthStore((s) => s.isBypassSession);
  return config.OFFLINE_UI_ONLY || isBypassSession;
}