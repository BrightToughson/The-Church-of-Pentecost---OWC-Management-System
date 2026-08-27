import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';

const DEEP_BLUE = '#003366';

export interface ActivityEntry {
  id: string;
  action: string;
  details: Record<string, any>;
  created_at: string;
}

const ACTION_LABEL: Record<string, string> = {
  member_added:       'New member registered',
  offering_recorded:  'Offering recorded',
  file_shared:        'File shared',
};

interface Props {
  activities: ActivityEntry[] | null;
}

export default function RecentActivities({ activities }: Props) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Recent Activities</Text>
      {activities === null ? (
        <ActivityIndicator color={DEEP_BLUE} style={{ marginTop: 8 }} />
      ) : activities.length === 0 ? (
        <View style={styles.activityCard}>
          <View style={styles.activityContent}>
            <Text style={[styles.activityTitle, { color: '#9CA3AF', fontWeight: '400' }]}>
              No activities recorded yet.
            </Text>
          </View>
        </View>
      ) : (
        activities.map((item, idx) => (
          <View key={item.id} style={styles.activityCard}>
            <View style={styles.activityTimeline}>
              <View style={styles.timelineDot} />
              {idx < activities.length - 1 && <View style={styles.timelineLine} />}
            </View>
            <View style={styles.activityContent}>
              <Text style={styles.activityTitle}>
                {ACTION_LABEL[item.action] ?? item.action}
              </Text>
              <Text style={styles.activityTime}>
                {new Date(item.created_at).toLocaleString('en-GB', {
                  day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
                })}
              </Text>
            </View>
          </View>
        ))
      )}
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
  activityCard: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  activityTimeline: {
    alignItems: 'center',
    width: 24,
    marginRight: 12,
  },
  timelineDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: DEEP_BLUE,
    borderWidth: 2,
    borderColor: '#FFF',
    shadowColor: DEEP_BLUE,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  timelineLine: {
    flex: 1,
    width: 2,
    backgroundColor: '#E5E7EB',
    marginTop: 4,
  },
  activityContent: {
    flex: 1,
    backgroundColor: '#FFF',
    padding: 16,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 6,
    elevation: 1,
  },
  activityTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1F2937',
  },
  activityTime: {
    fontSize: 13,
    color: '#9CA3AF',
    marginTop: 4,
  },
});
