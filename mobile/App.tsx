import { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { RootNavigator } from './src/navigation/RootNavigator';
import { SplashScreen } from './src/screens/auth/SplashScreen';
import { useAuthStore } from './src/store/authStore';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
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

  const showSplash = !splashDone || isHydrating;

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        {showSplash ? (
          <SplashScreen />
        ) : (
          <>
            <StatusBar style="light" />
            <RootNavigator />
          </>
        )}
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
