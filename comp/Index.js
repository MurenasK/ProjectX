// Index.js
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import StartScreen from './StartScreen';
import DBDetailsInputScreen from './DBDetailsInputScreen';
import DBChoices from './DBChoices';
import FilterScreen from './FilterScreen';
import FilterScreenComp from './FilterScreenComp';
import MainScreenComp from './MainScreenComp';
import OffsetScreen from './OffsetScreen';
import MainScreen from './MainScreen';
import ClockInput from './ClockInput';
import DClock from './DClock';

const Stack = createNativeStackNavigator();

export default function Index() {
  return (
    <Stack.Navigator initialRouteName="Pradžia">
      <Stack.Screen name="Pradžia" component={StartScreen} />
      <Stack.Screen
        name="Informacijos Įvestis"
        component={DBDetailsInputScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="Pasirinkimai"
        component={DBChoices}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="Filtras"
        component={FilterScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="Filtras Dalyviams"
        component={FilterScreenComp}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="Starto protokolai"
        component={MainScreenComp}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="Offsetas"
        component={OffsetScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="Pagrindinis"
        component={MainScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="ClockInput"
        component={ClockInput}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="Clock"
        component={DClock}
        options={{ headerShown: false }}
      />
    </Stack.Navigator>
  );
}
