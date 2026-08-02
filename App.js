import React, { useState, useEffect } from 'react';
import { View, Text, ActivityIndicator, StyleSheet, TouchableOpacity } from 'react-native';
import { db, auth } from './src/config/firebase';
import { doc, onSnapshot } from 'firebase/firestore';
import { onAuthStateChanged, signOut, signInAnonymously } from 'firebase/auth';

import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';

import RegistrationScreen from './src/screens/RegistrationScreen';
import EmergencyScreen from './src/screens/EmergencyScreen';
import ChoiceScreen from './src/screens/ChoiceScreen';
import HospitalListScreen from './src/screens/HospitalListScreen';

const Stack = createStackNavigator();

export default function App() {
  const [status, setStatus] = useState('loading');
  const [reason, setReason] = useState('');
  const [user, setUser] = useState(null);

  useEffect(() => {
    signInAnonymously(auth)
      .then(() => console.log("Anonymous session started"))
      .catch((err) => console.error("Session failed:", err.message));

    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (!currentUser) setStatus('unregistered');
    });

    return () => unsubscribeAuth();
  }, []);

  useEffect(() => {
    if (!user) return;

    const unsubscribeDoc = onSnapshot(doc(db, 'drivers', user.uid), (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        if (data.isVerified) {
          setStatus('verified');
        } else if (data.status === 'rejected') {
          setStatus('rejected');
          setReason(data.rejectionReason || "Documents could not be verified.");
        } else {
          setStatus('pending');
        }
      } else {
        setStatus('unregistered');
      }
    }, (error) => {
      console.error("Firestore Error:", error);
    });

    return () => unsubscribeDoc();
  }, [user]);

  if (status === 'loading') {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#DC2626" />
        <Text style={{ marginTop: 10 }}>Connecting to Golden Hour...</Text>
      </View>
    );
  }

  if (status === 'pending') {
    return (
      <View style={styles.center}>
        <Text style={styles.icon}>⏳</Text>
        <Text style={styles.title}>Approval Pending</Text>
        <Text style={styles.text}>Your Punjab registration is under review by the admin.</Text>
        <TouchableOpacity onPress={() => signOut(auth)} style={styles.buttonSecondary}>
          <Text style={styles.buttonTextSecondary}>Cancel / Sign Out</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (status === 'rejected') {
    return (
      <View style={styles.center}>
        <Text style={styles.icon}>❌</Text>
        <Text style={[styles.title, { color: '#DC2626' }]}>Application Rejected</Text>
        <Text style={styles.reasonText}>Reason: {reason}</Text>
        <TouchableOpacity onPress={() => setStatus('unregistered')} style={styles.buttonPrimary}>
          <Text style={styles.buttonText}>Try Again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (status === 'verified') {
    return (
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Emergency" component={EmergencyScreen} />
          <Stack.Screen name="ChoiceScreen" component={ChoiceScreen} />
          <Stack.Screen name="HospitalList" component={HospitalListScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    );
  }

  return <RegistrationScreen />;
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 30, backgroundColor: '#fff' },
  icon: { fontSize: 60, marginBottom: 20 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#1E293B', textAlign: 'center' },
  text: { fontSize: 16, color: '#64748B', textAlign: 'center', marginTop: 10, lineHeight: 22 },
  reasonText: { backgroundColor: '#FEF2F2', padding: 15, borderRadius: 10, color: '#991B1B', marginTop: 20, textAlign: 'center' },
  buttonPrimary: { backgroundColor: '#DC2626', paddingVertical: 15, paddingHorizontal: 40, borderRadius: 12, marginTop: 30 },
  buttonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  buttonSecondary: { marginTop: 40 },
  buttonTextSecondary: { color: '#2563EB', fontWeight: '600' }
});