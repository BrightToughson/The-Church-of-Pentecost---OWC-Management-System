import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, SafeAreaView, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialIcons, FontAwesome5, Ionicons } from '@expo/vector-icons';

const DEEP_BLUE = '#003366';
const GOLD = '#FFD700';

type Department = {
  id: string;
  title: string;
  category: string;
  iconName: string;
  iconType: 'MaterialIcons' | 'FontAwesome5' | 'Ionicons';
  route: string;
};

const DEPARTMENTS: Department[] = [
  // Administration
  { id: 'secretariat', title: 'Secretariat', category: 'Administration', iconName: 'folder-open', iconType: 'Ionicons', route: '/(tabs)/(departments)/secretariat/dashboard' },
  { id: 'membership', title: 'Membership', category: 'Administration', iconName: 'users', iconType: 'FontAwesome5', route: '/(tabs)/(shared)/directory' },
  { id: 'finance', title: 'Finance / Accounts', category: 'Administration', iconName: 'attach-money', iconType: 'MaterialIcons', route: '/(tabs)/(departments)/finance/dashboard' },
  { id: 'welfare', title: 'Welfare', category: 'Administration', iconName: 'hand-holding-heart', iconType: 'FontAwesome5', route: '/(tabs)/(departments)/welfare/dashboard' },
  { id: 'reports', title: 'Reports & Admin', category: 'Administration', iconName: 'bar-chart', iconType: 'Ionicons', route: '/(tabs)/(departments)/reports/dashboard' },
  { id: 'leadership', title: 'Leadership', category: 'Administration', iconName: 'briefcase', iconType: 'Ionicons', route: '/(tabs)/(departments)/leadership/dashboard' },
  { id: 'evangelism', title: 'Evangelism', category: 'Administration', iconName: 'walk', iconType: 'Ionicons', route: '/(tabs)/(departments)/evangelism/dashboard' },
  { id: 'events', title: 'Events', category: 'Administration', iconName: 'calendar', iconType: 'Ionicons', route: '/(tabs)/(shared)/events' },
  { id: 'facilities', title: 'Facilities', category: 'Administration', iconName: 'business', iconType: 'Ionicons', route: '/(tabs)/(departments)/facilities/dashboard' },
  { id: 'media', title: 'Media & Comms', category: 'Administration', iconName: 'videocam', iconType: 'Ionicons', route: '/(tabs)/(departments)/media/dashboard' },
  { id: 'it', title: 'IT / Tech', category: 'Administration', iconName: 'laptop-code', iconType: 'FontAwesome5', route: '/(tabs)/(departments)/it/dashboard' },
  
  // Ministries
  { id: 'children', title: 'Children', category: 'Ministries', iconName: 'child', iconType: 'FontAwesome5', route: '/(tabs)/(departments)/childrens/dashboard' },
  { id: 'youth', title: 'Youth / PENSA', category: 'Ministries', iconName: 'user-graduate', iconType: 'FontAwesome5', route: '/(tabs)/(departments)/youth/dashboard' },
  { id: 'women', title: 'Women', category: 'Ministries', iconName: 'female', iconType: 'Ionicons', route: '/(tabs)/(departments)/womens/dashboard' },
  { id: 'men', title: 'Men', category: 'Ministries', iconName: 'male', iconType: 'Ionicons', route: '/(tabs)/(departments)/mens/dashboard' },
  { id: 'prayer', title: 'Prayer', category: 'Ministries', iconName: 'praying-hands', iconType: 'FontAwesome5', route: '/(tabs)/(departments)/prayer/dashboard' },
];

export default function DepartmentsHub() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  
  // Calculate responsive columns based on window width
  const getCardWidth = () => {
    // If the sidebar is open, the actual space is less, so we use conservative breakpoints
    if (width >= 1300) return '23.5%'; // 4 columns
    if (width >= 950) return '31.5%';  // 3 columns
    if (width >= 600) return '48%';    // 2 columns
    return '100%';                     // 1 column (mobile)
  };

  const renderIcon = (type: string, name: string) => {
    switch (type) {
      case 'MaterialIcons': return <MaterialIcons name={name as any} size={24} color={DEEP_BLUE} />;
      case 'FontAwesome5': return <FontAwesome5 name={name as any} size={22} color={DEEP_BLUE} />;
      case 'Ionicons': return <Ionicons name={name as any} size={24} color={DEEP_BLUE} />;
      default: return null;
    }
  };

  const renderDepartmentCard = (item: Department) => {
    return (
      <TouchableOpacity 
        key={item.id}
        style={[styles.card, { width: getCardWidth() }]}
        activeOpacity={0.7}
        onPress={() => router.push(item.route as any)}
      >
        <View style={styles.cardInner}>
          <View style={styles.iconContainer}>
            {renderIcon(item.iconType, item.iconName)}
          </View>
          <View style={styles.cardTextContainer}>
            <Text style={styles.cardTitle} numberOfLines={1}>{item.title}</Text>
          </View>
          <View style={styles.cardArrow}>
            <MaterialIcons name="chevron-right" size={24} color="#CBD5E1" />
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderCategory = (title: string, items: Department[]) => (
    <View style={styles.categorySection} key={title}>
      <Text style={styles.categoryTitle}>{title}</Text>
      <View style={styles.grid}>
        {items.map(renderDepartmentCard)}
      </View>
    </View>
  );

  const adminItems = DEPARTMENTS.filter(d => d.category === 'Administration');
  const ministryItems = DEPARTMENTS.filter(d => d.category === 'Ministries');

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.listContent}>
        <View style={styles.header}>
          <Text style={styles.title}>System Structure</Text>
          <Text style={styles.subtitle}>Select a module to manage its activities and data.</Text>
        </View>

        {renderCategory('Administration', adminItems)}
        {renderCategory('Ministries', ministryItems)}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC', // Slate 50
  },
  listContent: {
    padding: 32,
    width: '100%',
    maxWidth: 1400,
    alignSelf: 'center',
    paddingBottom: 60,
  },
  header: {
    marginBottom: 40,
    paddingBottom: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#0F172A',
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    color: '#64748B',
    fontWeight: '400',
  },
  categorySection: {
    marginBottom: 48,
  },
  categoryTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 20,
    letterSpacing: 0.25,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
    marginBottom: 8,
  },
  cardInner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    minHeight: 88,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#F1F5F9', // Slate 100
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  cardTextContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
    lineHeight: 22,
  },
  cardArrow: {
    marginLeft: 8,
    justifyContent: 'center',
  },
});
