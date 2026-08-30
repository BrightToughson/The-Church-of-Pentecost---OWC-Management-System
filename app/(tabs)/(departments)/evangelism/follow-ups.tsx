import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, FlatList, TouchableOpacity, ActivityIndicator, Platform, Alert, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { supabase } from '../../../../lib/supabase';

const DEEP_BLUE = '#003366';

type FollowUp = {
  id: string;
  visitor_id?: string;
  convert_id?: string;
  follow_up_date: string;
  notes: string;
  visitor?: { name: string, phone: string };
  convert?: { name: string, phone: string };
};

export default function EvangelismFollowUps() {
  const router = useRouter();
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchFollowUps = async () => {
    try {
      const { data, error } = await supabase
        .from('follow_ups')
        .select(`
          *,
          visitor:visitors(name, phone),
          convert:converts(name, phone)
        `)
        .order('follow_up_date', { ascending: false });

      if (error) throw error;
      setFollowUps(data || []);
    } catch (err: any) {
      Alert.alert('Error', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFollowUps();
  }, []);

  const filteredFollowUps = followUps.filter(f => {
    const name = f.visitor?.name || f.convert?.name || '';
    return name.toLowerCase().includes(searchQuery.toLowerCase()) || 
           (f.notes && f.notes.toLowerCase().includes(searchQuery.toLowerCase()));
  });

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Follow-ups</Text>
        <TouchableOpacity style={styles.addButton}>
          <Ionicons name="add" size={24} color={DEEP_BLUE} />
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color="#9CA3AF" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by name or notes..."
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {loading ? (
        <ActivityIndicator color={DEEP_BLUE} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={filteredFollowUps}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => {
            const isVisitor = !!item.visitor_id;
            const personName = isVisitor ? item.visitor?.name : item.convert?.name;
            const personPhone = isVisitor ? item.visitor?.phone : item.convert?.phone;
            
            return (
              <TouchableOpacity style={styles.card}>
                <View style={[styles.iconBox, { backgroundColor: '#F3E8FF' }]}>
                  <Ionicons name="call" size={24} color="#9333EA" />
                </View>
                <View style={styles.cardContent}>
                  <Text style={styles.cardTitle}>{personName || 'Unknown Person'}</Text>
                  <Text style={styles.badgeText}>{isVisitor ? 'Visitor' : 'Convert'}</Text>
                  {personPhone && <Text style={styles.cardSubtitle}><Ionicons name="call-outline" size={12}/> {personPhone}</Text>}
                  <Text style={styles.dateText}>Followed up: {new Date(item.follow_up_date).toLocaleDateString()}</Text>
                  {item.notes && <Text style={styles.notesText} numberOfLines={2}>{item.notes}</Text>}
                </View>
                <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
              </TouchableOpacity>
            )
          }}
          ListEmptyComponent={
            <Text style={styles.emptyText}>No follow-ups recorded.</Text>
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
    marginBottom: 2,
  },
  badgeText: {
    fontSize: 11,
    color: '#059669',
    fontWeight: '600',
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  cardSubtitle: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 4,
  },
  dateText: {
    fontSize: 12,
    color: '#9CA3AF',
    fontWeight: '500',
    marginBottom: 4,
  },
  notesText: {
    fontSize: 13,
    color: '#4B5563',
    fontStyle: 'italic',
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 40,
    color: '#6B7280',
    fontSize: 16,
  }
});
