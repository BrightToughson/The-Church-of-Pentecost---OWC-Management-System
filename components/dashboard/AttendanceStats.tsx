import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

const DEEP_BLUE = '#003366';
const GOLD = '#FFD700';

export interface AttendanceStatsData {
  thisWeek: number;
  monthlyAvg: number;
  totalMembers: number;
  rate: number;
  weekly: { week: string; count: number }[];
  breakdown: { label: string; count: number; icon: any; color: string }[];
}

interface Props {
  attendance: AttendanceStatsData | null;
  totalMembers: number;
}

export default function AttendanceStats({ attendance, totalMembers }: Props) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Attendance Statistics</Text>
        <View style={styles.liveBadge}>
          <View style={styles.liveDot} />
          <Text style={styles.liveText}>Live</Text>
        </View>
      </View>

      {attendance === null ? (
        <View style={styles.attendanceSkeleton}>
          <ActivityIndicator color={DEEP_BLUE} />
          <Text style={styles.skeletonText}>Loading attendance data…</Text>
        </View>
      ) : (
        <>
          {/* Summary cards */}
          <View style={styles.attendanceGrid}>
            <View style={[styles.attendanceCard, { borderTopColor: '#3B82F6' }]}>
              <MaterialIcons name="event" size={20} color="#3B82F6" />
              <Text style={styles.attendanceCardValue}>{attendance.thisWeek}</Text>
              <Text style={styles.attendanceCardLabel}>This Sunday</Text>
            </View>
            <View style={[styles.attendanceCard, { borderTopColor: '#10B981' }]}>
              <MaterialIcons name="trending-up" size={20} color="#10B981" />
              <Text style={styles.attendanceCardValue}>{attendance.monthlyAvg}</Text>
              <Text style={styles.attendanceCardLabel}>5-Week Avg</Text>
            </View>
            <View style={[styles.attendanceCard, { borderTopColor: GOLD }]}>
              <MaterialIcons name="percent" size={20} color={GOLD} />
              <Text style={styles.attendanceCardValue}>
                {totalMembers > 0 ? Math.round((attendance.thisWeek / totalMembers) * 100) : '—'}%
              </Text>
              <Text style={styles.attendanceCardLabel}>Rate</Text>
            </View>
          </View>

          {/* Bar chart — last 5 Sundays */}
          <View style={styles.chartCard}>
            <Text style={styles.chartTitle}>Last 5 Sundays</Text>
            <View style={styles.chartArea}>
              {(() => {
                const maxCount = Math.max(...attendance.weekly.map(w => w.count));
                return attendance.weekly.map((item, i) => {
                  const barHeight = Math.max(8, (item.count / maxCount) * 110);
                  const isLatest  = i === attendance.weekly.length - 1;
                  const parts     = item.week.split(' ');
                  return (
                    <View key={i} style={styles.barGroup}>
                      <Text style={styles.barValue}>{item.count}</Text>
                      <View style={styles.barTrack}>
                        <View
                          style={[
                            styles.bar,
                            { height: barHeight, backgroundColor: isLatest ? DEEP_BLUE : '#93C5FD' },
                          ]}
                        />
                      </View>
                      <Text style={styles.barLabel}>{parts[0]}</Text>
                      <Text style={styles.barMonth}>{parts[1]}</Text>
                    </View>
                  );
                });
              })()}
            </View>
          </View>

          {/* Service breakdown */}
          <View style={styles.chartCard}>
            <Text style={styles.chartTitle}>Service Breakdown</Text>
            {attendance.breakdown.map((svc, i) => {
              const pct = attendance.thisWeek > 0
                ? Math.round((svc.count / attendance.thisWeek) * 100)
                : 0;
              return (
                <View key={i} style={styles.breakdownRow}>
                  <View style={[styles.breakdownIcon, { backgroundColor: `${svc.color}18` }]}>
                    <MaterialIcons name={svc.icon} size={18} color={svc.color} />
                  </View>
                  <View style={styles.breakdownInfo}>
                    <View style={styles.breakdownMeta}>
                      <Text style={styles.breakdownLabel}>{svc.label}</Text>
                      <Text style={styles.breakdownCount}>{svc.count} <Text style={styles.breakdownPct}>({pct}%)</Text></Text>
                    </View>
                    <View style={styles.progressTrack}>
                      <View style={[styles.progressBar, { width: `${pct}%` as any, backgroundColor: svc.color }]} />
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        </>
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
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#10B981',
    marginRight: 5,
  },
  liveText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#10B981',
  },
  attendanceGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  attendanceCard: {
    flex: 1,
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 14,
    alignItems: 'center',
    gap: 6,
    borderTopWidth: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  attendanceCardValue: {
    fontSize: 22,
    fontWeight: '800',
    color: '#111827',
  },
  attendanceCardLabel: {
    fontSize: 11,
    color: '#6B7280',
    fontWeight: '500',
    textAlign: 'center',
  },
  attendanceSkeleton: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skeletonText: {
    marginTop: 12,
    color: '#6B7280',
    fontStyle: 'italic',
  },
  chartCard: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  chartTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 16,
  },
  chartArea: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 160,
    paddingHorizontal: 8,
  },
  barGroup: {
    alignItems: 'center',
    width: 36,
  },
  barValue: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4B5563',
    marginBottom: 4,
  },
  barTrack: {
    height: 110,
    width: 24,
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    justifyContent: 'flex-end',
    marginBottom: 8,
  },
  bar: {
    width: '100%',
    borderRadius: 12,
  },
  barLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#1F2937',
  },
  barMonth: {
    fontSize: 10,
    color: '#6B7280',
  },
  breakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  breakdownIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  breakdownInfo: {
    flex: 1,
  },
  breakdownMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  breakdownLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  breakdownCount: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },
  breakdownPct: {
    color: '#6B7280',
    fontWeight: '500',
    fontSize: 12,
  },
  progressTrack: {
    height: 6,
    backgroundColor: '#F3F4F6',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 3,
  }
});
