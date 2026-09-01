import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, ActivityIndicator, Alert, TextInput, Platform, Share } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { supabase } from '../../../../../lib/supabase';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

const DEEP_BLUE = '#003366';

type WelfareCase = {
  id: string;
  title: string;
  description: string | null;
  requested_amount: number | null;
  status: string;
  finance_status: string;
  created_at: string;
  application: {
    full_name: string;
    phone: string;
    address: string | null;
  } | null;
  member: {
    first_name: string;
    last_name: string;
    phone: string;
  } | null;
};

export default function CaseDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  
  const [caseObj, setCaseObj] = useState<WelfareCase | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  const fetchCase = async () => {
    try {
      const { data, error } = await supabase
        .from('welfare_cases')
        .select(`
          *,
          application:welfare_applications(full_name, phone, address),
          member:profiles(first_name, last_name, phone)
        `)
        .eq('id', id)
        .single();
        
      if (error) throw error;
      setCaseObj(data);
    } catch (err: any) {
      Alert.alert('Error', err.message);
      router.back();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) fetchCase();
  }, [id]);

  const handleUpdateStatus = async (newStatus: string) => {
    setUpdating(true);
    try {
      const { error } = await supabase
        .from('welfare_cases')
        .update({ status: newStatus })
        .eq('id', id);

      if (error) throw error;
      setCaseObj({ ...caseObj!, status: newStatus });
      Alert.alert('Success', `Financial request marked as ${newStatus}`);
    } catch (err: any) {
      Alert.alert('Update Failed', err.message);
    } finally {
      setUpdating(false);
    }
  };

  const getInitials = (name: string) => {
    if (!name) return '??';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
  };

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'Approved':
      case 'Paid':
        return '#059669'; // Green
      case 'Pending Review':
      case 'Pending':
        return '#F59E0B'; // Orange
      case 'Rejected':
        return '#DC2626'; // Red
      default:
        return '#6B7280'; // Gray
    }
  };

  const generatePDF = async () => {
    if (!caseObj) return;
    const applicantName = caseObj.application?.full_name || (caseObj.member ? `${caseObj.member.first_name} ${caseObj.member.last_name}` : 'Unknown');
    const applicantPhone = caseObj.application?.phone || caseObj.member?.phone || 'N/A';
    
    try {
      const html = `
        <html>
          <body style="font-family: Arial, sans-serif; padding: 40px; color: #333;">
            <div style="text-align: center; margin-bottom: 30px;">
              <h1 style="color: #003366; margin: 0;">Church of Pentecost - OWC</h1>
              <h2 style="color: #666; margin: 5px 0;">Financial Request Report</h2>
              <p style="color: #999; font-size: 12px;">Generated on ${new Date().toLocaleString()}</p>
            </div>
            
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
              <tr><td style="padding: 10px; border-bottom: 1px solid #eee; width: 40%;"><strong>Applicant Name:</strong></td><td style="padding: 10px; border-bottom: 1px solid #eee;">${applicantName}</td></tr>
              <tr><td style="padding: 10px; border-bottom: 1px solid #eee;"><strong>Phone:</strong></td><td style="padding: 10px; border-bottom: 1px solid #eee;">${applicantPhone}</td></tr>
              <tr><td style="padding: 10px; border-bottom: 1px solid #eee;"><strong>Request Title:</strong></td><td style="padding: 10px; border-bottom: 1px solid #eee;">${caseObj.title}</td></tr>
              <tr><td style="padding: 10px; border-bottom: 1px solid #eee;"><strong>Requested Amount:</strong></td><td style="padding: 10px; border-bottom: 1px solid #eee;"><strong>GHS ${caseObj.requested_amount || 0}</strong></td></tr>
              <tr><td style="padding: 10px; border-bottom: 1px solid #eee;"><strong>Welfare Status:</strong></td><td style="padding: 10px; border-bottom: 1px solid #eee;"><strong>${caseObj.status}</strong></td></tr>
              <tr><td style="padding: 10px; border-bottom: 1px solid #eee;"><strong>Finance Status:</strong></td><td style="padding: 10px; border-bottom: 1px solid #eee;"><strong>${caseObj.finance_status || 'Pending'}</strong></td></tr>
              <tr><td style="padding: 10px; border-bottom: 1px solid #eee;"><strong>Submitted On:</strong></td><td style="padding: 10px; border-bottom: 1px solid #eee;">${new Date(caseObj.created_at).toLocaleDateString()}</td></tr>
            </table>

            <h3 style="color: #003366; border-bottom: 2px solid #FFD700; padding-bottom: 5px;">Description</h3>
            <p style="background: #f9f9f9; padding: 15px; border-radius: 5px; line-height: 1.5;">${caseObj.description ? caseObj.description.replace(/\n/g, '<br/>') : 'No description provided.'}</p>
          </body>
        </html>
      `;
      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri);
    } catch (err: any) {
      Alert.alert('PDF Error', 'Failed to generate PDF: ' + err.message);
    }
  };

  if (loading || !caseObj) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={DEEP_BLUE} />
      </SafeAreaView>
    );
  }

  const displayName = caseObj.application?.full_name || (caseObj.member ? `${caseObj.member.first_name} ${caseObj.member.last_name}` : 'Unknown');
  const displayPhone = caseObj.application?.phone || caseObj.member?.phone || 'No phone recorded';
  const displayAddress = caseObj.application?.address || 'No address on file';

  return (
    <SafeAreaView style={styles.container}>
      {/* Sleek Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Financial Request</Text>
        <TouchableOpacity style={styles.pdfBtn} onPress={generatePDF}>
          <Ionicons name="print-outline" size={20} color="#4B5563" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        
        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatarContainer}>
            <Text style={styles.avatarText}>{getInitials(displayName)}</Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.applicantName}>{displayName}</Text>
            <View style={styles.contactRow}>
              <Ionicons name="call-outline" size={14} color="#6B7280" />
              <Text style={styles.contactText}>{displayPhone}</Text>
            </View>
            <View style={styles.contactRow}>
              <Ionicons name="location-outline" size={14} color="#6B7280" />
              <Text style={styles.contactText}>{displayAddress}</Text>
            </View>
          </View>
          <View style={[styles.statusPill, { backgroundColor: getStatusColor(caseObj.status) + '15' }]}>
            <Text style={[styles.statusPillText, { color: getStatusColor(caseObj.status) }]}>{caseObj.status}</Text>
          </View>
        </View>

        {/* Request Details */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Request Details</Text>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Title:</Text>
            <Text style={styles.detailValue}>{caseObj.title}</Text>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Amount Requested:</Text>
            <Text style={[styles.detailValue, { color: '#059669', fontSize: 18, fontWeight: '800' }]}>
              ₵{caseObj.requested_amount?.toFixed(2) || '0.00'}
            </Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Submitted Date:</Text>
            <Text style={styles.detailValue}>{new Date(caseObj.created_at).toLocaleDateString()}</Text>
          </View>

          <View style={[styles.detailRow, { borderBottomWidth: 0, paddingBottom: 0 }]}>
            <Text style={styles.detailLabel}>Finance Status:</Text>
            <View style={[styles.statusPill, { backgroundColor: getStatusColor(caseObj.finance_status || 'Pending') + '15' }]}>
              <Text style={[styles.statusPillText, { color: getStatusColor(caseObj.finance_status || 'Pending') }]}>
                {caseObj.finance_status || 'Pending'}
              </Text>
            </View>
          </View>
        </View>

        {/* Description */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Additional Description</Text>
          <Text style={styles.bodyText}>{caseObj.description || 'No description provided.'}</Text>
        </View>

        {/* Action Area */}
        {caseObj.status === 'Approved' ? (
          <View style={styles.acceptedBox}>
            <View style={styles.acceptedHeader}>
              <Ionicons name="cash-outline" size={24} color="#059669" />
              <Text style={styles.acceptedTitle}>Forwarded to Finance</Text>
            </View>
            <Text style={styles.acceptedText}>This request has been approved by the Welfare Committee and is awaiting processing by the Finance Department.</Text>
            
            <View style={[styles.statusPill, { backgroundColor: '#F3F4F6', alignSelf: 'center', marginTop: 8 }]}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: '#4B5563', paddingHorizontal: 12, paddingVertical: 4 }}>
                Current Finance Status: {caseObj.finance_status || 'Pending'}
              </Text>
            </View>
          </View>
        ) : (
          <View style={styles.actionButtonsContainer}>
            <Text style={styles.helperText}>Welfare Committee Decision:</Text>
            <TouchableOpacity 
              style={[styles.primaryBtn, { backgroundColor: '#10B981', marginBottom: 12, marginTop: 8 }]} 
              onPress={() => handleUpdateStatus('Approved')}
              disabled={updating}
            >
              <Ionicons name="checkmark-circle-outline" size={20} color="#FFF" style={{ marginRight: 8 }} />
              <Text style={styles.primaryBtnText}>Approve (Send to Finance)</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.secondaryBtn]} 
              onPress={() => handleUpdateStatus('Rejected')}
              disabled={updating}
            >
              <Text style={styles.secondaryBtnText}>Reject Request</Text>
            </TouchableOpacity>
          </View>
        )}

      </ScrollView>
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
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  avatarText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#D97706',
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
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  detailLabel: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 15,
    color: '#1F2937',
    fontWeight: '700',
  },
  helperText: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
    marginTop: 8,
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
    justifyContent: 'center',
    marginBottom: 12,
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
    textAlign: 'center',
    marginBottom: 8,
  },
});
