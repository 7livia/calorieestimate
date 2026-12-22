// screens/FoodAnalysisScreenWrapper.tsx
// Connects react-navigation to FoodAnalysisScreen.
// On completion it saves the meal itself, then returns to the Home tab.
// (Saving here instead of passing the result through route params means a
// meal can never be saved twice, and Home/History just reload on focus.)

import React, { useCallback, useRef } from 'react';
import { Alert } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import FoodAnalysisScreen from '../FoodAnalysisScreen';
import type { FoodAnalysisNavigationProp, FoodAnalysisRouteProp } from '../navigation/types';
import type { FinalResult } from '../FoodAnalysisScreen';
import { saveLog } from '../utils/logStorage';

export default function FoodAnalysisScreenWrapper() {
  const navigation = useNavigation<FoodAnalysisNavigationProp>();
  const route = useRoute<FoodAnalysisRouteProp>();
  const { imagePath, detection, mealType } = route.params;
  const saving = useRef(false);

  const handleComplete = useCallback(
    async (result: FinalResult) => {
      if (saving.current) return; // ignore double taps
      saving.current = true;
      try {
        await saveLog(result, result.mealType);
        navigation.navigate('Tabs', { screen: 'Home' });
      } catch (e: any) {
        saving.current = false;
        Alert.alert('Could not save meal', String(e?.message ?? e));
      }
    },
    [navigation]
  );

  // Back to the camera so they can retake
  const handleBack = useCallback(() => navigation.goBack(), [navigation]);

  return (
    <FoodAnalysisScreen
      imagePath={imagePath}
      detection={detection}
      initialMealType={mealType}
      onComplete={handleComplete}
      onBack={handleBack}
    />
  );
}
