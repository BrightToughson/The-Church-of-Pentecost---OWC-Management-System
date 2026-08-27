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
  SafeAreaView
} from 'react-native';
import { supabase } from '../../lib/supabase';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

// Church Colors
const DEEP_BLUE = '#003366';
const GOLD = '#FFD700';

export default function VerifySMSScreen() {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  
  // Get the params passed from sign-up screen
  const { phone, fullName, email } = useLocalSearchParams<{ phone: string, fullName: string, email?: string }>();

  const handleVerify = async () => {
    if (!code) {
      Alert.alert('Error', 'Please enter the verification code');
      return;
    }

    setLoading(true);
    
    // 1. Verify the SMS Code
    const { data: authData, error: verifyError } = await supabase.auth.verifyOtp({
      phone: phone!,
      token: code,
      type: 'sms',
    });

    if (verifyError) {
      setLoading(false);
      Alert.alert('Verification Failed', verifyError.message);
      return;
    }

    if (authData.user) {
      // 2. Wait a moment to ensure the database trigger has created the profile
      await new Promise(resolve => setTimeout(resolve, 1000));

      // 3. Update the profile with the user's name and email
      const { error: profileError } = await supabase
        .from('profiles')
        .update({ 
          full_name: fullName, 
          phone_number: phone,
          email: email || null 
        })
        .eq('id', authData.user.id);

      if (profileError) {
        console.error("Profile update error:", profileError);
      }

      // 4. Fetch the auto-generated custom ID
      const { data: profileData, error: fetchError } = await supabase
        .from('profiles')
        .select('custom_id')
        .eq('id', authData.user.id)
        .single();

      if (profileData?.custom_id) {
        // 5. Set their password to be the same as their custom_id initially
        await supabase.auth.updateUser({
          password: profileData.custom_id
        });

        // 6. Log the user out so they have to sign in properly with their ID and password
        await supabase.auth.signOut();
        setLoading(false);

        // Show Success Alert
        Alert.alert(
          'Account Verified!', 
          `Your Administrator ID is: ${profileData.custom_id}\n\nYour temporary password is the same as your ID. You will be asked to change it upon first login.`,
          [
            { 
              text: 'Go to Login', 
              onPress: () => router.replace('/(auth)/sign-in') 
            }
          ]
        );
        return;
      }
    }

    setLoading(false);
    Alert.alert('Error', 'Something went wrong while setting up your profile.');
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
              onPress={() => router.replace('/(auth)/forgot-password')}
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
              <View style={styles.card}>
                <Ionicons name="chatbubble-ellipses" size={60} color={GOLD} style={styles.icon} />
                <Text style={styles.title}>Verify Phone Number</Text>
                <Text style={styles.subtitle}>
                  We sent a verification code to {phone}. Please enter it below.
                </Text>
                
                <View style={styles.inputContainer}>
                  <Ionicons name="keypad-outline" size={20} color="rgba(255,255,255,0.6)" style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="6-Digit Code"
                    placeholderTextColor="rgba(255,255,255,0.4)"
                    value={code}
                    onChangeText={setCode}
                    keyboardType="number-pad"
                    maxLength={6}
                  />
                </View>

                <TouchableOpacity 
                  style={styles.verifyButton}
                  onPress={handleVerify}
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
                      <Text style={styles.verifyButtonText}>Verify & Complete Setup</Text>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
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
  gradientOverlay: { flex: 1, width: '100%', height: '100%' },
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
  keyboardView: { flex: 1 },
  contentContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%', maxWidth: 400, backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 24, padding: 30, shadowColor: '#000',
    borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.15)',
    shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.3,
    shadowRadius: 20, elevation: 10,
    alignItems: 'center',
  },
  icon: { marginBottom: 15 },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFF',
    marginBottom: 8,
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 15,
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
    marginBottom: 25,
    paddingHorizontal: 10,
    lineHeight: 22,
  },
  inputContainer: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.15)', borderRadius: 14,
    marginBottom: 20, paddingHorizontal: 16, height: 56, width: '100%',
  },
  inputIcon: { marginRight: 12 },
  input: {
    flex: 1,
    height: '100%',
    color: '#FFF',
    fontSize: 18,
    letterSpacing: 2,
    textAlign: 'center',
    fontWeight: '600',
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}),
  } as any,
  verifyButton: {
    height: 56, borderRadius: 14, overflow: 'hidden',
    marginTop: 8, shadowColor: '#000', width: '100%',
    shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3,
    shadowRadius: 8, elevation: 5,
  },
  buttonGradient: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
  },
  verifyButtonText: {
    color: DEEP_BLUE,
    fontSize: 18,
    fontWeight: 'bold',
  },
});
