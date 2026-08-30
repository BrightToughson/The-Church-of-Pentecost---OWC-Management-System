import React, { useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, Alert, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { supabase } from '../../../../lib/supabase';
import DashboardHeader from '../../../../components/dashboard/DashboardHeader';

const DEEP_BLUE = '#003366';

type RowData = {
  id: string;
  date: string;
  amount: string;
  description: string;
};

export default function SpreadsheetEntryScreen() {
  const router = useRouter();
  const { categoryName, categoryType } = useLocalSearchParams<{ categoryName: string, categoryType: 'income' | 'expense' }>();
  
  const [rows, setRows] = useState<RowData[]>([
    { id: '1', date: new Date().toISOString().split('T')[0], amount: '', description: '' },
    { id: '2', date: new Date().toISOString().split('T')[0], amount: '', description: '' },
    { id: '3', date: new Date().toISOString().split('T')[0], amount: '', description: '' },
  ]);
  
  const [saving, setSaving] = useState(false);

  const handleAddRow = () => {
    setRows([...rows, { id: Math.random().toString(), date: new Date().toISOString().split('T')[0], amount: '', description: '' }]);
  };

  const handleRemoveRow = (id: string) => {
    if (rows.length === 1) return;
    setRows(rows.filter(r => r.id !== id));
  };

  const handleChange = (id: string, field: keyof RowData, value: string) => {
    setRows(rows.map(r => r.id === id ? { ...r, [field]: value } : r));
  };

  const handleSaveAll = async () => {
    // Filter out completely empty rows
    const validRows = rows.filter(r => r.amount.trim() !== '' || r.description.trim() !== '');
    
    if (validRows.length === 0) {
      Alert.alert('Empty', 'Please enter at least one transaction to save.');
      return;
    }

    // Validate
    for (let i = 0; i < validRows.length; i++) {
      const r = validRows[i];
      if (!r.amount || isNaN(Number(r.amount)) || Number(r.amount) <= 0) {
        Alert.alert('Invalid Amount', `Row ${i + 1} has an invalid amount.`);
        return;
      }
      if (!r.date || !r.date.match(/^\d{4}-\d{2}-\d{2}$/)) {
        Alert.alert('Invalid Date', `Row ${i + 1} has an invalid date. Please use YYYY-MM-DD.`);
        return;
      }
    }

    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const insertData = validRows.map(r => ({
        type: categoryType,
        category: categoryName,
        amount: Number(r.amount),
        description: r.description.trim() || 'Bulk Entry',
        transaction_date: r.date,
        status: categoryType === 'income' ? 'approved' : 'pending',
        recorded_by: user.id
      }));

      const { error } = await supabase.from('finance_transactions').insert(insertData);
      
      if (error) throw error;

      Alert.alert('Success', `Successfully saved ${validRows.length} entries for ${categoryName}!`);
      router.back();
    } catch (error: any) {
      Alert.alert('Save Failed', error.message);
    } finally {
      setSaving(false);
    }
  };

  // Calculate quick total
  const totalAmount = rows.reduce((acc, r) => acc + (Number(r.amount) || 0), 0);

  return (
    <SafeAreaView style={styles.container}>
      <DashboardHeader userName="Admin" userRole="Finance & Accounts" isDesktop={Platform.OS === 'web'} />
      
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.headerRow}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={20} color={DEEP_BLUE} />
            <Text style={styles.backText}>Back to Categories</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.titleArea}>
          <View>
            <Text style={styles.pageTitle}>{categoryName} Entry</Text>
            <Text style={styles.pageSubtitle}>Batch record multiple {categoryType} entries</Text>
          </View>
          <View style={styles.totalBox}>
            <Text style={styles.totalLabel}>Batch Total</Text>
            <Text style={styles.totalValue}>₵{totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</Text>
          </View>
        </View>

        <View style={styles.spreadsheetCard}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View>
              {/* Table Header */}
              <View style={styles.tableHeader}>
                <Text style={[styles.headerCell, { width: 60, textAlign: 'center' }]}>#</Text>
                <Text style={[styles.headerCell, { width: 140 }]}>Date (YYYY-MM-DD)</Text>
                <Text style={[styles.headerCell, { width: 150 }]}>Amount (₵)</Text>
                <Text style={[styles.headerCell, { width: 300 }]}>Description / Member Name</Text>
                <Text style={[styles.headerCell, { width: 60, textAlign: 'center' }]}>Act</Text>
              </View>

              {/* Table Rows */}
              {rows.map((row, index) => (
                <View key={row.id} style={styles.tableRow}>
                  <Text style={[styles.cellText, { width: 60, textAlign: 'center' }]}>{index + 1}</Text>
                  
                  <View style={[styles.inputCell, { width: 140 }]}>
                    <TextInput 
                      style={styles.input} 
                      value={row.date} 
                      onChangeText={(v) => handleChange(row.id, 'date', v)} 
                      placeholder="YYYY-MM-DD" 
                    />
                  </View>
                  
                  <View style={[styles.inputCell, { width: 150 }]}>
                    <TextInput 
                      style={styles.input} 
                      value={row.amount} 
                      onChangeText={(v) => handleChange(row.id, 'amount', v)} 
                      keyboardType="numeric" 
                      placeholder="0.00" 
                    />
                  </View>
                  
                  <View style={[styles.inputCell, { width: 300 }]}>
                    <TextInput 
                      style={styles.input} 
                      value={row.description} 
                      onChangeText={(v) => handleChange(row.id, 'description', v)} 
                      placeholder="e.g. John Doe" 
                    />
                  </View>

                  <TouchableOpacity 
                    style={[styles.deleteBtn, { width: 60 }]} 
                    onPress={() => handleRemoveRow(row.id)}
                    disabled={rows.length === 1}
                  >
                    <Ionicons name="trash-outline" size={20} color={rows.length === 1 ? '#CBD5E1' : '#EF4444'} />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          </ScrollView>

          <View style={styles.bottomActions}>
            <TouchableOpacity style={styles.addBtn} onPress={handleAddRow}>
              <Ionicons name="add" size={18} color={DEEP_BLUE} />
              <Text style={styles.addBtnText}>Add Row</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.saveBtn} onPress={handleSaveAll} disabled={saving}>
              {saving ? <ActivityIndicator color="#FFF" /> : <Text style={styles.saveBtnText}>Save All {validCount(rows)} Entries</Text>}
            </TouchableOpacity>
          </View>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

// helper for button text
function validCount(rows: RowData[]) {
  return rows.filter(r => r.amount.trim() !== '' || r.description.trim() !== '').length;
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

  spreadsheetCard: { backgroundColor: '#FFF', borderRadius: 16, padding: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 2 },
  
  tableHeader: { flexDirection: 'row', backgroundColor: '#F8FAFC', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#E2E8F0', borderRadius: 8 },
  headerCell: { fontSize: 13, fontWeight: '700', color: '#475569', paddingHorizontal: 8 },
  
  tableRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  cellText: { fontSize: 14, color: '#64748B', fontWeight: '500' },
  inputCell: { paddingHorizontal: 4 },
  input: { backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 6, padding: 8, fontSize: 14, color: '#1E293B' },
  deleteBtn: { alignItems: 'center', justifyContent: 'center' },

  bottomActions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 24 },
  addBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F1F5F9', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8 },
  addBtnText: { color: DEEP_BLUE, fontWeight: '600', marginLeft: 6 },
  
  saveBtn: { backgroundColor: '#10B981', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 8, minWidth: 150, alignItems: 'center' },
  saveBtnText: { color: '#FFF', fontWeight: '700', fontSize: 15 }
});
