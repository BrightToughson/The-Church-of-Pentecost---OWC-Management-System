import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, ActivityIndicator, Platform, Alert, RefreshControl } from 'react-native';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import DashboardHeader from '../../../../components/dashboard/DashboardHeader';
import QuickActions from '../../../../components/dashboard/QuickActions';
import { supabase, getUserRole } from '../../../../lib/supabase';
import Colors from '../../../../constants/Colors';

const DEEP_BLUE = '#003366';
const GOLD = '#FFD700';

type Transaction = {
  id: string;
  type: 'income' | 'expense';
  category: string;
  amount: number;
  transaction_date: string;
  description: string;
  status: 'pending' | 'approved' | 'rejected';
};

export default function FinanceDashboard() {
  const router = useRouter();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [role, setRole] = useState('user');

  // Stats
  const [totalIncome, setTotalIncome] = useState(0);
  const [totalExpenses, setTotalExpenses] = useState(0);

  const fetchFinancials = async () => {
    try {
      const { data, error } = await supabase
        .from('finance_transactions')
        .select('*')
        .order('transaction_date', { ascending: false })
        .limit(20);

      if (error) throw error;

      setTransactions(data || []);

      // Calculate totals for the current month
      const currentMonth = new Date().getMonth();
      const currentYear = new Date().getFullYear();

      let inc = 0;
      let exp = 0;

      (data || []).forEach(tx => {
        const txDate = new Date(tx.transaction_date);
        if (txDate.getMonth() === currentMonth && txDate.getFullYear() === currentYear) {
           // Only count approved expenses or any income
           if (tx.type === 'income') {
             inc += Number(tx.amount);
           } else if (tx.type === 'expense' && tx.status === 'approved') {
             exp += Number(tx.amount);
           }
        }
      });

      setTotalIncome(inc);
      setTotalExpenses(exp);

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
    fetchFinancials();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchFinancials();
  };

  const balance = totalIncome - totalExpenses;

  const handleUpdateStatus = async (id: string, newStatus: 'approved' | 'rejected') => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");
      
      const { error } = await supabase
        .from('finance_transactions')
        .update({ status: newStatus, approved_by: user.id })
        .eq('id', id);

      if (error) throw error;
      fetchFinancials();
    } catch (err: any) {
      Alert.alert('Error updating transaction', err.message);
    }
  };

  const StatCard = ({ title, amount, type, icon, color }: any) => (
    <View style={styles.statCard}>
      <View style={[styles.statIconContainer, { backgroundColor: color + '15' }]}>
        <Ionicons name={icon} size={24} color={color} />
      </View>
      <Text style={styles.statTitle}>{title}</Text>
      <Text style={[styles.statAmount, { color: color }]}>
        ₵{amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <DashboardHeader userName="Admin" userRole="Finance & Accounts" isDesktop={Platform.OS === 'web'} />
      
      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={DEEP_BLUE} />}
      >
        <QuickActions 
          isDesktop={Platform.OS === 'web'}
          actions={[
            {
              title: 'Record Entry',
              icon: 'add',
              route: '/(tabs)/(departments)/finance/select-category',
              color: '#10B981',
            },
            {
              title: 'View Records',
              icon: 'list',
              route: '/(tabs)/(departments)/finance/google-sheet-view',
              color: DEEP_BLUE,
            },
            {
              title: 'AI Assistant',
              icon: 'sparkles',
              route: '/(tabs)/(shared)/ai-assistant',
              color: GOLD,
            },
            {
              title: 'Add Member',
              icon: 'person-add',
              route: '/(tabs)/(shared)/add-member',
              color: '#3B82F6',
            },
            {
              title: 'Events',
              icon: 'calendar',
              route: '/(tabs)/(shared)/events',
              color: '#EC4899',
            }
          ]} 
        />

        <View style={styles.topActions}>
          <Text style={styles.sectionTitle}>Financial Overview (This Month)</Text>
        </View>

        <View style={styles.statsGrid}>
          <StatCard title="Total Income" amount={totalIncome} type="income" icon="arrow-down-circle" color="#10B981" />
          <StatCard title="Total Expenses" amount={totalExpenses} type="expense" icon="arrow-up-circle" color="#EF4444" />
          <StatCard title="Net Balance" amount={balance} type="balance" icon="wallet" color={DEEP_BLUE} />
        </View>



      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F3F4F6' },
  scrollContent: { padding: 20, paddingBottom: 60, maxWidth: 1200, alignSelf: 'center', width: '100%' },
  topActions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 },
  sectionTitle: { fontSize: 20, fontWeight: '700', color: DEEP_BLUE },
  actionBtnPrimary: { backgroundColor: DEEP_BLUE, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8, gap: 6 },
  actionBtnPrimaryText: { color: '#FFF', fontWeight: '600', fontSize: 14 },
  actionBtnSecondary: { backgroundColor: '#FFF', borderWidth: 1, borderColor: DEEP_BLUE, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8, gap: 6 },
  actionBtnSecondaryText: { color: DEEP_BLUE, fontWeight: '600', fontSize: 14 },
  
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  statCard: { flex: 1, minWidth: 200, backgroundColor: '#FFF', borderRadius: 16, padding: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 2 },
  statIconContainer: { width: 48, height: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  statTitle: { fontSize: 14, color: '#64748B', fontWeight: '500', marginBottom: 4 },
  statAmount: { fontSize: 28, fontWeight: '800' },
  
  card: { backgroundColor: '#FFF', borderRadius: 16, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 2 },
  txRow: { flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  txIcon: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  txDetails: { flex: 1, marginRight: 16 },
  txCategory: { fontSize: 16, fontWeight: '600', color: '#1E293B', marginBottom: 4 },
  txDate: { fontSize: 13, color: '#64748B' },
  txRight: { alignItems: 'flex-end' },
  txAmount: { fontSize: 16, fontWeight: '700', marginBottom: 6 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  statusText: { fontSize: 10, fontWeight: '700' },
  actionButtons: { flexDirection: 'row', gap: 8, marginTop: 8 },
  actionBtn: { padding: 4, borderRadius: 4 }
});
