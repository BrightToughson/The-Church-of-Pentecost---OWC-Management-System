import React from 'react';
import { View, Text, StyleSheet, ImageBackground } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';

const DEEP_BLUE = '#003366';
const GOLD = '#FFD700';

interface Props {
  userName: string;
  userRole: string;
  isDesktop: boolean;
}

export default function DashboardHeader({ userName, userRole, isDesktop }: Props) {
  return (
    <View style={styles.headerImageContainer}>
      <ImageBackground
        source={require('../../assets/images/banner-image/C.O.P. Oyarifa Worship Centre-banner.png')}
        style={styles.headerImage}
        imageStyle={styles.headerImageStyle}
        resizeMode="cover"
      >
        <LinearGradient
          colors={['rgba(0,51,102,0.1)', 'rgba(0,51,102,0.95)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={[styles.headerGradient, { minHeight: isDesktop ? 220 : 180 }]}
        >
          <View style={[styles.headerTop, !isDesktop && { flexDirection: 'column', alignItems: 'flex-start', gap: 12 }]}>
            <View style={{ flexShrink: 1 }}>
              <Text style={styles.greeting}>Good {new Date().getHours() < 12 ? 'Morning' : 'Afternoon'},</Text>
              <Text style={styles.userName} numberOfLines={isDesktop ? 1 : 2}>{userName}</Text>
            </View>
            <View style={[styles.roleBadge, !isDesktop && { alignSelf: 'flex-start' }]}>
              <MaterialIcons name="verified-user" size={16} color={DEEP_BLUE} />
              <Text style={styles.roleText}>{userRole}</Text>
            </View>
          </View>
          
          <Text style={styles.churchName}>Church of Pentecost - Oyarifa Worship Centre</Text>
        </LinearGradient>
      </ImageBackground>
    </View>
  );
}

const styles = StyleSheet.create({
  headerImageContainer: {
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    overflow: 'hidden',
    shadowColor: DEEP_BLUE,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
    marginBottom: 20,
  },
  headerImage: {
    width: '100%',
  },
  headerImageStyle: {
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  headerGradient: {
    padding: 22,
    paddingTop: 46,
    justifyContent: 'flex-end',
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  greeting: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 4,
  },
  userName: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFF',
    textTransform: 'capitalize',
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: GOLD,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  roleText: {
    color: DEEP_BLUE,
    fontWeight: 'bold',
    fontSize: 12,
    marginLeft: 4,
  },
  churchName: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '500',
  },
});
