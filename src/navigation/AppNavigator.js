import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import RegistrationScreen from '../screens/RegistrationScreen';
import EmergencyScreen from '../screens/EmergencyScreen';
import ChoiceScreen from '../screens/ChoiceScreen';
import HospitalListScreen from '../screens/HospitalListScreen';

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Registration" component={RegistrationScreen} />
      <Stack.Screen name="Emergency" component={EmergencyScreen} />
      <Stack.Screen name="ChoiceScreen" component={ChoiceScreen} />
      <Stack.Screen name="HospitalList" component={HospitalListScreen} />
    </Stack.Navigator>
  );
}