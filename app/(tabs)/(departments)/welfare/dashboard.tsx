import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, ActivityIndicator, Platform, Alert, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import DashboardHeader from '../../../../components/dashboard/DashboardHeader';
import QuickActions from '../../../../components/dashboard/QuickActions';
import { supabase, getUserRole } from '../../../../lib/supabase';

const DEEP_BLUE = '#003366';
const GOLD = '#FFD700';

type WelfareCase = {
  id: string;
  title: string;
  description: string;
  requested_amount: number;
  status: string;
  date_resolved: string;
  created_at: string;
  member: { first_name: string, last_name: string };
};

export default function WelfareDashboard() {
  const router = useRouter();
  const [cases, setCases] = useState<WelfareCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [role, setRole] = useState('user');

  const fetchRecords = async () => {
    try {
      const { data, error } = await supabase
        .from('welfare_cases')
        .select(`
          *,
          member:church_members(first_name, last_name)
        `)
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) throw error;
      setCases(data || []);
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

  const getStatusColor = (status: string) => {
    if (status === 'Pending') return '#F59E0B';
    if (status === 'Approved') return '#059669';
    if (status === 'Resolved') return '#3B82F6';
    if (status === 'Rejected') return '#DC2626';
    return '#6B7280';
  };

  return (
    <SafeAreaView style={styles.container}>
      <DashboardHeader userName="Admin" userRole="Welfare" isDesktop={Platform.OS === 'web'} />
      
      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={DEEP_BLUE} />}
      >
        <QuickActions 
          isDesktop={Platform.OS === 'web'}
          actions={[
            {
              title: 'Record Case',
              icon: 'add-circle',
              route: '/(tabs)/(departments)/welfare/add-case',
              color: '#10B981',
            },
            {
              title: 'View Cases',
              icon: 'list',
              route: '/(tabs)/(departments)/welfare/cases',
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
            <Text style={styles.sectionTitle}>Recent Welfare Cases</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/(departments)/welfare/cases')}>
              <Text style={styles.seeAllText}>See All</Text>
            </TouchableOpacity>
          </View>
          
          <View style={styles.listContainer}>
            {loading ? (
              <ActivityIndicator color={DEEP_BLUE} style={{ margin: 20 }} />
            ) : cases.length === 0 ? (
              <Text style={styles.emptyText}>No welfare cases found.</Text>
            ) : (
              cases.map((welfareCase, index) => (
                <TouchableOpacity 
                  key={welfareCase.id}
                  style={[styles.listItem, index === cases.length - 1 && { borderBottomWidth: 0 }]}
                  onPress={() => router.push(`/(tabs)/(departments)/welfare/cases`)}
                >
                  <View style={[styles.iconBox, { backgroundColor: '#FEF3C7' }]}>
                    <Ionicons name="medical" size={20} color="#D97706" />
                  </View>
                  <View style={styles.itemContent}>
                    <Text style={styles.itemTitle}>{welfareCase.title}</Text>
                    <Text style={styles.itemSubtitle}>
                      {welfareCase.member ? `${welfareCase.member.first_name} ${welfareCase.member.last_name}` : 'Unknown'}
                    </Text>
                    <Text style={styles.dateText}>{new Date(welfareCase.created_at).toLocaleDateString()}</Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(welfareCase.status) + '20' }]}>
                    <Text style={[styles.statusText, { color: getStatusColor(welfareCase.status) }]}>
                      {welfareCase.status}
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
    color: '#4B5563',
    marginBottom: 2,
  },
  dateText: {
    fontSize: 11,
    color: '#9CA3AF',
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
