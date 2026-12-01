import { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { NavigationBar } from 'expo-navigation-bar';
import * as NavigationBarApi from 'expo-navigation-bar';
import { StatusBar } from 'expo-status-bar';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { config } from './src/config';
import { RootNavigator } from './src/navigation/RootNavigator';
import { SplashScreen } from './src/screens/auth/SplashScreen';
import { useAuthStore } from './src/store/authStore';
import { hideSystemNavigation } from './src/utils/systemNavigation';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: config.OFFLINE_UI_ONLY ? false : 1,
      staleTime: 30_000,
      enabled: !config.OFFLINE_UI_ONLY,
    },
  },
});

const SPLASH_MS = 2000;

export default function App() {
  const hydrate = useAuthStore((s) => s.hydrate);
  const isHydrating = useAuthStore((s) => s.isHydrating);
  const [splashDone, setSplashDone] = useState(false);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    const timer = setTimeout(() => setSplashDone(true), SPLASH_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    let cooling = false;
    const hide = () => {
      if (cooling) return;
      cooling = true;
      hideSystemNavigation();
      setTimeout(() => {
        cooling = false;
      }, 500);
    };
    hide();
    const app = AppState.addEventListener('change', (state) => {
      if (state === 'active') hide();
    });
    const bars = NavigationBarApi.addVisibilityListener(({ visibility }) => {
      if (visibility === 'visible') hide();
    });
    return () => {
      app.remove();
      bars.remove();
    };
  }, []);

  const showSplash = !splashDone || isHydrating;

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        {showSplash ? (
          <SplashScreen />
        ) : (
          <>
            <StatusBar style="light" />
            <NavigationBar hidden />
            <RootNavigator />
          </>
        )}
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
