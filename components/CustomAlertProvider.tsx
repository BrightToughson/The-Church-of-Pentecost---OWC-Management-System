import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet, Animated, Platform, Alert } from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';

type ButtonConfig = {
  text?: string;
  onPress?: () => void;
  style?: 'default' | 'cancel' | 'destructive';
};

type AlertConfig = {
  title: string;
  message?: string;
  buttons?: ButtonConfig[];
};

interface AlertContextType {
  showAlert: (title: string, message?: string, buttons?: ButtonConfig[]) => void;
}

const AlertContext = createContext<AlertContextType | undefined>(undefined);

const DEEP_BLUE = '#003366';
const GOLD = '#FFD700';

export function CustomAlertProvider({ children }: { children: ReactNode }) {
  const [isVisible, setIsVisible] = useState(false);
  const [config, setConfig] = useState<AlertConfig | null>(null);
  const [scaleValue] = useState(new Animated.Value(0.8));
  const [opacityValue] = useState(new Animated.Value(0));

  const showAlert = (title: string, message?: string, buttons?: ButtonConfig[]) => {
    setConfig({ title, message, buttons: buttons && buttons.length > 0 ? buttons : [{ text: 'OK' }] });
    setIsVisible(true);
    
    Animated.parallel([
      Animated.spring(scaleValue, {
        toValue: 1,
        friction: 6,
        tension: 40,
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.timing(opacityValue, {
        toValue: 1,
        duration: 200,
        useNativeDriver: Platform.OS !== 'web',
      })
    ]).start();
  };

  const hideAlert = (callback?: () => void) => {
    Animated.parallel([
      Animated.timing(scaleValue, {
        toValue: 0.9,
        duration: 150,
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.timing(opacityValue, {
        toValue: 0,
        duration: 150,
        useNativeDriver: Platform.OS !== 'web',
      })
    ]).start(() => {
      setIsVisible(false);
      setConfig(null);
      if (callback) callback();
    });
  };

  useEffect(() => {
    // Override Native Alert.alert globally
    Alert.alert = (title: string, message?: string, buttons?: any[]) => {
      showAlert(title, message, buttons);
    };

    // Override web window.alert globally
    if (Platform.OS === 'web') {
      window.alert = (message: string) => {
        // Try to parse out titles if it's formatted as "Title\nMessage"
        const parts = message?.toString().split('\n');
        if (parts && parts.length > 1 && parts[0].length < 30) {
           showAlert(parts[0], parts.slice(1).join('\n'));
        } else {
           showAlert('Notification', message);
        }
      };
    }
  }, []);

  return (
    <AlertContext.Provider value={{ showAlert }}>
      {children}
      {isVisible && config && (
        <Modal
          transparent
          visible={isVisible}
          animationType="none"
          onRequestClose={() => hideAlert()}
        >
          <Animated.View style={[styles.overlay, { opacity: opacityValue }]}>
            {Platform.OS === 'web' ? (
              <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.3)', backdropFilter: 'blur(5px)' } as any]} />
            ) : (
              <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
            )}
            
            <Animated.View style={[styles.alertBox, { transform: [{ scale: scaleValue }] }]}>
              
              {/* Header Icon based on title heuristics */}
              <View style={[styles.iconContainer, 
                config.title.toLowerCase().includes('error') || config.title.toLowerCase().includes('fail') ? styles.iconError :
                config.title.toLowerCase().includes('success') ? styles.iconSuccess :
                config.title.toLowerCase().includes('delete') || config.title.toLowerCase().includes('remove') ? styles.iconWarning :
                styles.iconInfo
              ]}>
                <Ionicons 
                  name={
                    config.title.toLowerCase().includes('error') || config.title.toLowerCase().includes('fail') ? "close" :
                    config.title.toLowerCase().includes('success') ? "checkmark" : 
                    config.title.toLowerCase().includes('delete') || config.title.toLowerCase().includes('remove') ? "warning" :
                    "information"
                  } 
                  size={32} 
                  color="#FFF" 
                />
              </View>

              <Text style={styles.title}>{config.title}</Text>
              {config.message ? <Text style={styles.message}>{config.message}</Text> : null}

              <View style={[
                styles.buttonContainer, 
                config.buttons && config.buttons.length > 2 ? styles.buttonContainerVertical : styles.buttonContainerHorizontal
              ]}>
                {config.buttons?.map((btn, index) => {
                  const isDestructive = btn.style === 'destructive' || btn.text?.toLowerCase() === 'delete' || btn.text?.toLowerCase() === 'remove';
                  const isCancel = btn.style === 'cancel' || btn.text?.toLowerCase() === 'cancel';

                  return (
                    <TouchableOpacity
                      key={index}
                      style={[
                        styles.button,
                        config.buttons && config.buttons.length > 2 ? styles.buttonVertical : styles.buttonHorizontal,
                        isDestructive ? styles.buttonDestructive : 
                        isCancel ? styles.buttonCancel : styles.buttonPrimary
                      ]}
                      onPress={() => {
                        hideAlert(btn.onPress);
                      }}
                    >
                      <Text style={[
                        styles.buttonText,
                        isDestructive ? styles.buttonTextDestructive : 
                        isCancel ? styles.buttonTextCancel : styles.buttonTextPrimary
                      ]}>
                        {btn.text || 'OK'}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

            </Animated.View>
          </Animated.View>
        </Modal>
      )}
    </AlertContext.Provider>
  );
}

export const useCustomAlert = () => {
  const context = useContext(AlertContext);
  if (context === undefined) {
    throw new Error('useCustomAlert must be used within a CustomAlertProvider');
  }
  return context;
};

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill as any,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    zIndex: 99999,
  },
  alertBox: {
    width: '85%',
    maxWidth: 400,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    paddingTop: 40, // Space for the popped out icon
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
    marginTop: 40,
  },
  iconContainer: {
    position: 'absolute',
    top: -32,
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
    borderWidth: 4,
    borderColor: '#FFFFFF',
  },
  iconInfo: {
    backgroundColor: DEEP_BLUE,
  },
  iconSuccess: {
    backgroundColor: '#10B981',
  },
  iconError: {
    backgroundColor: '#EF4444',
  },
  iconWarning: {
    backgroundColor: '#F59E0B',
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 8,
    textAlign: 'center',
  },
  message: {
    fontSize: 15,
    color: '#4B5563',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  buttonContainer: {
    width: '100%',
    justifyContent: 'space-between',
    gap: 12,
  },
  buttonContainerHorizontal: {
    flexDirection: 'row',
  },
  buttonContainerVertical: {
    flexDirection: 'column',
  },
  button: {
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonHorizontal: {
    flex: 1,
  },
  buttonVertical: {
    width: '100%',
  },
  buttonPrimary: {
    backgroundColor: DEEP_BLUE,
  },
  buttonDestructive: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#EF4444',
  },
  buttonCancel: {
    backgroundColor: '#F3F4F6',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  buttonTextPrimary: {
    color: '#FFF',
  },
  buttonTextDestructive: {
    color: '#EF4444',
  },
  buttonTextCancel: {
    color: '#4B5563',
  },
});
