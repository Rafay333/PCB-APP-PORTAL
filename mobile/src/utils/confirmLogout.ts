import { Alert, Platform } from 'react-native';
import { useAuthStore } from '../store/authStore';

/** Alert.alert is a no-op on react-native-web, so web falls back to window.confirm. */
export function confirmLogout() {
  const logout = useAuthStore.getState().logout;

  if (Platform.OS === 'web') {
    if (window.confirm('Are you sure you want to log out?')) {
      void logout();
    }
    return;
  }

  Alert.alert('Sign out', 'Are you sure you want to log out?', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Logout', style: 'destructive', onPress: () => void logout() },
  ]);
}
