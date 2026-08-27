import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, FlatList,
  TextInput, TouchableOpacity, ActivityIndicator, RefreshControl, ImageBackground, useWindowDimensions,
  Modal, Alert, ScrollView
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { supabase } from '../../../lib/supabase';

const DEEP_BLUE = '#003366';
const GOLD      = '#FFD700';

interface Member {
  id: string;
  full_name: string | null;
  custom_id: string | null;
  role: string | null;
  phone_number: string | null;
  email: string | null;
  created_at: string;
}

const ROLE_COLOR: Record<string, string> = {
  'Super Admin':     '#3B82F6',
  'Presiding Elder': '#8B5CF6',
  'Finance':         '#10B981',
  'Secretary':       '#F59E0B',
  'Admin':           '#6366F1',
  'Department Admin':'#EC4899',
  'Finance Admin':   '#14B8A6',
  'Membership Admin':'#F97316',
  'Evangelism':      '#84CC16',
  'Welfare':         '#06B6D4',
  'Childrens':       '#F43F5E',
  'Youth':           '#8B5CF6',
  'Womens':          '#D946EF',
  'Mens':            '#0EA5E9',
  'Prayer':          '#EAB308',
  'Media':           '#64748B',
  'IT':              '#334155',
  'Facilities':      '#78716C',
  'Events':          '#A855F7',
  'Member':          '#6B7280',
  'Suspended':       '#EF4444', 
};

const AVAILABLE_ROLES = [
  'Super Admin', 'Presiding Elder', 'Finance', 'Secretary',
  'Membership Admin', 'Evangelism', 'Welfare', 'Childrens',
  'Youth', 'Womens', 'Mens', 'Prayer', 'Media', 'IT', 'Facilities', 'Events',
  'Admin', 'Department Admin', 'Finance Admin', 'Member'
];

export default function MembersScreen() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;
  const [members, setMembers]     = useState<Member[]>([]);
  const [filtered, setFiltered]   = useState<Member[]>([]);
  const [loading, setLoading]     = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery]         = useState('');
  
  // Details Modal State
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  
  // Role Change State
  const [roleModalVisible, setRoleModalVisible] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    fetchMembers();
  }, []);

  const fetchMembers = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, custom_id, role, phone_number, email, created_at')
      .not('role', 'eq', 'Pending')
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
        m.full_name?.toLowerCase().includes(q) ||
        m.custom_id?.toLowerCase().includes(q) ||
        m.role?.toLowerCase().includes(q) ||
        m.phone_number?.includes(q)
      )
    );
  }, [members]);

  const updateRole = async (memberId: string, newRole: string) => {
    setActionLoading(true);
    const { error } = await supabase
      .from('profiles')
      .update({ role: newRole })
      .eq('id', memberId);

    setActionLoading(false);
    
    if (error) {
      Alert.alert('Error', error.message);
    } else {
      Alert.alert('Success', `System access role updated to ${newRole}.`);
      setRoleModalVisible(false);
      
      const updatedMembers = members.map(m => 
        m.id === memberId ? { ...m, role: newRole } : m
      );
      setMembers(updatedMembers);
      
      if (selectedMember && selectedMember.id === memberId) {
        setSelectedMember({ ...selectedMember, role: newRole });
      }
      
      handleSearch(query);
      fetchMembers(true); 
    }
  };

  const confirmRevoke = (member: Member) => {
    Alert.alert(
      'Revoke Access',
      `Are you sure you want to revoke system access for ${member.full_name}? They will lose all admin panel privileges.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Revoke Access', 
          style: 'destructive',
          onPress: () => updateRole(member.id, 'Suspended')
        }
      ]
    );
  };

  const renderItem = ({ item }: { item: Member }) => {
    const initial = item.full_name?.charAt(0).toUpperCase() ?? '?';
    const roleColor = ROLE_COLOR[item.role ?? ''] ?? '#6B7280';
    const isSuspended = item.role === 'Suspended';

    return (
      <TouchableOpacity 
        style={[styles.card, isSuspended && styles.cardSuspended]}
        activeOpacity={0.7}
        onPress={() => setSelectedMember(item)}
      >
        <View style={[styles.avatar, { backgroundColor: roleColor }]}>
          <Text style={styles.avatarText}>{initial}</Text>
        </View>
        <View style={styles.info}>
          <Text style={[styles.name, isSuspended && styles.textSuspended]}>{item.full_name ?? 'Unnamed'}</Text>
          <Text style={styles.sub}>{item.custom_id ?? '—'}</Text>
          {item.phone_number ? (
            <Text style={styles.phone}>
              <Ionicons name="call-outline" size={12} color="#9CA3AF" /> {item.phone_number}
            </Text>
          ) : null}
        </View>
        <View style={[styles.roleBadge, { backgroundColor: `${roleColor}18` }]}>
          <Text style={[styles.roleText, { color: roleColor }]}>{item.role}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.headerImageContainer}>
        <ImageBackground
          source={require('../../../assets/images/banner-image/C.O.P. Oyarifa Worship Centre-banner.png')}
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
            <Text style={styles.headerTitle}>System Access</Text>
            <Text style={styles.headerSub}>Manage user accounts, roles and privileges</Text>
          </LinearGradient>
        </ImageBackground>
      </View>

      <View style={styles.toolbar}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color="#9CA3AF" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by name, ID, role or phone…"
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
          <Text style={styles.loadingText}>Loading members…</Text>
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
              tintColor={DEEP_BLUE}
            />
          }
          ListHeaderComponent={
            <Text style={styles.countLabel}>
              {filtered.length} {filtered.length === 1 ? 'member' : 'members'}
              {query ? ` matching "${query}"` : ''}
            </Text>
          }
          ListEmptyComponent={
            <View style={styles.center}>
              <MaterialIcons name="people-outline" size={48} color="#CBD5E1" />
              <Text style={styles.emptyText}>
                {query ? 'No members match your search.' : 'No members found.'}
              </Text>
            </View>
          }
        />
      )}

      {/* Details Modal */}
      <Modal
        visible={!!selectedMember}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setSelectedMember(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {/* Header */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Access Management</Text>
              <TouchableOpacity onPress={() => setSelectedMember(null)} style={styles.closeButton}>
                <Ionicons name="close" size={24} color="#64748B" />
              </TouchableOpacity>
            </View>
            
            {selectedMember && (
              <View style={styles.modalBody}>
                {/* Profile Overview */}
                <View style={styles.modalProfileHeader}>
                   <View style={[styles.modalAvatar, { backgroundColor: ROLE_COLOR[selectedMember.role ?? ''] ?? '#6B7280' }]}>
                     <Text style={styles.modalAvatarText}>{selectedMember.full_name?.charAt(0).toUpperCase() ?? '?'}</Text>
                   </View>
                   <View style={styles.modalProfileInfo}>
                     <Text style={styles.modalName}>{selectedMember.full_name}</Text>
                     <View style={[styles.roleBadge, { backgroundColor: `${ROLE_COLOR[selectedMember.role ?? ''] ?? '#6B7280'}18`, alignSelf: 'flex-start', marginTop: 4, marginLeft: 0 }]}>
                        <Text style={[styles.roleText, { color: ROLE_COLOR[selectedMember.role ?? ''] ?? '#6B7280' }]}>{selectedMember.role}</Text>
                      </View>
                   </View>
                </View>

                {/* Info List */}
                <View style={styles.infoGroup}>
                  <View style={styles.infoRow}>
                    <Ionicons name="id-card-outline" size={20} color="#94A3B8" />
                    <View style={styles.infoContent}>
                      <Text style={styles.infoLabel}>System ID</Text>
                      <Text style={styles.infoValue}>{selectedMember.custom_id || 'N/A'}</Text>
                    </View>
                  </View>
                  <View style={styles.divider} />
                  <View style={styles.infoRow}>
                    <Ionicons name="mail-outline" size={20} color="#94A3B8" />
                    <View style={styles.infoContent}>
                      <Text style={styles.infoLabel}>Email</Text>
                      <Text style={styles.infoValue}>{selectedMember.email || 'N/A'}</Text>
                    </View>
                  </View>
                  <View style={styles.divider} />
                  <View style={styles.infoRow}>
                    <Ionicons name="call-outline" size={20} color="#94A3B8" />
                    <View style={styles.infoContent}>
                      <Text style={styles.infoLabel}>Phone Number</Text>
                      <Text style={styles.infoValue}>{selectedMember.phone_number || 'N/A'}</Text>
                    </View>
                  </View>
                </View>

                {/* Actions */}
                <Text style={styles.sectionTitle}>Access Control</Text>
                
                {selectedMember.role !== 'Suspended' ? (
                  <View style={styles.actionButtons}>
                    <TouchableOpacity 
                      style={[styles.actionBtn, styles.revokeBtn]}
                      onPress={() => confirmRevoke(selectedMember)}
                      disabled={actionLoading}
                    >
                      {actionLoading ? <ActivityIndicator size="small" color="#EF4444" /> : <Ionicons name="ban" size={20} color="#EF4444" />}
                      <Text style={styles.revokeBtnText}>Revoke Access</Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity 
                      style={[styles.actionBtn, styles.changeRoleBtn]}
                      onPress={() => setRoleModalVisible(true)}
                      disabled={actionLoading}
                    >
                      <MaterialIcons name="admin-panel-settings" size={20} color={DEEP_BLUE} />
                      <Text style={styles.changeRoleBtnText}>Change Role</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={styles.suspendedContainer}>
                    <Ionicons name="warning" size={24} color="#EF4444" />
                    <Text style={styles.suspendedText}>This user's access is currently revoked.</Text>
                    <TouchableOpacity 
                      style={[styles.actionBtn, styles.changeRoleBtn, { marginTop: 12 }]}
                      onPress={() => setRoleModalVisible(true)}
                      disabled={actionLoading}
                    >
                      <Ionicons name="refresh" size={20} color={DEEP_BLUE} />
                      <Text style={styles.changeRoleBtnText}>Restore Access</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* Role Picker Modal */}
      <Modal
        visible={roleModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setRoleModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxWidth: 400 }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select New Role</Text>
              <TouchableOpacity onPress={() => setRoleModalVisible(false)} style={styles.closeButton}>
                <Ionicons name="close" size={24} color="#64748B" />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={{ maxHeight: 400, padding: 12 }}>
              {AVAILABLE_ROLES.map(role => (
                <TouchableOpacity 
                  key={role}
                  style={[
                    styles.roleOption, 
                    selectedMember?.role === role && styles.roleOptionSelected
                  ]}
                  onPress={() => updateRole(selectedMember!.id, role)}
                >
                  <Text style={[
                    styles.roleOptionText,
                    selectedMember?.role === role && styles.roleOptionTextSelected
                  ]}>{role}</Text>
                  {selectedMember?.role === role && (
                    <Ionicons name="checkmark-circle" size={24} color={DEEP_BLUE} />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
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
  headerImage: {
    width: '100%',
  },
  headerImageStyle: {
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  header: {
    paddingTop: 48,
    paddingHorizontal: 20,
    paddingBottom: 20,
    justifyContent: 'flex-end',
    gap: 4,
  },
  headerTitle: { fontSize: 28, fontWeight: 'bold', color: '#FFF' },
  headerSub:   { fontSize: 14, color: 'rgba(255,255,255,0.75)', marginBottom: 0 },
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
  loadingText: { color: '#6B7280', fontSize: 14 },
  emptyText:   { color: '#9CA3AF', fontSize: 15, textAlign: 'center' },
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
    padding: 14,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  cardSuspended: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FCA5A5',
    borderWidth: 1,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: { color: '#FFF', fontSize: 18, fontWeight: 'bold' },
  info: { flex: 1 },
  name:  { fontSize: 15, fontWeight: '700', color: '#111827' },
  textSuspended: { color: '#991B1B' },
  sub:   { fontSize: 12, color: '#9CA3AF', marginTop: 2 },
  phone: { fontSize: 12, color: '#6B7280', marginTop: 2 },
  roleBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    marginLeft: 8,
  },
  roleText: { fontSize: 11, fontWeight: '700' },
  
  /* Modal Styles */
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
    maxWidth: 500,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
    overflow: 'hidden',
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
  closeButton: {
    padding: 4,
  },
  modalBody: {
    padding: 24,
  },
  modalProfileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  modalAvatarText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFF',
  },
  modalProfileInfo: {
    flex: 1,
  },
  modalName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0F172A',
  },
  infoGroup: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    marginBottom: 24,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  infoContent: {
    marginLeft: 12,
  },
  infoLabel: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 2,
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 15,
    color: '#1E293B',
    fontWeight: '500',
  },
  divider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginLeft: 48,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    gap: 8,
  },
  revokeBtn: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  revokeBtnText: {
    color: '#EF4444',
    fontWeight: '600',
    fontSize: 15,
  },
  changeRoleBtn: {
    backgroundColor: '#F0F9FF',
    borderColor: '#BAE6FD',
  },
  changeRoleBtnText: {
    color: DEEP_BLUE,
    fontWeight: '600',
    fontSize: 15,
  },
  suspendedContainer: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
  },
  suspendedText: {
    color: '#991B1B',
    marginTop: 8,
    textAlign: 'center',
    fontWeight: '500',
  },
  
  /* Role Option Styles */
  roleOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 8,
    marginBottom: 4,
  },
  roleOptionSelected: {
    backgroundColor: '#F1F5F9',
  },
  roleOptionText: {
    fontSize: 16,
    color: '#334155',
  },
  roleOptionTextSelected: {
    fontWeight: 'bold',
    color: DEEP_BLUE,
  }
});
