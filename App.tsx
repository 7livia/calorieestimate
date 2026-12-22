// App.tsx
// Root of the app. Sets up react-navigation's NavigationContainer
// and renders the RootNavigator.

import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StyleSheet } from 'react-native';
import { RootNavigator } from './src/navigation/RootNavigator';

// Navigation theme — keeps the background consistent during transitions
const NAV_THEME = {
  dark: true,
  colors: {
    primary: '#c084fc',
    background: '#0f0b16',
    card: '#0f0b16',
    text: '#ffffff',
    border: 'rgba(255,255,255,0.08)',
    notification: '#c084fc',
  },
};

export default function App() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <NavigationContainer theme={NAV_THEME}>
        <RootNavigator />
      </NavigationContainer>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
