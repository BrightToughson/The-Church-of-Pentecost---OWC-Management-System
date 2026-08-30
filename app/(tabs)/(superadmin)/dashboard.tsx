import React, { useEffect, useState } from 'react';
import { StyleSheet, View, Text, ScrollView, SafeAreaView, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../../../lib/supabase';
import Skeleton from '../../../components/ui/Skeleton';
import DashboardHeader from '../../../components/dashboard/DashboardHeader';
import QuickActions from '../../../components/dashboard/QuickActions';
import AttendanceStats, { AttendanceStatsData } from '../../../components/dashboard/AttendanceStats';
import OverviewStats, { OverviewStatsData } from '../../../components/dashboard/OverviewStats';
import RecentActivities, { ActivityEntry } from '../../../components/dashboard/RecentActivities';

const GOLD = '#FFD700';
const DEEP_BLUE = '#003366';

// Reusable master sets
const LEADERSHIP = ['Super Admin', 'Presiding Elder'];

const QUICK_ACTIONS = [
  {
    title: 'Applications',
    icon: 'admin-panel-settings' as any,
    route: '/(tabs)/(superadmin)/applications',
    roles: ['Super Admin', 'IT'],
    color: '#3B82F6', 
  },
  {
    title: 'Events',
    icon: 'event' as any,
    route: '/(tabs)/(shared)/events',
    roles: [...LEADERSHIP, 'Secretary', 'Events', 'Media'],
    color: '#8B5CF6', 
  },
  {
    title: 'Church Members',
    icon: 'people' as any,
    route: '/(tabs)/(shared)/directory',
    roles: [...LEADERSHIP, 'Secretary', 'Membership Admin', 'Evangelism'], 
    color: '#F59E0B', 
  },
  {
    title: 'Inbox',
    icon: 'mail' as any,
    route: '/(tabs)/(shared)/inbox',
    roles: ['Super Admin'], 
    color: '#EF4444', 
  },
  {
    title: 'Cloud Drive',
    icon: 'cloud' as any,
    route: '/(tabs)/(shared)/files',
    roles: ['Super Admin'], 
    color: '#06B6D4', 
  }
];

export default function SuperAdminDashboard() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;
  const [profile, setProfile]           = useState<any>(null);
  const [loading, setLoading]           = useState(true);
  const [attendance, setAttendance]     = useState<AttendanceStatsData | null>(null);
  const [totalMembers, setTotalMembers] = useState(0);
  const [overview, setOverview]         = useState<OverviewStatsData | null>(null);
  const [activities, setActivities]     = useState<ActivityEntry[] | null>(null);

  useEffect(() => {
    fetchProfileAndData();
  }, []);

  const fetchProfileAndData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setLoading(false); return; }

      const { data, error } = await supabase
        .from('profiles')
        .select('full_name, role, email')
        .eq('id', user.id)
        .single();

      if (!error && data) {
        setProfile(data);
        fetchAttendanceStats();
        fetchTotalMembers();
        fetchOverviewStats();
        fetchActivities();
      }
    } catch (err) {
      console.error('Error fetching data', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchTotalMembers = async () => {
    const { count } = await supabase
      .from('profiles')
      .select('*', { count: 'exact', head: true })
      .not('role', 'eq', 'Pending');
    setTotalMembers(count ?? 0);
  };

  const fetchOverviewStats = async () => {
    const { count: total } = await supabase
      .from('profiles')
      .select('*', { count: 'exact', head: true })
      .not('role', 'eq', 'Pending');

    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);
    const { count: newCount } = await supabase
      .from('profiles')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', startOfMonth.toISOString())
      .not('role', 'eq', 'Pending');

    const { data: givingRows } = await supabase
      .from('giving')
      .select('amount')
      .eq('status', 'confirmed')
      .gte('created_at', startOfMonth.toISOString());

    const tithesTotal = (givingRows ?? []).reduce(
      (sum, r) => sum + parseFloat(r.amount ?? 0), 0
    );

    setOverview({
      totalMembers: total ?? 0,
      newThisMonth: newCount ?? 0,
      monthlyTithes: tithesTotal,
    });
  };

  const fetchActivities = async () => {
    const { data } = await supabase
      .from('audit_log')
      .select('id, action, details, created_at')
      .order('created_at', { ascending: false })
      .limit(5);
    setActivities(data ?? []);
  };

  const fetchAttendanceStats = async () => {
    const { data: mainRows } = await supabase
      .from('attendance')
      .select('service_date, count')
      .eq('service_type', 'Main Service')
      .order('service_date', { ascending: false })
      .limit(5);

    if (!mainRows || mainRows.length === 0) return;

    const sorted = [...mainRows].reverse();
    const thisWeek = sorted[sorted.length - 1].count;
    const monthlyAvg = Math.round(sorted.reduce((s, r) => s + r.count, 0) / sorted.length);

    const weekly = sorted.map(r => ({
      week: new Date(r.service_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
      count: r.count,
    }));

    const latestDate = mainRows[0].service_date;
    const { data: breakdownRows } = await supabase
      .from('attendance')
      .select('service_type, count')
      .eq('service_date', latestDate);

    const SERVICE_META: Record<string, { icon: any; color: string }> = {
      'Main Service':  { icon: 'church',       color: '#3B82F6' },
      'Sunday School': { icon: 'menu-book',    color: '#8B5CF6' },
      'Bible Study':   { icon: 'auto-stories', color: '#10B981' },
    };

    const breakdown = (breakdownRows ?? []).map(r => ({
      label: r.service_type,
      count: r.count,
      icon:  SERVICE_META[r.service_type]?.icon  ?? 'event',
      color: SERVICE_META[r.service_type]?.color ?? '#6B7280',
    }));

    setAttendance({ thisWeek, monthlyAvg, totalMembers: 0, rate: 0, weekly, breakdown });
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Header Skeleton */}
          <View style={{ backgroundColor: DEEP_BLUE, padding: 24, paddingTop: 60, borderBottomLeftRadius: 30, borderBottomRightRadius: 30, marginBottom: 24 }}>
            <Skeleton width={200} height={28} borderRadius={14} style={{ marginBottom: 8, opacity: 0.5 }} />
            <Skeleton width={120} height={16} borderRadius={8} style={{ opacity: 0.5 }} />
          </View>
          
          <View style={styles.mainContent}>
            {/* Banner Skeleton */}
            <View style={[styles.reportBanner, { alignItems: 'center' }]}>
              <Skeleton width={48} height={48} borderRadius={24} style={{ marginRight: 16 }} />
              <View style={{ flex: 1, gap: 8 }}>
                <Skeleton width="80%" height={20} />
                <Skeleton width="100%" height={16} />
              </View>
            </View>

            {/* Quick Actions Skeleton */}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 24 }}>
              {[1, 2, 3, 4].map((i) => (
                <View key={i} style={{ width: '48%', height: 100, backgroundColor: '#FFF', borderRadius: 16, marginBottom: 16, padding: 16, justifyContent: 'space-between' }}>
                  <Skeleton width={32} height={32} borderRadius={16} />
                  <Skeleton width="70%" height={14} />
                </View>
              ))}
            </View>
            
            {/* Stats Skeleton */}
            <View style={{ backgroundColor: '#FFF', borderRadius: 16, padding: 20, marginBottom: 24 }}>
              <Skeleton width={150} height={20} style={{ marginBottom: 16 }} />
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Skeleton width="45%" height={80} borderRadius={12} />
                <Skeleton width="45%" height={80} borderRadius={12} />
              </View>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  const userRole = profile?.role || 'Super Admin';
  const userName = profile?.full_name || profile?.email?.split('@')[0] || 'Admin';
  const allowedActions = QUICK_ACTIONS.filter(action => action.roles.includes(userRole));

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <DashboardHeader userName={userName} userRole={userRole} isDesktop={isDesktop} />
        
        <View style={styles.mainContent}>
          <View style={styles.reportBanner}>
            <View style={styles.bannerIconContainer}>
              <Ionicons name="notifications" size={24} color={GOLD} />
            </View>
            <View style={styles.bannerTextContainer}>
              <Text style={styles.reportBannerTitle}>Welcome to the Super Admin Portal</Text>
              <Text style={styles.reportBannerText}>
                You have full access to all modules and system settings.
              </Text>
            </View>
          </View>

          <QuickActions actions={allowedActions} isDesktop={isDesktop} />
          <AttendanceStats attendance={attendance} totalMembers={totalMembers} />
          <OverviewStats overview={overview} />
          <RecentActivities activities={activities} />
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
    paddingBottom: 40,
  },
  mainContent: {
    paddingHorizontal: 20,
    maxWidth: 800,
    width: '100%',
    alignSelf: 'center',
  },
  reportBanner: {
    flexDirection: 'row',
    backgroundColor: '#FFF',
    padding: 16,
    borderRadius: 16,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    alignItems: 'flex-start',
  },
  bannerIconContainer: {
    backgroundColor: `${DEEP_BLUE}10`,
    padding: 10,
    borderRadius: 12,
  },
  bannerTextContainer: {
    flex: 1,
    marginLeft: 16,
  },
  reportBannerTitle: {
    fontWeight: '700',
    color: '#1F2937',
    fontSize: 16,
    marginBottom: 4,
  },
  reportBannerText: {
    color: '#6B7280',
    fontSize: 14,
    lineHeight: 20,
  },
});
