import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, Alert, ScrollView, KeyboardAvoidingView, Platform, SafeAreaView, ImageBackground } from 'react-native';
import { Ionicons, MaterialIcons, FontAwesome5 } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Colors from '../../constants/Colors';
import { supabase } from '../../lib/supabase';
import { useRouter } from 'expo-router';

const KeyboardWrapper = Platform.OS === 'ios' ? KeyboardAvoidingView : View;

const showAlert = (title: string, message: string) => {
  if (Platform.OS === 'web') {
    window.alert(`${title}\n${message}`);
  } else {
    Alert.alert(title, message);
  }
};

const toTitleCase = (text: string) => {
  return text.replace(
    /\w\S*/g,
    (txt) => txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase()
  );
};

const toSentenceCase = (text: string) => {
  return text.replace(/(^\s*[a-zA-Z]|\.\s*[a-zA-Z])/g, (txt) => txt.toUpperCase());
};

export default function ApplyAdminScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const DEPARTMENTS = ['Finance', 'Welfare', 'Protocol', 'Media', 'Secretariat', 'Other'];
  
  const [department, setDepartment] = useState('Finance');
  const [position, setPosition] = useState('');
  const [reason, setReason] = useState('');
  
  const [focusedInput, setFocusedInput] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showOtpStep, setShowOtpStep] = useState(false);
  const [otp, setOtp] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const [timerInterval, setTimerInterval] = useState<ReturnType<typeof setInterval> | null>(null);
  const router = useRouter();

  React.useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (resendTimer > 0) {
      interval = setInterval(() => {
        setResendTimer(prev => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [resendTimer]);

  const handleSendEmailOtp = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('send-otp', {
        body: { email, phone, name, method: 'email' }
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      
      setShowOtpStep(true);
      setResendTimer(30);
      showAlert('Verification Code Sent', `Please check your email (${email}) for the 6-digit code.\n\nNote: If you don't see it, please check your Spam or Junk folder.`);
    } catch (error: any) {
      console.warn("Failed to send OTP email:", error.message);
      showAlert(
        'Failed to Send Code', 
        error.message || 'Could not send verification code. Please make sure your email is correct and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const submitApplication = async () => {
    console.log("submitApplication clicked. Validation values:", {name, email, phone, reason, department});
    if (!name || !email || !phone || !reason || !department) {
      showAlert('Error', 'Please fill in all required fields.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      showAlert('Invalid Email', 'Please enter a valid email address (e.g. name@example.com).');
      return;
    }

    if (!showOtpStep) {
      // Step 1: Send OTP via Email
      await handleSendEmailOtp();
      return;
    }

    // Step 2: Verify OTP & Submit
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('verify-otp', {
        body: { identifier: email, code: otp }
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
    } catch (error: any) {
      setLoading(false);
      showAlert('Error', 'Invalid or expired verification code.');
      return;
    }
    try {
      const fullReason = `Department/Ministry: ${department}\nLeadership Position: ${position || 'None'}\n\nReason for Access:\n${reason}`;
      const fullPhone = `+233${phone}`;

      const { error } = await supabase.from('admin_applications').insert([
        { name, email, phone: fullPhone, reason: fullReason, status: 'pending' }
      ]);
      
      if (error) {
        throw new Error(error.message);
      }

      setLoading(false);
      setIsSuccess(true);
    } catch (error: any) {
      setLoading(false);
      showAlert('Submission Failed', error.message || 'Could not send the application. Please try again.');
    }
  };

  useEffect(() => {
    if (isSuccess) {
      const timer = setTimeout(() => {
        router.replace({ pathname: '/(auth)/welcome', params: { returned: 'true' } });
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [isSuccess, router]);

  if (isSuccess) {
    return (
      <ImageBackground 
        source={require('../../assets/images/background-images/img 1.jpg')}
        style={styles.container}
        blurRadius={Platform.OS === 'web' ? 0 : 10}
      >
        <LinearGradient
          colors={['rgba(0, 51, 102, 0.8)', 'rgba(0, 51, 102, 0.98)']}
          style={StyleSheet.absoluteFill}
        />
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
          <View style={styles.successIconRing}>
            <Ionicons name="checkmark-circle" size={100} color={Colors.light.secondary} />
          </View>
          <Text style={styles.successTitle}>Application Submitted!</Text>
          <Text style={styles.successSubtitle}>
            Your request for administrative access has been successfully sent to the church leadership.
          </Text>
          <TouchableOpacity 
            style={[styles.button, { width: 200, marginTop: 40 }]} 
            onPress={() => router.replace({ pathname: '/(auth)/welcome', params: { returned: 'true' } })}
            activeOpacity={0.9}
          >
            <LinearGradient
              colors={[Colors.light.secondary, '#E5B824']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.buttonGradient}
            >
              <Text style={styles.buttonText}>Done</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </ImageBackground>
    );
  }


  const getInputStyle = (inputName: string) => [
    styles.inputContainer,
    focusedInput === inputName && styles.inputContainerFocused
  ];

  return (
    <ImageBackground 
      source={require('../../assets/images/background-images/img 1.jpg')}
      style={styles.container}
      blurRadius={Platform.OS === 'web' ? 0 : 10}
    >
      <LinearGradient
        colors={['rgba(0, 51, 102, 0.7)', 'rgba(0, 51, 102, 0.95)']}
        style={StyleSheet.absoluteFill}
      />
      <SafeAreaView style={{ flex: 1, width: '100%', height: '100%' }}>
        <View style={styles.topHeader}>
          <TouchableOpacity 
            style={styles.topBackButton}
            onPress={() => router.replace('/(auth)/welcome')}
            activeOpacity={0.7}
          >
            <Ionicons name="arrow-back" size={24} color="#FFF" />
          </TouchableOpacity>
        </View>
        <KeyboardWrapper 
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1, width: '100%', height: '100%' }}
        >
          <ScrollView 
            style={{ flex: 1, width: '100%', height: '100%' }}
            contentContainerStyle={styles.scrollContent} 
            showsVerticalScrollIndicator={true}
          >
            <View style={styles.innerContainer}>
              <View style={styles.headerContainer}>
                <View style={styles.iconWrapper}>
                  <View style={styles.iconGlow} />
                  <MaterialIcons name="admin-panel-settings" size={38} color={Colors.light.secondary} />
                </View>
                <Text style={styles.title}>Apply for Access</Text>
                <Text style={styles.subtitle}>Request administrative access to the OWC Management System.</Text>
              </View>

            <View style={styles.glassCard}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Full Name <Text style={styles.required}>*</Text></Text>
                <View style={getInputStyle('name')}>
                  <Ionicons name="person-outline" size={20} color="rgba(255,255,255,0.6)" style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="E.g. John Doe"
                    placeholderTextColor="rgba(255,255,255,0.4)"
                    value={name}
                    onChangeText={(text) => setName(toTitleCase(text))}
                    autoCapitalize="words"
                    editable={!loading}
                    onFocus={() => setFocusedInput('name')}
                    onBlur={() => setFocusedInput(null)}
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Email Address <Text style={styles.required}>*</Text></Text>
                <View style={getInputStyle('email')}>
                  <Ionicons name="mail-outline" size={20} color="rgba(255,255,255,0.6)" style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="john.doe@example.com"
                    placeholderTextColor="rgba(255,255,255,0.4)"
                    value={email}
                    onChangeText={(text) => setEmail(text.toLowerCase())}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    editable={!loading}
                    onFocus={() => setFocusedInput('email')}
                    onBlur={() => setFocusedInput(null)}
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Phone Number <Text style={styles.required}>*</Text></Text>
                <View style={getInputStyle('phone')}>
                  <Ionicons name="call-outline" size={20} color="rgba(255,255,255,0.6)" style={styles.inputIcon} />
                  <Text style={{ fontSize: 18, fontWeight: '700', color: Colors.light.secondary, marginRight: 4 }}>+233</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="24 123 4567"
                    placeholderTextColor="rgba(255,255,255,0.4)"
                    value={phone}
                    onChangeText={(text) => {
                      let cleaned = text.replace(/[^0-9]/g, '');
                      if (cleaned.startsWith('233') && cleaned.length > 9) {
                        cleaned = cleaned.substring(3);
                      }
                      if (cleaned.startsWith('0')) {
                        cleaned = cleaned.substring(1);
                      }
                      setPhone(cleaned.slice(0, 9));
                    }}
                    keyboardType="numeric"
                    editable={!loading}
                    onFocus={() => setFocusedInput('phone')}
                    onBlur={() => setFocusedInput(null)}
                  />
                </View>
              </View>
              
              <View style={styles.divider} />
              <Text style={styles.sectionTitle}>Church Details</Text>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Department / Ministry <Text style={styles.required}>*</Text></Text>
                <View style={styles.departmentsGrid}>
                  {DEPARTMENTS.map((dept) => (
                    <TouchableOpacity
                      key={dept}
                      style={[styles.rolePill, department === dept && styles.rolePillActive]}
                      onPress={() => setDepartment(dept)}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.rolePillText, department === dept && styles.rolePillTextActive]}>{dept}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Leadership Position (if any)</Text>
                <View style={getInputStyle('position')}>
                  <Ionicons name="star-outline" size={20} color="rgba(255,255,255,0.6)" style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="E.g. Youth President, Member"
                    placeholderTextColor="rgba(255,255,255,0.4)"
                    value={position}
                    onChangeText={(text) => setPosition(toTitleCase(text))}
                    autoCapitalize="words"
                    editable={!loading}
                    onFocus={() => setFocusedInput('position')}
                    onBlur={() => setFocusedInput(null)}
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Reason for Access <Text style={styles.required}>*</Text></Text>
                <View style={[getInputStyle('reason'), styles.textAreaContainer]}>
                  <TextInput
                    style={[styles.input, styles.textArea]}
                    placeholder="Explain why you need administrative access..."
                    placeholderTextColor="rgba(255,255,255,0.4)"
                    value={reason}
                    onChangeText={(text) => setReason(toSentenceCase(text))}
                    autoCapitalize="sentences"
                    multiline
                    numberOfLines={4}
                    editable={!loading}
                    onFocus={() => setFocusedInput('reason')}
                    onBlur={() => setFocusedInput(null)}
                  />
                </View>
              </View>

              {showOtpStep && (
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Email Verification Code <Text style={styles.required}>*</Text></Text>
                  <View style={getInputStyle('otp')}>
                    <Ionicons name="shield-checkmark" size={20} color="rgba(255,255,255,0.6)" style={styles.inputIcon} />
                    <TextInput
                      style={styles.input}
                      placeholder="Enter 6-digit code sent to email"
                      placeholderTextColor="rgba(255,255,255,0.4)"
                      value={otp}
                      onChangeText={setOtp}
                      keyboardType="number-pad"
                      maxLength={6}
                      onFocus={() => setFocusedInput('otp')}
                      onBlur={() => setFocusedInput(null)}
                      editable={!loading}
                    />
                  </View>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
                    <Text style={{ fontSize: 13, color: 'rgba(255,255,255,0.6)', flex: 1, paddingRight: 10 }}>
                      Check your spam folder if you don't see the email.
                    </Text>
                    <TouchableOpacity 
                      onPress={handleSendEmailOtp}
                      disabled={resendTimer > 0 || loading}
                      activeOpacity={0.7}
                    >
                      <Text style={{ 
                        fontSize: 14, 
                        fontWeight: '600', 
                        color: resendTimer > 0 ? 'rgba(255,255,255,0.4)' : Colors.light.secondary 
                      }}>
                        {resendTimer > 0 ? `Resend Code (${resendTimer}s)` : 'Resend Code'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              <TouchableOpacity 
                style={[styles.button, loading && styles.buttonDisabled]} 
                onPress={submitApplication}
                disabled={loading}
                activeOpacity={0.9}
              >
                <LinearGradient
                  colors={[Colors.light.secondary, '#E5B824']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.buttonGradient}
                >
                  {loading ? (
                    <ActivityIndicator color={Colors.light.primary} />
                  ) : (
                    <>
                      <Text style={styles.buttonText}>
                        {showOtpStep ? 'Verify & Submit Application' : 'Continue to Verification'}
                      </Text>
                      <Ionicons name={showOtpStep ? "checkmark-done" : "arrow-forward"} size={20} color={Colors.light.primary} style={{ marginLeft: 8, marginTop: 2 }} />
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardWrapper>
      </SafeAreaView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.primary,
  },
  topHeader: {
    width: '100%',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? 40 : 20,
    zIndex: 10,
  },
  topBackButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  scrollContent: {
    padding: 24,
    paddingBottom: 60,
    flexGrow: 1,
    justifyContent: 'center',
  },
  innerContainer: {
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
  },
  headerContainer: {
    alignItems: 'center',
    marginBottom: 32,
    marginTop: 20,
  },
  iconWrapper: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.2)',
  },
  iconGlow: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    borderRadius: 40,
    backgroundColor: Colors.light.secondary,
    opacity: 0.1,
    transform: [{ scale: 1.3 }],
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 8,
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.6)',
    lineHeight: 24,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  glassCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 24,
    padding: 30,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    marginVertical: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.light.secondary,
    marginBottom: 20,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: 8,
    marginLeft: 4,
  },
  required: {
    color: Colors.light.secondary,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 14,
    paddingHorizontal: 16,
  },
  inputContainerFocused: {
    borderColor: Colors.light.secondary,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    paddingVertical: 16,
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}),
  } as any,
  textAreaContainer: {
    alignItems: 'flex-start',
    paddingHorizontal: 16,
  },
  textArea: {
    height: 120,
    textAlignVertical: 'top',
    paddingTop: 16,
  },
  button: {
    height: 56,
    borderRadius: 14,
    marginTop: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  buttonGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: Colors.light.primary,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  fallbackButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    marginLeft: 4,
  },
  fallbackButtonText: {
    marginLeft: 6,
    color: Colors.light.secondary,
    fontSize: 14,
    fontWeight: '500',
  },
  departmentsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  rolePill: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    minWidth: '30%',
    flex: 1,
  },
  rolePillActive: {
    borderColor: Colors.light.secondary,
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
  },
  rolePillText: {
    fontSize: 14,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.6)',
  },
  rolePillTextActive: {
    color: Colors.light.secondary,
    fontWeight: '700',
  },
  successIconRing: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    borderWidth: 2,
    borderColor: 'rgba(255, 215, 0, 0.3)',
  },
  successTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: '#FFF',
    marginBottom: 16,
    textAlign: 'center',
  },
  successSubtitle: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.8)',
    textAlign: 'center',
    lineHeight: 24,
    maxWidth: 300,
  }
});
