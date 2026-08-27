import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, FlatList,
  TextInput, TouchableOpacity, ActivityIndicator, RefreshControl, ImageBackground, useWindowDimensions, Alert, Platform
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, FontAwesome5 } from '@expo/vector-icons';
import { supabase } from '../../../../lib/supabase';
import { useRouter } from 'expo-router';

const DEEP_BLUE = '#003366';
const GOLD      = '#FFD700';

interface ChurchMember {
  id: string;
  full_name: string;
  phone_number: string | null;
  email: string | null;
  address: string | null;
  gender: string | null;
  marital_status: string | null;
  occupation: string | null;
  status: string;
  created_at: string;
}

export default function DirectoryScreen() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;
  const router = useRouter();
  
  const [members, setMembers]     = useState<ChurchMember[]>([]);
  const [filtered, setFiltered]   = useState<ChurchMember[]>([]);
  const [loading, setLoading]     = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery]         = useState('');

  useEffect(() => {
    fetchMembers();
  }, []);

  const fetchMembers = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    const { data, error } = await supabase
      .from('church_members')
      .select('*')
      .order('full_name', { ascending: true });

    if (!error && data) {
      setMembers(data);
      setFiltered(data);
    }
    setLoading(false);
    setRefreshing(false);
  };

  const handleSearch = useCallback((text: string) => {
    setQuery(text);
    if (!text.trim()) {
      setFiltered(members);
      return;
    }
    const q = text.toLowerCase();
    setFiltered(
      members.filter(m =>
        m.full_name.toLowerCase().includes(q) ||
        m.phone_number?.includes(q) ||
        m.email?.toLowerCase().includes(q)
      )
    );
  }, [members]);

  const handleDelete = (id: string, name: string) => {
    if (Platform.OS === 'web') {
      const confirmed = window.confirm(`Are you sure you want to completely remove ${name} from the directory?`);
      if (confirmed) {
        executeDelete(id);
      }
    } else {
      Alert.alert(
        'Remove Member',
        `Are you sure you want to completely remove ${name} from the directory?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Remove', style: 'destructive', onPress: () => executeDelete(id) }
        ]
      );
    }
  };

  const executeDelete = async (id: string) => {
    const { error } = await supabase.from('church_members').delete().eq('id', id);
    if (!error) {
      fetchMembers(true);
    } else {
      if (Platform.OS === 'web') {
        window.alert(`Error removing member: ${error.message}`);
      } else {
        Alert.alert('Error', error.message);
      }
    }
  };

  const renderItem = ({ item }: { item: ChurchMember }) => {
    const initial = item.full_name.charAt(0).toUpperCase();

    return (
      <View style={styles.card}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initial}</Text>
        </View>
        <View style={styles.info}>
          <Text style={styles.name}>{item.full_name}</Text>
          <View style={styles.contactRow}>
            {item.phone_number ? (
              <Text style={styles.contactText}>
                <Ionicons name="call-outline" size={12} color="#9CA3AF" /> {item.phone_number}
              </Text>
            ) : null}
            {item.email ? (
              <Text style={styles.contactText}>
                <Ionicons name="mail-outline" size={12} color="#9CA3AF" /> {item.email}
              </Text>
            ) : null}
          </View>
        </View>
        <View style={styles.actionColumn}>
          <View style={[styles.statusBadge, { backgroundColor: item.status === 'Active' ? '#D1FAE5' : '#F3F4F6' }]}>
            <Text style={[styles.statusText, { color: item.status === 'Active' ? '#059669' : '#6B7280' }]}>{item.status}</Text>
          </View>
          <TouchableOpacity onPress={() => handleDelete(item.id, item.full_name)} style={styles.deleteBtn}>
            <Ionicons name="trash-outline" size={16} color="#EF4444" />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.headerImageContainer}>
        <ImageBackground
          source={require('../../../../assets/images/banner-image/C.O.P. Oyarifa Worship Centre-banner.png')}
          style={styles.headerImage}
          imageStyle={styles.headerImageStyle}
          resizeMode="cover"
        >
          <LinearGradient 
            colors={['rgba(0,51,102,0.1)', 'rgba(0,51,102,0.95)']} 
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={[styles.header, { minHeight: isDesktop ? 180 : 150 }]}
          >
            <View style={styles.headerRow}>
              <View>
                <Text style={styles.headerTitle}>Congregation Directory</Text>
                <Text style={styles.headerSub}>View and manage church members</Text>
              </View>
              <TouchableOpacity 
                style={styles.addButton}
                onPress={() => router.push('/(tabs)/(shared)/directory/add')}
              >
                <Ionicons name="add" size={20} color={DEEP_BLUE} />
                <Text style={styles.addButtonText}>Add Member</Text>
              </TouchableOpacity>
            </View>
          </LinearGradient>
        </ImageBackground>
      </View>

      <View style={styles.toolbar}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color="#9CA3AF" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by name, phone or email…"
            placeholderTextColor="#9CA3AF"
            value={query}
            onChangeText={handleSearch}
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => handleSearch('')}>
              <Ionicons name="close-circle" size={18} color="#9CA3AF" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={DEEP_BLUE} />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => fetchMembers(true)}
              colors={[DEEP_BLUE]}
            />
          }
          ListHeaderComponent={
            <Text style={styles.countLabel}>
              {filtered.length} {filtered.length === 1 ? 'member' : 'members'}
            </Text>
          }
          ListEmptyComponent={
            <View style={styles.center}>
              <FontAwesome5 name="users" size={48} color="#CBD5E1" />
              <Text style={styles.emptyText}>
                {query ? 'No members match your search.' : 'No congregation members found.'}
              </Text>
              {!query && (
                <TouchableOpacity 
                  style={styles.emptyAddButton}
                  onPress={() => router.push('/(tabs)/(shared)/directory/add')}
                >
                  <Text style={styles.emptyAddButtonText}>Add your first member</Text>
                </TouchableOpacity>
              )}
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F3F4F6' },
  headerImageContainer: {
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    overflow: 'hidden',
    shadowColor: DEEP_BLUE,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
  headerImage: { width: '100%' },
  headerImageStyle: {
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  header: {
    paddingTop: 48,
    paddingHorizontal: 20,
    paddingBottom: 20,
    justifyContent: 'flex-end',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  headerTitle: { fontSize: 28, fontWeight: 'bold', color: '#FFF' },
  headerSub: { fontSize: 14, color: 'rgba(255,255,255,0.75)' },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: GOLD,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    gap: 6,
  },
  addButtonText: {
    color: DEEP_BLUE,
    fontWeight: 'bold',
    fontSize: 14,
  },
  toolbar: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 4,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  searchInput: { flex: 1, fontSize: 14, color: '#1F2937' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 60, gap: 12 },
  emptyText: { color: '#9CA3AF', fontSize: 15, textAlign: 'center', marginTop: 12 },
  emptyAddButton: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: DEEP_BLUE,
    borderRadius: 8,
  },
  emptyAddButtonText: {
    color: '#FFF',
    fontWeight: '600',
  },
  list: { padding: 16, paddingBottom: 40 },
  countLabel: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
    marginBottom: 12,
    marginLeft: 4,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: `${DEEP_BLUE}15`,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  avatarText: { color: DEEP_BLUE, fontSize: 18, fontWeight: 'bold' },
  info: { flex: 1 },
  name: { fontSize: 16, fontWeight: '600', color: '#111827', marginBottom: 4 },
  contactRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  contactText: { fontSize: 12, color: '#6B7280' },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    marginBottom: 8,
  },
  statusText: { fontSize: 12, fontWeight: '600' },
  actionColumn: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    marginLeft: 8,
  },
  deleteBtn: {
    padding: 6,
    backgroundColor: '#FEE2E2',
    borderRadius: 16,
  }
});
