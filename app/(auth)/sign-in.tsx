import React, { useState, useRef } from 'react';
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
  Dimensions,
  SafeAreaView
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../../lib/supabase';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

const { width, height } = Dimensions.get('window');

// Church Colors
const DEEP_BLUE = '#003366';
const GOLD = '#FFD700';

export default function SignInScreen() {
  const [adminId, setAdminId] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [capsLockEnabled, setCapsLockEnabled] = useState(false);
  const passwordRef = useRef<TextInput>(null);
  const router = useRouter();
  const { adminType } = useLocalSearchParams<{ adminType: string }>();

  const handleSignIn = async () => {
    setErrorMessage('');
    if (!adminId || !password) {
      setErrorMessage('Please enter your Administrator ID and password');
      return;
    }

    setLoading(true);
    
    try {
      const { data: profileData, error: profileError } = await supabase
        .rpc('get_auth_identifiers', { p_custom_id: adminId })
        .single();

      const profile = profileData as any;

      if (profileError || !profile) {
        setLoading(false);
        const errorMsg = profileError?.message?.toLowerCase() || '';
        if (errorMsg.includes('permission denied')) {
          setErrorMessage('Database Error: Permission denied. You need to run the SQL command in Supabase to fix RLS permissions.');
        } else if (errorMsg.includes('failed to fetch') || errorMsg.includes('network request failed')) {
          setErrorMessage('No Internet Connection: Please check your network and try again.');
        } else {
          setErrorMessage('Sign In Failed: Invalid Administrator ID.');
        }
        return;
      }

      const { data: authData, error } = await supabase.auth.signInWithPassword({
        ...(profile.email ? { email: profile.email } : { phone: profile.phone_number }),
        password,
      });

      setLoading(false);

      if (error) {
        setErrorMessage(error.message);
      } else {
        // Log the sign in event
        if (authData.user) {
          await supabase.from('audit_log').insert({
            actor_id: authData.user.id,
            action: 'login',
            resource_type: 'auth',
            details: { platform: Platform.OS }
          });
        }

        // Mark that they have logged in successfully, so they bypass welcome screen in future
        await AsyncStorage.setItem('@has_seen_welcome', 'true');
        
        if (profile.requires_password_change) {
          router.replace('/(auth)/force-password-change');
          return;
        }

        // Route to dashboard for everyone
        router.replace('/(tabs)');
      }
    } catch (err: any) {
      setLoading(false);
      console.error('Sign in error:', err);
      const errorMsg = (err.message || '').toLowerCase();
      if (errorMsg.includes('failed to fetch') || errorMsg.includes('network request failed')) {
        setErrorMessage('No Internet Connection: Please check your network and try again.');
      } else {
        setErrorMessage(err.message || 'Could not connect to the database.');
      }
    }
  };

  return (
    <ImageBackground 
      source={require('../../assets/images/background-images/img 1.jpg')} 
      style={styles.backgroundImage}
      resizeMode="cover"
    >
      <LinearGradient
        colors={['rgba(0,51,102,0.4)', 'rgba(0,51,102,0.95)']}
        style={styles.gradientOverlay}
      >
        <SafeAreaView style={styles.safeArea}>
          {/* Empty Header Area for Spacing */}
          <View style={styles.header}></View>

          <KeyboardAvoidingView 
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.keyboardView}
          >
          <View style={styles.contentContainer}>
            
            {/* Logo Header */}
            <View style={styles.logoContainer}>
              <View style={styles.logoRing}>
                <Image 
                  source={require('../../assets/images/logo-images/owc-logo-img.jpg')} 
                  style={styles.logo} 
                />
              </View>
              <Text style={styles.churchName}>The Church of Pentecost</Text>
              <Text style={styles.branchName}>Oyarifa Worship Centre</Text>
            </View>

            {/* Login Card */}
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>Admin Portal</Text>
                <Text style={styles.cardSubtitle}>Sign in to access management systems</Text>
              </View>

              {errorMessage ? (
                <View style={styles.errorContainer}>
                  <Text style={styles.errorText}>{errorMessage}</Text>
                </View>
              ) : null}

              <View style={styles.inputContainer}>
                <View style={styles.inputWrapper}>
                  <Ionicons name="person-outline" size={20} color="rgba(255,255,255,0.6)" style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="Administrator ID (e.g. OWC/000111)"
                    placeholderTextColor="rgba(255,255,255,0.4)"
                    value={adminId}
                    onChangeText={(text) => setAdminId(text.toUpperCase())}
                    autoCapitalize="characters"
                    autoComplete="off"
                    textContentType="none"
                    importantForAutofill="no"
                    editable={!loading}
                    returnKeyType="next"
                    onSubmitEditing={() => (passwordRef.current as any)?.focus()}
                  />
                </View>

                <View style={styles.inputWrapper}>
                  <Ionicons name="lock-closed-outline" size={20} color="rgba(255,255,255,0.6)" style={styles.inputIcon} />
                  <TextInput
                    ref={passwordRef}
                    style={styles.input}
                    placeholder="Password"
                    placeholderTextColor="rgba(255,255,255,0.4)"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry
                    autoCapitalize="none"
                    autoComplete="new-password"
                    textContentType="none"
                    importantForAutofill="no"
                    editable={!loading}
                    returnKeyType="go"
                    onSubmitEditing={handleSignIn}
                    onKeyPress={(e: any) => {
                      if (Platform.OS === 'web' && e.nativeEvent && typeof e.nativeEvent.getModifierState === 'function') {
                        setCapsLockEnabled(e.nativeEvent.getModifierState('CapsLock'));
                      }
                    }}
                  />
                </View>

                {capsLockEnabled && (
                  <Text style={{ color: '#D97706', fontSize: 13, marginTop: -8, marginBottom: 12, marginLeft: 4, fontWeight: '500' }}>
                    <Ionicons name="warning" size={14} color="#D97706" /> Caps Lock is ON
                  </Text>
                )}

                <TouchableOpacity 
                  style={[styles.button, loading && styles.buttonDisabled]} 
                  onPress={handleSignIn}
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
                      <Text style={styles.buttonText}>Sign In</Text>
                    )}
                  </LinearGradient>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={{ marginTop: 16, alignItems: 'center' }}
                  onPress={() => router.push('/(auth)/forgot-password')}
                >
                  <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 14, fontWeight: '500' }}>Forgot Password?</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={{ marginTop: 16, alignItems: 'center' }}
                  onPress={() => {
                    if (router.canGoBack()) {
                      router.dismissAll();
                    }
                    router.replace({ pathname: '/(auth)/welcome', params: { returned: 'true' } });
                  }}
                >
                  <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: 14, fontWeight: '500' }}>Back to Welcome Page</Text>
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
  backgroundImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  gradientOverlay: {
    flex: 1,
    width: '100%',
  },
  safeArea: {
    flex: 1,
  },
  header: {
    width: '100%',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? 40 : 20,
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
  keyboardView: {
    flex: 1,
    justifyContent: 'center',
  },
  contentContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    width: '100%',
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logoRing: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 2,
    borderColor: GOLD,
  },
  logo: {
    width: 90,
    height: 90,
    borderRadius: 45,
  },
  churchName: {
    color: '#FFF',
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
    textAlign: 'center',
  },
  branchName: {
    color: GOLD,
    fontSize: 16,
    fontWeight: '600',
    marginTop: 4,
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 24,
    padding: 32,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  cardHeader: {
    marginBottom: 28,
    alignItems: 'center',
  },
  cardTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  cardSubtitle: {
    fontSize: 15,
    color: 'rgba(255, 255, 255, 0.6)',
    fontWeight: '500',
  },
  errorContainer: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#F87171',
    borderRadius: 8,
    padding: 12,
    marginBottom: 20,
    width: '100%',
  },
  errorText: {
    color: '#B91C1C',
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
  },
  inputContainer: {
    width: '100%',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 14,
    marginBottom: 16,
    paddingHorizontal: 16,
    height: 56,
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '600',
    height: '100%',
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}),
  } as any,
  button: {
    height: 56,
    borderRadius: 14,
    marginTop: 8,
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
    color: DEEP_BLUE,
    fontSize: 18,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
});
