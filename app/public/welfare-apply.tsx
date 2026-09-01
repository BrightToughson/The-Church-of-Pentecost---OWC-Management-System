import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, ScrollView, Alert, Platform, ActivityIndicator, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../lib/supabase';
import { Stack } from 'expo-router';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

const DEEP_BLUE = '#003366';
const GOLD = '#FFD700';

export default function WelfareApply() {
  const [formData, setFormData] = useState({
    full_name: '',
    phone: '',
    email: '',
    address: '',
    reason_for_help: '',
  });
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [passcode, setPasscode] = useState('');
  const [generatingPdf, setGeneratingPdf] = useState(false);

  const handleSubmit = async () => {
    if (!formData.full_name || !formData.phone || !formData.reason_for_help) {
      Alert.alert('Error', 'Please fill in all required fields.');
      return;
    }

    setLoading(true);
    try {
      const generatedCode = Math.floor(10000 + Math.random() * 90000).toString() + '-OWC';
      setPasscode(generatedCode);
      
      const { error } = await supabase
        .from('welfare_applications')
        .insert([{
          full_name: formData.full_name,
          phone: formData.phone,
          email: formData.email,
          address: formData.address,
          reason_for_help: formData.reason_for_help,
          status: 'Pending Review',
          short_code: generatedCode
        }]);

      if (error) throw error;
      
      setSubmitted(true);
    } catch (error: any) {
      Alert.alert('Error', error.message);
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
              <h3 style="color: #333; margin-top: 20px;">WELFARE ASSISTANCE INTAKE FORM (SUBMITTED)</h3>
              <p style="color: #666; font-size: 12px;">Date Submitted: ${new Date().toLocaleString()}</p>
            </div>
            
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 30px;">
              <tr><td style="padding: 12px; border-bottom: 1px solid #eee; width: 30%;"><strong>Applicant Name:</strong></td><td style="padding: 12px; border-bottom: 1px solid #eee;">${formData.full_name}</td></tr>
              <tr><td style="padding: 12px; border-bottom: 1px solid #eee;"><strong>Phone Number:</strong></td><td style="padding: 12px; border-bottom: 1px solid #eee;">${formData.phone}</td></tr>
              <tr><td style="padding: 12px; border-bottom: 1px solid #eee;"><strong>Email Address:</strong></td><td style="padding: 12px; border-bottom: 1px solid #eee;">${formData.email || 'N/A'}</td></tr>
              <tr><td style="padding: 12px; border-bottom: 1px solid #eee;"><strong>Residential Address:</strong></td><td style="padding: 12px; border-bottom: 1px solid #eee;">${formData.address || 'N/A'}</td></tr>
            </table>

            <h3 style="color: #003366; font-size: 16px; margin-bottom: 10px;">Reason for Assistance</h3>
            <div style="background: #f9f9f9; padding: 20px; border: 1px solid #eee; border-radius: 4px; line-height: 1.6; min-height: 150px;">
              ${formData.reason_for_help.replace(/\n/g, '<br/>')}
            </div>
            
            <div style="margin-top: 40px; padding-top: 20px; border-top: 1px dashed #ccc; text-align: center;">
              <p style="font-size: 12px; color: #666;">This is an automatically generated copy of your submitted application.</p>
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
    // We'll let the user see the form as a review on web. The form itself will handle the read-only state.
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
                <Text style={{ color: '#065F46', fontWeight: '700', fontSize: 16 }}>Application Received</Text>
                <Text style={{ color: '#065F46', fontSize: 14 }}>This is your submitted application. You may print this for your records.</Text>
              </View>
            </View>
          )}

          <View style={styles.docHeader}>
            <Image 
              source={require('../../assets/images/logo-images/owc-logo-img.jpg')} 
              style={{ width: 80, height: 80, borderRadius: 40, marginBottom: 15 }} 
              resizeMode="contain"
            />
            <Text style={styles.churchName}>THE CHURCH OF PENTECOST</Text>
            <Text style={styles.branchName}>OYARIFA WORSHIP CENTRE (OWC)</Text>
            <View style={styles.divider} />
            <Text style={styles.docTitle}>WELFARE ASSISTANCE INTAKE FORM</Text>
            <Text style={styles.docSubtitle}>FORM ID: WLF-APP-01 • CONFIDENTIAL</Text>
          </View>

          <View style={styles.instructionBox}>
            <Text style={styles.instructionText}>
              <Text style={{ fontWeight: 'bold', color: '#111827' }}>INSTRUCTIONS: </Text>
              Please complete all required fields (*) accurately. This information will be used by the Welfare Committee to evaluate your request. All information provided is kept strictly confidential.
            </Text>
          </View>

          <View style={styles.formSection}>
            <Text style={styles.sectionTitle}>1. Personal Information</Text>
            
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Full Name <Text style={styles.required}>*</Text></Text>
              <TextInput 
                style={[styles.input, isReview && styles.inputDisabled]}
                placeholder="Enter your legal name"
                value={formData.full_name}
                onChangeText={(t) => setFormData({...formData, full_name: t})}
                editable={!isReview}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Phone Number <Text style={styles.required}>*</Text></Text>
              <TextInput 
                style={[styles.input, isReview && styles.inputDisabled]}
                placeholder="e.g. 0244123456"
                keyboardType="phone-pad"
                value={formData.phone}
                onChangeText={(t) => setFormData({...formData, phone: t})}
                editable={!isReview}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Email Address (Optional)</Text>
              <TextInput 
                style={[styles.input, isReview && styles.inputDisabled]}
                placeholder="For additional communication"
                keyboardType="email-address"
                autoCapitalize="none"
                value={formData.email}
                onChangeText={(t) => setFormData({...formData, email: t})}
                editable={!isReview}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Residential Address</Text>
              <TextInput 
                style={[styles.input, isReview && styles.inputDisabled]}
                placeholder="Where do you currently reside?"
                value={formData.address}
                onChangeText={(t) => setFormData({...formData, address: t})}
                editable={!isReview}
              />
            </View>
          </View>

          <View style={styles.formSection}>
            <Text style={styles.sectionTitle}>2. Assistance Details</Text>
            
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Reason for Requesting Help <Text style={styles.required}>*</Text></Text>
              <Text style={styles.helperText}>Please be as detailed as possible to help us understand your situation.</Text>
              <TextInput 
                style={[styles.textArea, isReview && styles.inputDisabled]}
                placeholder="Describe your current situation and why you need welfare assistance..."
                multiline
                numberOfLines={6}
                textAlignVertical="top"
                value={formData.reason_for_help}
                onChangeText={(t) => setFormData({...formData, reason_for_help: t})}
                editable={!isReview}
              />
            </View>
          </View>

          <View style={styles.formSection}>
            <Text style={styles.sectionTitle}>3. Declaration</Text>
            <View style={styles.declarationBox}>
              <Ionicons name="information-circle" size={24} color="#003366" style={{ marginTop: 2 }} />
              <Text style={styles.declarationText}>
                By submitting this form, I declare that all information provided is true and accurate to the best of my knowledge. I understand that the Welfare Committee will review my application confidentially.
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
                  <Text style={styles.submitBtnText}>Submit Application</Text>
                  <Ionicons name="arrow-forward" size={20} color="#FFF" style={{ marginLeft: 8 }} />
                </>
              )}
            </TouchableOpacity>
          )}
          
          {isReview && (
            <TouchableOpacity style={{ marginTop: 20, alignSelf: 'center' }} onPress={() => setSubmitted(false)}>
              <Text style={{ color: '#6B7280', fontSize: 14 }}>Submit another application</Text>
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
    minHeight: 1000,
    padding: Platform.OS === 'web' ? 60 : 20,
    borderRadius: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 15,
    elevation: 10,
    borderTopWidth: 12,
    borderTopColor: DEEP_BLUE,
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
  instructionBox: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 16,
    marginBottom: 30,
  },
  instructionText: {
    fontSize: 13,
    lineHeight: 20,
    color: '#4B5563',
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
    minHeight: 120,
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
    borderRadius: 4,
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
