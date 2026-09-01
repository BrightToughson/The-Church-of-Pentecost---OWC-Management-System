import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router/react-navigation';
import { Stack, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import 'react-native-reanimated';
import { useColorScheme } from 'react-native';
import { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import InitialSplash from '../components/splash/InitialSplash';
import { CustomAlertProvider } from '../components/CustomAlertProvider';

export {
  ErrorBoundary,
} from 'expo-router';

export const unstable_settings = {
  initialRouteName: '(tabs)',
};

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [session, setSession] = useState<Session | null | undefined>(undefined); // undefined = not yet loaded
  const [splashVisible, setSplashVisible] = useState(true);   // controls mounting
  const [splashExiting, setSplashExiting] = useState(false);  // triggers exit animation
  const colorScheme = useColorScheme();
  const router = useRouter();

  useEffect(() => {
    SplashScreen.hideAsync();

    const MIN_SPLASH_MS = 3500;
    const start = Date.now();

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        // Already logged in — skip InitialSplash entirely, go straight to the app.
        // RefreshSplash in the dashboard will handle the loading state.
        setSession(session);
        setSplashVisible(false);
      } else {
        // No session — show InitialSplash for the full minimum duration.
        const elapsed = Date.now() - start;
        const remaining = Math.max(0, MIN_SPLASH_MS - elapsed);
        setTimeout(() => setSession(null), remaining);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      // Only update if already loaded (don't bypass the minimum splash time on first load)
      setSession(prev => {
        if (prev === undefined) return prev; // still in initial load, don't update yet
        return session;
      });
    });

    return () => subscription.unsubscribe();
  }, []);

  // When session resolves, kick off the exit animation instead of unmounting immediately
  useEffect(() => {
    if (session !== undefined && splashVisible && !splashExiting) {
      setSplashExiting(true);
    }
  }, [session]);

  // Show splash while loading OR while the exit animation is playing
  if (splashVisible) {
    return (
      <InitialSplash
        isExiting={splashExiting}
        onExitComplete={() => setSplashVisible(false)}
      />
    );
  }

  return (
    <CustomAlertProvider>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="public" options={{ headerShown: false }} />
        </Stack>
      </ThemeProvider>
    </CustomAlertProvider>
  );
}
