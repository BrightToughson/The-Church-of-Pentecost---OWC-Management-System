import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Switch, Platform } from 'react-native';
import { supabase } from '../../../lib/supabase';
import { useRouter } from 'expo-router';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';

export default function SettingsScreen() {
  const router = useRouter();
  const [pushEnabled, setPushEnabled] = useState(true);
  const [emailEnabled, setEmailEnabled] = useState(true);
  const [darkModeEnabled, setDarkModeEnabled] = useState(false);

  const handleSignOut = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      await supabase.from('audit_log').insert({
        actor_id: user.id,
        action: 'logout',
        resource_type: 'auth',
        details: { reason: 'manual sign out', platform: Platform.OS }
      });
    }
    await supabase.auth.signOut();
    router.replace('/(auth)/sign-in');
  };

  const SettingsRow = ({ icon, title, iconFamily = 'Ionicons', onPress, rightElement, danger = false }: any) => (
    <TouchableOpacity 
      style={styles.row} 
      onPress={onPress}
      disabled={!onPress}
      activeOpacity={0.7}
    >
      <View style={[styles.iconContainer, danger && styles.dangerIconContainer]}>
        {iconFamily === 'Ionicons' ? (
          <Ionicons name={icon} size={20} color={danger ? '#DC2626' : '#003366'} />
        ) : (
          <MaterialIcons name={icon} size={20} color={danger ? '#DC2626' : '#003366'} />
        )}
      </View>
      <Text style={[styles.rowText, danger && styles.dangerText]}>{title}</Text>
      <View style={styles.rightElement}>
        {rightElement ? rightElement : (onPress ? <Ionicons name="chevron-forward" size={20} color="#9CA3AF" /> : null)}
      </View>
    </TouchableOpacity>
  );

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <Text style={styles.title}>Settings</Text>

      {/* Account Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Account</Text>
        <View style={styles.card}>
          <SettingsRow 
            icon="person-outline" 
            title="Edit Profile" 
            onPress={() => {}} // Hook up later
          />
          <View style={styles.divider} />
          <SettingsRow 
            icon="lock-closed-outline" 
            title="Change Password" 
            onPress={() => {}} // Hook up later
          />
        </View>
      </View>

      {/* Preferences Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Preferences</Text>
        <View style={styles.card}>
          <SettingsRow 
            icon="notifications-outline" 
            title="Push Notifications" 
            rightElement={
              <Switch 
                value={pushEnabled} 
                onValueChange={setPushEnabled}
                trackColor={{ false: '#D1D5DB', true: '#003366' }}
                thumbColor={Platform.OS === 'ios' ? '#FFFFFF' : pushEnabled ? '#FFFFFF' : '#F3F4F6'}
              />
            }
          />
          <View style={styles.divider} />
          <SettingsRow 
            icon="mail-outline" 
            title="Email Notifications" 
            rightElement={
              <Switch 
                value={emailEnabled} 
                onValueChange={setEmailEnabled}
                trackColor={{ false: '#D1D5DB', true: '#003366' }}
                thumbColor={Platform.OS === 'ios' ? '#FFFFFF' : emailEnabled ? '#FFFFFF' : '#F3F4F6'}
              />
            }
          />
          <View style={styles.divider} />
          <SettingsRow 
            icon="moon-outline" 
            title="Dark Mode" 
            rightElement={
              <Switch 
                value={darkModeEnabled} 
                onValueChange={setDarkModeEnabled}
                trackColor={{ false: '#D1D5DB', true: '#003366' }}
                thumbColor={Platform.OS === 'ios' ? '#FFFFFF' : darkModeEnabled ? '#FFFFFF' : '#F3F4F6'}
              />
            }
          />
        </View>
      </View>

      {/* Support Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Support & About</Text>
        <View style={styles.card}>
          <SettingsRow 
            icon="help-circle-outline" 
            title="Help Center" 
            onPress={() => {}} 
          />
          <View style={styles.divider} />
          <SettingsRow 
            icon="document-text-outline" 
            title="Terms of Service" 
            onPress={() => {}} 
          />
          <View style={styles.divider} />
          <SettingsRow 
            icon="information-circle-outline" 
            title="App Version" 
            rightElement={<Text style={styles.versionText}>v1.0.0</Text>}
          />
        </View>
      </View>

      {/* Danger Zone */}
      <View style={styles.section}>
        <View style={[styles.card, { marginTop: 10 }]}>
          <SettingsRow 
            icon="log-out-outline" 
            title="Sign Out" 
            onPress={handleSignOut}
            danger={true}
          />
        </View>
      </View>
      
      <View style={styles.bottomPadding} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  contentContainer: {
    padding: 20,
    paddingBottom: 40,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: '#003366',
    marginBottom: 24,
    marginTop: Platform.OS === 'ios' ? 20 : 30,
    letterSpacing: -0.5,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
    marginLeft: 4,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 8,
    elevation: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#FFFFFF',
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F0F4F8',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  dangerIconContainer: {
    backgroundColor: '#FEF2F2',
  },
  rowText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
    color: '#1F2937',
  },
  dangerText: {
    color: '#DC2626',
    fontWeight: '600',
  },
  rightElement: {
    marginLeft: 12,
    justifyContent: 'center',
  },
  divider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginLeft: 60, // Align with text
  },
  versionText: {
    fontSize: 14,
    color: '#9CA3AF',
    fontWeight: '500',
  },
  bottomPadding: {
    height: 40,
  }
});
