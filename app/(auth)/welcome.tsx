import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, SafeAreaView, Animated, Dimensions } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import Colors from '../../constants/Colors';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import InitialSplash from '../../components/splash/InitialSplash';

const { width, height } = Dimensions.get('window');

const BACKGROUND_IMAGES = [
  require('../../assets/images/background-images/img 1.jpg'),
  require('../../assets/images/background-images/img 2.jpg'),
  require('../../assets/images/background-images/img 3.jpg'),
  require('../../assets/images/background-images/img 4.jpg'),
  require('../../assets/images/background-images/img 5.jpg'),
];

const shuffleArray = (array: number[]) => {
  const newArr = [...array];
  for (let i = newArr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArr[i], newArr[j]] = [newArr[j], newArr[i]];
  }
  return newArr;
};

export default function WelcomeScreen() {
  const router = useRouter();
  const { returned } = useLocalSearchParams<{ returned: string }>();

  const [showSplash, setShowSplash] = useState(returned === 'true');
  const [splashExiting, setSplashExiting] = useState(false);

  const sequenceQueue = useRef([...shuffleArray([0, 1, 2, 3, 4]), ...shuffleArray([0, 1, 2, 3, 4])]);
  const [currentImg, setCurrentImg] = useState(BACKGROUND_IMAGES[sequenceQueue.current[0]]);
  const [nextImg, setNextImg] = useState(BACKGROUND_IMAGES[sequenceQueue.current[1]]);
  
  const [verse, setVerse] = useState({ text: 'Let all that you do be done in love.', reference: '1 CORINTHIANS 16:14' });
  
  // Dynamic Greeting and Date
  const [greeting, setGreeting] = useState('Welcome');
  const [currentDate, setCurrentDate] = useState('');

  useEffect(() => {
    if (returned === 'true') {
      const timer = setTimeout(() => {
        setSplashExiting(true);
      }, 1500); // Wait 1.5s before triggering exit animation
      return () => clearTimeout(timer);
    }
  }, [returned]);

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting('Good Morning');
    else if (hour < 18) setGreeting('Good Afternoon');
    else setGreeting('Good Evening');

    const options: Intl.DateTimeFormatOptions = { weekday: 'long', month: 'long', day: 'numeric' };
    setCurrentDate(new Date().toLocaleDateString('en-US', options));
  }, []);

  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideUpAnim = useRef(new Animated.Value(40)).current;
  const contentFadeAnim = useRef(new Animated.Value(0)).current;
  const buttonScale = useRef(new Animated.Value(1)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const verseFadeAnim = useRef(new Animated.Value(1)).current;

  // Blur-in entrance: starts fully blurred, clears as page reveals
  const blurIntensity = useRef(new Animated.Value(80)).current;
  const blurOpacity   = useRef(new Animated.Value(1)).current;

  const fetchRandomVerse = async () => {
    try {
      const response = await fetch('https://labs.bible.org/api/?passage=random&type=json');
      const data = await response.json();
      if (data && data.length > 0) {
        const newVerse = data[0];
        
        // Fade out
        Animated.timing(verseFadeAnim, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
        }).start(() => {
          // Update text
          setVerse({
            text: newVerse.text,
            reference: `${newVerse.bookname.toUpperCase()} ${newVerse.chapter}:${newVerse.verse}`
          });
          // Fade in
          Animated.timing(verseFadeAnim, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }).start();
        });
      }
    } catch (error) {
      console.log('Failed to fetch verse:', error);
    }
  };

  useEffect(() => {
    // Fetch initial random verse and set up 10 minute interval
    fetchRandomVerse();
    const verseInterval = setInterval(fetchRandomVerse, 10 * 60 * 1000); // 10 minutes

    // Clear the blur-in overlay
    Animated.timing(blurIntensity, {
      toValue: 0,
      duration: 700,
      useNativeDriver: false, // intensity cannot use native driver
    }).start();
    Animated.timing(blurOpacity, {
      toValue: 0,
      duration: 900,
      delay: 300,
      useNativeDriver: true,
    }).start();
    // Logo breathing pulse animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.08,
          duration: 2500,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 2500,
          useNativeDriver: true,
        })
      ])
    ).start();
    // Initial entry animation
    Animated.parallel([
      Animated.timing(contentFadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(slideUpAnim, {
        toValue: 0,
        tension: 40,
        friction: 8,
        useNativeDriver: true,
      })
    ]).start();

    // Background slideshow
    const bgInterval = setInterval(() => {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 1500,
        useNativeDriver: true,
      }).start(() => {
        sequenceQueue.current.shift();
        if (sequenceQueue.current.length < 3) {
          sequenceQueue.current.push(...shuffleArray([0, 1, 2, 3, 4]));
        }
        setCurrentImg(BACKGROUND_IMAGES[sequenceQueue.current[0]]);
        setNextImg(BACKGROUND_IMAGES[sequenceQueue.current[1]]);
        fadeAnim.setValue(1);
      });
    }, 6000);

    return () => {
      clearInterval(bgInterval);
      clearInterval(verseInterval);
    };
  }, []);

  const handlePressIn = () => {
    Animated.spring(buttonScale, {
      toValue: 0.96,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(buttonScale, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
  };

  return (
    <View style={styles.containerBg}>
      <Animated.Image 
        source={nextImg}
        style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]}
        resizeMode="cover"
      />
      <Animated.Image 
        source={currentImg}
        style={[StyleSheet.absoluteFill, { width: '100%', height: '100%', opacity: fadeAnim }]}
        resizeMode="cover"
      />
      <LinearGradient
        colors={['rgba(0, 30, 60, 0.4)', 'rgba(0, 20, 45, 0.85)', 'rgba(0, 10, 30, 1)']}
        style={styles.gradient}
      >
        <SafeAreaView style={styles.container}>
          <Animated.View style={[styles.topSection, { opacity: contentFadeAnim, transform: [{ translateY: slideUpAnim }] }]}>
            <Animated.View style={[styles.logoContainer, { transform: [{ scale: pulseAnim }] }]}>
              <Image 
                source={require('../../assets/images/logo-images/owc-logo-img.jpg')}
                style={styles.logo}
                resizeMode="cover"
              />
            </Animated.View>
          </Animated.View>
          
          <Animated.View style={[styles.bottomSection, styles.desktopConstrain, { opacity: contentFadeAnim, transform: [{ translateY: slideUpAnim }] }]}>
            
            <View style={styles.glassCard}>
              <View style={styles.glassHeaderRow}>
                <View style={styles.dateBadge}>
                  <Ionicons name="today-outline" size={12} color={Colors.light.secondary} style={{ marginRight: 4 }} />
                  <Text style={styles.dateText}>{currentDate}</Text>
                </View>
                <Text style={styles.greetingText}>{greeting}</Text>
              </View>

              <View style={styles.textContent}>
                <Text style={styles.title}>Oyarifa Worship Centre</Text>
                <Text style={styles.subtitle}>Church Management System</Text>
                <Text style={styles.description}>
                  Streamlined administration and oversight for the Church of Pentecost, Oyarifa Assembly.
                </Text>
                
                <View style={styles.featuresRow}>
                  <View style={styles.featureItem}>
                    <View style={styles.iconCircle}>
                      <Ionicons name="people" size={22} color={Colors.light.primary} />
                    </View>
                    <Text style={styles.featureText}>Members</Text>
                  </View>
                  <View style={styles.featureItem}>
                    <View style={styles.iconCircle}>
                      <Ionicons name="calendar" size={22} color={Colors.light.primary} />
                    </View>
                    <Text style={styles.featureText}>Events</Text>
                  </View>
                  <View style={styles.featureItem}>
                    <View style={styles.iconCircle}>
                      <Ionicons name="cash" size={22} color={Colors.light.primary} />
                    </View>
                    <Text style={styles.featureText}>Finance</Text>
                  </View>
                </View>
              </View>
            </View>

            <View style={styles.actionSection}>
              <Animated.View style={{ flex: 1, transform: [{ scale: buttonScale }] }}>
                <TouchableOpacity 
                  activeOpacity={0.9}
                  onPressIn={handlePressIn}
                  onPressOut={handlePressOut}
                  style={[styles.button, styles.primaryButton]}
                  onPress={() => router.push('/(auth)/select-administration')}
                >
                  <LinearGradient
                    colors={[Colors.light.secondary, '#E5B824']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.buttonGradient}
                  >
                    <Text style={styles.primaryButtonText}>Admin</Text>
                    <Ionicons name="arrow-forward" size={18} color={Colors.light.primary} style={styles.buttonIcon} />
                  </LinearGradient>
                </TouchableOpacity>
              </Animated.View>

              <View style={{ flex: 1 }}>
                <TouchableOpacity 
                  activeOpacity={0.7}
                  style={[styles.button, styles.secondaryButton]}
                  onPress={() => router.push('/(auth)/apply-admin')}
                >
                  <Text style={styles.secondaryButtonText}>Apply</Text>
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity activeOpacity={0.7} onPress={fetchRandomVerse}>
              <Animated.View style={[styles.verseSection, { opacity: verseFadeAnim }]}>
                <Ionicons name="book-outline" size={18} color="rgba(255,255,255,0.4)" style={{ marginBottom: 6 }} />
                <Text style={styles.verseText}>"{verse.text}"</Text>
                <Text style={styles.verseReference}>- {verse.reference}</Text>
                <Ionicons name="refresh-outline" size={14} color="rgba(255,255,255,0.3)" style={{ marginTop: 8 }} />
              </Animated.View>
            </TouchableOpacity>
          </Animated.View>
        </SafeAreaView>
      </LinearGradient>

      {/* ── Blur-in overlay: clears as page appears ── */}
      <Animated.View
        style={[styles.blurOverlay, { opacity: blurOpacity }]}
        pointerEvents="none"
      >
        <BlurView
          intensity={80}
          tint="dark"
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
      
      {/* ── Returned Splash Screen ── */}
      {showSplash && (
        <View style={[StyleSheet.absoluteFill, { zIndex: 9999, elevation: 9999 }]}>
          <InitialSplash 
            isExiting={splashExiting} 
            onExitComplete={() => setShowSplash(false)} 
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  containerBg: {
    flex: 1,
    backgroundColor: '#000',
  },
  blurOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  gradient: {
    flex: 1,
    justifyContent: 'space-between',
  },
  container: {
    flex: 1,
    justifyContent: 'space-between',
    padding: 24,
    width: '100%',
  },
  desktopConstrain: {
    width: '100%',
    maxWidth: 500,
    alignSelf: 'center',
  },
  topSection: {
    alignItems: 'center',
    marginTop: height * 0.05,
  },
  logoContainer: {
    padding: 4,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 60,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  logo: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 2,
    borderColor: Colors.light.secondary,
  },
  glassCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    marginBottom: 16,
    alignItems: 'center',
  },
  glassHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginBottom: 16,
  },
  dateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,215,0,0.3)',
  },
  dateText: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  greetingText: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.7)',
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  bottomSection: {
    width: '100%',
    marginBottom: height * 0.02,
  },
  textContent: {
    alignItems: 'center',
    width: '100%',
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.secondary,
    textAlign: 'center',
    marginBottom: 16,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  description: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  featuresRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    paddingTop: 8,
  },
  featureItem: {
    alignItems: 'center',
    gap: 8,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.light.secondary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  featureText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  actionSection: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  button: {
    width: '100%',
    height: 56,
    borderRadius: 16,
    overflow: 'hidden',
  },
  buttonGradient: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  primaryButton: {
    backgroundColor: Colors.light.secondary,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.light.primary,
    marginRight: 6,
  },
  buttonIcon: {
    marginTop: 2,
  },
  secondaryButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  secondaryButtonText: {
    fontSize: 17,
    fontWeight: '600',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  verseSection: {
    alignItems: 'center',
    marginTop: 16,
    paddingHorizontal: 20,
  },
  verseText: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 15,
    fontStyle: 'italic',
    textAlign: 'center',
    marginBottom: 6,
    lineHeight: 22,
  },
  verseReference: {
    color: Colors.light.secondary,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
  }
});
