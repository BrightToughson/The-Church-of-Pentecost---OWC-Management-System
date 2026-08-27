import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Image, ImageBackground, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withDelay,
  runOnJS,
  Easing,
} from 'react-native-reanimated';

const { width, height } = Dimensions.get('window');

const GOLD = '#FFD700';

interface Props {
  isExiting?: boolean;
  onExitComplete?: () => void;
}

export default function InitialSplash({ isExiting = false, onExitComplete }: Props) {
  // --- Entrance animation values ---
  const logoScale   = useSharedValue(0.4);
  const logoOpacity = useSharedValue(0);

  const textOpacity    = useSharedValue(0);
  const textTranslateY = useSharedValue(24);

  const loaderOpacity = useSharedValue(0);

  // --- Blur-in (entrance) values ---
  const blurInIntensity = useSharedValue(80); // starts fully blurred, clears to 0
  const blurInOpacity   = useSharedValue(1);  // overlay fades out as blur clears

  // --- Exit animation values ---
  const screenOpacity = useSharedValue(1);
  const blurOpacity   = useSharedValue(0);  // blur overlay fade-in
  const blurIntensity = useSharedValue(0);  // BlurView intensity (0 → 80)

  // Entrance: run once on mount
  useEffect(() => {
    // ── Blur-in: clear the blur overlay as content appears ──
    blurInIntensity.value = withTiming(0, { duration: 700, easing: Easing.out(Easing.quad) });
    blurInOpacity.value   = withDelay(500, withTiming(0, { duration: 300, easing: Easing.out(Easing.quad) }));

    // Logo pops in with spring
    logoOpacity.value = withTiming(1, { duration: 500 });
    logoScale.value   = withSpring(1, { damping: 14, stiffness: 120 });

    // Text slides up & fades in
    textOpacity.value    = withDelay(350, withTiming(1, { duration: 500 }));
    textTranslateY.value = withDelay(350, withTiming(0, {
      duration: 500,
      easing: Easing.out(Easing.quad),
    }));

    // Loader fades in last
    loaderOpacity.value = withDelay(650, withTiming(1, { duration: 400 }));
  }, []);

  // Exit: blur overlay grows in, then whole screen fades out
  useEffect(() => {
    if (!isExiting) return;

    const done = () => onExitComplete?.();

    // 1. Fade the blur overlay in
    blurOpacity.value   = withTiming(1, { duration: 350, easing: Easing.out(Easing.quad) });

    // 2. Ramp blur intensity up
    blurIntensity.value = withTiming(80, { duration: 500, easing: Easing.in(Easing.quad) });

    // 3. After blur peaks, fade whole screen out and notify caller
    screenOpacity.value = withDelay(
      400,
      withTiming(0, { duration: 350, easing: Easing.in(Easing.quad) }, (finished) => {
        if (finished) runOnJS(done)();
      }),
    );
  }, [isExiting]);

  // Animated styles
  const screenStyle = useAnimatedStyle(() => ({
    opacity: screenOpacity.value,
  }));

  const blurOverlayStyle = useAnimatedStyle(() => ({
    opacity: blurOpacity.value,
  }));

  const blurInOverlayStyle = useAnimatedStyle(() => ({
    opacity: blurInOpacity.value,
  }));

  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }));

  const textStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value,
    transform: [{ translateY: textTranslateY.value }],
  }));

  const loaderStyle = useAnimatedStyle(() => ({
    opacity: loaderOpacity.value,
  }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, screenStyle]}>
      <ImageBackground
        source={require('../../assets/images/background-images/img 4.jpg')}
        style={styles.container}
        imageStyle={{ width, height }}
        resizeMode="cover"
      >
        {/* Same dark-navy gradient overlay as the welcome/sign-in page */}
        <LinearGradient
          colors={['rgba(0, 10, 30, 0.15)', 'rgba(0, 15, 40, 0.45)', 'rgba(0, 10, 30, 0.6)']}
          style={styles.overlay}
        >
          <View style={styles.content}>

          {/* Logo */}
          <Animated.View style={[styles.logoRing, logoStyle]}>
            <Image
              source={require('../../assets/images/logo-images/owc-logo-img.jpg')}
              style={styles.logo}
            />
          </Animated.View>

          {/* Church name + branch */}
          <Animated.Text style={[styles.churchName, textStyle]}>
            The Church of Pentecost
          </Animated.Text>
          <Animated.Text style={[styles.branchName, textStyle]}>
            Oyarifa Worship Centre
          </Animated.Text>

          {/* Loader */}
          <Animated.View style={[styles.loaderContainer, loaderStyle]}>
            <ActivityIndicator size="large" color={GOLD} />
            <Text style={styles.loadingText}>Initializing...</Text>
          </Animated.View>

          </View>
        </LinearGradient>

        {/* ── Blur-out overlay (only active during exit) ── */}
        <Animated.View
          style={[styles.blurOverlay, blurOverlayStyle]}
          pointerEvents="none"
        >
          <BlurView
            intensity={blurIntensity as unknown as number}
            tint="dark"
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>

        {/* ── Blur-in overlay (entrance: starts blurred, clears on mount) ── */}
        <Animated.View
          style={[styles.blurOverlay, blurInOverlayStyle]}
          pointerEvents="none"
        >
          <BlurView
            intensity={blurInIntensity as unknown as number}
            tint="dark"
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>

      </ImageBackground>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    width,
    height,
    flex: 1,
  },
  overlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    alignItems: 'center',
    paddingHorizontal: 20,
    width: '100%',
  },
  logoRing: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    borderWidth: 2,
    borderColor: GOLD,
  },
  logo: {
    width: 120,
    height: 120,
    borderRadius: 60,
  },
  churchName: {
    color: '#FFF',
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
    textAlign: 'center',
  },
  branchName: {
    color: GOLD,
    fontSize: 18,
    fontWeight: '600',
    marginTop: 8,
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  loaderContainer: {
    marginTop: 60,
    alignItems: 'center',
  },
  loadingText: {
    color: '#FFF',
    marginTop: 16,
    fontSize: 16,
    fontWeight: '500',
    opacity: 0.8,
  },
  blurOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
});
