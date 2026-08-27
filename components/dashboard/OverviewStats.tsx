import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

export interface OverviewStatsData {
  totalMembers: number;
  newThisMonth: number;
  monthlyTithes: number; // in GHS
}

interface Props {
  overview: OverviewStatsData | null;
}

export default function OverviewStats({ overview }: Props) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Overview</Text>
      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <View style={styles.statHeader}>
            <Text style={styles.statLabel}>Total Members</Text>
            <MaterialIcons name="people" size={20} color="#6B7280" />
          </View>
          <Text style={styles.statValue}>
            {overview ? overview.totalMembers.toLocaleString() : '—'}
          </Text>
          <Text style={styles.statTrend}>
            {overview ? `+${overview.newThisMonth} this month` : 'Loading…'}
          </Text>
        </View>
        <View style={styles.statCard}>
          <View style={styles.statHeader}>
            <Text style={styles.statLabel}>Monthly Tithes</Text>
            <MaterialIcons name="account-balance-wallet" size={20} color="#6B7280" />
          </View>
          <Text style={styles.statValue}>
            {overview
              ? overview.monthlyTithes > 0
                ? `GHS ${(overview.monthlyTithes / 1000).toFixed(1)}k`
                : 'GHS —'
              : '—'}
          </Text>
          <Text style={[styles.statTrend, { color: '#6B7280' }]}>
            {overview && overview.monthlyTithes > 0 ? 'Confirmed offerings' : 'No offerings yet'}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
    color: '#111827',
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFF',
    padding: 20,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.03,
    shadowRadius: 10,
    elevation: 2,
  },
  statHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  statLabel: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  statValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 4,
  },
  statTrend: {
    fontSize: 13,
    color: '#10B981', // green for positive trend
    fontWeight: '500',
  },
});
