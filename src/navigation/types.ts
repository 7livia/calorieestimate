// navigation/types.ts
// Single source of truth for all screen params.
//
// Structure:
//   Root stack
//   ├── Tabs (bottom bar): Home · History · Profile
//   ├── Camera          (opens over the tabs)
//   ├── FoodAnalysis
//   ├── FoodSearch
//   └── BarcodeScan

import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { CompositeNavigationProp, NavigatorScreenParams, RouteProp } from '@react-navigation/native';
import type { DetectionResult } from '../types';
import type { MealType } from '../utils/logStorage';

export type TabParamList = {
  Home: undefined;
  History: undefined;
  Profile: undefined;
};

export type RootStackParamList = {
  Tabs: NavigatorScreenParams<TabParamList> | undefined;

  // mealType: preselected when opened from a Today's meals section
  Camera: { mealType?: MealType } | undefined;

  FoodAnalysis: {
    imagePath: string;
    detection: DetectionResult;
    mealType?: MealType;
  };

  FoodSearch: { mealType?: MealType } | undefined;

  BarcodeScan: { mealType?: MealType } | undefined;
};

// Tab screens can navigate to stack screens (Camera, FoodSearch)
export type TabNavigationProp<T extends keyof TabParamList> = CompositeNavigationProp<
  BottomTabNavigationProp<TabParamList, T>,
  NativeStackNavigationProp<RootStackParamList>
>;

export type CameraNavigationProp       = NativeStackNavigationProp<RootStackParamList, 'Camera'>;
export type FoodAnalysisNavigationProp = NativeStackNavigationProp<RootStackParamList, 'FoodAnalysis'>;
export type FoodSearchNavigationProp   = NativeStackNavigationProp<RootStackParamList, 'FoodSearch'>;
export type BarcodeScanNavigationProp  = NativeStackNavigationProp<RootStackParamList, 'BarcodeScan'>;

export type CameraRouteProp       = RouteProp<RootStackParamList, 'Camera'>;
export type FoodAnalysisRouteProp = RouteProp<RootStackParamList, 'FoodAnalysis'>;
export type FoodSearchRouteProp   = RouteProp<RootStackParamList, 'FoodSearch'>;
export type BarcodeScanRouteProp  = RouteProp<RootStackParamList, 'BarcodeScan'>;
