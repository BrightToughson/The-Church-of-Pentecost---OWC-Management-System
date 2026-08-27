import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Image } from 'react-native';

const DEEP_BLUE = '#003366';
const GOLD = '#FFD700';

export default function RefreshSplash() {
  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <View style={styles.logoRing}>
          <Image
            source={require('../../assets/images/logo-images/owc-logo-img.jpg')}
            style={styles.logo}
          />
        </View>
        <ActivityIndicator size="large" color={DEEP_BLUE} style={{ marginBottom: 12 }} />
        <Text style={styles.loadingText}>Refreshing Data...</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    alignItems: 'center',
    backgroundColor: '#FFF',
    padding: 40,
    borderRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 5,
  },
  logoRing: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: `${DEEP_BLUE}10`,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    borderWidth: 2,
    borderColor: GOLD,
  },
  logo: {
    width: 84,
    height: 84,
    borderRadius: 42,
  },
  loadingText: {
    color: '#4B5563',
    marginTop: 4,
    fontSize: 16,
    fontWeight: '600',
  },
});
