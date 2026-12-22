// screens/HistoryScreenWrapper.tsx
// History tab. Meals are saved by FoodAnalysis / FoodSearch directly;
// HistoryScreen reloads whenever the tab is focused.

import React, { useCallback } from 'react';
import HistoryScreen from '../HistoryScreen';
import type { LogEntry } from '../utils/logStorage';

export default function HistoryScreenWrapper() {
  const handleEntryPress = useCallback((entry: LogEntry) => {
    // TODO: meal detail screen
    console.log('Entry pressed:', entry.id);
  }, []);

  return <HistoryScreen onEntryPress={handleEntryPress} />;
}
