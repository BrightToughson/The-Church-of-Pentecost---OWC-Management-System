// Force Metro rebuild
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, ActivityIndicator, Alert, TextInput, Platform, Share, Linking, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { supabase } from '../../../../../lib/supabase';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

const DEEP_BLUE = '#003366';
const GOLD = '#FFD700';

type WelfareApplication = {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  address: string | null;
  reason_for_help: string;
  status: string;
  interview_notes: string | null;
  created_at: string;
  short_code: string;
};

type ChurchMember = {
  id: string;
  first_name: string;
  last_name: string;
  phone: string;
  status: string;
};

export default function ApplicationDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  
  const [app, setApp] = useState<WelfareApplication | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [notes, setNotes] = useState('');
  
  // Member Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<ChurchMember[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  
  // Interview scheduling state
  const [showInterviewModal, setShowInterviewModal] = useState(false);
  const [interviewDateTime, setInterviewDateTime] = useState('');

  const fetchApplication = async () => {
    try {
      const { data, error } = await supabase
        .from('welfare_applications')
        .select('*')
        .eq('id', id)
        .single();
        
      if (error) throw error;
      setApp(data);
      setNotes(data.interview_notes || '');
      
      // Auto-search by name to be helpful
      if (data.full_name) {
        handleSearchMember(data.full_name.split(' ')[0]);
      }
    } catch (err: any) {
      Alert.alert('Error', err.message);
      router.back();
    } finally {
      setLoading(false);
    }
  };

  const handleSearchMember = async (query: string) => {
    if (!query.trim()) return;
    setIsSearching(true);
    try {
      const { data, error } = await supabase
        .from('church_members')
        .select('id, first_name, last_name, phone, status')
        .or(`first_name.ilike.%${query}%,last_name.ilike.%${query}%,phone.ilike.%${query}%`)
        .limit(5);
        
      if (error) throw error;
      setSearchResults(data || []);
    } catch (err: any) {
      console.log('Search error:', err.message);
    } finally {
      setIsSearching(false);
    }
  };

  useEffect(() => {
    if (id) fetchApplication();
  }, [id]);

  const handleUpdateStatus = async (newStatus: string, overrideNotes?: string) => {
    setUpdating(true);
    const finalNotes = overrideNotes !== undefined ? overrideNotes : notes;
    try {
      const { error } = await supabase
        .from('welfare_applications')
        .update({ status: newStatus, interview_notes: finalNotes })
        .eq('id', id);

      if (error) throw error;
      setApp({ ...app!, status: newStatus, interview_notes: finalNotes });
      if (overrideNotes !== undefined) setNotes(overrideNotes);
      Alert.alert('Success', `Application marked as ${newStatus}`);
    } catch (err: any) {
      Alert.alert('Update Failed', err.message);
    } finally {
      setUpdating(false);
    }
  };

  const handleConfirmSchedule = async () => {
    if (!interviewDateTime.trim()) {
      Alert.alert('Missing Info', 'Please enter a date and time for the interview.');
      return;
    }
    
    setShowInterviewModal(false);
    const newNote = `Interview scheduled for: ${interviewDateTime}`;
    const updatedNotes = notes ? `${notes}\n\n${newNote}` : newNote;
    
    await handleUpdateStatus('Interview Scheduled', updatedNotes);
    
    // Auto-share to member
    const msg = `Hello ${app?.full_name},\n\nYour welfare application is under review. You have been scheduled for an interview on ${interviewDateTime}.\n\nPlease contact the Welfare Department if you have any questions.`;
    
    if (Platform.OS === 'web') {
      if (app?.email) {
        const subject = encodeURIComponent('OWC Welfare Interview Scheduled');
        const body = encodeURIComponent(msg);
        Linking.openURL(`mailto:${app.email}?subject=${subject}&body=${body}`);
      } else {
        Alert.alert('No Email', 'Member has no email. The interview note was saved internally.');
      }
    } else {
      try {
        await Share.share({ message: msg, title: 'OWC Welfare Interview' });
      } catch (err: any) {
        Alert.alert('Error sharing', err.message);
      }
    }
    
    setInterviewDateTime('');
  };

  const handleShareFundRequest = async () => {
    try {
      const baseUrl = Platform.OS === 'web' ? window.location.origin : 'http://localhost:8081';
      const url = `${baseUrl}/public/welfare-fund-request?passcode=${app?.short_code}`;
      const msg = `Hello ${app?.full_name},\n\nYour welfare application has been accepted. Please use this link to submit your specific financial request:\n${url}\n\nYour Passcode is: ${app?.short_code}`;
      
      await Share.share({ message: msg, title: 'OWC Welfare Fund Request' });
    } catch (error: any) {
      Alert.alert('Error sharing', error.message);
    }
  };

  const handleEmailFundRequest = async () => {
    if (!app?.email) {
      Alert.alert('No Email', 'This applicant did not provide an email address.');
      return;
    }
    try {
      const baseUrl = Platform.OS === 'web' ? window.location.origin : 'http://localhost:8081';
      const url = `${baseUrl}/public/welfare-fund-request?passcode=${app?.short_code}`;
      const subject = encodeURIComponent('OWC Welfare Fund Request - Approved');
      const body = encodeURIComponent(`Hello ${app?.full_name},\n\nYour welfare application has been accepted.\n\nPlease use this link to submit your specific financial request:\n${url}\n\nYour Passcode is: ${app?.short_code}`);
      
      await Linking.openURL(`mailto:${app.email}?subject=${subject}&body=${body}`);
    } catch (error: any) {
      Alert.alert('Error opening email', error.message);
    }
  };

  const generatePDF = async () => {
    if (!app) return;
    try {
      const html = `
        <html>
          <body style="font-family: Arial, sans-serif; padding: 40px; color: #333;">
            <div style="text-align: center; margin-bottom: 30px;">
              <h1 style="color: #003366; margin: 0;">Church of Pentecost - OWC</h1>
              <h2 style="color: #666; margin: 5px 0;">Welfare Application Report</h2>
              <p style="color: #999; font-size: 12px;">Generated on ${new Date().toLocaleString()}</p>
            </div>
            
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
              <tr><td style="padding: 10px; border-bottom: 1px solid #eee;"><strong>Applicant Name:</strong></td><td style="padding: 10px; border-bottom: 1px solid #eee;">${app.full_name}</td></tr>
              <tr><td style="padding: 10px; border-bottom: 1px solid #eee;"><strong>Phone:</strong></td><td style="padding: 10px; border-bottom: 1px solid #eee;">${app.phone}</td></tr>
              <tr><td style="padding: 10px; border-bottom: 1px solid #eee;"><strong>Email:</strong></td><td style="padding: 10px; border-bottom: 1px solid #eee;">${app.email || 'N/A'}</td></tr>
              <tr><td style="padding: 10px; border-bottom: 1px solid #eee;"><strong>Address:</strong></td><td style="padding: 10px; border-bottom: 1px solid #eee;">${app.address || 'N/A'}</td></tr>
              <tr><td style="padding: 10px; border-bottom: 1px solid #eee;"><strong>Status:</strong></td><td style="padding: 10px; border-bottom: 1px solid #eee;"><strong>${app.status}</strong></td></tr>
              <tr><td style="padding: 10px; border-bottom: 1px solid #eee;"><strong>Applied On:</strong></td><td style="padding: 10px; border-bottom: 1px solid #eee;">${new Date(app.created_at).toLocaleDateString()}</td></tr>
            </table>

            <h3 style="color: #003366; border-bottom: 2px solid #FFD700; padding-bottom: 5px;">Reason for Help</h3>
            <p style="background: #f9f9f9; padding: 15px; border-radius: 5px; line-height: 1.5;">${app.reason_for_help.replace(/\n/g, '<br/>')}</p>

            <h3 style="color: #003366; border-bottom: 2px solid #FFD700; padding-bottom: 5px; margin-top: 30px;">Interview / Evaluation Notes</h3>
            <p style="background: #f9f9f9; padding: 15px; border-radius: 5px; line-height: 1.5;">${notes ? notes.replace(/\n/g, '<br/>') : 'No notes recorded.'}</p>
          </body>
        </html>
      `;
      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri);
    } catch (err: any) {
      Alert.alert('PDF Error', 'Failed to generate PDF: ' + err.message);
    }
  };

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
  };

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'Accepted': return '#059669'; // Green
      case 'Interview Scheduled': return '#2563EB'; // Blue
      case 'Denied': return '#DC2626'; // Red
      default: return '#D97706'; // Orange
    }
  };

  if (loading || !app) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={DEEP_BLUE} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Sleek Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Intake Application</Text>
        <TouchableOpacity style={styles.pdfBtn} onPress={generatePDF}>
          <Ionicons name="print-outline" size={20} color="#4B5563" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        
        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatarContainer}>
            <Text style={styles.avatarText}>{getInitials(app.full_name)}</Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.applicantName}>{app.full_name}</Text>
            <View style={styles.contactRow}>
              <Ionicons name="call-outline" size={14} color="#6B7280" />
              <Text style={styles.contactText}>{app.phone}</Text>
            </View>
            <View style={styles.contactRow}>
              <Ionicons name="mail-outline" size={14} color="#6B7280" />
              <Text style={styles.contactText}>{app.email || 'No email provided'}</Text>
            </View>
          </View>
          <View style={[styles.statusPill, { backgroundColor: getStatusColor(app.status) + '15' }]}>
            <Text style={[styles.statusPillText, { color: getStatusColor(app.status) }]}>{app.status}</Text>
          </View>
        </View>

        {/* Verification Card */}
        <View style={styles.searchCard}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
            <Ionicons name="shield-checkmark" size={18} color="#3B82F6" style={{ marginRight: 6 }} />
            <Text style={styles.sectionTitle}>Verify Church Membership</Text>
          </View>
          <View style={styles.searchRow}>
            <TextInput 
              style={styles.searchInput}
              placeholder="Search member by name or phone..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              onSubmitEditing={() => handleSearchMember(searchQuery)}
            />
            <TouchableOpacity style={styles.searchBtn} onPress={() => handleSearchMember(searchQuery)}>
              {isSearching ? <ActivityIndicator size="small" color="#FFF" /> : <Ionicons name="search" size={20} color="#FFF" />}
            </TouchableOpacity>
          </View>
          
          {searchResults.length > 0 && (
            <View style={styles.resultsList}>
              {searchResults.map(member => (
                <View key={member.id} style={styles.memberResult}>
                  <View>
                    <Text style={styles.memberName}>{member.first_name} {member.last_name}</Text>
                    <Text style={styles.memberPhone}>{member.phone || 'No phone'}</Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: member.status === 'Active' ? '#D1FAE5' : '#F3F4F6' }]}>
                    <Text style={[styles.statusText, { color: member.status === 'Active' ? '#059669' : '#6B7280' }]}>
                      {member.status}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}
          {searchResults.length === 0 && searchQuery.length > 0 && !isSearching && (
            <Text style={styles.noResults}>No members found matching that criteria.</Text>
          )}
        </View>

        {/* Reason for Help */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Reason for Assistance</Text>
          <Text style={styles.bodyText}>{app.reason_for_help}</Text>
          
          <View style={styles.metaDataRow}>
            <Ionicons name="calendar-outline" size={14} color="#9CA3AF" />
            <Text style={styles.metaDataText}>Submitted: {new Date(app.created_at).toLocaleDateString()}</Text>
          </View>
        </View>

        {/* Interview Notes */}
        <View style={styles.card}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <Text style={styles.sectionTitle}>Interview & Evaluation Notes</Text>
            {updating && <ActivityIndicator size="small" color={DEEP_BLUE} />}
          </View>
          <TextInput
            style={styles.textArea}
            multiline
            numberOfLines={4}
            placeholder="Record internal evaluation notes here..."
            textAlignVertical="top"
            value={notes}
            onChangeText={setNotes}
            onBlur={() => handleUpdateStatus(app.status)} // Auto-save notes on blur
          />
          <Text style={styles.helperText}>Notes auto-save when you tap outside the box or change status.</Text>
        </View>

        {/* Action Area */}
        {app.status === 'Accepted' ? (
          <View style={styles.acceptedBox}>
            <View style={styles.acceptedHeader}>
              <Ionicons name="checkmark-circle" size={24} color="#059669" />
              <Text style={styles.acceptedTitle}>Application Approved</Text>
            </View>
            <Text style={styles.acceptedText}>The applicant can now submit a financial request using this Passcode:</Text>
            <View style={styles.passcodeContainer}>
              <Text style={styles.passcodeText} selectable>{app.short_code || 'N/A'}</Text>
            </View>
            
            <View style={styles.shareButtonsRow}>
              <TouchableOpacity 
                style={[styles.shareBtn, { backgroundColor: '#EFF6FF' }]} 
                onPress={handleShareFundRequest}
              >
                <Ionicons name="share-outline" size={20} color="#3B82F6" style={{ marginRight: 8 }} />
                <Text style={[styles.shareBtnText, { color: '#3B82F6' }]}>Share Link</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.shareBtn, { backgroundColor: '#ECFDF5' }]} 
                onPress={handleEmailFundRequest}
              >
                <Ionicons name="mail-outline" size={20} color="#10B981" style={{ marginRight: 8 }} />
                <Text style={[styles.shareBtnText, { color: '#10B981' }]}>Email Link</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={styles.actionButtonsContainer}>
            {app.status === 'Interview Scheduled' && (
              <TouchableOpacity 
                style={[styles.primaryBtn, { backgroundColor: '#10B981', marginBottom: 12 }]} 
                onPress={() => handleUpdateStatus('Accepted')}
                disabled={updating}
              >
                <Ionicons name="checkmark-circle-outline" size={20} color="#FFF" style={{ marginRight: 8 }} />
                <Text style={styles.primaryBtnText}>Approve (Passed Interview)</Text>
              </TouchableOpacity>
            )}

            {(app.status === 'Pending Review' || app.status === 'Pending') && (
              <TouchableOpacity 
                style={[styles.primaryBtn, { backgroundColor: '#3B82F6', marginBottom: 12 }]} 
                onPress={() => setShowInterviewModal(true)}
                disabled={updating}
              >
                <Ionicons name="calendar-outline" size={20} color="#FFF" style={{ marginRight: 8 }} />
                <Text style={styles.primaryBtnText}>Schedule Interview</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity 
              style={[styles.secondaryBtn]} 
              onPress={() => handleUpdateStatus('Denied')}
              disabled={updating}
            >
              <Text style={styles.secondaryBtnText}>Deny Application</Text>
            </TouchableOpacity>
          </View>
        )}

      </ScrollView>

      {/* Schedule Interview Modal */}
      <Modal visible={showInterviewModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Schedule Interview</Text>
              <TouchableOpacity onPress={() => setShowInterviewModal(false)}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalText}>
              Enter the date and time for the interview. This will automatically be added to your notes and you'll be prompted to share it with the applicant.
            </Text>
            <TextInput
              style={styles.modalInput}
              placeholder="e.g. Wed, Oct 12 at 10 AM via Zoom"
              value={interviewDateTime}
              onChangeText={setInterviewDateTime}
            />
            <TouchableOpacity style={styles.modalSubmitBtn} onPress={handleConfirmSchedule}>
              <Text style={styles.modalSubmitText}>Confirm & Notify</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? 40 : 20,
    paddingBottom: 20,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backBtn: {
    padding: 8,
    marginLeft: -8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
  },
  pdfBtn: {
    padding: 8,
    marginRight: -8,
    backgroundColor: '#F3F4F6',
    borderRadius: 20,
  },
  content: {
    padding: 16,
    paddingBottom: 60,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    padding: 16,
    borderRadius: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2,
  },
  avatarContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  avatarText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#4F46E5',
  },
  profileInfo: {
    flex: 1,
  },
  applicantName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  contactText: {
    fontSize: 13,
    color: '#6B7280',
    marginLeft: 6,
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  card: {
    backgroundColor: '#FFF',
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 12,
  },
  bodyText: {
    fontSize: 15,
    color: '#4B5563',
    lineHeight: 24,
  },
  metaDataRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  metaDataText: {
    fontSize: 13,
    color: '#9CA3AF',
    marginLeft: 6,
  },
  textArea: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 16,
    fontSize: 15,
    color: '#1F2937',
    minHeight: 120,
  },
  helperText: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 8,
    fontStyle: 'italic',
  },
  searchCard: {
    backgroundColor: '#FFF',
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2,
    borderLeftWidth: 4,
    borderLeftColor: '#3B82F6',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  searchInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    backgroundColor: '#F9FAFB',
  },
  searchBtn: {
    backgroundColor: '#3B82F6',
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    width: 48,
    height: 48,
  },
  resultsList: {
    marginTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingTop: 8,
  },
  memberResult: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  memberName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1F2937',
  },
  memberPhone: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 2,
  },
  noResults: {
    fontSize: 14,
    color: '#6B7280',
    fontStyle: 'italic',
    marginTop: 16,
    textAlign: 'center',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
  },
  actionButtonsContainer: {
    marginTop: 8,
  },
  primaryBtn: {
    flexDirection: 'row',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryBtn: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEE2E2',
  },
  secondaryBtnText: {
    color: '#DC2626',
    fontSize: 16,
    fontWeight: '700',
  },
  acceptedBox: {
    backgroundColor: '#FFF',
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#10B981',
    marginTop: 8,
  },
  acceptedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  acceptedTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#10B981',
    marginLeft: 8,
  },
  acceptedText: {
    fontSize: 14,
    color: '#4B5563',
    lineHeight: 20,
    marginBottom: 16,
  },
  passcodeContainer: {
    backgroundColor: '#F3F4F6',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 20,
  },
  passcodeText: {
    fontSize: 28,
    fontWeight: '800',
    color: '#111827',
    letterSpacing: 2,
  },
  shareButtonsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  shareBtn: {
    flex: 1,
    flexDirection: 'row',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareBtnText: {
    fontSize: 15,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 24,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  modalText: {
    fontSize: 15,
    color: '#4B5563',
    marginBottom: 16,
    lineHeight: 22,
  },
  modalInput: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    marginBottom: 16,
    minHeight: 100,
  },
  modalSubmitBtn: {
    backgroundColor: '#EF4444',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalSubmitText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  }
});
