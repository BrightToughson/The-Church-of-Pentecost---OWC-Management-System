import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, FlatList, TouchableOpacity, ActivityIndicator, Platform, Alert, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { supabase } from '../../../../lib/supabase';

const DEEP_BLUE = '#003366';

type WelfareCase = {
  id: string;
  title: string;
  description: string;
  requested_amount: number;
  status: string;
  date_resolved: string;
  created_at: string;
  member: { first_name: string, last_name: string };
  application?: { full_name: string };
};

export default function WelfareCases() {
  const router = useRouter();
  const [cases, setCases] = useState<WelfareCase[]>([]);
  const [filteredCases, setFilteredCases] = useState<WelfareCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchCases = async () => {
    try {
      const { data, error } = await supabase
        .from('welfare_cases')
        .select(`
          *,
          member:profiles(first_name, last_name),
          application:welfare_applications(full_name)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setCases(data || []);
      setFilteredCases(data || []);
    } catch (err: any) {
      Alert.alert('Error', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCases();
  }, []);

  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredCases(cases);
    } else {
      const lowerQ = searchQuery.toLowerCase();
      const filtered = cases.filter(c => {
        const titleMatch = c.title.toLowerCase().includes(lowerQ);
        const memName = c.member ? `${c.member.first_name} ${c.member.last_name}`.toLowerCase() : '';
        const appName = c.application ? c.application.full_name.toLowerCase() : '';
        return titleMatch || memName.includes(lowerQ) || appName.includes(lowerQ);
      });
      setFilteredCases(filtered);
    }
  }, [searchQuery, cases]);

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'Approved':
      case 'Paid':
        return '#10B981';
      case 'Pending Review':
      case 'Pending':
        return '#F59E0B';
      case 'Rejected':
        return '#EF4444';
      default:
        return '#6B7280';
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Financial Requests</Text>
        <TouchableOpacity style={styles.addButton} onPress={() => router.push('/(tabs)/(departments)/welfare/add-case')}>
          <Ionicons name="add" size={24} color={DEEP_BLUE} />
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color="#9CA3AF" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by title or applicant..."
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {loading ? (
        <ActivityIndicator color={DEEP_BLUE} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={filteredCases}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <TouchableOpacity 
              style={styles.card}
              onPress={() => router.push(`/(tabs)/(departments)/welfare/case/${item.id}`)}
            >
              <View style={[styles.iconBox, { backgroundColor: '#FEF3C7' }]}>
                <Ionicons name="cash-outline" size={24} color="#D97706" />
              </View>
              <View style={styles.cardContent}>
                <Text style={styles.cardTitle}>{item.title}</Text>
                <Text style={styles.cardSubtitle}>
                  {item.application ? item.application.full_name : (item.member ? `${item.member.first_name} ${item.member.last_name}` : 'Unknown Applicant')}
                </Text>
                {item.requested_amount ? (
                  <Text style={styles.amountText}>₵{item.requested_amount.toFixed(2)}</Text>
                ) : null}
                <Text style={styles.dateText}>Filed: {new Date(item.created_at).toLocaleDateString()}</Text>
              </View>
              <View style={styles.actionColumn}>
                <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) + '20' }]}>
                  <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>{item.status}</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#9CA3AF" style={{ marginTop: 12, alignSelf: 'flex-end' }} />
              </View>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <Text style={styles.emptyText}>No welfare cases found.</Text>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? 40 : 20,
    paddingBottom: 20,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backButton: {
    padding: 8,
    marginLeft: -8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
  },
  addButton: {
    padding: 8,
    marginRight: -8,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    margin: 20,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    height: 50,
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#1F2937',
    height: '100%',
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  card: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    marginTop: 4,
  },
  cardContent: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: 14,
    color: '#4B5563',
    marginBottom: 4,
  },
  amountText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#059669',
    marginBottom: 4,
  },
  dateText: {
    fontSize: 12,
    color: '#9CA3AF',
    fontWeight: '500',
  },
  actionColumn: {
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 40,
    color: '#6B7280',
    fontSize: 16,
  }
});
