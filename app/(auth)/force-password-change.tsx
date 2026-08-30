import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  StyleSheet, 
  ActivityIndicator, 
  Alert, 
  KeyboardAvoidingView, 
  Platform, 
  ImageBackground,
  Image,
  SafeAreaView
} from 'react-native';
import { supabase } from '../../lib/supabase';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../../constants/Colors';

const GOLD = '#FFD700';
const DEEP_BLUE = '#003366';

export default function ForcePasswordChangeScreen() {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const router = useRouter();

  const hasMinLength = newPassword.length >= 8;
  const hasUppercase = /[A-Z]/.test(newPassword);
  const hasNumber = /[0-9]/.test(newPassword);
  const hasSymbol = /[!@#$%^&*(),.?":{}|<>]/.test(newPassword);
  const passwordsMatch = newPassword.length > 0 && newPassword === confirmPassword;
  const isPasswordValid = hasMinLength && hasUppercase && hasNumber && hasSymbol && passwordsMatch;

  const handlePasswordChange = async () => {
    setErrorMessage('');
    
    if (!newPassword || !confirmPassword) {
      setErrorMessage('Please fill in both fields.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    if (!isPasswordValid) {
      setErrorMessage('Please ensure your password meets all requirements.');
      return;
    }

    setLoading(true);

    try {
      // 1. Update the password in Supabase Auth
      const { data, error: authError } = await supabase.auth.updateUser({
        password: newPassword
      });

      if (authError) throw new Error(authError.message);

      // 2. Update the profile to indicate password change is no longer required
      if (data.user) {
        const { error: profileError } = await supabase
          .from('profiles')
          .update({ requires_password_change: false })
          .eq('id', data.user.id);

        if (profileError) throw new Error(profileError.message);
        
        // 3. Fetch role to decide where to route
        const { data: profileData } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', data.user.id)
          .single();

        Alert.alert('Success', 'Password changed successfully!', [
          {
            text: 'OK',
            onPress: () => {
              router.replace('/(tabs)');
            }
          }
        ]);
        
        // Fallback navigation in case Alert fails on Web
        if (Platform.OS === 'web') {
           router.replace('/(tabs)');
        }
      }
    } catch (error: any) {
      setErrorMessage(error.message || 'Could not change password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ImageBackground 
      source={require('../../assets/images/background-images/img 1.jpg')} 
      style={styles.backgroundImage}
      resizeMode="cover"
    >
      <LinearGradient
        colors={['rgba(0,51,102,0.6)', 'rgba(0,51,102,0.95)']}
        style={styles.gradientOverlay}
      >
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.topHeader}>
            <TouchableOpacity 
              style={styles.topBackButton}
              onPress={() => router.replace('/(auth)/sign-in')}
              activeOpacity={0.7}
            >
              <Ionicons name="arrow-back" size={24} color="#FFF" />
            </TouchableOpacity>
          </View>
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardView}
        >
          <View style={styles.contentContainer}>
            
            <View style={styles.logoContainer}>
              <View style={styles.logoRing}>
                <Image 
                  source={require('../../assets/images/logo-images/owc-logo-img.jpg')} 
                  style={styles.logo} 
                />
              </View>
              <Text style={styles.title}>Update Password</Text>
              <Text style={styles.subtitle}>For security reasons, please change your default password to continue.</Text>
            </View>

            <View style={styles.card}>
              <View style={styles.inputContainer}>
                <View style={styles.inputWrapper}>
                  <Ionicons name="lock-closed-outline" size={20} color="rgba(255,255,255,0.6)" style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="New Password"
                    placeholderTextColor="rgba(255,255,255,0.4)"
                    value={newPassword}
                    onChangeText={setNewPassword}
                    secureTextEntry
                    autoCapitalize="none"
                    editable={!loading}
                  />
                </View>

                <View style={styles.inputWrapper}>
                  <Ionicons name="shield-checkmark-outline" size={20} color="rgba(255,255,255,0.6)" style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="Confirm New Password"
                    placeholderTextColor="rgba(255,255,255,0.4)"
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    secureTextEntry
                    autoCapitalize="none"
                    editable={!loading}
                  />
                </View>

                <View style={styles.criteriaContainer}>
                  <Text style={styles.criteriaTitle}>Password Requirements:</Text>
                  <View style={styles.criteriaRow}>
                    <Ionicons name={hasMinLength ? "checkmark-circle" : "ellipse-outline"} size={16} color={hasMinLength ? "#10B981" : "rgba(255,255,255,0.4)"} />
                    <Text style={[styles.criteriaText, hasMinLength && styles.criteriaTextMet]}>At least 8 characters</Text>
                  </View>
                  <View style={styles.criteriaRow}>
                    <Ionicons name={hasUppercase ? "checkmark-circle" : "ellipse-outline"} size={16} color={hasUppercase ? "#10B981" : "rgba(255,255,255,0.4)"} />
                    <Text style={[styles.criteriaText, hasUppercase && styles.criteriaTextMet]}>One uppercase letter</Text>
                  </View>
                  <View style={styles.criteriaRow}>
                    <Ionicons name={hasNumber ? "checkmark-circle" : "ellipse-outline"} size={16} color={hasNumber ? "#10B981" : "rgba(255,255,255,0.4)"} />
                    <Text style={[styles.criteriaText, hasNumber && styles.criteriaTextMet]}>One number</Text>
                  </View>
                  <View style={styles.criteriaRow}>
                    <Ionicons name={hasSymbol ? "checkmark-circle" : "ellipse-outline"} size={16} color={hasSymbol ? "#10B981" : "rgba(255,255,255,0.4)"} />
                    <Text style={[styles.criteriaText, hasSymbol && styles.criteriaTextMet]}>One special character</Text>
                  </View>
                  <View style={styles.criteriaRow}>
                    <Ionicons name={passwordsMatch ? "checkmark-circle" : "ellipse-outline"} size={16} color={passwordsMatch ? "#10B981" : "rgba(255,255,255,0.4)"} />
                    <Text style={[styles.criteriaText, passwordsMatch && styles.criteriaTextMet]}>Passwords match</Text>
                  </View>
                </View>

                {errorMessage ? (
                  <View style={styles.errorContainer}>
                    <Ionicons name="alert-circle" size={16} color="#FF6B6B" />
                    <Text style={styles.errorText}>{errorMessage}</Text>
                  </View>
                ) : null}

                <TouchableOpacity 
                  style={[styles.button, loading && styles.buttonDisabled]} 
                  onPress={handlePasswordChange}
                  disabled={loading}
                  activeOpacity={0.9}
                >
                  <LinearGradient
                    colors={[GOLD, '#E5B824']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.buttonGradient}
                  >
                    {loading ? (
                      <ActivityIndicator color={DEEP_BLUE} />
                    ) : (
                      <Text style={styles.buttonText}>Update & Continue</Text>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </View>

          </View>
        </KeyboardAvoidingView>
        </SafeAreaView>
      </LinearGradient>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  backgroundImage: { flex: 1, width: '100%', height: '100%' },
  gradientOverlay: { flex: 1, width: '100%' },
  safeArea: { flex: 1 },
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
  keyboardView: { flex: 1, justifyContent: 'center' },
  contentContainer: {
    flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20, width: '100%'
  },
  logoContainer: { alignItems: 'center', marginBottom: 40 },
  logoRing: {
    width: 90, height: 90, borderRadius: 45, backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center', alignItems: 'center', marginBottom: 16,
    borderWidth: 2, borderColor: GOLD,
  },
  logo: { width: 74, height: 74, borderRadius: 37 },
  title: {
    color: '#FFF', fontSize: 26, fontWeight: '800', letterSpacing: 1,
    textAlign: 'center', marginBottom: 8,
  },
  subtitle: {
    color: 'rgba(255, 255, 255, 0.6)', fontSize: 15, fontWeight: '500', textAlign: 'center',
    paddingHorizontal: 20, lineHeight: 22,
  },
  card: {
    width: '100%', maxWidth: 420, backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 24, padding: 32, shadowColor: '#000',
    borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.15)',
    shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.3,
    shadowRadius: 20, elevation: 10,
  },
  inputContainer: { width: '100%' },
  inputWrapper: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.15)', borderRadius: 14,
    marginBottom: 16, paddingHorizontal: 16, height: 56,
  },
  inputIcon: { marginRight: 12 },
  input: { flex: 1, fontSize: 16, color: '#FFFFFF', fontWeight: '600', height: '100%', outlineStyle: 'none' as any },
  criteriaContainer: {
    marginBottom: 20,
    paddingHorizontal: 4,
  },
  criteriaTitle: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  criteriaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  criteriaText: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 13,
    marginLeft: 8,
  },
  criteriaTextMet: {
    color: '#10B981',
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 107, 107, 0.1)',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 107, 107, 0.3)',
  },
  errorText: {
    color: '#FF6B6B',
    fontSize: 14,
    marginLeft: 8,
    flex: 1,
  },
  button: {
    height: 56, borderRadius: 14, overflow: 'hidden',
    marginTop: 8, shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3,
    shadowRadius: 8, elevation: 5,
  },
  buttonGradient: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
  },
  buttonDisabled: { opacity: 0.7 },
  buttonText: { color: DEEP_BLUE, fontSize: 18, fontWeight: 'bold' },
});
