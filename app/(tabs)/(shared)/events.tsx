import React from 'react';
import { View, Text, StyleSheet, SafeAreaView } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

const DEEP_BLUE = '#003366';

export default function EventsScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.center}>
        <MaterialIcons name="event" size={64} color={DEEP_BLUE} />
        <Text style={styles.title}>Church Events</Text>
        <Text style={styles.subtitle}>The Events module is coming soon!</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    marginTop: 16,
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 8,
  },
});
