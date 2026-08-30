import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert, Linking, ImageBackground, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../../../../lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../../../../constants/Colors';
import { useRouter } from 'expo-router';
import Skeleton from '../../../../components/ui/Skeleton';

const DEEP_BLUE = '#003366';
const GOLD = '#FFD700';

type SharedFile = {
  id: string;
  sender_id: string;
  receiver_id: string;
  file_url: string;
  message: string;
  subject: string | null;
  file_name: string;
  status: string;
  created_at: string;
  sender_profile: { full_name: string | null; custom_id: string | null } | null;
  receiver_profile: { full_name: string | null; custom_id: string | null } | null;
};

export default function InboxScreen() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;
  const [activeTab, setActiveTab] = useState<'inbox' | 'sent' | 'drafts' | 'trash'>('inbox');
  const [files, setFiles] = useState<SharedFile[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Selection state
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<Set<string>>(new Set());
  
  const router = useRouter();

  useEffect(() => {
    setIsSelectionMode(false);
    setSelectedFiles(new Set());
    fetchFiles();
  }, [activeTab]);

  const fetchFiles = async () => {
    setLoading(true);
    
    // Simulate fetching due to local environment restrictions
    // In production, this would be: 
    // const { data } = await supabase.from('shared_files').select(`*, sender_profile:profiles!sender_id(full_name, custom_id)`).eq('receiver_id', session.user.id);
    
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      let query = supabase
        .from('shared_files')
        .select(`
          *,
          sender_profile:profiles!sender_id ( full_name, custom_id ),
          receiver_profile:profiles!receiver_id ( full_name, custom_id )
        `);

      if (activeTab === 'inbox') {
        query = query.eq('receiver_id', session.user.id).neq('status', 'draft').eq('receiver_visibility', 'active');
      } else if (activeTab === 'sent') {
        query = query.eq('sender_id', session.user.id).neq('status', 'draft').eq('sender_visibility', 'active');
      } else if (activeTab === 'drafts') {
        query = query.eq('sender_id', session.user.id).eq('status', 'draft').eq('sender_visibility', 'active');
      } else if (activeTab === 'trash') {
        query = query.or(`and(sender_id.eq.${session.user.id},sender_visibility.eq.trash),and(receiver_id.eq.${session.user.id},receiver_visibility.eq.trash)`);
      }

      const { data, error } = await query.order('created_at', { ascending: false });

      if (error) {
        const errorMsg = error?.message?.toLowerCase() || '';
        if (errorMsg.includes('failed to fetch') || errorMsg.includes('network request failed')) {
          Alert.alert('No Internet Connection', 'Please check your network and try again.');
        } else {
          Alert.alert('Error', 'Could not fetch your inbox messages.');
        }
      } else {
        setFiles(data || []);
      }
    }
    
    setLoading(false);
  };

  const handleEmptyTrash = async () => {
    Alert.alert(
      "Empty Trash",
      "Are you sure you want to permanently delete all items in your trash?",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Delete All", 
          style: "destructive",
          onPress: async () => {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session?.user) return;
            
            // Delete permanently where user is sender
            await supabase.from('shared_files')
              .update({ sender_visibility: 'deleted' })
              .eq('sender_id', session.user.id)
              .eq('sender_visibility', 'trash');
              
            // Delete permanently where user is receiver
            await supabase.from('shared_files')
              .update({ receiver_visibility: 'deleted' })
              .eq('receiver_id', session.user.id)
              .eq('receiver_visibility', 'trash');
              
            fetchFiles();
          }
        }
      ]
    );
  };

  const handleBatchDelete = async () => {
    if (selectedFiles.size === 0) return;
    
    Alert.alert(
      "Delete Selected",
      `Are you sure you want to ${activeTab === 'trash' ? 'permanently delete' : 'move to trash'} ${selectedFiles.size} item(s)?`,
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Delete", 
          style: "destructive",
          onPress: async () => {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session?.user) return;
            
            setLoading(true);
            const ids = Array.from(selectedFiles);
            const visibilityState = activeTab === 'trash' ? 'deleted' : 'trash';

            // We need to update visibility based on whether the current user is sender or receiver.
            // A simple approach is to update both where applicable.
            await supabase.from('shared_files')
              .update({ sender_visibility: visibilityState })
              .eq('sender_id', session.user.id)
              .in('id', ids);

            await supabase.from('shared_files')
              .update({ receiver_visibility: visibilityState })
              .eq('receiver_id', session.user.id)
              .in('id', ids);
              
            setIsSelectionMode(false);
            setSelectedFiles(new Set());
            fetchFiles();
          }
        }
      ]
    );
  };

  const toggleSelection = (id: string) => {
    const newSelection = new Set(selectedFiles);
    if (newSelection.has(id)) {
      newSelection.delete(id);
      if (newSelection.size === 0) setIsSelectionMode(false);
    } else {
      newSelection.add(id);
    }
    setSelectedFiles(newSelection);
  };

  const toggleSelectAll = () => {
    if (selectedFiles.size === files.length) {
      setSelectedFiles(new Set());
      setIsSelectionMode(false);
    } else {
      setSelectedFiles(new Set(files.map(f => f.id)));
      setIsSelectionMode(true);
    }
  };

  const openFile = async (url: string, fileId: string) => {
    try {
      await Linking.openURL(url);
      
      // Mark as read
      await supabase.from('shared_files').update({ status: 'read' }).eq('id', fileId);
      fetchFiles(); // refresh
    } catch (e) {
      Alert.alert('Error', 'Could not open the file.');
    }
  };

  const renderItem = ({ item }: { item: SharedFile }) => {
    const isInbox = activeTab === 'inbox';
    const profile = isInbox ? item.sender_profile : item.receiver_profile;
    const isSelected = selectedFiles.has(item.id);

    return (
      <TouchableOpacity 
        style={[
          styles.card, 
          item.status === 'unread' && isInbox && styles.unreadCard,
          isSelected && styles.selectedCard
        ]}
        onLongPress={() => {
          if (!isSelectionMode) {
            setIsSelectionMode(true);
            toggleSelection(item.id);
          }
        }}
        onPress={() => {
          if (isSelectionMode) {
            toggleSelection(item.id);
          } else {
            if (activeTab === 'drafts') {
              router.push(`/(tabs)/(shared)/inbox/compose?draftId=${item.id}`);
            } else {
              router.push(`/(tabs)/(shared)/inbox/${item.id}` as any);
            }
          }
        }}
        activeOpacity={0.7}
      >
        <View style={styles.cardContentWrapper}>
          {isSelectionMode && (
            <View style={styles.checkboxContainer}>
              <View style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
                {isSelected && <Ionicons name="checkmark" size={14} color="#FFF" />}
              </View>
            </View>
          )}
          <View style={styles.cardMainContent}>
            <View style={styles.cardHeader}>
              <View style={styles.senderInfo}>
                <Ionicons name="person-circle" size={24} color={DEEP_BLUE} />
                <View>
                  <Text style={styles.senderName}>
                    {isInbox ? 'From: ' : 'To: '}{profile?.full_name ?? 'Unknown'}
                  </Text>
                  {profile?.custom_id ? (
                    <Text style={styles.senderId}>{profile.custom_id}</Text>
                  ) : null}
                </View>
              </View>
              <Text style={styles.date}>{new Date(item.created_at).toLocaleDateString()}</Text>
            </View>
            <Text style={[styles.subjectLine, item.status === 'unread' && isInbox && styles.subjectLineUnread]} numberOfLines={1}>
              {item.subject || '(No Subject)'}
            </Text>
            <Text style={styles.message} numberOfLines={1}>{item.message || 'No message body.'}</Text>
            {item.file_name && (
              <View style={styles.fileAttachment}>
                <Ionicons name="document-text" size={16} color={DEEP_BLUE} />
                <Text style={styles.fileName}>{item.file_name}</Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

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
            style={[styles.header]}
          >
            <View style={styles.headerContent}>
              <View>
                <Text style={styles.title}>Inbox</Text>
                <Text style={styles.headerSubtitle}>View files shared by other administrators</Text>
              </View>
              <TouchableOpacity style={styles.composeButton} onPress={() => router.push('/(tabs)/(shared)/inbox/compose')}>
                <Ionicons name="pencil" size={16} color={DEEP_BLUE} />
                <Text style={styles.composeButtonText}>Compose</Text>
              </TouchableOpacity>
            </View>
            
            <View style={styles.tabContainer}>
              {(['inbox', 'sent', 'drafts', 'trash'] as const).map(tab => (
                <TouchableOpacity 
                  key={tab} 
                  style={[styles.tabButton, activeTab === tab && styles.tabButtonActive]}
                  onPress={() => setActiveTab(tab)}
                >
                  <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
                    {tab.charAt(0).toUpperCase() + tab.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </LinearGradient>
        </ImageBackground>
      </View>
      
      {isSelectionMode ? (
        <View style={styles.selectionBar}>
          <TouchableOpacity onPress={toggleSelectAll} style={styles.selectionBarAction}>
            <View style={[styles.checkbox, selectedFiles.size === files.length && styles.checkboxSelected]}>
              {selectedFiles.size === files.length && <Ionicons name="checkmark" size={14} color="#FFF" />}
            </View>
            <Text style={styles.selectionBarText}>Select All</Text>
          </TouchableOpacity>
          <View style={styles.selectionBarRight}>
            <Text style={styles.selectionCount}>{selectedFiles.size} selected</Text>
            <TouchableOpacity 
              style={styles.batchDeleteBtn}
              onPress={handleBatchDelete}
            >
              <Ionicons name="trash" size={16} color="#FFF" />
              <Text style={styles.batchDeleteText}>Delete</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              onPress={() => {
                setIsSelectionMode(false);
                setSelectedFiles(new Set());
              }}
              style={{ marginLeft: 16 }}
            >
              <Ionicons name="close-circle" size={24} color="#94A3B8" />
            </TouchableOpacity>
          </View>
        </View>
      ) : activeTab === 'trash' && files.length > 0 ? (
        <View style={{ paddingHorizontal: 24, paddingBottom: 12, alignItems: 'flex-end', flexDirection: 'row', justifyContent: 'flex-end', gap: 12 }}>
          <TouchableOpacity 
            style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#F1F5F9', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 }}
            onPress={() => setIsSelectionMode(true)}
          >
            <Ionicons name="checkbox-outline" size={16} color="#64748B" style={{ marginRight: 6 }} />
            <Text style={{ color: '#64748B', fontWeight: '600', fontSize: 13 }}>Select</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#FEE2E2', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 }}
            onPress={handleEmptyTrash}
          >
            <Ionicons name="trash-bin-outline" size={16} color="#EF4444" style={{ marginRight: 6 }} />
            <Text style={{ color: '#EF4444', fontWeight: '600', fontSize: 13 }}>Empty Trash</Text>
          </TouchableOpacity>
        </View>
      ) : files.length > 0 ? (
        <View style={{ paddingHorizontal: 24, paddingBottom: 12, alignItems: 'flex-end' }}>
          <TouchableOpacity 
            style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#F1F5F9', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 }}
            onPress={() => setIsSelectionMode(true)}
          >
            <Ionicons name="checkbox-outline" size={16} color="#64748B" style={{ marginRight: 6 }} />
            <Text style={{ color: '#64748B', fontWeight: '600', fontSize: 13 }}>Select</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {loading ? (
        <View style={styles.listContainer}>
          {[1, 2, 3, 4, 5].map((key) => (
            <View key={key} style={styles.card}>
              <View style={styles.cardContentWrapper}>
                <View style={styles.cardMainContent}>
                  <View style={styles.cardHeader}>
                    <View style={styles.senderInfo}>
                      <Skeleton width={24} height={24} borderRadius={12} />
                      <View style={{ gap: 4 }}>
                        <Skeleton width={120} height={14} />
                        <Skeleton width={60} height={11} />
                      </View>
                    </View>
                    <Skeleton width={60} height={12} />
                  </View>
                  <Skeleton width={200} height={15} style={{ marginBottom: 6, marginTop: 4 }} />
                  <Skeleton width="100%" height={13} style={{ marginBottom: 4 }} />
                </View>
              </View>
            </View>
          ))}
        </View>
      ) : (
        <FlatList
          data={files}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContainer}
          ListEmptyComponent={
            <View style={styles.center}>
              <Ionicons name="mail-open-outline" size={48} color="#CBD5E1" />
              <Text style={styles.emptyText}>
                {activeTab === 'inbox' ? 'Your inbox is empty.' : activeTab === 'sent' ? 'You have no sent messages.' : activeTab === 'trash' ? 'Trash is empty.' : 'No drafts saved.'}
              </Text>
            </View>
          }
          refreshing={loading}
          onRefresh={fetchFiles}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F7FA' },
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
    paddingTop: 24, 
    paddingBottom: 10,
    justifyContent: 'flex-end' 
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 20,
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  tabButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginRight: 10,
  },
  tabButtonActive: {
    backgroundColor: '#FFF',
  },
  tabText: {
    color: '#FFF',
    fontWeight: '600',
  },
  tabTextActive: {
    color: DEEP_BLUE,
  },
  title: { fontSize: 28, fontWeight: 'bold', color: GOLD, marginBottom: 4 },
  headerSubtitle: { fontSize: 15, color: '#E2E8F0', marginTop: 4 },
  composeButton: { 
    flexDirection: 'row', alignItems: 'center', backgroundColor: GOLD, 
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, gap: 4
  },
  composeButtonText: { color: DEEP_BLUE, fontWeight: 'bold' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 100 },
  listContainer: { padding: 16 },
  card: { 
    backgroundColor: 'white', borderRadius: 16, padding: 16, marginBottom: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 
  },
  unreadCard: { borderLeftWidth: 4, borderLeftColor: GOLD },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  senderInfo: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  senderName: { fontSize: 14, fontWeight: '600', color: DEEP_BLUE },
  senderId:   { fontSize: 11, color: '#94A3B8', marginTop: 1 },
  date: { fontSize: 12, color: '#94A3B8' },
  subjectLine: { fontSize: 15, fontWeight: '600', color: '#334155', marginBottom: 2, marginTop: 4 },
  subjectLineUnread: { color: '#1E293B', fontWeight: '700' },
  message: { fontSize: 13, color: '#64748B', marginBottom: 8 },
  fileAttachment: { 
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#F1F5F9', 
    padding: 10, borderRadius: 8, gap: 8 
  },
  fileName: { fontSize: 14, color: '#334155', fontWeight: '500' },
  emptyText: { fontSize: 16, color: '#94A3B8', marginTop: 16 },

  // Selection UI Styles
  selectionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFF',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  selectionBarAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  selectionBarText: {
    fontSize: 15,
    fontWeight: '600',
    color: DEEP_BLUE,
  },
  selectionBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  selectionCount: {
    fontSize: 14,
    color: '#64748B',
    marginRight: 16,
  },
  batchDeleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EF4444',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 4,
  },
  batchDeleteText: {
    color: '#FFF',
    fontWeight: '600',
    fontSize: 13,
  },
  cardContentWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkboxContainer: {
    paddingRight: 12,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxSelected: {
    backgroundColor: DEEP_BLUE,
    borderColor: DEEP_BLUE,
  },
  cardMainContent: {
    flex: 1,
  },
  selectedCard: {
    backgroundColor: '#F0F4FF',
    borderColor: '#DBEAFE',
  }
});
