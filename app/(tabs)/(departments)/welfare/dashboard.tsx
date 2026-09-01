import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, ActivityIndicator, Platform, Alert, RefreshControl, Share } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import DashboardHeader from '../../../../components/dashboard/DashboardHeader';
import QuickActions from '../../../../components/dashboard/QuickActions';
import { supabase, getUserRole } from '../../../../lib/supabase';

const DEEP_BLUE = '#003366';
const GOLD = '#FFD700';

type WelfareApplication = {
  id: string;
  full_name: string;
  reason_for_help: string;
  status: string;
  created_at: string;
};

type WelfareCase = {
  id: string;
  title: string;
  requested_amount: number;
  status: string;
  finance_status: string;
  created_at: string;
  application: { full_name: string };
};

export default function WelfareDashboard() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'applications' | 'requests'>('applications');
  
  const [applications, setApplications] = useState<WelfareApplication[]>([]);
  const [cases, setCases] = useState<WelfareCase[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [role, setRole] = useState('user');

  const fetchRecords = async () => {
    setLoading(true);
    try {
      if (activeTab === 'applications') {
        const { data, error } = await supabase
          .from('welfare_applications')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(20);
        if (error) throw error;
        setApplications(data || []);
      } else {
        const { data, error } = await supabase
          .from('welfare_cases')
          .select(`
            *,
            application:welfare_applications(full_name)
          `)
          .order('created_at', { ascending: false })
          .limit(20);
        if (error) throw error;
        setCases(data || []);
      }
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
  }, []);

  useEffect(() => {
    fetchRecords();
  }, [activeTab]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchRecords();
  };

  const getStatusColor = (status: string) => {
    if (status === 'Pending Review' || status === 'Pending') return '#F59E0B';
    if (status === 'Accepted' || status === 'Approved' || status === 'Paid') return '#059669';
    if (status === 'Interview Scheduled') return '#3B82F6';
    if (status === 'Rejected' || status === 'Denied') return '#DC2626';
    return '#6B7280';
  };

  const handleShareForm = async () => {
    try {
      // For local testing, using localhost. Change this to your real domain when deploying!
      const baseUrl = Platform.OS === 'web' ? window.location.origin : 'http://localhost:8081';
      const url = `${baseUrl}/public/welfare-apply`;
      await Share.share({
        message: `Please fill out this form to apply for welfare assistance from OWC: ${url}`,
        url: url,
        title: 'OWC Welfare Application Form'
      });
    } catch (error: any) {
      Alert.alert('Error sharing', error.message);
    }
  };

  const handleShareFundForm = async () => {
    try {
      const baseUrl = Platform.OS === 'web' ? window.location.origin : 'http://localhost:8081';
      const url = `${baseUrl}/public/welfare-fund-request`;
      await Share.share({
        message: `Please use this link to submit your financial request. You will need your 5-digit Passcode:\n${url}`,
        url: url,
        title: 'OWC Welfare Fund Request Form'
      });
    } catch (error: any) {
      Alert.alert('Error sharing', error.message);
    }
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
              title: 'Share Intake Form',
              icon: 'share-social',
              onPress: handleShareForm,
              color: '#3B82F6',
            },
            {
              title: 'Share Request Form',
              icon: 'cash-outline',
              onPress: handleShareFundForm,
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

        <View style={styles.tabsContainer}>
          <TouchableOpacity 
            style={[styles.tab, activeTab === 'applications' && styles.activeTab]}
            onPress={() => setActiveTab('applications')}
          >
            <Text style={[styles.tabText, activeTab === 'applications' && styles.activeTabText]}>Intake Applications</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.tab, activeTab === 'requests' && styles.activeTab]}
            onPress={() => setActiveTab('requests')}
          >
            <Text style={[styles.tabText, activeTab === 'requests' && styles.activeTabText]}>Financial Requests</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <View style={styles.listContainer}>
            {loading ? (
              <ActivityIndicator color={DEEP_BLUE} style={{ margin: 20 }} />
            ) : activeTab === 'applications' ? (
              applications.length === 0 ? (
                <Text style={styles.emptyText}>No applications found.</Text>
              ) : (
                applications.map((app, index) => (
                  <TouchableOpacity 
                    key={app.id}
                    style={[styles.listItem, index === applications.length - 1 && { borderBottomWidth: 0 }]}
                    onPress={() => router.push(`/(tabs)/(departments)/welfare/application/${app.id}`)}
                  >
                    <View style={[styles.iconBox, { backgroundColor: '#EFF6FF' }]}>
                      <Ionicons name="document-text" size={20} color="#3B82F6" />
                    </View>
                    <View style={styles.itemContent}>
                      <Text style={styles.itemTitle}>{app.full_name}</Text>
                      <Text style={styles.itemSubtitle} numberOfLines={1}>{app.reason_for_help}</Text>
                      <Text style={styles.dateText}>{new Date(app.created_at).toLocaleDateString()}</Text>
                    </View>
                    <View style={[styles.statusBadge, { backgroundColor: getStatusColor(app.status) + '20' }]}>
                      <Text style={[styles.statusText, { color: getStatusColor(app.status) }]}>{app.status}</Text>
                    </View>
                  </TouchableOpacity>
                ))
              )
            ) : (
              cases.length === 0 ? (
                <Text style={styles.emptyText}>No financial requests found.</Text>
              ) : (
                cases.map((req, index) => (
                  <TouchableOpacity 
                    key={req.id}
                    style={[styles.listItem, index === cases.length - 1 && { borderBottomWidth: 0 }]}
                    onPress={() => router.push(`/(tabs)/(departments)/welfare/case/${req.id}`)}
                  >
                    <View style={[styles.iconBox, { backgroundColor: '#FEF3C7' }]}>
                      <Ionicons name="cash" size={20} color="#D97706" />
                    </View>
                    <View style={styles.itemContent}>
                      <Text style={styles.itemTitle}>{req.title}</Text>
                      <Text style={styles.itemSubtitle}>
                        {req.application?.full_name || 'Unknown Applicant'} • ¢{req.requested_amount}
                      </Text>
                      <Text style={styles.dateText}>{new Date(req.created_at).toLocaleDateString()}</Text>
                    </View>
                    <View style={styles.badgeColumn}>
                      <View style={[styles.statusBadge, { backgroundColor: getStatusColor(req.status) + '20', marginBottom: 4 }]}>
                        <Text style={[styles.statusText, { color: getStatusColor(req.status) }]}>Welfare: {req.status}</Text>
                      </View>
                      <View style={[styles.statusBadge, { backgroundColor: getStatusColor(req.finance_status) + '20' }]}>
                        <Text style={[styles.statusText, { color: getStatusColor(req.finance_status) }]}>Finance: {req.finance_status || 'Pending'}</Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                ))
              )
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
  tabsContainer: {
    flexDirection: 'row',
    marginTop: 24,
    backgroundColor: '#E5E7EB',
    borderRadius: 8,
    padding: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 6,
  },
  activeTab: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  activeTabText: {
    color: DEEP_BLUE,
  },
  section: {
    marginTop: 16,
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
    paddingRight: 8,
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
  badgeColumn: {
    alignItems: 'flex-end',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  emptyText: {
    padding: 20,
    textAlign: 'center',
    color: '#6B7280',
    fontStyle: 'italic',
  }
});
