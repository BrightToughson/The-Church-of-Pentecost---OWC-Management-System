import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  ScrollView, 
  ImageBackground, 
  SafeAreaView,
  Platform
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

// Church Colors
const DEEP_BLUE = '#003366';
const GOLD = '#FFD700';

const CATEGORIES = [
  { id: 'Super Admin', title: 'Super Admin', icon: 'shield-checkmark-outline' },
  { id: 'Departments', title: 'Departments', icon: 'business-outline' },
  { id: 'Ministries', title: 'Ministries', icon: 'people-outline' },
];

const DEPARTMENTS = [
  { id: 'Finance', title: 'Finance', icon: 'cash-outline' },
  { id: 'IT', title: 'IT', icon: 'laptop-outline' },
  { id: 'Media', title: 'Media', icon: 'videocam-outline' },
  { id: 'Secretariat', title: 'Secretariat', icon: 'document-text-outline' },
  { id: 'Facilities', title: 'Facilities', icon: 'construct-outline' },
];

const MINISTRIES = [
  { id: 'Evangelism', title: 'Evangelism', icon: 'megaphone-outline' },
  { id: 'Events', title: 'Events', icon: 'calendar-outline' },
  { id: 'Leadership', title: 'Leadership', icon: 'ribbon-outline' },
  { id: 'Membership', title: 'Membership', icon: 'person-add-outline' },
  { id: 'Welfare', title: 'Welfare', icon: 'heart-outline' },
];

export default function SelectAdministrationScreen() {
  const router = useRouter();
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);

  const handleCategoryPress = (categoryId: string) => {
    if (categoryId === 'Super Admin') {
      router.push({ pathname: '/(auth)/sign-in', params: { adminType: 'Super Admin' } });
    } else {
      setExpandedCategory(expandedCategory === categoryId ? null : categoryId);
    }
  };

  const handleSubSelect = (itemId: string) => {
    router.push({
      pathname: '/(auth)/sign-in',
      params: { adminType: itemId }
    });
  };

  return (
    <ImageBackground 
      source={require('../../assets/images/background-images/img 1.jpg')} 
      style={styles.backgroundImage}
      resizeMode="cover"
    >
      <LinearGradient
        colors={['rgba(0,35,70,0.85)', 'rgba(0,15,35,0.98)']}
        style={styles.gradientOverlay}
      >
        <SafeAreaView style={styles.safeArea}>
          
          <View style={styles.contentWrapper}>
            {/* Header Area */}
            <View style={styles.header}>
              <TouchableOpacity 
                style={styles.backButton}
                onPress={() => router.replace('/(auth)/welcome')}
                activeOpacity={0.7}
              >
                <Ionicons name="arrow-back" size={24} color="#FFF" />
              </TouchableOpacity>
              <View style={styles.headerTextContainer}>
                <Text style={styles.title}>Select Administration</Text>
                <Text style={styles.subtitle}>Choose your portal to continue</Text>
              </View>
            </View>

            {/* Accordion Menu Area */}
            <ScrollView 
              style={styles.scrollView}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.menuContainer}>
                {CATEGORIES.map((category) => {
                  const isExpanded = expandedCategory === category.id;
                  const subItems = category.id === 'Departments' ? DEPARTMENTS : category.id === 'Ministries' ? MINISTRIES : [];

                  return (
                    <View key={category.id} style={styles.accordionItem}>
                      <TouchableOpacity
                        style={[styles.categoryHeader, isExpanded && styles.categoryHeaderExpanded]}
                        activeOpacity={0.8}
                        onPress={() => handleCategoryPress(category.id)}
                      >
                        <View style={styles.categoryHeaderLeft}>
                          <View style={styles.iconCircle}>
                            <Ionicons name={category.icon as any} size={22} color={GOLD} />
                          </View>
                          <Text style={styles.categoryTitle}>{category.title}</Text>
                        </View>

                        {category.id === 'Super Admin' ? (
                          <View style={styles.badge}>
                            <Text style={styles.badgeText}>All Access</Text>
                          </View>
                        ) : (
                          <Ionicons 
                            name={isExpanded ? "chevron-up" : "chevron-down"} 
                            size={20} 
                            color="rgba(255,255,255,0.5)" 
                          />
                        )}
                      </TouchableOpacity>

                      {isExpanded && subItems.length > 0 && (
                        <View style={styles.subItemsContainer}>
                          {subItems.map((item, index) => (
                            <TouchableOpacity
                              key={item.id}
                              style={[styles.subItem, index !== subItems.length - 1 && styles.subItemBorder]}
                              activeOpacity={0.7}
                              onPress={() => handleSubSelect(item.id)}
                            >
                              <View style={styles.subItemLeft}>
                                <Ionicons name={item.icon as any} size={18} color="rgba(255, 215, 0, 0.7)" style={styles.subItemIcon} />
                                <Text style={styles.subItemTitle}>{item.title}</Text>
                              </View>
                              <Ionicons name="arrow-forward" size={16} color="rgba(255,255,255,0.2)" />
                            </TouchableOpacity>
                          ))}
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>
            </ScrollView>
          </View>

        </SafeAreaView>
      </LinearGradient>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  backgroundImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  gradientOverlay: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  contentWrapper: {
    flex: 1,
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    maxWidth: 700,
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? 40 : 20,
    paddingBottom: 20,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  headerTextContainer: {
    flex: 1,
    marginLeft: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFF',
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 15,
    color: 'rgba(255, 255, 255, 0.6)',
    marginTop: 4,
    fontWeight: '500',
  },
  scrollView: {
    flex: 1,
    width: '100%',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    alignItems: 'center',
  },
  menuContainer: {
    width: '100%',
    maxWidth: 700,
    gap: 16,
  },
  accordionItem: {
    backgroundColor: 'rgba(0, 20, 50, 0.3)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.25)',
    overflow: 'hidden',
  },
  categoryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  categoryHeaderExpanded: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  categoryHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.2)',
  },
  categoryTitle: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  badge: {
    backgroundColor: GOLD,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    color: DEEP_BLUE,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  subItemsContainer: {
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  subItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
  },
  subItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  subItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  subItemIcon: {
    marginRight: 12,
  },
  subItemTitle: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 16,
    fontWeight: '500',
  },
});
