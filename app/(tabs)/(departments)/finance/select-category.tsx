import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, Alert, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { supabase } from '../../../../lib/supabase';
import DashboardHeader from '../../../../components/dashboard/DashboardHeader';

const DEEP_BLUE = '#003366';

type Category = {
  id: string;
  name: string;
  type: 'income' | 'expense';
};

export default function SelectCategoryScreen() {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryType, setNewCategoryType] = useState<'income' | 'expense'>('income');
  const [creating, setCreating] = useState(false);

  const fetchCategories = async () => {
    try {
      const { data, error } = await supabase
        .from('finance_categories')
        .select('*')
        .order('name');
      
      if (error) throw error;
      setCategories(data || []);
    } catch (error: any) {
      Alert.alert('Error loading categories', error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const [managingTab, setManagingTab] = useState(false);

  const handleSelectCategory = async (category: Category) => {
    setManagingTab(true);
    try {
      // Call edge function to create/get the sheet tab
      const { data, error } = await supabase.functions.invoke('manage-sheet-tabs', {
        body: { categoryName: category.name }
      });

      if (error) throw error;
      if (data.error) throw new Error(data.error);

      const gid = data.gid;

      router.push({
        pathname: '/(tabs)/(departments)/finance/google-sheet-view',
        params: { gid, categoryName: category.name }
      });
    } catch (err: any) {
      Alert.alert('Sheet Error', err.message || 'Failed to open the Google Sheet tab.');
    } finally {
      setManagingTab(false);
    }
  };

  const handleCreateCustom = async () => {
    if (!newCategoryName.trim()) {
      Alert.alert('Error', 'Please enter a category name.');
      return;
    }

    setCreating(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('finance_categories')
        .insert({
          name: newCategoryName.trim(),
          type: newCategoryType,
          created_by: user.id
        })
        .select()
        .single();

      if (error) {
        if (error.code === '23505') {
           throw new Error('This category already exists.');
        }
        throw error;
      }

      // Automatically select the new category
      setNewCategoryName('');
      handleSelectCategory(data);
    } catch (error: any) {
      Alert.alert('Error creating category', error.message);
    } finally {
      setCreating(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <DashboardHeader userName="Admin" userRole="Finance & Accounts" isDesktop={Platform.OS === 'web'} />
      
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={20} color={DEEP_BLUE} />
          <Text style={styles.backText}>Back to Dashboard</Text>
        </TouchableOpacity>

        <Text style={styles.pageTitle}>Select Category</Text>
        <Text style={styles.pageSubtitle}>Choose a category to start recording entries</Text>

        {managingTab && (
          <View style={styles.managingOverlay}>
            <ActivityIndicator size="large" color={DEEP_BLUE} />
            <Text style={styles.managingText}>Setting up Google Sheet tab...</Text>
          </View>
        )}

        {loading ? (
          <ActivityIndicator size="large" color={DEEP_BLUE} style={{ marginTop: 40 }} />
        ) : (
          <>
            <View style={styles.grid}>
              {categories.map((cat) => (
                <TouchableOpacity 
                  key={cat.id} 
                  style={styles.card}
                  onPress={() => handleSelectCategory(cat)}
                >
                  <View style={[styles.iconBox, { backgroundColor: cat.type === 'income' ? '#ECFDF5' : '#FEF2F2' }]}>
                    <Ionicons name={cat.type === 'income' ? 'arrow-down' : 'arrow-up'} size={24} color={cat.type === 'income' ? '#10B981' : '#EF4444'} />
                  </View>
                  <Text style={styles.cardTitle}>{cat.name}</Text>
                  <Text style={styles.cardType}>{cat.type === 'income' ? 'Income' : 'Expense'}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.customSection}>
              <Text style={styles.sectionTitle}>Create Custom Category</Text>
              
              <View style={styles.typeSelector}>
                <TouchableOpacity 
                  style={[styles.typeBtn, newCategoryType === 'income' && styles.typeBtnActiveIncome]}
                  onPress={() => setNewCategoryType('income')}
                >
                  <Text style={[styles.typeText, newCategoryType === 'income' && styles.typeTextActive]}>Income</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.typeBtn, newCategoryType === 'expense' && styles.typeBtnActiveExpense]}
                  onPress={() => setNewCategoryType('expense')}
                >
                  <Text style={[styles.typeText, newCategoryType === 'expense' && styles.typeTextActive]}>Expense</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.inputRow}>
                <TextInput
                  style={styles.input}
                  placeholder="E.g., Mega Fund Raising"
                  value={newCategoryName}
                  onChangeText={setNewCategoryName}
                />
                <TouchableOpacity 
                  style={styles.createBtn} 
                  onPress={handleCreateCustom}
                  disabled={creating}
                >
                  {creating ? <ActivityIndicator color="#FFF" size="small" /> : <Text style={styles.createBtnText}>Create & Continue</Text>}
                </TouchableOpacity>
              </View>
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F3F4F6' },
  scrollContent: { padding: 20, paddingBottom: 60, maxWidth: 1000, alignSelf: 'center', width: '100%' },
  backButton: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  backText: { color: DEEP_BLUE, fontWeight: '600', marginLeft: 8 },
  pageTitle: { fontSize: 28, fontWeight: '800', color: DEEP_BLUE, marginBottom: 8 },
  pageSubtitle: { fontSize: 16, color: '#64748B', marginBottom: 32 },
  
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  card: { backgroundColor: '#FFF', width: 200, padding: 24, borderRadius: 16, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 2 },
  iconBox: { width: 56, height: 56, borderRadius: 28, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  cardTitle: { fontSize: 18, fontWeight: '700', color: '#1E293B', textAlign: 'center', marginBottom: 4 },
  cardType: { fontSize: 13, color: '#64748B', fontWeight: '500' },

  customSection: { marginTop: 48, backgroundColor: '#FFF', padding: 24, borderRadius: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 2 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: DEEP_BLUE, marginBottom: 16 },
  
  typeSelector: { flexDirection: 'row', backgroundColor: '#F1F5F9', borderRadius: 8, padding: 4, marginBottom: 16, maxWidth: 300 },
  typeBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 6 },
  typeBtnActiveIncome: { backgroundColor: '#10B981', shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 4, elevation: 2 },
  typeBtnActiveExpense: { backgroundColor: '#EF4444', shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 4, elevation: 2 },
  typeText: { fontSize: 14, fontWeight: '600', color: '#64748B' },
  typeTextActive: { color: '#FFF' },

  inputRow: { flexDirection: 'row', gap: 12, flexWrap: 'wrap' },
  input: { flex: 1, minWidth: 200, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 8, padding: 12, fontSize: 16, color: '#1E293B' },
  createBtn: { backgroundColor: DEEP_BLUE, paddingHorizontal: 24, paddingVertical: 14, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  createBtnText: { color: '#FFF', fontSize: 15, fontWeight: '700' },

  managingOverlay: {
    backgroundColor: '#F0F9FF',
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#BAE6FD'
  },
  managingText: {
    marginTop: 12,
    color: '#0369A1',
    fontWeight: '600',
    fontSize: 16
  }
});
