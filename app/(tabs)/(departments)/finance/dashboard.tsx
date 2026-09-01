import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, ActivityIndicator, Platform, Alert, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import DashboardHeader from '../../../../components/dashboard/DashboardHeader';
import QuickActions from '../../../../components/dashboard/QuickActions';
import { supabase, getUserRole } from '../../../../lib/supabase';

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

type WelfarePayout = {
  id: string;
  title: string;
  requested_amount: number;
  status: string;
  finance_status: string;
  created_at: string;
  application: { full_name: string };
};

export default function FinanceDashboard() {
  const router = useRouter();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [welfarePayouts, setWelfarePayouts] = useState<WelfarePayout[]>([]);
  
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
           if (tx.type === 'income') inc += Number(tx.amount);
           else if (tx.type === 'expense' && tx.status === 'approved') exp += Number(tx.amount);
        }
      });

      setTotalIncome(inc);
      setTotalExpenses(exp);
      
      // Fetch Pending Welfare Payouts
      const { data: payouts, error: pErr } = await supabase
        .from('welfare_cases')
        .select(`
          *,
          application:welfare_applications(full_name)
        `)
        .eq('status', 'Approved') // Approved by Welfare
        .order('created_at', { ascending: true });

      if (pErr) throw pErr;
      setWelfarePayouts(pErr ? [] : payouts);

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

  const handleProcessWelfare = async (payout: WelfarePayout, markAs: 'Paid' | 'Rejected') => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Update welfare case status
      const { error: wErr } = await supabase
        .from('welfare_cases')
        .update({ 
          finance_status: markAs,
          finance_processed_by: user.id,
          paid_date: new Date().toISOString()
        })
        .eq('id', payout.id);

      if (wErr) throw wErr;

      // If Paid, automatically insert an expense transaction
      if (markAs === 'Paid') {
        const { error: tErr } = await supabase
          .from('finance_transactions')
          .insert([{
            type: 'expense',
            category: 'Welfare / Charity',
            amount: payout.requested_amount,
            transaction_date: new Date().toISOString().split('T')[0],
            description: `Welfare Payout: ${payout.title} for ${payout.application?.full_name}`,
            status: 'approved',
            entered_by: user.id,
            approved_by: user.id
          }]);
        if (tErr) console.error("Failed to insert transaction log", tErr);
      }

      Alert.alert('Success', `Welfare request marked as ${markAs}`);
      fetchFinancials();
    } catch (err: any) {
      Alert.alert('Error', err.message);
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

        {welfarePayouts.length > 0 && (
          <>
            <Text style={[styles.sectionTitle, { marginTop: 30, marginBottom: 16 }]}>Pending Welfare Payouts</Text>
            <View style={styles.card}>
              {welfarePayouts.filter(p => p.finance_status === 'Pending').length === 0 ? (
                <Text style={styles.emptyText}>All welfare payouts processed.</Text>
              ) : (
                welfarePayouts.filter(p => p.finance_status === 'Pending').map((payout, index) => (
                  <View key={payout.id} style={[styles.txRow, index === welfarePayouts.length - 1 && { borderBottomWidth: 0 }]}>
                    <View style={[styles.txIcon, { backgroundColor: '#FEF3C7' }]}>
                      <Ionicons name="cash" size={20} color="#D97706" />
                    </View>
                    <View style={styles.txDetails}>
                      <Text style={styles.txCategory}>{payout.title}</Text>
                      <Text style={styles.txDate}>{payout.application?.full_name} • Welfare Approved</Text>
                    </View>
                    <View style={styles.txRight}>
                      <Text style={styles.txAmount}>₵{payout.requested_amount.toFixed(2)}</Text>
                      <View style={styles.actionButtons}>
                        <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#10B981' }]} onPress={() => handleProcessWelfare(payout, 'Paid')}>
                          <Text style={styles.statusText}>PAY</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#EF4444' }]} onPress={() => handleProcessWelfare(payout, 'Rejected')}>
                          <Text style={styles.statusText}>REJECT</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                ))
              )}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F3F4F6' },
  scrollContent: { padding: 20, paddingBottom: 60, maxWidth: 1200, alignSelf: 'center', width: '100%' },
  topActions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 },
  sectionTitle: { fontSize: 20, fontWeight: '700', color: DEEP_BLUE },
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
  actionButtons: { flexDirection: 'row', gap: 8, marginTop: 8 },
  actionBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6 },
  statusText: { color: '#FFF', fontSize: 12, fontWeight: '700' },
  emptyText: { padding: 20, textAlign: 'center', color: '#64748B', fontStyle: 'italic' }
});
