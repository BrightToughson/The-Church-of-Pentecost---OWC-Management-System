import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert, Linking, ImageBackground, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../../../../lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../../../../constants/Colors';
import { useRouter } from 'expo-router';

const DEEP_BLUE = '#003366';
const GOLD = '#FFD700';

type SharedFile = {
  id: string;
  sender_id: string;
  receiver_id: string;
  file_url: string;
  message: string;
  file_name: string;
  status: string;
  created_at: string;
  sender_profile: { full_name: string | null; custom_id: string | null } | null;
};

export default function InboxScreen() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;
  const [files, setFiles] = useState<SharedFile[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    fetchFiles();
  }, []);

  const fetchFiles = async () => {
    setLoading(true);
    
    // Simulate fetching due to local environment restrictions
    // In production, this would be: 
    // const { data } = await supabase.from('shared_files').select(`*, sender_profile:profiles!sender_id(full_name, custom_id)`).eq('receiver_id', session.user.id);
    
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      const { data, error } = await supabase
        .from('shared_files')
        .select(`
          *,
          sender_profile:profiles!sender_id ( full_name, custom_id )
        `)
        .eq('receiver_id', session.user.id)
        .order('created_at', { ascending: false });

      if (error) {
        Alert.alert('Error', 'Could not fetch your inbox messages.');
      } else {
        setFiles(data || []);
      }
    }
    
    setLoading(false);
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

  const renderItem = ({ item }: { item: SharedFile }) => (
    <TouchableOpacity 
      style={[styles.card, item.status === 'unread' && styles.unreadCard]}
      onPress={() => openFile(item.file_url, item.id)}
    >
      <View style={styles.cardHeader}>
          <View style={styles.senderInfo}>
            <Ionicons name="person-circle" size={24} color={DEEP_BLUE} />
            <View>
              <Text style={styles.senderName}>
                {item.sender_profile?.full_name ?? 'Unknown Sender'}
              </Text>
              {item.sender_profile?.custom_id ? (
                <Text style={styles.senderId}>{item.sender_profile.custom_id}</Text>
              ) : null}
            </View>
          </View>
        <Text style={styles.date}>{new Date(item.created_at).toLocaleDateString()}</Text>
      </View>
      <Text style={styles.message}>{item.message || 'No message provided.'}</Text>
      <View style={styles.fileAttachment}>
        <Ionicons name="document-text" size={18} color="#666" />
        <Text style={styles.fileName}>{item.file_name || 'Shared Document'}</Text>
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
            <View style={styles.headerTop}>
              <Text style={styles.headerTitle}>Inbox</Text>
              <TouchableOpacity style={styles.composeButton} onPress={() => router.push('/(tabs)/(shared)/inbox/compose')}>
                <Ionicons name="create-outline" size={20} color={DEEP_BLUE} />
                <Text style={styles.composeButtonText}>Compose</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.headerSubtitle}>View files shared by other administrators</Text>
          </LinearGradient>
        </ImageBackground>
      </View>
      
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={DEEP_BLUE} />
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
              <Text style={styles.emptyText}>Your inbox is empty.</Text>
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
    padding: 24, 
    paddingTop: 48, 
    justifyContent: 'flex-end' 
  },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle: { fontSize: 28, fontWeight: 'bold', color: GOLD, marginBottom: 4 },
  composeButton: { 
    flexDirection: 'row', alignItems: 'center', backgroundColor: GOLD, 
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, gap: 4
  },
  composeButtonText: { color: DEEP_BLUE, fontWeight: 'bold' },
  headerSubtitle: { fontSize: 15, color: '#E2E8F0', marginTop: 4 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 100 },
  listContainer: { padding: 16 },
  card: { 
    backgroundColor: 'white', borderRadius: 16, padding: 16, marginBottom: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 
  },
  unreadCard: { borderLeftWidth: 4, borderLeftColor: GOLD },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  senderInfo: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  senderName: { fontSize: 16, fontWeight: 'bold', color: DEEP_BLUE },
  senderId:   { fontSize: 11, color: '#94A3B8', marginTop: 1 },
  date: { fontSize: 12, color: '#94A3B8' },
  message: { fontSize: 14, color: '#475569', marginBottom: 12 },
  fileAttachment: { 
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#F1F5F9', 
    padding: 10, borderRadius: 8, gap: 8 
  },
  fileName: { fontSize: 14, color: '#334155', fontWeight: '500' },
  emptyText: { fontSize: 16, color: '#94A3B8', marginTop: 16 }
});
