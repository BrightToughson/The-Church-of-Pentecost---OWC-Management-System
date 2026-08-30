import React from 'react';
import { View, Text, StyleSheet, SafeAreaView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DashboardHeader from '../../../../components/dashboard/DashboardHeader';

const DEEP_BLUE = '#003366';

export default function FacilitiesDashboard() {
  return (
    <SafeAreaView style={styles.container}>
      <DashboardHeader userName="Facilities Admin" userRole="Facilities Admin" isDesktop={true} />
      
      <View style={styles.mainContent}>
        <View style={styles.placeholderContainer}>
          <Ionicons name="construct-outline" size={64} color={DEEP_BLUE} style={{ opacity: 0.5, marginBottom: 16 }} />
          <Text style={styles.placeholderTitle}>Facilities Dashboard</Text>
          <Text style={styles.placeholderText}>
            This dashboard is dedicated to the Facilities department. Features and tools for this department will be added here soon.
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F3F4F6' },
  mainContent: { flex: 1, padding: 20, justifyContent: 'center', alignItems: 'center' },
  placeholderContainer: { alignItems: 'center', padding: 40, backgroundColor: '#FFF', borderRadius: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 2, width: '100%', maxWidth: 500 },
  placeholderTitle: { fontSize: 22, fontWeight: 'bold', color: DEEP_BLUE, marginBottom: 8 },
  placeholderText: { fontSize: 16, color: '#6B7280', textAlign: 'center', lineHeight: 24 }
});
