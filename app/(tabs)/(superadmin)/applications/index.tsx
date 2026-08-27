import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert, Modal, ScrollView, SafeAreaView, ImageBackground, useWindowDimensions, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../../../../lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../../../../constants/Colors';

const DEEP_BLUE = '#003366';
const GOLD = '#FFD700';

type AdminApplication = {
  id: string;
  name: string;
  email: string;
  phone: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
};

export default function SuperadminScreen() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;
  const [applications, setApplications] = useState<AdminApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedApp, setSelectedApp] = useState<AdminApplication | null>(null);
  const [activeTab, setActiveTab] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');

  useEffect(() => {
    fetchApplications();
  }, []);

  const fetchApplications = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('admin_applications')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      Alert.alert('Error fetching applications', error.message);
    } else {
      setApplications(data || []);
    }
    setLoading(false);
  };


  const handleReject = async (item: AdminApplication) => {
    const { error } = await supabase
      .from('admin_applications')
      .update({ status: 'rejected' })
      .eq('id', item.id);
      
    if (error) {
      Platform.OS === 'web' ? window.alert(error.message) : Alert.alert('Error', error.message);
    } else { 
      Platform.OS === 'web' ? window.alert('Application rejected.') : Alert.alert('Done', 'Application rejected.'); 
      setSelectedApp(null);
      fetchApplications(); 
    }
  };

  const handleDelete = async (item: AdminApplication) => {
    if (Platform.OS === 'web') {
      if (window.confirm(`Are you sure you want to completely delete ${item.name}'s application?`)) {
        deleteApplication(item);
      }
    } else {
      Alert.alert(
        'Delete Application',
        `Are you sure you want to completely delete ${item.name}'s application?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Delete', style: 'destructive', onPress: () => deleteApplication(item) },
        ]
      );
    }
  };

  const deleteApplication = async (item: AdminApplication) => {
    setLoading(true);
    const { error } = await supabase
      .from('admin_applications')
      .delete()
      .eq('id', item.id);
      
    if (error) {
      Platform.OS === 'web' ? window.alert(error.message) : Alert.alert('Error', error.message);
    } else {
      setSelectedApp(null);
      fetchApplications();
    }
    setLoading(false);
  };

  const handleApprove = async (item: AdminApplication) => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL!;
      const EDGE_SECRET  = process.env.EXPO_PUBLIC_EDGE_FUNCTION_SECRET!;

      const res = await fetch(`${SUPABASE_URL}/functions/v1/approve-admin`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-edge-secret': EDGE_SECRET,
          'apikey': process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!,
        },
        body: JSON.stringify({ application_id: item.id, reviewer_id: user?.id ?? null }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error ?? 'Approval failed.');

      const successMsg = `${item.name} has been approved as ${result.role}.\n\nAdmin ID: ${result.custom_id}\n\nLogin credentials have been emailed to ${item.email}.`;
      Platform.OS === 'web' ? window.alert(successMsg) : Alert.alert('✅ Account Created', successMsg);
      setSelectedApp(null);
      fetchApplications();
    } catch (err: any) {
      Platform.OS === 'web' ? window.alert(err.message ?? 'Could not approve application.') : Alert.alert('Error', err.message ?? 'Could not approve application.');
    } finally {
      setLoading(false);
    }
  };

  const updateApplicationStatus = async (
    item: AdminApplication,
    newStatus: 'approved' | 'rejected'
  ) => {
    if (Platform.OS === 'web') {
      const msg = newStatus === 'rejected' 
        ? `Are you sure you want to reject ${item.name}'s application?`
        : `This will create a real account for ${item.name} and email them their login credentials.\n\nContinue?`;
      
      if (window.confirm(msg)) {
        if (newStatus === 'rejected') handleReject(item);
        else handleApprove(item);
      }
    } else {
      if (newStatus === 'rejected') {
        Alert.alert(
          'Reject Application',
          `Are you sure you want to reject ${item.name}'s application?`,
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Reject', style: 'destructive', onPress: () => handleReject(item) },
          ]
        );
      } else {
        Alert.alert(
          'Approve Application',
          `This will create a real account for ${item.name} and email them their login credentials.\n\nContinue?`,
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Approve & Create Account', onPress: () => handleApprove(item) },
          ]
        );
      }
    }
  };

  const renderItem = ({ item }: { item: AdminApplication }) => (
    <TouchableOpacity 
      style={styles.summaryCard} 
      activeOpacity={0.7}
      onPress={() => setSelectedApp(item)}
    >
      <View style={styles.summaryHeader}>
        <Text style={styles.applicantName}>{item.name}</Text>
        <Ionicons name="chevron-forward" size={20} color="#94A3B8" />
      </View>
      <View style={styles.summaryFooter}>
        <Text style={styles.summaryEmail} numberOfLines={1}>{item.email}</Text>
        <View style={[styles.statusBadge, { backgroundColor: item.status === 'pending' ? '#FEF3C7' : item.status === 'approved' ? '#D1FAE5' : '#FEE2E2' }]}>
          <Text style={[styles.statusText, { color: item.status === 'pending' ? '#D97706' : item.status === 'approved' ? '#059669' : '#DC2626' }]}>
            {item.status.toUpperCase()}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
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
            <Text style={styles.headerTitle}>Applications</Text>
            <Text style={styles.headerSubtitle}>Manage admin access applications</Text>
          </LinearGradient>
        </ImageBackground>
      </View>

      <View style={styles.tabsContainer}>
        {['pending', 'approved', 'rejected', 'all'].map(tab => (
          <TouchableOpacity 
            key={tab} 
            style={[styles.tab, activeTab === tab && styles.activeTab]}
            onPress={() => setActiveTab(tab as any)}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.activeTabText]}>
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={DEEP_BLUE} />
        </View>
      ) : (
        <FlatList
          data={activeTab === 'all' ? applications : applications.filter(a => a.status === activeTab)}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContainer}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.emptyText}>No applications found.</Text>
            </View>
          }
          refreshing={loading}
          onRefresh={fetchApplications}
        />
      )}

      {/* Modal for Details */}
      <Modal
        visible={!!selectedApp}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setSelectedApp(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Application Details</Text>
              <View style={styles.headerActions}>
                {selectedApp && (
                  <TouchableOpacity onPress={() => handleDelete(selectedApp)} style={styles.iconButton}>
                    <Ionicons name="trash" size={22} color="#EF4444" />
                  </TouchableOpacity>
                )}
                <TouchableOpacity onPress={() => setSelectedApp(null)} style={styles.iconButton}>
                  <Ionicons name="close" size={24} color="#64748B" />
                </TouchableOpacity>
              </View>
            </View>
            
            {selectedApp && (
              <ScrollView style={styles.modalBody}>
                <View style={styles.modalRow}>
                  <Text style={styles.applicantName}>{selectedApp.name}</Text>
                  <View style={[styles.statusBadge, { backgroundColor: selectedApp.status === 'pending' ? '#FEF3C7' : selectedApp.status === 'approved' ? '#D1FAE5' : '#FEE2E2' }]}>
                    <Text style={[styles.statusText, { color: selectedApp.status === 'pending' ? '#D97706' : selectedApp.status === 'approved' ? '#059669' : '#DC2626' }]}>
                      {selectedApp.status.toUpperCase()}
                    </Text>
                  </View>
                </View>

                <View style={styles.contactInfo}>
                  <Text style={styles.detailText}><Ionicons name="mail" size={14} /> {selectedApp.email}</Text>
                  <Text style={styles.detailText}><Ionicons name="call" size={14} /> {selectedApp.phone || 'N/A'}</Text>
                </View>

                <Text style={styles.reasonLabel}>Reason for access:</Text>
                <Text style={styles.reasonText}>{selectedApp.reason}</Text>
                
                {selectedApp.status === 'pending' ? (
                  <View style={styles.modalActionButtons}>
                    <TouchableOpacity 
                      style={[styles.button, styles.rejectButton]}
                      onPress={() => updateApplicationStatus(selectedApp, 'rejected')}
                    >
                      <Ionicons name="close-circle" size={18} color="white" />
                      <Text style={styles.buttonTextWhite}>Reject</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={[styles.button, styles.approveButton]} 
                      onPress={() => updateApplicationStatus(selectedApp, 'approved')}
                    >
                      <Ionicons name="checkmark-circle" size={18} color="white" />
                      <Text style={styles.buttonTextWhite}>Approve</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={styles.resolvedContainer}>
                    <Text style={styles.resolvedText}>
                      This application has already been {selectedApp.status}.
                    </Text>
                  </View>
                )}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FA',
  },
  headerImageContainer: {
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    overflow: 'hidden',
    shadowColor: DEEP_BLUE,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
    marginBottom: 20,
  },
  headerImage: {
    width: '100%',
  },
  headerImageStyle: {
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  header: {
    padding: 24,
    paddingTop: 48,
    justifyContent: 'flex-end',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: GOLD,
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 15,
    color: '#E2E8F0',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 100,
  },
  listContainer: {
    padding: 16,
  },
  summaryCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  summaryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  summaryFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryEmail: {
    fontSize: 14,
    color: '#64748B',
    flex: 1,
    marginRight: 10,
  },
  applicantName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: DEEP_BLUE,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  detailText: {
    fontSize: 14,
    color: '#64748B',
    marginBottom: 4,
  },
  reasonLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
    marginTop: 12,
    marginBottom: 4,
  },
  reasonText: {
    fontSize: 15,
    color: '#475569',
    backgroundColor: '#F8FAFC',
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
    fontStyle: 'italic',
    lineHeight: 22,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  modalActionButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 16,
    marginBottom: 8,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    gap: 6,
  },
  approveButton: {
    backgroundColor: '#059669',
  },
  rejectButton: {
    backgroundColor: '#DC2626',
  },
  buttonTextWhite: {
    color: 'white',
    fontWeight: '600',
    fontSize: 15,
  },
  emptyText: {
    fontSize: 16,
    color: '#94A3B8',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 16,
    width: '100%',
    maxWidth: 600,
    maxHeight: '85%',
    paddingBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1E293B',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconButton: {
    padding: 4,
  },
  tabsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingTop: 10,
    gap: 8,
  },
  tab: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  activeTab: {
    backgroundColor: DEEP_BLUE,
    borderColor: DEEP_BLUE,
  },
  tabText: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '600',
  },
  activeTabText: {
    color: 'white',
  },
  modalBody: {
    padding: 20,
  },
  modalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  contactInfo: {
    backgroundColor: '#F1F5F9',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  resolvedContainer: {
    backgroundColor: '#F1F5F9',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 20,
  },
  resolvedText: {
    color: '#64748B',
    fontWeight: '500',
  }
});
