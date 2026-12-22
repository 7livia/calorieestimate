// screens/CameraScreenWrapper.tsx
// Connects react-navigation to CameraRulerScreen.
// Passes the preselected meal type (if opened from a meal section) through
// to FoodAnalysis.

import React, { useCallback } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import CameraRulerScreen from '../CameraRulerScreen';
import type { CameraNavigationProp, CameraRouteProp } from '../navigation/types';
import type { DetectionResult } from '../types';

export default function CameraScreenWrapper() {
  const navigation = useNavigation<CameraNavigationProp>();
  const route = useRoute<CameraRouteProp>();
  const mealType = route.params?.mealType;

  const handleProceed = useCallback(
    (imagePath: string, detection: DetectionResult) => {
      navigation.navigate('FoodAnalysis', { imagePath, detection, mealType });
    },
    [navigation, mealType]
  );

  const handleBack = useCallback(() => navigation.goBack(), [navigation]);

  return <CameraRulerScreen onProceed={handleProceed} onBack={handleBack} />;
}
