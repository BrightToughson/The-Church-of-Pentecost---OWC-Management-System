import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView, Modal, FlatList } from 'react-native';
import { supabase } from '../../../../lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../../../../constants/Colors';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';

const DEEP_BLUE = '#003366';
const GOLD = '#FFD700';

type Profile = {
  id: string;
  full_name: string;
  custom_id: string;
  role?: string;
};

type DriveItem = {
  id: string;
  name: string;
  item_type: 'folder' | 'file';
  parent_id: string | null;
  storage_path?: string | null;
  mime_type?: string | null;
  size_bytes?: number | null;
};

export default function ComposeMessageScreen() {
  const [admins, setAdmins] = useState<Profile[]>([]);
  const [selectedAdminId, setSelectedAdminId] = useState<string | null>(null);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [fileName, setFileName] = useState('');
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [fetchingAdmins, setFetchingAdmins] = useState(true);
  const [fetchError, setFetchError] = useState(false);

  // Drive picker state
  const [driveModalVisible, setDriveModalVisible] = useState(false);
  const [driveItems, setDriveItems] = useState<DriveItem[]>([]);
  const [driveFolderId, setDriveFolderId] = useState<string | null>(null);
  const [driveLoading, setDriveLoading] = useState(false);
  const [driveBreadcrumb, setDriveBreadcrumb] = useState([{ id: null as string | null, name: 'My Drive' }]);

  const router = useRouter();
  const { draftId, recipientId, replyToId, replySubject } = useLocalSearchParams<{ 
    draftId?: string; 
    recipientId?: string;
    replyToId?: string;
    replySubject?: string;
  }>();

  useEffect(() => {
    fetchAdmins();
    if (draftId) {
      loadDraft(draftId);
    }
    if (recipientId) {
      setSelectedAdminId(recipientId);
    }
    // Pre-fill subject for replies
    if (replySubject) {
      const prefix = replySubject.startsWith('Re:') ? '' : 'Re: ';
      setSubject(prefix + replySubject);
    }
  }, [draftId, recipientId, replyToId, replySubject]);

  const loadDraft = async (id: string) => {
    setLoading(true);
    const { data, error } = await supabase
      .from('shared_files')
      .select('*')
      .eq('id', id)
      .single();

    if (data && !error) {
      if (data.receiver_id) setSelectedAdminId(data.receiver_id);
      if (data.subject) setSubject(data.subject);
      if (data.message) setMessage(data.message);
      if (data.file_name) setFileName(data.file_name);
    }
    setLoading(false);
  };

  const fetchAdmins = async () => {
    setFetchingAdmins(true);
    const { data: { session } } = await supabase.auth.getSession();
    
    // Fetch all admins except the current user
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, custom_id, role')
      .neq('id', session?.user?.id);

    if (error) {
      setFetchError(true);
      const errorMsg = error?.message?.toLowerCase() || '';
      if (errorMsg.includes('failed to fetch') || errorMsg.includes('network request failed')) {
        Alert.alert('No Internet Connection', 'Please check your network to load the administrators list.');
      }
    } else if (data) {
      setFetchError(false);
      setAdmins(data);
    }
    setFetchingAdmins(false);
  };

  const pickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setFileName(asset.name);
        setSelectedFile(asset);
        setFileUrl(null); // clear any drive file selection
      }
    } catch (error) {
      console.error('Error picking document:', error);
      Alert.alert('Error', 'Could not select the document.');
    }
  };

  const openDrivePicker = () => {
    setDriveFolderId(null);
    setDriveBreadcrumb([{ id: null, name: 'My Drive' }]);
    setDriveModalVisible(true);
    fetchDriveItems(null);
  };

  const fetchDriveItems = async (folderId: string | null) => {
    setDriveLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      let query = supabase
        .from('drive_items')
        .select('*')
        .eq('created_by', user.id)
        .order('item_type', { ascending: false })
        .order('name', { ascending: true });

      if (folderId) {
        query = query.eq('parent_id', folderId);
      } else {
        query = query.is('parent_id', null);
      }

      const { data, error } = await query;
      if (error) throw error;
      setDriveItems(data || []);
    } catch (err: any) {
      Alert.alert('Error', 'Could not load your drive files.');
    } finally {
      setDriveLoading(false);
    }
  };

  const handleDriveItemPress = async (item: DriveItem) => {
    if (item.item_type === 'folder') {
      setDriveFolderId(item.id);
      setDriveBreadcrumb(prev => [...prev, { id: item.id, name: item.name }]);
      fetchDriveItems(item.id);
    } else {
      // It's a file — get its signed URL and select it
      if (!item.storage_path) {
        Alert.alert('Error', 'This file has no storage path.');
        return;
      }
      try {
        const { data, error } = await supabase.storage
          .from('church_drive')
          .createSignedUrl(item.storage_path, 60 * 60 * 24); // 24-hour link
        if (error) throw error;
        setFileName(item.name);
        setFileUrl(data.signedUrl);
        setSelectedFile(null); // clear device file
        setDriveModalVisible(false);
      } catch (err: any) {
        Alert.alert('Error', 'Could not get a link for this file.');
      }
    }
  };

  const handleDriveBreadcrumbPress = (index: number) => {
    const crumb = driveBreadcrumb[index];
    setDriveBreadcrumb(driveBreadcrumb.slice(0, index + 1));
    setDriveFolderId(crumb.id);
    fetchDriveItems(crumb.id);
  };

  const handleSend = async (status: 'unread' | 'draft' = 'unread') => {
    if (!selectedAdminId && status !== 'draft') {
      Alert.alert('Error', 'Please select an administrator to send to.');
      return;
    }
    if (!fileName && !message.trim()) {
      Alert.alert('Error', 'Please attach a file or type a message.');
      return;
    }

    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      let finalFileUrl = null;

      if (selectedFile) {
        let fileData: any;
        if (Platform.OS === 'web' && selectedFile.file) {
          fileData = selectedFile.file;
        } else {
          const response = await fetch(selectedFile.uri);
          fileData = await response.blob();
        }

        const fileExt = selectedFile.name.split('.').pop();
        const storageFileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
        const filePath = `${session?.user?.id}/${storageFileName}`;

        const { data: storageData, error: storageError } = await supabase.storage
          .from('church_drive')
          .upload(filePath, fileData, {
            contentType: selectedFile.mimeType ?? 'application/octet-stream',
          });

        if (storageError) {
          throw new Error('Failed to upload attachment: ' + storageError.message);
        }

        // Get public URL
        const { data: publicUrlData } = supabase.storage
          .from('church_drive')
          .getPublicUrl(filePath);
          
        finalFileUrl = publicUrlData.publicUrl;
      }

      const payload: any = {
        sender_id: session?.user?.id,
        subject: subject.trim() || null,
        message: message.trim(),
        file_name: fileName || null,
        status: status
      };

      if (selectedAdminId) payload.receiver_id = selectedAdminId;

      // Link to the original message if this is a reply
      if (replyToId && status !== 'draft') {
        payload.reply_to_id = replyToId;
      }

      // Use drive fileUrl if no device file was uploaded
      const attachmentUrl = finalFileUrl || fileUrl;
      if (attachmentUrl) {
        payload.file_url = attachmentUrl;
        payload.file_type = fileName ? (selectedFile?.mimeType || 'application/octet-stream') : null;
      }

      let error;
      if (draftId) {
        const res = await supabase.from('shared_files').update(payload).eq('id', draftId);
        error = res.error;
      } else {
        const res = await supabase.from('shared_files').insert([payload]);
        error = res.error;
      }

      if (error) throw new Error(error.message);

      Alert.alert('Success', status === 'draft' ? 'Draft saved successfully!' : 'Message sent successfully!', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    } catch (error: any) {
      const errorMsg = (error.message || '').toLowerCase();
      if (errorMsg.includes('failed to fetch') || errorMsg.includes('network request failed')) {
        Alert.alert('No Internet Connection', 'Please check your network and try again.');
      } else {
        Alert.alert('Error', error.message || 'Could not save the message.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={DEEP_BLUE} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Share a File</Text>
          <View style={{ width: 24 }} />
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>To:</Text>
          {fetchingAdmins ? (
            <ActivityIndicator size="small" color={DEEP_BLUE} />
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.adminList} contentContainerStyle={{ paddingRight: 20 }}>
              {admins.map(admin => (
                <TouchableOpacity 
                  key={admin.id}
                  style={[styles.adminCard, selectedAdminId === admin.id && styles.adminCardSelected]}
                  onPress={() => setSelectedAdminId(admin.id)}
                  activeOpacity={0.7}
                >
                  <View style={[styles.adminAvatar, selectedAdminId === admin.id && styles.adminAvatarSelected]}>
                    <Ionicons name="person" size={18} color={selectedAdminId === admin.id ? DEEP_BLUE : '#64748B'} />
                  </View>
                  <View style={styles.adminInfo}>
                    <Text style={[styles.adminName, selectedAdminId === admin.id && styles.adminNameSelected]} numberOfLines={1}>
                      {admin.full_name || admin.custom_id}
                    </Text>
                    <Text style={[styles.adminRole, selectedAdminId === admin.id && styles.adminRoleSelected]} numberOfLines={1}>
                      {admin.role || 'Admin'}
                    </Text>
                  </View>
                  {selectedAdminId === admin.id && (
                    <Ionicons name="checkmark-circle" size={20} color="#FFF" style={{ marginLeft: 8 }} />
                  )}
                </TouchableOpacity>
              ))}
              {admins.length === 0 && <Text style={{ color: '#999' }}>No other administrators found.</Text>}
            </ScrollView>
          )}

          <Text style={styles.label}>Subject <Text style={{ color: '#94A3B8', fontWeight: '400' }}>(Optional)</Text></Text>
          <TextInput
            style={styles.subjectInput}
            placeholder="e.g. Monthly Finance Report"
            placeholderTextColor="#999"
            value={subject}
            onChangeText={setSubject}
            returnKeyType="next"
          />

          <Text style={styles.label}>Attachment <Text style={{ color: '#94A3B8', fontWeight: '400' }}>(Optional)</Text></Text>
          
          {/* Selected file preview */}
          {fileName ? (
            <View style={styles.selectedFileRow}>
              <Ionicons name="document-attach" size={20} color={DEEP_BLUE} />
              <Text style={styles.selectedFileName} numberOfLines={1}>{fileName}</Text>
              <TouchableOpacity onPress={() => { setFileName(''); setSelectedFile(null); setFileUrl(null); }}>
                <Ionicons name="close-circle" size={20} color="#94A3B8" />
              </TouchableOpacity>
            </View>
          ) : null}

          {/* Two picker buttons */}
          <View style={styles.pickerRow}>
            <TouchableOpacity style={styles.pickerButton} onPress={pickDocument}>
              <Ionicons name="phone-portrait-outline" size={22} color={DEEP_BLUE} />
              <Text style={styles.pickerButtonText}>From Device</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.pickerButton, styles.pickerButtonDrive]} onPress={openDrivePicker}>
              <Ionicons name="folder-open-outline" size={22} color={DEEP_BLUE} />
              <Text style={styles.pickerButtonText}>From My Drive</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.label}>Message {fileName ? '(Optional)' : <Text style={{ color: 'red' }}>*</Text>}</Text>
          <TextInput
            style={styles.textArea}
            placeholder="Add a note about this file..."
            placeholderTextColor="#999"
            value={message}
            onChangeText={setMessage}
            multiline
            numberOfLines={4}
          />

          <View style={styles.actionRow}>
            <TouchableOpacity 
              style={[styles.draftButton, loading && styles.disabledButton]} 
              onPress={() => handleSend('draft')}
              disabled={loading}
            >
              <Text style={styles.draftButtonText}>Save Draft</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.sendButton, loading && styles.disabledButton]} 
              onPress={() => handleSend('unread')}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <>
                  <Text style={styles.sendButtonText}>Send</Text>
                  <Ionicons name="send" size={18} color="#FFF" style={{ marginLeft: 8 }} />
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* Drive File Picker Modal */}
      <Modal visible={driveModalVisible} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setDriveModalVisible(false)}>
              <Ionicons name="close" size={24} color={DEEP_BLUE} />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>My Drive</Text>
            <View style={{ width: 24 }} />
          </View>

          {/* Breadcrumb */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.breadcrumb} contentContainerStyle={{ alignItems: 'center', paddingHorizontal: 16 }}>
            {driveBreadcrumb.map((crumb, index) => (
              <View key={index} style={{ flexDirection: 'row', alignItems: 'center' }}>
                {index > 0 && <Ionicons name="chevron-forward" size={14} color="#94A3B8" style={{ marginHorizontal: 4 }} />}
                <TouchableOpacity onPress={() => handleDriveBreadcrumbPress(index)}>
                  <Text style={[styles.breadcrumbText, index === driveBreadcrumb.length - 1 && styles.breadcrumbActive]}>{crumb.name}</Text>
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>

          {driveLoading ? (
            <ActivityIndicator size="large" color={DEEP_BLUE} style={{ marginTop: 40 }} />
          ) : driveItems.length === 0 ? (
            <View style={styles.driveEmpty}>
              <Ionicons name="folder-open-outline" size={48} color="#CBD5E1" />
              <Text style={styles.driveEmptyText}>This folder is empty</Text>
            </View>
          ) : (
            <FlatList
              data={driveItems}
              keyExtractor={item => item.id}
              contentContainerStyle={{ padding: 16 }}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.driveItem}
                  onPress={() => handleDriveItemPress(item)}
                >
                  <View style={styles.driveItemIcon}>
                    <Ionicons
                      name={item.item_type === 'folder' ? 'folder' : 'document-text'}
                      size={24}
                      color={item.item_type === 'folder' ? GOLD : DEEP_BLUE}
                    />
                  </View>
                  <View style={styles.driveItemInfo}>
                    <Text style={styles.driveItemName} numberOfLines={1}>{item.name}</Text>
                    <Text style={styles.driveItemType}>{item.item_type === 'folder' ? 'Folder' : 'File'}</Text>
                  </View>
                  <Ionicons
                    name={item.item_type === 'folder' ? 'chevron-forward' : 'add-circle-outline'}
                    size={20}
                    color="#94A3B8"
                  />
                </TouchableOpacity>
              )}
            />
          )}
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  scrollContainer: { flexGrow: 1 },
  header: { 
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', 
    padding: 20, paddingTop: Platform.OS === 'ios' ? 60 : 40, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' 
  },
  backButton: { padding: 4 },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: DEEP_BLUE },
  form: { padding: 20 },
  label: { fontSize: 16, fontWeight: '600', color: '#1E293B', marginBottom: 12, marginTop: 16 },
  adminList: { flexDirection: 'row', marginBottom: 12 },
  adminCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    minWidth: 180,
    maxWidth: 240,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  adminCardSelected: {
    backgroundColor: DEEP_BLUE,
    borderColor: DEEP_BLUE,
    shadowOpacity: 0.15,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  adminAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  adminAvatarSelected: {
    backgroundColor: '#FFF',
  },
  adminInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  adminName: {
    color: '#334155',
    fontWeight: '700',
    fontSize: 15,
    marginBottom: 2,
  },
  adminNameSelected: {
    color: '#FFF',
  },
  adminRole: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: '500',
  },
  adminRoleSelected: {
    color: '#E0E7FF',
  },
  uploadBox: {
    borderWidth: 2, borderColor: '#E2E8F0', borderStyle: 'dashed', borderRadius: 16,
    padding: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F8FAFC'
  },
  uploadText: { marginTop: 12, color: DEEP_BLUE, fontWeight: '500', fontSize: 16 },
  textArea: {
    backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12,
    padding: 16, fontSize: 16, minHeight: 120, textAlignVertical: 'top'
  },
  sendButton: {
    flex: 2,
    backgroundColor: DEEP_BLUE, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    padding: 18, borderRadius: 12, shadowColor: DEEP_BLUE, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2, shadowRadius: 8, elevation: 4
  },
  sendButtonText: { color: '#FFF', fontSize: 18, fontWeight: 'bold' },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    marginTop: 32,
  },
  draftButton: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  draftButtonText: {
    color: '#64748B',
    fontSize: 16,
    fontWeight: 'bold',
  },
  disabledButton: {
    opacity: 0.7,
  },
  subjectInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#1E293B',
  },
  // Attachment pickers
  selectedFileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    borderRadius: 10,
    padding: 12,
    gap: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  selectedFileName: {
    flex: 1,
    fontSize: 14,
    color: DEEP_BLUE,
    fontWeight: '600',
  },
  pickerRow: {
    flexDirection: 'row',
    gap: 12,
  },
  pickerButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 2,
    borderColor: '#E2E8F0',
    borderStyle: 'dashed',
    borderRadius: 14,
    paddingVertical: 16,
    backgroundColor: '#F8FAFC',
  },
  pickerButtonDrive: {
    borderColor: '#BFDBFE',
    backgroundColor: '#EFF6FF',
  },
  pickerButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: DEEP_BLUE,
  },
  // Drive Modal
  modalContainer: {
    flex: 1,
    backgroundColor: '#FFF',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: Platform.OS === 'ios' ? 56 : 24,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: DEEP_BLUE,
  },
  breadcrumb: {
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    maxHeight: 44,
  },
  breadcrumbText: {
    fontSize: 13,
    color: '#94A3B8',
    paddingVertical: 12,
    fontWeight: '500',
  },
  breadcrumbActive: {
    color: DEEP_BLUE,
    fontWeight: '700',
  },
  driveEmpty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    marginTop: 80,
  },
  driveEmptyText: {
    fontSize: 16,
    color: '#94A3B8',
  },
  driveItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    gap: 14,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  driveItemIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  driveItemInfo: {
    flex: 1,
  },
  driveItemName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1E293B',
    marginBottom: 2,
  },
  driveItemType: {
    fontSize: 12,
    color: '#94A3B8',
    fontWeight: '500',
  },
});
