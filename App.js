// App.js
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import Index from './comp/Index';

export default function App() {
  return (
    <NavigationContainer>
      <StatusBar style="auto" />
      <Index />
    </NavigationContainer>
  );
}
