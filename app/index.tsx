import { useEffect, useState } from 'react';
import { Redirect } from 'expo-router';
import { supabase } from '../lib/supabase';
import { Session } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function Index() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [hasSeenWelcome, setHasSeenWelcome] = useState(false);

  useEffect(() => {
    const checkState = async () => {
      try {
        const [{ data: { session } }, welcomeFlag] = await Promise.all([
          supabase.auth.getSession(),
          AsyncStorage.getItem('@has_seen_welcome')
        ]);
        
        setSession(session);
        setHasSeenWelcome(welcomeFlag === 'true');
      } catch (e) {
        console.error(e);
      } finally {
        setReady(true);
      }
    };

    checkState();
  }, []);

  if (!ready) return null; // root layout already shows InitialSplash

  if (session) {
    return <Redirect href="/(tabs)" />;
  } else if (hasSeenWelcome) {
    return <Redirect href="/(auth)/sign-in" />;
  } else {
    return <Redirect href="/(auth)/welcome" />;
  }
}
