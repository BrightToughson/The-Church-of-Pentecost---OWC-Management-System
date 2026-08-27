import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { supabase, getUserRole } from '../../lib/supabase';

const DEEP_BLUE = '#003366';

export default function IndexScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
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
      } else if (role === 'Mens') {
        router.replace('/(tabs)/(departments)/mens/dashboard');
      } else {
        // Fallback for other roles until their dashboards are created
        router.replace('/(tabs)/(superadmin)/dashboard'); // For now, just send them to superadmin or a generic one
      }
    };

    checkRoleAndRedirect();
  }, []);

  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F3F4F6' }}>
      <ActivityIndicator size="large" color={DEEP_BLUE} />
    </View>
  );
}
