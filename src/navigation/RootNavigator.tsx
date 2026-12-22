// navigation/RootNavigator.tsx
// Root stack with the bottom tab bar as its first screen.
// Camera / FoodAnalysis / FoodSearch open over the tabs (no tab bar there).

import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Svg, { Path, Circle } from 'react-native-svg';
import type { RootStackParamList, TabParamList } from './types';
import { colors } from '../theme';

import HomeScreen                from '../screens/HomeScreen';
import HistoryScreenWrapper      from '../screens/HistoryScreenWrapper';
import ProfileScreen             from '../screens/ProfileScreen';
import CameraScreenWrapper       from '../screens/CameraScreenWrapper';
import FoodAnalysisScreenWrapper from '../screens/FoodAnalysisScreenWrapper';
import FoodSearchScreen          from '../screens/FoodSearchScreen';
import BarcodeScanScreen         from '../screens/BarcodeScanScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

// ─── Tab icons (SVG, no icon font needed) ──────────────────────
function TabIcon({ name, color }: { name: keyof TabParamList; color: string }) {
  const common = { stroke: color, strokeWidth: 2, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24">
      {name === 'Home' && <Path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" {...common} />}
      {name === 'History' && (
        <>
          <Circle cx={12} cy={12} r={9} {...common} />
          <Path d="M12 7v5l3 2" {...common} />
        </>
      )}
      {name === 'Profile' && (
        <>
          <Circle cx={12} cy={8} r={4} {...common} />
          <Path d="M4 21c0-4 4-6 8-6s8 2 8 6" {...common} />
        </>
      )}
    </Svg>
  );
}

function Tabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.pink,
        tabBarInactiveTintColor: colors.textFaint,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.cardBorder,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarIcon: ({ color }) => <TabIcon name={route.name} color={color} />,
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="History" component={HistoryScreenWrapper} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

export function RootNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="Tabs"
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.bg },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="Tabs" component={Tabs} options={{ animation: 'none' }} />

      <Stack.Screen
        name="Camera"
        component={CameraScreenWrapper}
        options={{ animation: 'slide_from_bottom', gestureDirection: 'vertical' }}
      />

      <Stack.Screen
        name="FoodAnalysis"
        component={FoodAnalysisScreenWrapper}
        // Prevent accidental back swipe mid-analysis
        options={{ gestureEnabled: false }}
      />

      <Stack.Screen
        name="FoodSearch"
        component={FoodSearchScreen}
        options={{ animation: 'slide_from_bottom' }}
      />

      <Stack.Screen
        name="BarcodeScan"
        component={BarcodeScanScreen}
        options={{ animation: 'slide_from_bottom' }}
      />
    </Stack.Navigator>
  );
}
