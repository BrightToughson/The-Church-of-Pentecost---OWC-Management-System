import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, ActivityIndicator, Platform, Alert, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import DashboardHeader from '../../../../components/dashboard/DashboardHeader';
import QuickActions from '../../../../components/dashboard/QuickActions';
import { supabase, getUserRole } from '../../../../lib/supabase';

const DEEP_BLUE = '#003366';
const GOLD = '#FFD700';

type Visitor = {
  id: string;
  name: string;
  phone: string;
  visit_date: string;
  followed_up: boolean;
};

type Convert = {
  id: string;
  name: string;
  phone: string;
  date_converted: string;
};

export default function EvangelismDashboard() {
  const router = useRouter();
  const [visitors, setVisitors] = useState<Visitor[]>([]);
  const [converts, setConverts] = useState<Convert[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [role, setRole] = useState('user');

  const fetchRecords = async () => {
    try {
      const [visitorsRes, convertsRes] = await Promise.all([
        supabase.from('visitors').select('*').order('visit_date', { ascending: false }).limit(5),
        supabase.from('converts').select('*').order('date_converted', { ascending: false }).limit(5)
      ]);

      if (visitorsRes.error) throw visitorsRes.error;
      if (convertsRes.error) throw convertsRes.error;

      setVisitors(visitorsRes.data || []);
      setConverts(convertsRes.data || []);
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
      <DashboardHeader userName="Admin" userRole="Evangelism" isDesktop={Platform.OS === 'web'} />
      
      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={DEEP_BLUE} />}
      >
        <QuickActions 
          isDesktop={Platform.OS === 'web'}
          actions={[
            {
              title: 'New Visitor',
              icon: 'person-add',
              route: '/(tabs)/(departments)/evangelism/visitors',
              color: '#10B981',
            },
            {
              title: 'Record Convert',
              icon: 'heart',
              route: '/(tabs)/(departments)/evangelism/converts',
              color: '#EF4444',
            },
            {
              title: 'Follow-ups',
              icon: 'call',
              route: '/(tabs)/(departments)/evangelism/follow-ups',
              color: DEEP_BLUE,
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
            <Text style={styles.sectionTitle}>Recent Visitors</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/(departments)/evangelism/visitors')}>
              <Text style={styles.seeAllText}>See All</Text>
            </TouchableOpacity>
          </View>
          
          <View style={styles.listContainer}>
            {loading ? (
              <ActivityIndicator color={DEEP_BLUE} style={{ margin: 20 }} />
            ) : visitors.length === 0 ? (
              <Text style={styles.emptyText}>No visitors found.</Text>
            ) : (
              visitors.map((visitor, index) => (
                <TouchableOpacity 
                  key={visitor.id}
                  style={[styles.listItem, index === visitors.length - 1 && { borderBottomWidth: 0 }]}
                  onPress={() => router.push(`/(tabs)/(departments)/evangelism/visitors`)}
                >
                  <View style={[styles.iconBox, { backgroundColor: '#E0F2FE' }]}>
                    <Ionicons name="person" size={20} color="#0284C7" />
                  </View>
                  <View style={styles.itemContent}>
                    <Text style={styles.itemTitle}>{visitor.name}</Text>
                    <Text style={styles.itemSubtitle}>{new Date(visitor.visit_date).toLocaleDateString()}</Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: visitor.followed_up ? '#D1FAE5' : '#FEE2E2' }]}>
                    <Text style={[styles.statusText, { color: visitor.followed_up ? '#059669' : '#DC2626' }]}>
                      {visitor.followed_up ? 'Followed Up' : 'Pending'}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))
            )}
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Converts</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/(departments)/evangelism/converts')}>
              <Text style={styles.seeAllText}>See All</Text>
            </TouchableOpacity>
          </View>
          
          <View style={styles.listContainer}>
            {loading ? (
              <ActivityIndicator color={DEEP_BLUE} style={{ margin: 20 }} />
            ) : converts.length === 0 ? (
              <Text style={styles.emptyText}>No converts found.</Text>
            ) : (
              converts.map((convert, index) => (
                <TouchableOpacity 
                  key={convert.id}
                  style={[styles.listItem, index === converts.length - 1 && { borderBottomWidth: 0 }]}
                  onPress={() => router.push(`/(tabs)/(departments)/evangelism/converts`)}
                >
                  <View style={[styles.iconBox, { backgroundColor: '#FEE2E2' }]}>
                    <Ionicons name="heart" size={20} color="#DC2626" />
                  </View>
                  <View style={styles.itemContent}>
                    <Text style={styles.itemTitle}>{convert.name}</Text>
                    <Text style={styles.itemSubtitle}>{new Date(convert.date_converted).toLocaleDateString()}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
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
    color: DEEP_BLUE,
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
