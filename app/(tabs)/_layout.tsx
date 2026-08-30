import React, { useEffect, useState } from 'react';
import { Tabs, useRouter, usePathname } from 'expo-router';
import { FontAwesome5, Ionicons, MaterialIcons } from '@expo/vector-icons';
import Colors from '../../constants/Colors';
import { Platform, useWindowDimensions, View, Text, TouchableOpacity, StyleSheet, ImageBackground } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { supabase, getUserRole } from '../../lib/supabase';
import InactivityWrapper from '../../components/InactivityWrapper';

const DEEP_BLUE = '#003366';
const GOLD = '#FFD700';

export default function TabLayout() {
  const [role, setRole] = useState('user');
  const router = useRouter();

  const { width, height } = useWindowDimensions();
  const isDesktop = width >= 768;
  const pathname = usePathname();

  useEffect(() => {
    const fetchRole = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        const userRole = await getUserRole(session.user.id);
        setRole(userRole);
      } else {
        router.replace('/(auth)/sign-in');
      }
    };
    fetchRole();

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!session) {
        router.replace('/(auth)/sign-in');
      }
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  const SidebarItem = ({ title, icon, route, isActive }: any) => (
    <TouchableOpacity 
      style={[styles.sidebarItem, isActive && styles.sidebarItemActive]}
      onPress={() => router.push(route)}
    >
      <View style={[styles.sidebarIcon, isActive && styles.sidebarIconActive]}>
        {icon}
      </View>
      <Text style={[styles.sidebarText, isActive && styles.sidebarTextActive]}>{title}</Text>
    </TouchableOpacity>
  );

  return (
    <InactivityWrapper>
      <View style={{ flex: 1, height: (Platform.OS === 'web' ? '100vh' : height) as any, flexDirection: isDesktop ? 'row' : 'column' }}>
        {/* Desktop Sidebar */}
        {isDesktop && (
          <ImageBackground 
            source={require('../../assets/images/banner-image/C.O.P. Oyarifa Worship Centre-banner.png')}
            style={styles.sidebar}
            resizeMode="cover"
          >
            <BlurView intensity={80} tint="dark" style={StyleSheet.absoluteFill} />
            <View style={styles.sidebarHeader}>
              <View style={styles.logoCircle}>
                <Text style={styles.logoText}>OWC</Text>
              </View>
              <Text style={styles.sidebarTitle}>Admin Panel</Text>
            </View>
            
            <View style={styles.sidebarMenu}>
              <SidebarItem 
                title="Dashboard" 
                route={
                  role === 'Super Admin' 
                    ? '/(tabs)/(superadmin)/dashboard' 
                    : role.endsWith('Admin') && role !== 'Admin'
                    ? `/(tabs)/(departments)/${role.replace(' Admin', '').toLowerCase()}/dashboard`
                    : '/(tabs)'
                } 
                isActive={pathname === '/' || pathname.endsWith('/dashboard')} 
                icon={<MaterialIcons name="dashboard" size={20} color={pathname === '/' || pathname.endsWith('/dashboard') ? GOLD : 'rgba(255,255,255,0.7)'} />} 
              />
              {role === 'Super Admin' && (
                <>
                  <SidebarItem 
                    title="Departments" 
                    route="/(tabs)/departments" 
                    isActive={pathname.startsWith('/departments')} 
                    icon={<Ionicons name="grid" size={20} color={pathname.startsWith('/departments') ? GOLD : 'rgba(255,255,255,0.7)'} />} 
                  />
                  <SidebarItem 
                    title="System Access" 
                    route="/(tabs)/system-access" 
                    isActive={pathname.startsWith('/system-access')} 
                    icon={<MaterialIcons name="security" size={18} color={pathname.startsWith('/system-access') ? GOLD : 'rgba(255,255,255,0.7)'} />} 
                  />
                </>
              )}
              <SidebarItem 
                title="Church Members" 
                route="/(tabs)/directory" 
                isActive={pathname.startsWith('/directory')} 
                icon={<FontAwesome5 name="users" size={18} color={pathname.startsWith('/directory') ? GOLD : 'rgba(255,255,255,0.7)'} />} 
              />
              <SidebarItem 
                title="AI Assistant" 
                route="/(tabs)/(shared)/ai-assistant" 
                isActive={pathname.startsWith('/ai-assistant')} 
                icon={<Ionicons name="sparkles" size={20} color={pathname.startsWith('/ai-assistant') ? GOLD : 'rgba(255,255,255,0.7)'} />} 
              />
              <SidebarItem 
                title="Files" 
                route="/(tabs)/files" 
                isActive={pathname.startsWith('/files')} 
                icon={<MaterialIcons name="folder" size={20} color={pathname.startsWith('/files') ? GOLD : 'rgba(255,255,255,0.7)'} />} 
              />
              <SidebarItem 
                title="Inbox" 
                route="/(tabs)/inbox" 
                isActive={pathname.startsWith('/inbox')} 
                icon={<Ionicons name="mail" size={20} color={pathname.startsWith('/inbox') ? GOLD : 'rgba(255,255,255,0.7)'} />} 
              />
              
              {role === 'Super Admin' && (
                <View style={styles.sidebarDivider} />
              )}
              {role === 'Super Admin' && (
                <SidebarItem 
                  title="Applications" 
                  route="/(tabs)/applications" 
                  isActive={pathname.startsWith('/applications')} 
                  icon={<MaterialIcons name="admin-panel-settings" size={20} color={pathname.startsWith('/applications') ? GOLD : 'rgba(255,255,255,0.7)'} />} 
                />
              )}
            </View>
            
            <View style={{ flex: 1 }} />
            
            <SidebarItem 
              title="Settings" 
              route="/(tabs)/settings" 
              isActive={pathname.startsWith('/settings')} 
              icon={<Ionicons name="settings-sharp" size={20} color={pathname.startsWith('/settings') ? GOLD : 'rgba(255,255,255,0.7)'} />} 
            />
          </ImageBackground>
        )}

        {/* Main Content Area (Tabs) */}
        <View style={{ flex: 1, backgroundColor: '#F3F4F6' }}>
          <Tabs
          screenOptions={{
            headerShown: false,
            headerStyle: {
              backgroundColor: '#F3F4F6',
            },
            headerTintColor: '#1F2937',
            tabBarActiveTintColor: '#003366',
            tabBarInactiveTintColor: '#9CA3AF',
            tabBarStyle: isDesktop ? { display: 'none' } : {
              backgroundColor: '#FFFFFF',
              borderTopWidth: 1,
              borderTopColor: '#F3F4F6',
              elevation: 10,
              shadowColor: '#000',
              shadowOffset: { width: 0, height: -4 },
              shadowOpacity: 0.05,
              shadowRadius: 8,
              ...(Platform.OS === 'ios' ? {
                paddingBottom: 24,
                paddingTop: 12,
                height: 88,
              } : {
                paddingBottom: 12,
                paddingTop: 12,
                minHeight: 70,
              })
            },
            tabBarLabelStyle: {
              fontSize: 11,
              fontWeight: '600',
              marginTop: 4,
            },
          }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Dashboard',
          headerShown: false,
          tabBarIcon: ({ color }) => <MaterialIcons name="dashboard" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="departments"
        options={{
          title: 'Departments',
          headerShown: false,
          href: null,
        }}
      />
      <Tabs.Screen
        name="(shared)/inbox"
        options={{
          title: 'Inbox',
          href: null,
          tabBarIcon: ({ color }) => <MaterialIcons name="inbox" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="(shared)/directory"
        options={{
          title: 'Directory',
          href: null,
          tabBarIcon: ({ color }) => <MaterialIcons name="people" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="(shared)/files"
        options={{
          title: 'Files',
          href: null,
          tabBarIcon: ({ color }) => <MaterialIcons name="folder" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="(shared)/settings"
        options={{
          title: 'Settings',
          href: null,
          tabBarIcon: ({ color }) => <Ionicons name="settings" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="(shared)/ai-assistant"
        options={{
          title: 'AI Assistant',
          href: null,
          tabBarIcon: ({ color }) => <Ionicons name="sparkles" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="(superadmin)/system-access"
        options={{
          title: 'System Access',
          href: null,
          tabBarIcon: ({ color }) => <MaterialIcons name="security" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="(superadmin)/applications"
        options={{
          title: 'Applications',
          href: null,
          tabBarIcon: ({ color }) => <MaterialIcons name="admin-panel-settings" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="(superadmin)/dashboard"
        options={{
          title: 'Super Admin Dashboard',
          href: null,
        }}
      />
      <Tabs.Screen
        name="(shared)/events"
        options={{
          title: 'Events',
          href: null,
          tabBarIcon: ({ color }) => <MaterialIcons name="event" size={24} color={color} />,
        }}
      />
      {/* Department Modules (Hidden from Tab Bar, accessed via Dashboard) */}
      <Tabs.Screen name="(departments)/finance/dashboard" options={{ href: null, title: 'Finance' }} />
      <Tabs.Screen name="(departments)/finance/select-category" options={{ href: null, title: 'Select Category' }} />
      <Tabs.Screen name="(departments)/finance/spreadsheet-entry" options={{ href: null, title: 'Spreadsheet Entry' }} />
      <Tabs.Screen name="(departments)/finance/records" options={{ href: null, title: 'Finance Records' }} />
      <Tabs.Screen name="(departments)/welfare/dashboard" options={{ href: null, title: 'Welfare' }} />
      <Tabs.Screen name="(departments)/evangelism/dashboard" options={{ href: null, title: 'Evangelism' }} />
      <Tabs.Screen name="(departments)/childrens/dashboard" options={{ href: null, title: "Children's Ministry" }} />
      <Tabs.Screen name="(departments)/youth/dashboard" options={{ href: null, title: 'Youth / PENSA' }} />
      <Tabs.Screen name="(departments)/womens/dashboard" options={{ href: null, title: "Women's Ministry" }} />
      <Tabs.Screen name="(departments)/mens/dashboard" options={{ href: null, title: "Men's Ministry" }} />
      <Tabs.Screen name="(departments)/prayer/dashboard" options={{ href: null, title: 'Prayer Ministry' }} />
      <Tabs.Screen name="(departments)/media/dashboard" options={{ href: null, title: 'Media & Communications' }} />
      <Tabs.Screen name="(departments)/facilities/dashboard" options={{ href: null, title: 'Facilities & Property' }} />
      <Tabs.Screen name="(departments)/it/dashboard" options={{ href: null, title: 'IT / Tech' }} />
      <Tabs.Screen name="(departments)/leadership/dashboard" options={{ href: null, title: 'Leadership' }} />
      <Tabs.Screen name="(departments)/reports/dashboard" options={{ href: null, title: 'Reports & Admin' }} />
      <Tabs.Screen name="(departments)/secretariat/dashboard" options={{ href: null, title: 'Secretariat' }} />
          </Tabs>
        </View>
      </View>
    </InactivityWrapper>
  );
}

const styles = StyleSheet.create({
  sidebar: {
    width: 260,
    height: '100%',
    padding: 24,
    borderRightWidth: 1,
    borderRightColor: 'rgba(255,255,255,0.1)',
  },
  sidebarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 40,
  },
  logoCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: GOLD,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  logoText: {
    color: DEEP_BLUE,
    fontWeight: '800',
    fontSize: 14,
  },
  sidebarTitle: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  sidebarMenu: {
    gap: 8,
  },
  sidebarItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    marginBottom: 4,
  },
  sidebarItemActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderLeftWidth: 3,
    borderLeftColor: GOLD,
  },
  sidebarIcon: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sidebarIconActive: {
    // optional shadow
  },
  sidebarText: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 15,
    fontWeight: '500',
    marginLeft: 8,
  },
  sidebarTextActive: {
    color: GOLD,
    fontWeight: 'bold',
  },
  sidebarDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginVertical: 12,
  }
});
