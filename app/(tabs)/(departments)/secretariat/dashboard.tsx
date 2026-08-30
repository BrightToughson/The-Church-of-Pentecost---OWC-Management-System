import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, ActivityIndicator, Platform, Alert, RefreshControl } from 'react-native';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import DashboardHeader from '../../../../components/dashboard/DashboardHeader';
import QuickActions from '../../../../components/dashboard/QuickActions';
import { supabase, getUserRole } from '../../../../lib/supabase';

const DEEP_BLUE = '#003366';
const GOLD = '#FFD700';

type Document = {
  id: string;
  title: string;
  type: string;
  date: string;
};

type Minute = {
  id: string;
  title: string;
  date: string;
};

export default function SecretariatDashboard() {
  const router = useRouter();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [minutes, setMinutes] = useState<Minute[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [role, setRole] = useState('user');

  const fetchRecords = async () => {
    try {
      const [docsResponse, minutesResponse] = await Promise.all([
        supabase.from('official_documents').select('*').order('date', { ascending: false }).limit(5),
        supabase.from('meeting_minutes').select('*').order('date', { ascending: false }).limit(5)
      ]);

      if (docsResponse.error) throw docsResponse.error;
      if (minutesResponse.error) throw minutesResponse.error;

      setDocuments(docsResponse.data || []);
      setMinutes(minutesResponse.data || []);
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
    fetchRecords();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchRecords();
  };

  return (
    <SafeAreaView style={styles.container}>
      <DashboardHeader userName="Admin" userRole="Secretariat" isDesktop={Platform.OS === 'web'} />
      
      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={DEEP_BLUE} />}
      >
        <QuickActions 
          isDesktop={Platform.OS === 'web'}
          actions={[
            {
              title: 'New Document',
              icon: 'document-text',
              route: '/(tabs)/(departments)/secretariat/documents',
              color: '#10B981',
            },
            {
              title: 'Record Minutes',
              icon: 'mic',
              route: '/(tabs)/(departments)/secretariat/minutes',
              color: '#8B5CF6',
            },
            {
              title: 'All Documents',
              icon: 'folder',
              route: '/(tabs)/(departments)/secretariat/documents',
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

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Documents</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/(departments)/secretariat/documents')}>
              <Text style={styles.seeAllText}>See All</Text>
            </TouchableOpacity>
          </View>
          
          <View style={styles.listContainer}>
            {loading ? (
              <ActivityIndicator color={DEEP_BLUE} style={{ margin: 20 }} />
            ) : documents.length === 0 ? (
              <Text style={styles.emptyText}>No documents found.</Text>
            ) : (
              documents.map((doc, index) => (
                <TouchableOpacity 
                  key={doc.id}
                  style={[styles.listItem, index === documents.length - 1 && { borderBottomWidth: 0 }]}
                  onPress={() => router.push(`/(tabs)/(departments)/secretariat/documents`)}
                >
                  <View style={[styles.iconBox, { backgroundColor: '#E0F2FE' }]}>
                    <Ionicons name="document-text" size={20} color="#0284C7" />
                  </View>
                  <View style={styles.itemContent}>
                    <Text style={styles.itemTitle}>{doc.title}</Text>
                    <Text style={styles.itemSubtitle}>{doc.type} • {new Date(doc.date).toLocaleDateString()}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
                </TouchableOpacity>
              ))
            )}
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Meeting Minutes</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/(departments)/secretariat/minutes')}>
              <Text style={styles.seeAllText}>See All</Text>
            </TouchableOpacity>
          </View>
          
          <View style={styles.listContainer}>
            {loading ? (
              <ActivityIndicator color={DEEP_BLUE} style={{ margin: 20 }} />
            ) : minutes.length === 0 ? (
              <Text style={styles.emptyText}>No meeting minutes found.</Text>
            ) : (
              minutes.map((minute, index) => (
                <TouchableOpacity 
                  key={minute.id}
                  style={[styles.listItem, index === minutes.length - 1 && { borderBottomWidth: 0 }]}
                  onPress={() => router.push(`/(tabs)/(departments)/secretariat/minutes`)}
                >
                  <View style={[styles.iconBox, { backgroundColor: '#F3E8FF' }]}>
                    <Ionicons name="people" size={20} color="#9333EA" />
                  </View>
                  <View style={styles.itemContent}>
                    <Text style={styles.itemTitle}>{minute.title}</Text>
                    <Text style={styles.itemSubtitle}>{new Date(minute.date).toLocaleDateString()}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
                </TouchableOpacity>
              ))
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
  section: {
    marginTop: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
  },
  seeAllText: {
    color: DEEP_BLUE,
    fontWeight: '600',
    fontSize: 14,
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
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  itemSubtitle: {
    fontSize: 13,
    color: '#6B7280',
  },
  emptyText: {
    padding: 20,
    textAlign: 'center',
    color: '#6B7280',
    fontStyle: 'italic',
  }
});
