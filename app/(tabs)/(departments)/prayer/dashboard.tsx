import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, ActivityIndicator, Platform, Alert, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import DashboardHeader from '../../../../components/dashboard/DashboardHeader';
import QuickActions from '../../../../components/dashboard/QuickActions';
import { supabase, getUserRole } from '../../../../lib/supabase';

const THEME_COLOR = '#8B5CF6';
const GOLD = '#FFD700';

type MinistryEvent = {
  id: string;
  title: string;
  description: string;
  start_date: string;
  location: string;
};

type PrayerRequest = {
  id: string;
  requestor_name: string;
  request: string;
  date_submitted: string;
  is_answered: boolean;
};

export default function PrayerDashboard() {
  const router = useRouter();
  const [events, setEvents] = useState<MinistryEvent[]>([]);
  const [requests, setRequests] = useState<PrayerRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [role, setRole] = useState('user');

  const fetchRecords = async () => {
    try {
      const [eventsRes, requestsRes] = await Promise.all([
        supabase.from('ministry_events').select('*').eq('ministry_name', 'Prayer').order('start_date', { ascending: false }).limit(5),
        supabase.from('prayer_requests').select('*').order('date_submitted', { ascending: false }).limit(5)
      ]);

      if (eventsRes.error) throw eventsRes.error;
      if (requestsRes.error) throw requestsRes.error;

      setEvents(eventsRes.data || []);
      setRequests(requestsRes.data || []);
    } catch (err: any) {
      Alert.alert('Error', err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const fetchUserRole = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const userRole = await getUserRole(user.id);
      setRole(userRole);
    }
  };

  useEffect(() => {
    fetchUserRole();
    fetchRecords();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchRecords();
  };

  return (
    <SafeAreaView style={styles.container}>
      <DashboardHeader userName="Admin" userRole="Prayer Ministry" isDesktop={Platform.OS === 'web'} />
      
      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={THEME_COLOR} />}
      >
        <QuickActions 
          isDesktop={Platform.OS === 'web'}
          actions={[
            {
              title: 'Schedule Event',
              icon: 'calendar',
              route: '/(tabs)/(departments)/prayer/events',
              color: THEME_COLOR,
            },
            {
              title: 'Prayer Requests',
              icon: 'heart',
              route: '/(tabs)/(departments)/prayer/requests',
              color: '#DC2626',
            },
            {
              title: 'AI Assistant',
              icon: 'sparkles',
              route: '/(tabs)/(shared)/ai-assistant',
              color: GOLD,
            }
          ]}
        />

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Upcoming Prayer Meetings</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/(departments)/prayer/events')}>
              <Text style={styles.seeAllText}>See All</Text>
            </TouchableOpacity>
          </View>
          
          <View style={styles.listContainer}>
            {loading ? (
              <ActivityIndicator color={THEME_COLOR} style={{ margin: 20 }} />
            ) : events.length === 0 ? (
              <Text style={styles.emptyText}>No events scheduled.</Text>
            ) : (
              events.map((event, index) => (
                <TouchableOpacity 
                  key={event.id}
                  style={[styles.listItem, index === events.length - 1 && { borderBottomWidth: 0 }]}
                  onPress={() => router.push(`/(tabs)/(departments)/prayer/events`)}
                >
                  <View style={[styles.iconBox, { backgroundColor: THEME_COLOR + '20' }]}>
                    <Ionicons name="calendar" size={20} color={THEME_COLOR} />
                  </View>
                  <View style={styles.itemContent}>
                    <Text style={styles.itemTitle}>{event.title}</Text>
                    <Text style={styles.itemSubtitle}>
                      {new Date(event.start_date).toLocaleDateString()} {event.location ? `• ${event.location}` : ''}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
                </TouchableOpacity>
              ))
            )}
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Prayer Requests</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/(departments)/prayer/requests')}>
              <Text style={styles.seeAllText}>See All</Text>
            </TouchableOpacity>
          </View>
          
          <View style={styles.listContainer}>
            {loading ? (
              <ActivityIndicator color={THEME_COLOR} style={{ margin: 20 }} />
            ) : requests.length === 0 ? (
              <Text style={styles.emptyText}>No requests found.</Text>
            ) : (
              requests.map((request, index) => (
                <TouchableOpacity 
                  key={request.id}
                  style={[styles.listItem, index === requests.length - 1 && { borderBottomWidth: 0 }]}
                  onPress={() => router.push(`/(tabs)/(departments)/prayer/requests`)}
                >
                  <View style={[styles.iconBox, { backgroundColor: '#FEE2E2' }]}>
                    <Ionicons name="heart" size={20} color="#DC2626" />
                  </View>
                  <View style={styles.itemContent}>
                    <Text style={styles.itemTitle}>{request.requestor_name || 'Anonymous'}</Text>
                    <Text style={styles.itemSubtitle} numberOfLines={1}>{request.request}</Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: request.is_answered ? '#D1FAE5' : '#FEF3C7' }]}>
                    <Text style={[styles.statusText, { color: request.is_answered ? '#059669' : '#D97706' }]}>
                      {request.is_answered ? 'Answered' : 'Active'}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))
            )}
          </View>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  section: {
    marginTop: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
  },
  seeAllText: {
    color: THEME_COLOR,
    fontWeight: '600',
    fontSize: 14,
  },
  listContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    overflow: 'hidden',
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  itemContent: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  itemSubtitle: {
    fontSize: 13,
    color: '#6B7280',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  emptyText: {
    padding: 20,
    textAlign: 'center',
    color: '#6B7280',
    fontStyle: 'italic',
  }
});
