import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TextInput, TouchableOpacity, Alert, ActivityIndicator, Platform, KeyboardAvoidingView, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { supabase } from '../../../../lib/supabase';

const DEEP_BLUE = '#003366';

type ChurchMember = {
  id: string;
  first_name: string;
  last_name: string;
};

export default function RecordWelfareCase() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [memberId, setMemberId] = useState('');
  
  const [members, setMembers] = useState<ChurchMember[]>([]);
  const [showMemberSelect, setShowMemberSelect] = useState(false);

  useEffect(() => {
    const fetchMembers = async () => {
      const { data, error } = await supabase
        .from('church_members')
        .select('id, first_name, last_name')
        .order('first_name');
      
      if (!error && data) {
        setMembers(data);
      }
    };
    fetchMembers();
  }, []);

  const handleSave = async () => {
    if (!title || !description || !memberId) {
      Alert.alert('Validation Error', 'Please fill in all required fields (Title, Description, and Member).');
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase
        .from('welfare_cases')
        .insert({
          member_id: memberId,
          title,
          description,
          requested_amount: amount ? parseFloat(amount) : null,
          status: 'Pending',
        });

      if (error) throw error;

      Alert.alert('Success', 'Welfare case recorded successfully.');
      router.back();
    } catch (err: any) {
      Alert.alert('Error', err.message);
    } finally {
      setLoading(false);
    }
  };

  const selectedMember = members.find(m => m.id === memberId);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="close" size={24} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Record Case</Text>
        <TouchableOpacity onPress={handleSave} disabled={loading} style={styles.saveButton}>
          {loading ? (
            <ActivityIndicator color={DEEP_BLUE} size="small" />
          ) : (
            <Text style={styles.saveText}>Save</Text>
          )}
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView 
        style={{ flex: 1 }} 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.formContainer}>
          
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Case Title *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., Medical Assistance"
              value={title}
              onChangeText={setTitle}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Select Member *</Text>
            <TouchableOpacity 
              style={styles.selectButton}
              onPress={() => setShowMemberSelect(!showMemberSelect)}
            >
              <Text style={selectedMember ? styles.selectButtonText : styles.placeholderText}>
                {selectedMember ? `${selectedMember.first_name} ${selectedMember.last_name}` : 'Tap to select a member'}
              </Text>
              <Ionicons name={showMemberSelect ? "chevron-up" : "chevron-down"} size={20} color="#9CA3AF" />
            </TouchableOpacity>

            {showMemberSelect && (
              <View style={styles.dropdownContainer}>
                {members.map(member => (
                  <TouchableOpacity 
                    key={member.id} 
                    style={styles.dropdownItem}
                    onPress={() => {
                      setMemberId(member.id);
                      setShowMemberSelect(false);
                    }}
                  >
                    <Text style={styles.dropdownText}>{member.first_name} {member.last_name}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Requested Amount (₵)</Text>
            <TextInput
              style={styles.input}
              placeholder="0.00"
              keyboardType="decimal-pad"
              value={amount}
              onChangeText={setAmount}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Description & Notes *</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Describe the welfare need in detail..."
              multiline
              numberOfLines={6}
              textAlignVertical="top"
              value={description}
              onChangeText={setDescription}
            />
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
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
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backButton: {
    padding: 8,
    marginLeft: -8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
  },
  saveButton: {
    padding: 8,
    marginRight: -8,
  },
  saveText: {
    color: DEEP_BLUE,
    fontWeight: '700',
    fontSize: 16,
  },
  formContainer: {
    padding: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#1F2937',
  },
  textArea: {
    minHeight: 120,
  },
  selectButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  selectButtonText: {
    fontSize: 16,
    color: '#1F2937',
  },
  placeholderText: {
    fontSize: 16,
    color: '#9CA3AF',
  },
  dropdownContainer: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    marginTop: 4,
    maxHeight: 200,
  },
  dropdownItem: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  dropdownText: {
    fontSize: 16,
    color: '#374151',
  }
});
