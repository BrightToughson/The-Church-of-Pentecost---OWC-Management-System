import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, ScrollView, Alert, Platform, ActivityIndicator, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../lib/supabase';
import { useLocalSearchParams, Stack } from 'expo-router';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

const DEEP_BLUE = '#003366';
const GOLD = '#FFD700';

export default function WelfareFundRequest() {
  const params = useLocalSearchParams<{ passcode?: string }>();
  
  const [formData, setFormData] = useState({
    passcode: params.passcode || '',
    title: '',
    requested_amount: '',
    description: '',
  });
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [generatingPdf, setGeneratingPdf] = useState(false);

  const handleSubmit = async () => {
    if (!formData.passcode || !formData.title || !formData.requested_amount) {
      Alert.alert('Error', 'Please fill in all required fields.');
      return;
    }

    setLoading(true);
    try {
      // 1. Verify the application exists and is accepted using short code
      const { data: applications, error: appError } = await supabase
        .from('welfare_applications')
        .select('id, status')
        .eq('short_code', formData.passcode.trim())
        .order('created_at', { ascending: false })
        .limit(1);

      if (appError || !applications || applications.length === 0) {
        throw new Error('Invalid Passcode. Please ensure you copied the exact code provided to you (e.g., 12345-OWC).');
      }

      const application = applications[0];

      if (application.status !== 'Accepted') {
        throw new Error(`Your application is currently marked as '${application.status}'. You can only request funds if your application has been Accepted.`);
      }

      // 2. Create the fund request case
      const { error: caseError } = await supabase
        .from('welfare_cases')
        .insert([{
          application_id: application.id,
          title: formData.title,
          requested_amount: parseFloat(formData.requested_amount),
          description: formData.description,
          status: 'Pending Review' // goes back to welfare for final check before finance
        }]);

      if (caseError) throw caseError;
      
      setSubmitted(true);
    } catch (error: any) {
      Alert.alert('Request Failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPDF = async () => {
    setGeneratingPdf(true);
    try {
      const html = `
        <html>
          <body style="font-family: Arial, sans-serif; padding: 40px; color: #333;">
            <div style="text-align: center; margin-bottom: 30px; border-bottom: 2px solid #003366; padding-bottom: 20px;">
              <h1 style="color: #003366; margin: 0; letter-spacing: 1px;">THE CHURCH OF PENTECOST</h1>
              <h2 style="color: #003366; margin: 5px 0; font-size: 16px;">OYARIFA WORSHIP CENTRE (OWC)</h2>
              <h3 style="color: #333; margin-top: 20px;">WELFARE FUND DISBURSEMENT REQUEST (SUBMITTED)</h3>
              <p style="color: #666; font-size: 12px;">Date Submitted: ${new Date().toLocaleString()}</p>
            </div>
            
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 30px;">
              <tr><td style="padding: 12px; border-bottom: 1px solid #eee; width: 30%;"><strong>Passcode Used:</strong></td><td style="padding: 12px; border-bottom: 1px solid #eee;">${formData.passcode}</td></tr>
              <tr><td style="padding: 12px; border-bottom: 1px solid #eee;"><strong>Request Title:</strong></td><td style="padding: 12px; border-bottom: 1px solid #eee;">${formData.title}</td></tr>
              <tr><td style="padding: 12px; border-bottom: 1px solid #eee;"><strong>Amount Requested:</strong></td><td style="padding: 12px; border-bottom: 1px solid #eee;">GHS ${formData.requested_amount}</td></tr>
            </table>

            <h3 style="color: #003366; font-size: 16px; margin-bottom: 10px;">Additional Description</h3>
            <div style="background: #f9f9f9; padding: 20px; border: 1px solid #eee; border-radius: 4px; line-height: 1.6; min-height: 100px;">
              ${formData.description ? formData.description.replace(/\n/g, '<br/>') : 'No additional description provided.'}
            </div>
            
            <div style="margin-top: 40px; padding-top: 20px; border-top: 1px dashed #ccc; text-align: center;">
              <p style="font-size: 12px; color: #666;">This is an automatically generated copy of your submitted request.</p>
              <p style="font-size: 12px; color: #666;">Please keep this document for your records.</p>
            </div>
          </body>
        </html>
      `;
      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri);
    } catch (err: any) {
      Alert.alert('PDF Error', 'Failed to generate PDF: ' + err.message);
    } finally {
      setGeneratingPdf(false);
    }
  };

  if (submitted && Platform.OS === 'web') {
    // Show as a review form
  }

  const isReview = submitted;

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.documentCard}>
          
          {isReview && (
            <View style={{ backgroundColor: '#D1FAE5', padding: 16, borderRadius: 8, marginBottom: 20, flexDirection: 'row', alignItems: 'center' }}>
              <Ionicons name="checkmark-circle" size={24} color="#059669" />
              <View style={{ marginLeft: 12 }}>
                <Text style={{ color: '#065F46', fontWeight: '700', fontSize: 16 }}>Fund Request Submitted</Text>
                <Text style={{ color: '#065F46', fontSize: 14 }}>This is your submitted request. You may print this for your records.</Text>
              </View>
            </View>
          )}

          {/* Official Document Header */}
          <View style={styles.docHeader}>
            <Image 
              source={require('../../assets/images/logo-images/owc-logo-img.jpg')} 
              style={{ width: 80, height: 80, borderRadius: 40, marginBottom: 15 }} 
              resizeMode="contain"
            />
            <Text style={styles.churchName}>THE CHURCH OF PENTECOST</Text>
            <Text style={styles.branchName}>OYARIFA WORSHIP CENTRE (OWC)</Text>
            <View style={styles.divider} />
            <Text style={styles.docTitle}>WELFARE FUND DISBURSEMENT REQUEST</Text>
            <Text style={styles.docSubtitle}>FORM ID: WLF-REQ-02 • CONFIDENTIAL</Text>
          </View>

          <View style={styles.instructionBox}>
            <Text style={styles.instructionText}>
              <Text style={{ fontWeight: 'bold', color: '#111827' }}>INSTRUCTIONS: </Text>
              This form is exclusively for applicants who have already completed their welfare interview and received an "Accepted" status. You must enter your unique 5-digit Application Passcode to link this request to your profile.
            </Text>
          </View>

          {/* Section 1 */}
          <View style={styles.section}>
            <Text style={styles.sectionHeader}>SECTION 1: IDENTITY VERIFICATION</Text>
            
            <View style={styles.fieldRow}>
              <Text style={styles.label}>Application Passcode <Text style={styles.required}>*</Text></Text>
              <Text style={styles.subLabel}>Enter the passcode provided to you by the Welfare representative (e.g., 12345-OWC).</Text>
              <TextInput
                style={[styles.inputUnderline, isReview && styles.inputDisabled]}
                placeholder="e.g., 12345-OWC"
                value={formData.passcode}
                onChangeText={(t) => setFormData({ ...formData, passcode: t })}
                editable={!isReview}
              />
            </View>
          </View>

          <View style={styles.formSection}>
            <Text style={styles.sectionTitle}>2. Financial Request Details</Text>
            
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Request Title <Text style={styles.required}>*</Text></Text>
              <TextInput 
                style={[styles.input, isReview && styles.inputDisabled]}
                placeholder="e.g. Hospital Bills Support"
                value={formData.title}
                onChangeText={(t) => setFormData({...formData, title: t})}
                editable={!isReview}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Requested Amount (GHS) <Text style={styles.required}>*</Text></Text>
              <TextInput 
                style={[styles.input, isReview && styles.inputDisabled]}
                placeholder="e.g. 1500"
                keyboardType="numeric"
                value={formData.requested_amount}
                onChangeText={(t) => setFormData({...formData, requested_amount: t})}
                editable={!isReview}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Detailed Description / Breakdown</Text>
              <Text style={styles.helperText}>Explain exactly what these funds will be used for.</Text>
              <TextInput 
                style={[styles.textArea, isReview && styles.inputDisabled]}
                placeholder="Provide a breakdown of the requested amount..."
                multiline
                numberOfLines={6}
                textAlignVertical="top"
                value={formData.description}
                onChangeText={(t) => setFormData({...formData, description: t})}
                editable={!isReview}
              />
            </View>
          </View>

          <View style={styles.formSection}>
            <Text style={styles.sectionTitle}>3. Declaration</Text>
            <View style={styles.declarationBox}>
              <Ionicons name="information-circle" size={24} color="#003366" style={{ marginTop: 2 }} />
              <Text style={styles.declarationText}>
                I hereby declare that this financial request is legitimate. I understand that the Welfare Department reserves the right to approve, adjust, or deny this request based on available funds and policies.
              </Text>
            </View>
          </View>

          {isReview ? (
            <TouchableOpacity 
              style={[styles.submitBtn, { backgroundColor: '#3B82F6' }]} 
              onPress={() => {
                if (Platform.OS === 'web') {
                  window.print();
                } else {
                  handleDownloadPDF();
                }
              }}
              disabled={generatingPdf}
            >
              {generatingPdf ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <>
                  <Ionicons name="print" size={20} color="#FFF" style={{ marginRight: 8 }} />
                  <Text style={styles.submitBtnText}>Print / Download PDF</Text>
                </>
              )}
            </TouchableOpacity>
          ) : (
            <TouchableOpacity 
              style={[styles.submitBtn, loading && styles.submitBtnDisabled]} 
              onPress={handleSubmit}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <>
                  <Text style={styles.submitBtnText}>Submit Financial Request</Text>
                  <Ionicons name="paper-plane" size={20} color="#FFF" style={{ marginLeft: 8 }} />
                </>
              )}
            </TouchableOpacity>
          )}

          {isReview && (
            <TouchableOpacity style={{ marginTop: 20, alignSelf: 'center' }} onPress={() => setSubmitted(false)}>
              <Text style={{ color: '#6B7280', fontSize: 14 }}>Submit another request</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#E5E7EB',
  },
  scrollContent: {
    paddingVertical: 40,
    paddingHorizontal: Platform.OS === 'web' ? '10%' : 16,
    alignItems: 'center',
  },
  documentCard: {
    backgroundColor: '#FFFFFF',
    width: '100%',
    maxWidth: 800,
    padding: Platform.OS === 'web' ? 60 : 20,
    borderRadius: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 15,
    elevation: 10,
    borderTopWidth: 12,
    borderTopColor: '#10B981',
  },
  docHeader: {
    alignItems: 'center',
    marginBottom: 30,
  },
  churchName: {
    fontSize: 24,
    fontWeight: '800',
    color: '#111827',
    letterSpacing: 1.5,
    fontFamily: Platform.OS === 'ios' ? 'Times New Roman' : 'serif',
  },
  branchName: {
    fontSize: 16,
    fontWeight: '600',
    color: DEEP_BLUE,
    letterSpacing: 1,
    marginTop: 4,
    fontFamily: Platform.OS === 'ios' ? 'Times New Roman' : 'serif',
  },
  divider: {
    height: 3,
    backgroundColor: GOLD,
    width: 150,
    marginVertical: 15,
  },
  docTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  docSubtitle: {
    fontSize: 12,
    color: '#6B7280',
    letterSpacing: 1,
    fontWeight: '600',
  },
  sectionHeader: {
    fontWeight: '700',
    color: DEEP_BLUE,
    letterSpacing: 1,
    marginBottom: 15,
  },
  fieldRow: {
    marginBottom: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  subLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 10,
    lineHeight: 18,
  },
  required: {
    color: '#DC2626',
  },
  inputUnderline: {
    fontSize: 16,
    color: '#111827',
    borderBottomWidth: 1,
    borderBottomColor: '#9CA3AF',
    paddingVertical: 8,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  textAreaBox: {
    fontSize: 15,
    color: '#111827',
    borderWidth: 1,
    borderColor: '#9CA3AF',
    padding: 12,
    minHeight: 100,
    backgroundColor: '#F9FAFB',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  declarationText: {
    fontSize: 13,
    lineHeight: 20,
    color: '#4B5563',
    fontStyle: 'italic',
    marginBottom: 20,
  },
  submitBtn: {
    backgroundColor: DEEP_BLUE,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 4, // More formal, less rounded
  },
  submitBtnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 1,
  },
  successText: {
    fontSize: 16,
    color: '#4B5563',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 16,
    maxWidth: 600,
  },
  instructionBox: {
    backgroundColor: '#F3F4F6',
    padding: 15,
    borderRadius: 8,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#3B82F6',
  },
  instructionText: {
    fontSize: 14,
    color: '#4B5563',
    lineHeight: 20,
  },
  section: {
    marginBottom: 30,
  },
  formSection: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: DEEP_BLUE,
    marginBottom: 15,
  },
  inputGroup: {
    marginBottom: 20,
  },
  input: {
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 6,
    padding: 12,
    fontSize: 16,
  },
  helperText: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 8,
  },
  textArea: {
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 6,
    padding: 12,
    fontSize: 16,
    minHeight: 120,
  },
  declarationBox: {
    flexDirection: 'row',
    backgroundColor: '#EFF6FF',
    padding: 15,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  submitBtnDisabled: {
    opacity: 0.7,
  },
  inputDisabled: {
    backgroundColor: '#F3F4F6',
    color: '#9CA3AF',
  }
});
