import React, { useState, useCallback } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { supabase, getUserRole } from '../../lib/supabase';

const DEEP_BLUE = '#003366';

export default function IndexScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      const checkRoleAndRedirect = async () => {
        const { data: { session } } = await supabase.auth.getSession();
        
        if (!session?.user) {
          router.replace('/(auth)/sign-in');
          return;
        }

        const role = await getUserRole(session.user.id);
        
        // Redirect based on exact role
        if (role === 'Super Admin') {
          router.replace('/(tabs)/(superadmin)/dashboard');
        } else if (role !== 'user' && role !== 'Pending' && role !== 'Admin' && role) {
          // This handles both "Finance Admin" and just "Finance"
          const deptStr = role.replace(' Admin', '').toLowerCase();
          router.replace(`/(tabs)/(departments)/${deptStr}/dashboard` as any);
        } else {
          // Fallback for generic 'Admin' or 'user' or 'Secretary'
          router.replace('/(tabs)/(superadmin)/dashboard'); 
        }
      };

      checkRoleAndRedirect();
    }, [])
  );

  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F3F4F6' }}>
      <ActivityIndicator size="large" color={DEEP_BLUE} />
    </View>
  );
}
