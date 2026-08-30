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

const GOLD = '#FFD700';
const DEEP_BLUE = '#003366';

export default function ForgotPasswordScreen() {
  const [adminId, setAdminId] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleResetPassword = async () => {
    if (!adminId) {
      Alert.alert('Error', 'Please enter your Administrator ID.');
      return;
    }

    setLoading(true);

    try {
      // 1. Lookup the email associated with this adminId
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('email')
        .eq('custom_id', adminId)
        .single();

      if (profileError || !profileData?.email) {
        throw new Error('Invalid Administrator ID or no email associated.');
      }

      // 2. Send password reset email
      const { error } = await supabase.auth.resetPasswordForEmail(profileData.email, {
        redirectTo: 'owc-management://reset-password',
      });

      if (error) throw new Error(error.message);

      Alert.alert(
        'Email Sent', 
        `We have sent a password reset link to the email associated with ${adminId}. Please check your inbox.\n\nNote: If you don't see it, please check your Spam or Junk folder.`,
        [{ text: 'OK', onPress: () => router.replace('/(auth)/sign-in' as any) }]
      );

    } catch (error: any) {
      Alert.alert('Error', error.message || 'Could not initiate password reset.');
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
              onPress={() => router.replace('/(auth)/select-administration')}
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
              <Text style={styles.title}>Forgot Password</Text>
              <Text style={styles.subtitle}>Enter your Administrator ID to receive a password reset link.</Text>
            </View>

            <View style={styles.card}>
              <View style={styles.inputContainer}>
                <View style={styles.inputWrapper}>
                  <Ionicons name="person-outline" size={20} color="rgba(255,255,255,0.6)" style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="Administrator ID (e.g. OWC/000111)"
                    placeholderTextColor="rgba(255,255,255,0.4)"
                    value={adminId}
                    onChangeText={setAdminId}
                    autoCapitalize="characters"
                    editable={!loading}
                  />
                </View>

                <TouchableOpacity 
                  style={[styles.button, loading && styles.buttonDisabled]} 
                  onPress={handleResetPassword}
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
                      <Text style={styles.buttonText}>Send Reset Link</Text>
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
  input: { flex: 1, fontSize: 16, color: '#FFFFFF', fontWeight: '600', height: '100%' },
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
  buttonText: { color: DEEP_BLUE, fontSize: 18, fontWeight: 'bold' }
});
