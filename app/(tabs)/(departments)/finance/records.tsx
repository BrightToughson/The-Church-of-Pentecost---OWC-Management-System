import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, ActivityIndicator, Platform, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { supabase } from '../../../../lib/supabase';
import DashboardHeader from '../../../../components/dashboard/DashboardHeader';

const DEEP_BLUE = '#003366';

type Transaction = {
  id: string;
  type: 'income' | 'expense';
  category: string;
  amount: number;
  transaction_date: string;
  description: string;
  status: string;
};

type Category = {
  id: string;
  name: string;
};

export default function RecordsLedgerScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  
  // Filters
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  // Optional date filters could be added here in the future
  
  const fetchCategories = async () => {
    const { data } = await supabase.from('finance_categories').select('*').order('name');
    setCategories(data || []);
  };

  const fetchRecords = async () => {
    setLoading(true);
    try {
      let query = supabase.from('finance_transactions').select('*').order('transaction_date', { ascending: false });
      
      if (selectedCategory !== 'All') {
        query = query.eq('category', selectedCategory);
      }
      
      const { data, error } = await query;
      if (error) throw error;
      setTransactions(data || []);
    } catch (err: any) {
      Alert.alert('Error loading records', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchRecords();
  }, [selectedCategory]);

  const totalAmount = transactions.reduce((acc, tx) => acc + Number(tx.amount), 0);

  return (
    <SafeAreaView style={styles.container}>
      <DashboardHeader userName="Admin" userRole="Finance & Accounts" isDesktop={Platform.OS === 'web'} />
      
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.headerRow}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={20} color={DEEP_BLUE} />
            <Text style={styles.backText}>Back to Dashboard</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.titleArea}>
          <View>
            <Text style={styles.pageTitle}>Records Ledger</Text>
            <Text style={styles.pageSubtitle}>View all financial records and filter by category</Text>
          </View>
          <View style={styles.totalBox}>
            <Text style={styles.totalLabel}>Filtered Total</Text>
            <Text style={styles.totalValue}>₵{totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</Text>
          </View>
        </View>

        <View style={styles.filterSection}>
          <Text style={styles.filterLabel}>Filter by Category:</Text>
          <View style={{ zIndex: 10 }}>
            <TouchableOpacity 
              style={styles.dropdownToggle}
              onPress={() => setShowCategoryDropdown(!showCategoryDropdown)}
            >
              <Text style={styles.dropdownToggleText}>{selectedCategory}</Text>
              <Ionicons name={showCategoryDropdown ? 'chevron-up' : 'chevron-down'} size={20} color="#64748B" />
            </TouchableOpacity>

            {showCategoryDropdown && (
              <View style={styles.dropdownMenu}>
                <TouchableOpacity 
                  style={styles.dropdownItem}
                  onPress={() => { setSelectedCategory('All'); setShowCategoryDropdown(false); }}
                >
                  <Text style={styles.dropdownItemText}>All Categories</Text>
                  {selectedCategory === 'All' && <Ionicons name="checkmark" size={18} color={DEEP_BLUE} />}
                </TouchableOpacity>
                {categories.map(cat => (
                  <TouchableOpacity 
                    key={cat.id} 
                    style={styles.dropdownItem}
                    onPress={() => { setSelectedCategory(cat.name); setShowCategoryDropdown(false); }}
                  >
                    <Text style={styles.dropdownItemText}>{cat.name}</Text>
                    {selectedCategory === cat.name && <Ionicons name="checkmark" size={18} color={DEEP_BLUE} />}
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        </View>

        <View style={styles.tableCard}>
          {loading ? (
            <ActivityIndicator size="large" color={DEEP_BLUE} style={{ margin: 40 }} />
          ) : transactions.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="document-text-outline" size={48} color="#CBD5E1" />
              <Text style={styles.emptyText}>No records found for the selected filter.</Text>
            </View>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View>
                <View style={styles.tableHeader}>
                  <Text style={[styles.headerCell, { width: 120 }]}>Date</Text>
                  <Text style={[styles.headerCell, { width: 160 }]}>Category</Text>
                  <Text style={[styles.headerCell, { width: 120 }]}>Amount (₵)</Text>
                  <Text style={[styles.headerCell, { width: 100 }]}>Type</Text>
                  <Text style={[styles.headerCell, { width: 100 }]}>Status</Text>
                  <Text style={[styles.headerCell, { width: 250 }]}>Description</Text>
                </View>
                
                {transactions.map(tx => (
                  <View key={tx.id} style={styles.tableRow}>
                    <Text style={[styles.cellText, { width: 120 }]}>{new Date(tx.transaction_date).toLocaleDateString()}</Text>
                    <Text style={[styles.cellText, { width: 160, fontWeight: '600', color: '#1E293B' }]}>{tx.category}</Text>
                    <Text style={[styles.cellText, { width: 120, fontWeight: '700', color: tx.type === 'income' ? '#10B981' : '#EF4444' }]}>
                      {Number(tx.amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </Text>
                    <View style={[{ width: 100 }]}>
                      <View style={[styles.badge, { backgroundColor: tx.type === 'income' ? '#ECFDF5' : '#FEF2F2' }]}>
                        <Text style={[styles.badgeText, { color: tx.type === 'income' ? '#10B981' : '#EF4444' }]}>{tx.type.toUpperCase()}</Text>
                      </View>
                    </View>
                    <Text style={[styles.cellText, { width: 100, textTransform: 'capitalize' }]}>{tx.status}</Text>
                    <Text style={[styles.cellText, { width: 250 }]} numberOfLines={2}>{tx.description}</Text>
                  </View>
                ))}
              </View>
            </ScrollView>
          )}
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F3F4F6' },
  scrollContent: { padding: 20, paddingBottom: 60, maxWidth: 1000, alignSelf: 'center', width: '100%' },
  headerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  backButton: { flexDirection: 'row', alignItems: 'center' },
  backText: { color: DEEP_BLUE, fontWeight: '600', marginLeft: 8 },
  
  titleArea: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 24, flexWrap: 'wrap', gap: 16 },
  pageTitle: { fontSize: 28, fontWeight: '800', color: DEEP_BLUE },
  pageSubtitle: { fontSize: 16, color: '#64748B', marginTop: 4 },
  
  totalBox: { backgroundColor: '#ECFDF5', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12, borderWidth: 1, borderColor: '#D1FAE5' },
  totalLabel: { fontSize: 12, color: '#059669', fontWeight: '600', marginBottom: 4 },
  totalValue: { fontSize: 24, color: '#059669', fontWeight: '800' },

  filterSection: { flexDirection: 'row', alignItems: 'center', marginBottom: 20, zIndex: 10 },
  filterLabel: { fontSize: 15, fontWeight: '600', color: '#475569', marginRight: 12 },
  dropdownToggle: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#FFF', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 8, paddingHorizontal: 16, paddingVertical: 10, minWidth: 200 },
  dropdownToggleText: { fontSize: 15, color: '#1E293B', fontWeight: '500' },
  dropdownMenu: { position: 'absolute', top: '100%', left: 0, right: 0, backgroundColor: '#FFF', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 8, marginTop: 4, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 4, elevation: 4 },
  dropdownItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  dropdownItemText: { fontSize: 14, color: '#334155' },

  tableCard: { backgroundColor: '#FFF', borderRadius: 16, padding: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 2, minHeight: 300 },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
  emptyText: { marginTop: 12, color: '#64748B', fontSize: 15 },

  tableHeader: { flexDirection: 'row', backgroundColor: '#F8FAFC', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#E2E8F0', borderRadius: 8 },
  headerCell: { fontSize: 13, fontWeight: '700', color: '#475569', paddingHorizontal: 8 },
  
  tableRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  cellText: { fontSize: 14, color: '#64748B', paddingHorizontal: 8 },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  badgeText: { fontSize: 11, fontWeight: '700' }
});
