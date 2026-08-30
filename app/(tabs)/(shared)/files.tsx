import React, { useEffect, useState } from 'react';
import { StyleSheet, View, Text, ScrollView, SafeAreaView, TouchableOpacity, ActivityIndicator, Platform, Modal, TextInput, Alert, Share } from 'react-native';
import Colors from '../../../constants/Colors';
import { MaterialIcons, Ionicons, FontAwesome5 } from '@expo/vector-icons';
import { supabase } from '../../../lib/supabase';
import * as DocumentPicker from 'expo-document-picker';

// Church Colors
const DEEP_BLUE = '#003366';
const GOLD = '#FFD700';

interface DriveItem {
  id: string;
  name: string;
  item_type: 'folder' | 'file';
  parent_id: string | null;
  size_bytes: number | null;
  updated_at: string;
  storage_path?: string | null;
  mime_type?: string | null;
}

export default function FilesScreen() {
  const [items, setItems] = useState<DriveItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);
  const [breadcrumb, setBreadcrumb] = useState([{ id: null as string | null, name: 'My Drive' }]);
  
  // Modal State
  const [isNewModalVisible, setIsNewModalVisible] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [creating, setCreating] = useState(false);

  // Context Menu State
  const [isContextMenuVisible, setIsContextMenuVisible] = useState(false);
  const [selectedItem, setSelectedItem] = useState<DriveItem | null>(null);

  // Share Modal State
  const [isShareModalVisible, setIsShareModalVisible] = useState(false);
  const [selectedRole, setSelectedRole] = useState('Finance');
  const [sharing, setSharing] = useState(false);

  useEffect(() => {
    fetchItems(currentFolderId);
  }, [currentFolderId]);

  const fetchItems = async (folderId: string | null) => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      let query = supabase
        .from('drive_items')
        .select('*')
        .eq('created_by', user.id) // Only show their own files
        .order('item_type', { ascending: false }) // folders first
        .order('name', { ascending: true });

      if (folderId) {
        query = query.eq('parent_id', folderId);
      } else {
        query = query.is('parent_id', null);
      }

      const { data, error } = await query;

      if (error) throw error;
      setItems(data || []);
    } catch (error: any) {
      console.warn('Error fetching drive items:', error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) {
      alert('Please enter a folder name');
      return;
    }

    setCreating(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase.from('drive_items').insert({
        name: newFolderName.trim(),
        item_type: 'folder',
        parent_id: currentFolderId,
        created_by: user.id
      });

      if (error) throw error;

      // Success
      setNewFolderName('');
      setIsNewModalVisible(false);
      fetchItems(currentFolderId); // Refresh the list
    } catch (error: any) {
      alert('Error creating folder: ' + error.message);
    } finally {
      setCreating(false);
    }
  };

  const handleItemPress = async (item: DriveItem) => {
    if (item.item_type === 'folder') {
      setCurrentFolderId(item.id);
      setBreadcrumb([...breadcrumb, { id: item.id, name: item.name }]);
    } else {
      try {
        if (!item.storage_path) throw new Error("File path is missing");
        const { data, error } = await supabase.storage.from('church_drive').createSignedUrl(item.storage_path, 60 * 60);
        if (error) throw error;
        if (data?.signedUrl) {
           if (Platform.OS === 'web') {
              window.open(data.signedUrl, '_blank');
           } else {
              import('react-native').then(({ Linking }) => {
                 Linking.openURL(data.signedUrl);
              });
           }
        }
      } catch (err: any) {
        alert("Failed to open file: " + err.message);
      }
    }
  };

  const openMenu = (item: DriveItem) => {
    setSelectedItem(item);
    setIsContextMenuVisible(true);
  };

  const handleDelete = async () => {
    if (!selectedItem) return;
    try {
      const { error } = await supabase.from('drive_items').delete().eq('id', selectedItem.id);
      if (error) throw error;
      
      setIsContextMenuVisible(false);
      fetchItems(currentFolderId);
    } catch (err: any) {
      alert('Error deleting: ' + err.message);
    }
  };

  const handleShareSubmit = async () => {
    if (!selectedItem) return;
    setSharing(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase.from('drive_permissions').insert({
        item_id: selectedItem.id,
        shared_with_role: selectedRole,
        permission_level: 'view',
        granted_by: user.id
      });

      if (error) throw error;
      
      alert(`Shared successfully with the ${selectedRole} team!`);
      setIsShareModalVisible(false);
    } catch (err: any) {
      alert('Error sharing: ' + err.message);
    } finally {
      setSharing(false);
    }
  };

  const [isDragging, setIsDragging] = useState(false);

  const handleUploadFiles = async (draggedFiles?: any[]) => {
    try {
      let assetsToUpload: any[] = [];

      if (draggedFiles && draggedFiles.length > 0) {
        // Handle files dropped via drag-and-drop
        assetsToUpload = draggedFiles.map(file => ({
          name: file.name,
          size: file.size,
          mimeType: file.type,
          file: file,
          uri: URL.createObjectURL(file) // Mock URI for consistency
        }));
      } else {
        // Handle files via DocumentPicker
        const result = await DocumentPicker.getDocumentAsync({
          multiple: true,
          copyToCacheDirectory: true
        });

        if (result.canceled) return;
        if (!result.assets || result.assets.length === 0) return;
        assetsToUpload = result.assets;
      }

      if (assetsToUpload.length === 0) return;

      setLoading(true);

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      for (const asset of assetsToUpload) {
        let fileData: any;
        if (Platform.OS === 'web' && asset.file) {
          fileData = asset.file;
        } else {
          const response = await fetch(asset.uri);
          fileData = await response.blob();
        }

        const fileExt = asset.name.split('.').pop();
        const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
        const filePath = `${user.id}/${fileName}`;

        const { data: storageData, error: storageError } = await supabase.storage
          .from('church_drive')
          .upload(filePath, fileData, {
            contentType: asset.mimeType ?? 'application/octet-stream',
          });

        if (storageError) {
          console.error('Storage upload error:', storageError);
          alert('Failed to upload file to storage: ' + asset.name);
          continue;
        }

        const { error: dbError } = await supabase.from('drive_items').insert({
          name: asset.name,
          item_type: 'file',
          parent_id: currentFolderId,
          storage_path: storageData.path,
          size_bytes: asset.size,
          mime_type: asset.mimeType,
          created_by: user.id
        });

        if (dbError) {
           console.error('DB Insert error:', dbError);
           alert('Failed to save metadata for: ' + asset.name);
        }
      }

      fetchItems(currentFolderId);
    } catch (err: any) {
      alert('Error uploading: ' + err.message);
      setLoading(false);
    }
  };

  const handleSocialShare = async () => {
    if (!selectedItem) return;
    try {
      // In the future, this will be the actual Supabase Storage public URL
      const mockUrl = `https://owc-portal.com/drive/${selectedItem.id}`;
      await Share.share({
        message: `Check out "${selectedItem.name}" on the OWC Portal: ${mockUrl}`,
        url: mockUrl,
        title: `Share ${selectedItem.name}`
      });
    } catch (error: any) {
      alert(error.message);
    }
  };

  const navigateBreadcrumb = (index: number, folderId: string | null) => {
    setCurrentFolderId(folderId);
    setBreadcrumb(breadcrumb.slice(0, index + 1));
  };

  const formatSize = (bytes: number | null) => {
    if (!bytes) return '--';
    if (bytes < 1024) return bytes + ' B';
    else if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    else return (bytes / 1048576).toFixed(1) + ' MB';
  };

  useEffect(() => {
    if (Platform.OS !== 'web') return;

    const handleWindowDragOver = (e: any) => {
      e.preventDefault();
      setIsDragging(true);
    };

    const handleWindowDragEnter = (e: any) => {
      e.preventDefault();
      setIsDragging(true);
    };

    const handleWindowDragLeave = (e: any) => {
      e.preventDefault();
      if (!e.relatedTarget || e.relatedTarget === document.documentElement) {
        setIsDragging(false);
      }
    };

    const handleWindowDrop = (e: any) => {
      e.preventDefault();
      setIsDragging(false);
      if (e.dataTransfer && e.dataTransfer.files) {
        const files = Array.from(e.dataTransfer.files);
        if (files.length > 0) {
          handleUploadFiles(files);
        }
      }
    };

    window.addEventListener('dragenter', handleWindowDragEnter);
    window.addEventListener('dragover', handleWindowDragOver);
    window.addEventListener('dragleave', handleWindowDragLeave);
    window.addEventListener('drop', handleWindowDrop);

    return () => {
      window.removeEventListener('dragenter', handleWindowDragEnter);
      window.removeEventListener('dragover', handleWindowDragOver);
      window.removeEventListener('dragleave', handleWindowDragLeave);
      window.removeEventListener('drop', handleWindowDrop);
    };
  }, [handleUploadFiles]);

  return (
    <SafeAreaView style={styles.container}>
      
      {/* Top Header & Toolbar */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <MaterialIcons name="cloud" size={28} color={DEEP_BLUE} />
          <Text style={styles.headerTitle}>Cloud Drive</Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.iconButton}>
            <Ionicons name="search" size={20} color="#4B5563" />
          </TouchableOpacity>
          <TouchableOpacity style={[styles.newButton, { backgroundColor: '#10B981' }]} onPress={() => handleUploadFiles()}>
            <MaterialIcons name="file-upload" size={20} color="#FFF" />
            <Text style={styles.newButtonText}>Upload</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.newButton} onPress={() => setIsNewModalVisible(true)}>
            <MaterialIcons name="create-new-folder" size={20} color="#FFF" />
            <Text style={styles.newButtonText}>Folder</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Breadcrumb Navigation */}
      {isDragging && (
        <View style={styles.dragOverlay}>
          <MaterialIcons name="cloud-upload" size={64} color="#FFF" />
          <Text style={styles.dragText}>Drop files to upload to {breadcrumb[breadcrumb.length - 1].name}</Text>
        </View>
      )}

      <View style={styles.breadcrumbContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ alignItems: 'center' }}>
          {breadcrumb.map((crumb, index) => (
            <React.Fragment key={crumb.id}>
              <TouchableOpacity onPress={() => navigateBreadcrumb(index, crumb.id)}>
                <Text style={[styles.breadcrumbText, index === breadcrumb.length - 1 && styles.breadcrumbTextActive]}>
                  {crumb.name}
                </Text>
              </TouchableOpacity>
              {index < breadcrumb.length - 1 && (
                <MaterialIcons name="chevron-right" size={20} color="#9CA3AF" style={{ marginHorizontal: 4 }} />
              )}
            </React.Fragment>
          ))}
        </ScrollView>
      </View>

      {/* Main File Area */}
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {loading ? (
          <ActivityIndicator size="large" color={DEEP_BLUE} style={{ marginTop: 50 }} />
        ) : items.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="folder-open-outline" size={64} color="#D1D5DB" />
            <Text style={styles.emptyStateTitle}>This folder is empty</Text>
            <Text style={styles.emptyStateSub}>Drop files here or click New to create a folder.</Text>
          </View>
        ) : (
          <View style={styles.gridContainer}>
            {items.map((item) => (
              <TouchableOpacity 
                key={item.id} 
                style={styles.fileCard}
                onPress={() => handleItemPress(item)}
              >
                <TouchableOpacity style={styles.moreButton} onPress={() => openMenu(item)}>
                  <MaterialIcons name="more-vert" size={20} color="#9CA3AF" />
                </TouchableOpacity>

                <View style={styles.fileIconContainer}>
                  {item.item_type === 'folder' ? (
                    <MaterialIcons name="folder" size={48} color={GOLD} />
                  ) : (
                    <FontAwesome5 name="file-pdf" size={40} color="#EF4444" />
                  )}
                </View>
                <Text style={styles.fileName} numberOfLines={1} ellipsizeMode="middle">
                  {item.name}
                </Text>
                {item.item_type === 'file' && (
                  <Text style={styles.fileMeta}>{formatSize(item.size_bytes)}</Text>
                )}
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>

      {/* New Folder Modal */}
      <Modal
        visible={isNewModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setIsNewModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>New Folder</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Untitled folder"
              value={newFolderName}
              onChangeText={setNewFolderName}
              autoFocus
              onSubmitEditing={handleCreateFolder}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.modalButtonText} onPress={() => setIsNewModalVisible(false)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.modalButtonPrimary, creating && { opacity: 0.7 }]} 
                onPress={handleCreateFolder}
                disabled={creating}
              >
                {creating ? (
                  <ActivityIndicator size="small" color="#FFF" />
                ) : (
                  <Text style={styles.modalCreateText}>Create</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Context Menu Modal */}
      <Modal
        visible={isContextMenuVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setIsContextMenuVisible(false)}
      >
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setIsContextMenuVisible(false)}>
          <View style={styles.contextMenuContent}>
            <Text style={styles.contextMenuTitle}>{selectedItem?.name}</Text>
            <View style={styles.contextDivider} />
            
            <TouchableOpacity style={styles.contextMenuItem} onPress={() => alert('Rename coming soon!')}>
              <MaterialIcons name="edit" size={20} color="#4B5563" />
              <Text style={styles.contextMenuText}>Rename</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.contextMenuItem} onPress={() => { setIsContextMenuVisible(false); setIsShareModalVisible(true); }}>
              <MaterialIcons name="people" size={20} color="#4B5563" />
              <Text style={styles.contextMenuText}>Share</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.contextMenuItem} onPress={() => alert('Move coming soon!')}>
              <MaterialIcons name="drive-file-move" size={20} color="#4B5563" />
              <Text style={styles.contextMenuText}>Move</Text>
            </TouchableOpacity>

            <TouchableOpacity style={[styles.contextMenuItem, { marginTop: 8 }]} onPress={handleDelete}>
              <MaterialIcons name="delete" size={20} color="#EF4444" />
              <Text style={[styles.contextMenuText, { color: '#EF4444' }]}>Delete</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Share Modal */}
      <Modal
        visible={isShareModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setIsShareModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Share "{selectedItem?.name}"</Text>
            
            <Text style={{ marginBottom: 12, color: '#4B5563', fontWeight: '500' }}>Select Admin Role to share with:</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
              {['Super Admin', 'Department Admin', 'Finance Admin', 'Secretary'].map(role => (
                <TouchableOpacity 
                  key={role} 
                  style={[styles.rolePill, selectedRole === role && styles.rolePillActive]}
                  onPress={() => setSelectedRole(role)}
                >
                  <Text style={[styles.rolePillText, selectedRole === role && styles.rolePillTextActive]}>{role}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity 
              style={styles.socialShareButton}
              onPress={handleSocialShare}
            >
              <Ionicons name="share-social" size={20} color="#1D4ED8" />
              <Text style={styles.socialShareText}>Share via Social Media</Text>
            </TouchableOpacity>

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.modalButtonText} onPress={() => setIsShareModalVisible(false)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.modalButtonPrimary, sharing && { opacity: 0.7 }]} 
                onPress={handleShareSubmit}
                disabled={sharing}
              >
                {sharing ? (
                  <ActivityIndicator size="small" color="#FFF" />
                ) : (
                  <Text style={styles.modalCreateText}>Share</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#111827',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconButton: {
    padding: 8,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
  },
  newButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: DEEP_BLUE,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    gap: 4,
  },
  newButtonText: {
    color: '#FFF',
    fontWeight: '600',
    fontSize: 14,
    marginLeft: 4,
  },
  dragOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(16, 185, 129, 0.9)', // Emerald green with opacity
    zIndex: 1000,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
    margin: 16,
    borderWidth: 3,
    borderColor: '#FFF',
    borderStyle: 'dashed'
  },
  dragText: {
    color: '#FFF',
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 16
  },
  breadcrumbContainer: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    flexDirection: 'row',
    alignItems: 'center',
  },
  breadcrumbText: {
    fontSize: 15,
    color: '#6B7280',
    fontWeight: '500',
  },
  breadcrumbTextActive: {
    color: DEEP_BLUE,
    fontWeight: '700',
  },
  scrollContent: {
    padding: 20,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 60,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#4B5563',
    marginTop: 16,
  },
  emptyStateSub: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 8,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  fileCard: {
    width: 140, // Adjust based on screen size ideally
    backgroundColor: '#FFF',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  fileIconContainer: {
    height: 64,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  fileName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    textAlign: 'center',
  },
  fileMeta: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 16,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#1F2937',
    marginBottom: 24,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 16,
  },
  modalButtonText: {
    padding: 10,
  },
  modalCancelText: {
    color: '#6B7280',
    fontSize: 16,
    fontWeight: '500',
  },
  modalButtonPrimary: {
    backgroundColor: DEEP_BLUE,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  modalCreateText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
  moreButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    padding: 4,
    zIndex: 10,
  },
  contextMenuContent: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    width: 240,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 8,
  },
  contextMenuTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 12,
  },
  contextDivider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginBottom: 8,
  },
  contextMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
  },
  contextMenuText: {
    fontSize: 15,
    color: '#4B5563',
    fontWeight: '500',
  },
  rolePill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  rolePillActive: {
    backgroundColor: '#EBF5FF',
    borderColor: '#3B82F6',
  },
  rolePillText: {
    fontSize: 14,
    color: '#4B5563',
    fontWeight: '500',
  },
  rolePillTextActive: {
    color: '#1D4ED8',
    fontWeight: '600',
  },
  socialShareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    backgroundColor: '#EFF6FF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    marginBottom: 24,
  },
  socialShareText: {
    color: '#1D4ED8',
    fontSize: 15,
    fontWeight: '600',
  },
});
