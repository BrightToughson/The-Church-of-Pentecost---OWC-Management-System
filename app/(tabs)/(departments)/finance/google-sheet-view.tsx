import React, { useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, Platform, ActivityIndicator, Alert, Modal } from 'react-native';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { WebView } from 'react-native-webview';
import { supabase } from '../../../../lib/supabase';

const DEEP_BLUE = '#003366';

// The ID from your .env file
const SPREADSHEET_ID = '1GGHg06bSjhdUeQhrOH3_HlioAA4gtjGNiDbI6B6NEFE';

export default function GoogleSheetViewScreen() {
  const router = useRouter();
  const { gid, categoryName } = useLocalSearchParams<{ gid: string, categoryName: string }>();

  const [isExportModalVisible, setIsExportModalVisible] = useState(false);
  const [exporting, setExporting] = useState(false);

  // Base URL. If a specific tab ID (gid) is provided, append it.
  // Using regular /edit (without rm=minimal) shows the full Sheets UI including the green top bar and formatting tools.
  let SHEET_URL = `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/edit?usp=sharing`;
  if (gid) {
    SHEET_URL += `&gid=${gid}`;
  }

  const handleExport = async (format: 'pdf' | 'xlsx') => {
    if (!gid) {
      alert("No specific category tab is open. Please select a category first.");
      setIsExportModalVisible(false);
      return;
    }

    setExporting(true);
    try {
      const { data, error } = await supabase.functions.invoke('export-sheet-to-drive', {
        body: { 
          gid, 
          format, 
          categoryName: categoryName || 'Finance' 
        }
      });

      if (error) throw error;
      if (data.error) throw new Error(data.error);

      alert(`Success! The sheet has been exported as ${format.toUpperCase()} and saved to your Cloud Drive.`);
      setIsExportModalVisible(false);
    } catch (err: any) {
      alert(`Failed to export: ${err.message}`);
    } finally {
      setExporting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.headerRow}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={DEEP_BLUE} />
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
        
        <View style={styles.headerTitleContainer}>
           <Text style={styles.headerTitleText}>{categoryName ? `${categoryName} Records` : 'Live Sheet'}</Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity 
            style={[styles.headerBtn, { backgroundColor: '#10B981' }]} 
            onPress={() => setIsExportModalVisible(true)}
          >
            <MaterialIcons name="cloud-download" size={18} color="#FFF" />
            <Text style={styles.headerBtnText}>Save to Drive</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.openExternalBtn} onPress={() => {
             // Optionally use Linking to open in actual browser/Google Sheets app if they prefer
             import('react-native').then(({ Linking }) => {
                Linking.openURL(SHEET_URL);
             });
          }}>
            <Ionicons name="open-outline" size={20} color={DEEP_BLUE} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.infoBanner}>
        <Ionicons name="information-circle" size={20} color="#0369A1" />
        <Text style={styles.infoText}>
          If the sheet asks for cookie permission, click <Text style={{fontWeight: 'bold'}}>Allow cookies</Text>. 
          If it still doesn't load, use the icon in the top right to open it safely in a new tab.
        </Text>
      </View>

      <View style={styles.webviewContainer}>
        {Platform.OS === 'web' ? (
          <iframe 
            src={SHEET_URL} 
            style={{ width: '100%', height: '100%', border: 'none' }} 
            title="Google Sheet"
          />
        ) : (
          <WebView 
            source={{ uri: SHEET_URL }} 
            style={{ flex: 1 }} 
            startInLoadingState={true}
            renderLoading={() => (
              <View style={styles.loadingContainer}>
                <Text style={{ color: '#64748B' }}>Loading Google Sheet...</Text>
              </View>
            )}
          />
        )}
      </View>

      {/* Export Modal */}
      <Modal
        visible={isExportModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setIsExportModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Save to Cloud Drive</Text>
            <Text style={styles.modalSubtitle}>Choose a format to export the current tab to your church file storage.</Text>
            
            {exporting ? (
              <View style={styles.exportingContainer}>
                <ActivityIndicator size="large" color={DEEP_BLUE} />
                <Text style={styles.exportingText}>Downloading from Google and saving to Drive...</Text>
              </View>
            ) : (
              <View style={styles.formatButtons}>
                <TouchableOpacity style={styles.formatBtn} onPress={() => handleExport('pdf')}>
                  <MaterialIcons name="picture-as-pdf" size={32} color="#EF4444" />
                  <Text style={styles.formatBtnText}>PDF Document</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.formatBtn} onPress={() => handleExport('xlsx')}>
                  <MaterialIcons name="table-view" size={32} color="#10B981" />
                  <Text style={styles.formatBtnText}>Excel Workbook</Text>
                </TouchableOpacity>
              </View>
            )}
            
            {!exporting && (
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setIsExportModalVisible(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#F3F4F6' 
  },
  headerRow: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between',
    padding: 16, 
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0'
  },
  backButton: { 
    flexDirection: 'row', 
    alignItems: 'center' 
  },
  backText: { 
    color: DEEP_BLUE, 
    fontWeight: '600', 
    marginLeft: 8,
    fontSize: 16
  },
  headerTitleContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16
  },
  headerTitleText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1E293B'
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  headerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6
  },
  headerBtnText: {
    color: '#FFF',
    fontWeight: '600',
    fontSize: 14
  },
  openExternalBtn: {
    padding: 8,
    backgroundColor: '#F1F5F9',
    borderRadius: 8
  },
  webviewContainer: {
    flex: 1,
    overflow: 'hidden'
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E0F2FE',
    padding: 12,
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 8,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#0284C7'
  },
  infoText: {
    color: '#0369A1',
    fontSize: 13,
    marginLeft: 8,
    flex: 1,
    lineHeight: 18
  },
  loadingContainer: {
    position: 'absolute',
    top: 0, bottom: 0, left: 0, right: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F3F4F6'
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20
  },
  modalContent: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 8
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 24
  },
  formatButtons: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 24
  },
  formatBtn: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    width: 130
  },
  formatBtnText: {
    marginTop: 12,
    fontWeight: '600',
    color: '#374151',
    textAlign: 'center'
  },
  cancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 24
  },
  cancelBtnText: {
    color: '#6B7280',
    fontWeight: '600',
    fontSize: 16
  },
  exportingContainer: {
    padding: 24,
    alignItems: 'center'
  },
  exportingText: {
    marginTop: 16,
    color: '#374151',
    fontWeight: '500',
    textAlign: 'center'
  }
});
