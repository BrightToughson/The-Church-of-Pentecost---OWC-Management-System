import React, { useEffect, useRef } from 'react';
import { View, AppState, PanResponder, AppStateStatus, StyleSheet, Platform } from 'react-native';
import { supabase } from '../lib/supabase';
import { useRouter } from 'expo-router';

// 15 minutes inactivity timeout
const INACTIVITY_TIMEOUT = 15 * 60 * 1000;

interface InactivityWrapperProps {
  children: React.ReactNode;
}

export default function InactivityWrapper({ children }: InactivityWrapperProps) {
  const router = useRouter();
  const appState = useRef(AppState.currentState);
  const inactivityTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const backgroundTime = useRef<number | null>(null);

  const handleLogout = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase.from('audit_log').insert({
          actor_id: user.id,
          action: 'logout',
          resource_type: 'auth',
          details: { reason: 'inactivity timeout', platform: Platform.OS }
        });
      }
      await supabase.auth.signOut();
      router.replace('/(auth)/sign-in');
    } catch (error) {
      console.error('Error logging out due to inactivity:', error);
    }
  };

  const resetInactivityTimer = () => {
    if (inactivityTimer.current) {
      clearTimeout(inactivityTimer.current);
    }
    inactivityTimer.current = setTimeout(() => {
      handleLogout();
    }, INACTIVITY_TIMEOUT);
  };

  useEffect(() => {
    // Start initial timer
    resetInactivityTimer();

    // Listen for app state changes (background/foreground)
    const subscription = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
      if (
        appState.current.match(/inactive|background/) &&
        nextAppState === 'active'
      ) {
        // App has come to the foreground
        if (backgroundTime.current) {
          const timeInBackground = Date.now() - backgroundTime.current;
          if (timeInBackground > INACTIVITY_TIMEOUT) {
            handleLogout();
          } else {
            resetInactivityTimer();
          }
        }
      } else if (nextAppState.match(/inactive|background/)) {
        // App goes to background
        backgroundTime.current = Date.now();
      }
      appState.current = nextAppState;
    });

    return () => {
      subscription.remove();
      if (inactivityTimer.current) {
        clearTimeout(inactivityTimer.current);
      }
    };
  }, []);

  // Use a PanResponder to detect ANY touch on the screen to reset the timer
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponderCapture: () => {
        resetInactivityTimer();
        return false; // Don't block other touch events
      },
      onMoveShouldSetPanResponderCapture: () => {
        resetInactivityTimer();
        return false;
      },
      onPanResponderTerminationRequest: () => true,
    })
  ).current;

  return (
    <View style={styles.container} {...panResponder.panHandlers}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
