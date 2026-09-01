import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

const DEEP_BLUE = '#003366';
const GOLD = '#FFD700';

interface Action {
  title: string;
  icon: any;
  route?: string;
  onPress?: () => void;
  color: string;
}

interface Props {
  actions: Action[];
  isDesktop: boolean;
}

export default function QuickActions({ actions, isDesktop }: Props) {
  const router = useRouter();

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Quick Actions</Text>
      <View style={styles.actionsContainer}>
        {actions.length > 0 ? (
          actions.map((action, index) => (
            <TouchableOpacity 
              key={index} 
              style={[styles.actionButton, { width: isDesktop ? '31%' : '48%' }]} 
              onPress={() => {
                if (action.onPress) {
                  action.onPress();
                } else if (action.route) {
                  router.push(action.route as any);
                }
              }}
            >
              <View style={[styles.iconCircle, { backgroundColor: `${action.color}15` }]}>
                <Ionicons name={action.icon} size={24} color={action.color} />
              </View>
              <Text style={styles.actionText}>{action.title}</Text>
            </TouchableOpacity>
          ))
        ) : (
          <Text style={styles.noActionsText}>No specific actions assigned to your role yet.</Text>
        )}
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
  actionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  actionButton: {
    backgroundColor: '#FFF',
    padding: 16,
    borderRadius: 16,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 90,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  actionText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1F2937',
    textAlign: 'center',
  },
  noActionsText: {
    color: '#6B7280',
    fontStyle: 'italic',
  },
});
