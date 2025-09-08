import { Tabs } from 'expo-router';
import React from 'react';
import { Platform, Dimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HapticTab } from '@/components/HapticTab';
import { IconSymbol } from '@/components/ui/IconSymbol';
import TabBarBackground from '@/components/ui/TabBarBackground';
import { Colors } from '@/constants/Colors';
import { useColorScheme } from '@/hooks/useColorScheme';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');
const isSmallScreen = screenWidth < 375;
const isLargeScreen = screenWidth > 414;

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const insets = useSafeAreaInsets();

  // Responsive sizing based on screen dimensions
  const tabBarHeight = Math.max(70 + insets.bottom, isSmallScreen ? 75 : 85);
  const iconSize = isSmallScreen ? 22 : isLargeScreen ? 26 : 24;
  const fontSize = isSmallScreen ? 11 : isLargeScreen ? 13 : 12;
  const paddingBottom = Math.max(insets.bottom + 8, 12);
  const paddingTop = 12;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          height: tabBarHeight,
          paddingBottom,
          paddingTop,
          backgroundColor: '#ffffff',
          borderTopWidth: 1,
          borderTopColor: '#e9ecef',
          shadowColor: '#000',
          shadowOffset: {
            width: 0,
            height: -2,
          },
          shadowOpacity: 0.1,
          shadowRadius: 3,
          elevation: 5,
        },
        tabBarLabelStyle: {
          fontSize,
          fontWeight: '600',
          marginTop: 6,
          marginBottom: 2,
        },
        tabBarIconStyle: {
          marginBottom: 2,
        },
        tabBarItemStyle: {
          paddingVertical: 4,
        },
        tabBarActiveTintColor: '#3498db',
        tabBarInactiveTintColor: '#6c757d',
        tabBarAllowFontScaling: false,
        tabBarHideOnKeyboard: true,
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, focused }) => (
            <View style={{
              alignItems: 'center',
              justifyContent: 'center',
              width: iconSize + 12,
              height: iconSize + 12,
              borderRadius: (iconSize + 12) / 2,
              backgroundColor: focused ? color + '15' : 'transparent',
            }}>
              <IconSymbol 
                name={focused ? 'house.fill' : 'house'} 
                size={iconSize} 
                color={color} 
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="facerecognition"
        options={{
          title: 'Faces',
          tabBarIcon: ({ color, focused }) => (
            <View style={{
              alignItems: 'center',
              justifyContent: 'center',
              width: iconSize + 12,
              height: iconSize + 12,
              borderRadius: (iconSize + 12) / 2,
              backgroundColor: focused ? color + '15' : 'transparent',
            }}>
              <IconSymbol 
                name={focused ? 'person.crop.circle.fill' : 'person.crop.circle'} 
                size={iconSize} 
                color={color} 
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="chatbot"
        options={{
          title: 'Chat',
          tabBarIcon: ({ color, focused }) => (
            <View style={{
              alignItems: 'center',
              justifyContent: 'center',
              width: iconSize + 12,
              height: iconSize + 12,
              borderRadius: (iconSize + 12) / 2,
              backgroundColor: focused ? color + '15' : 'transparent',
            }}>
              <IconSymbol 
                name={focused ? 'message.fill' : 'message'} 
                size={iconSize} 
                color={color} 
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          href: null, // Hide this tab
        }}
      />
    </Tabs>
  );
}
