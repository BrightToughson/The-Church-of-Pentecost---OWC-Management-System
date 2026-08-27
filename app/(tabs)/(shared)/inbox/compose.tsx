import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { supabase } from '../../../../lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../../../../constants/Colors';
import { useRouter } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';

const DEEP_BLUE = '#003366';
const GOLD = '#FFD700';

type Profile = {
  id: string;
  full_name: string;
  custom_id: string;
};

export default function ComposeMessageScreen() {
  const [admins, setAdmins] = useState<Profile[]>([]);
  const [selectedAdminId, setSelectedAdminId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [fileName, setFileName] = useState('');
  const [selectedFile, setSelectedFile] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [fetchingAdmins, setFetchingAdmins] = useState(true);
  const router = useRouter();

  useEffect(() => {
    fetchAdmins();
  }, []);

  const fetchAdmins = async () => {
    setFetchingAdmins(true);
    const { data: { session } } = await supabase.auth.getSession();
    
    // Fetch all admins except the current user
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, custom_id')
      .neq('id', session?.user?.id);

    if (!error && data) {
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
      }
    } catch (error) {
      console.error('Error picking document:', error);
      Alert.alert('Error', 'Could not select the document.');
    }
  };

  const handleSend = async () => {
    if (!selectedAdminId) {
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

      // Insert record into shared_files
      const { error } = await supabase.from('shared_files').insert([{
        sender_id: session?.user?.id,
        receiver_id: selectedAdminId,
        file_url: finalFileUrl,
        message: message.trim(),
        file_name: fileName || null,
        file_type: fileName ? 'application/pdf' : null,
        status: 'unread'
      }]);

      if (error) throw new Error(error.message);

      Alert.alert('Success', 'Message sent successfully!', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Could not send the message.');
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
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.adminList}>
              {admins.map(admin => (
                <TouchableOpacity 
                  key={admin.id}
                  style={[styles.adminPill, selectedAdminId === admin.id && styles.adminPillSelected]}
                  onPress={() => setSelectedAdminId(admin.id)}
                >
                  <Text style={[styles.adminPillText, selectedAdminId === admin.id && styles.adminPillTextSelected]}>
                    {admin.full_name || admin.custom_id}
                  </Text>
                </TouchableOpacity>
              ))}
              {admins.length === 0 && <Text style={{ color: '#999' }}>No other administrators found.</Text>}
            </ScrollView>
          )}

          <Text style={styles.label}>Attachment (Optional)</Text>
          <TouchableOpacity style={styles.uploadBox} onPress={pickDocument}>
            <Ionicons name="cloud-upload-outline" size={32} color={DEEP_BLUE} />
            <Text style={styles.uploadText}>
              {fileName ? fileName : 'Tap to select a document'}
            </Text>
          </TouchableOpacity>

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

          <TouchableOpacity 
            style={[styles.sendButton, loading && { opacity: 0.7 }]} 
            onPress={handleSend}
            disabled={loading}
          >
            {loading ? <ActivityIndicator color="#FFF" /> : (
              <>
                <Text style={styles.sendButtonText}>Send</Text>
                <Ionicons name="send" size={18} color="#FFF" style={{ marginLeft: 8 }} />
              </>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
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
  adminList: { flexDirection: 'row', marginBottom: 8 },
  adminPill: { 
    paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, 
    backgroundColor: '#F1F5F9', marginRight: 12, borderWidth: 1, borderColor: '#E2E8F0' 
  },
  adminPillSelected: { backgroundColor: DEEP_BLUE, borderColor: DEEP_BLUE },
  adminPillText: { color: '#64748B', fontWeight: '500' },
  adminPillTextSelected: { color: '#FFF', fontWeight: 'bold' },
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
    backgroundColor: DEEP_BLUE, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    padding: 18, borderRadius: 12, marginTop: 32, shadowColor: DEEP_BLUE, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2, shadowRadius: 8, elevation: 4
  },
  sendButtonText: { color: '#FFF', fontSize: 18, fontWeight: 'bold' }
});
