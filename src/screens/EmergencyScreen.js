import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet, View, Text, TouchableOpacity, Alert,
  ActivityIndicator, useColorScheme, Animated, Easing
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import { db, auth } from '../config/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

const lightColors = {
  bg: '#FFFFFF',
  card: '#F2F2F7',
  text: '#1C1C1E',
  secondary: '#8E8E93',
  border: '#E5E5EA',
};

const darkColors = {
  bg: '#000000',
  card: '#1C1C1E',
  text: '#FFFFFF',
  secondary: '#8E8E93',
  border: '#2C2C2E',
};

function Wave({ delay }) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(anim, {
          toValue: 1,
          duration: 2800,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
        Animated.timing(anim, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  const scale = anim.interpolate({ inputRange: [0, 1], outputRange: [0.6, 2.0] });
  const opacity = anim.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.4, 0] });

  return (
    <Animated.View
      style={{
        position: 'absolute',
        width: 260,
        height: 260,
        borderRadius: 130,
        backgroundColor: '#FF3B30',
        transform: [{ scale }],
        opacity,
      }}
    />
  );
}

export default function EmergencyScreen({ navigation }) {
  const [sending, setSending] = useState(false);
  const dark = useColorScheme() === 'dark';
  const c = dark ? darkColors : lightColors;

  const handleSOS = async () => {
    setSending(true);
    try {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert("Permission Denied", "GPS is required to find hospitals.");
        setSending(false);
        return;
      }
      let location = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = location.coords;
      await addDoc(collection(db, "emergencies"), {
        driverId: auth.currentUser?.uid,
        location: { latitude, longitude },
        status: "active",
        timestamp: serverTimestamp()
      });
      navigation.navigate('ChoiceScreen', { latitude, longitude });
    } catch (error) {
      console.error("SOS Error:", error);
      Alert.alert("Error", "Could not send SOS. Check your signal and try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: c.bg }]}>
      <SafeAreaView style={styles.safeArea}>

        {/* Header */}
        <View style={styles.header}>
          <View style={[styles.statusDot, { backgroundColor: '#34C759' }]} />
          <Text style={[styles.statusText, { color: c.secondary }]}>GPS Active</Text>
        </View>

        {/* Center */}
        <View style={styles.center}>
          <View style={styles.waveContainer}>
            <Wave delay={0} />
            <Wave delay={700} />
            <Wave delay={1400} />

            <TouchableOpacity
              style={[styles.sosBtn, sending && styles.sosBtnActive]}
              onPress={handleSOS}
              disabled={sending}
              activeOpacity={0.88}
            >
              {sending ? (
                <>
                  <ActivityIndicator size="large" color="#fff" />
                  <Text style={styles.sosSubLabel}>LOCATING</Text>
                </>
              ) : (
                <>
                  <Text style={styles.sosLabel}>SOS</Text>
                  <Text style={styles.sosSubLabel}>EMERGENCY</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          <Text style={[styles.hint, { color: c.secondary }]}>
            {sending ? 'Getting your location...' : 'Press to activate emergency response'}
          </Text>
        </View>

        {/* Footer */}
        <View style={[styles.footer, { backgroundColor: c.card, borderColor: c.border }]}>
          <View style={styles.footerItem}>
            <View style={[styles.footerDot, { backgroundColor: '#34C759' }]} />
            <Text style={[styles.footerLabel, { color: c.secondary }]}>GPS Ready</Text>
          </View>
          <View style={[styles.footerDivider, { backgroundColor: c.border }]} />
          <View style={styles.footerItem}>
            <View style={[styles.footerDot, { backgroundColor: '#007AFF' }]} />
            <Text style={[styles.footerLabel, { color: c.secondary }]}>Connected</Text>
          </View>
          <View style={[styles.footerDivider, { backgroundColor: c.border }]} />
          <View style={styles.footerItem}>
            <View style={[styles.footerDot, { backgroundColor: '#FF9500' }]} />
            <Text style={[styles.footerLabel, { color: c.secondary }]}>Drivers Alerted</Text>
          </View>
        </View>

      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1, paddingHorizontal: 24 },

  header: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 8 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontSize: 13, fontWeight: '500' },

  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  waveContainer: {
    width: 360, height: 360,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 40,
  },

  sosBtn: {
    width: 260, height: 260, borderRadius: 130,
    backgroundColor: '#FF3B30',
    justifyContent: 'center', alignItems: 'center',
    shadowColor: '#FF3B30',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.55, shadowRadius: 30, elevation: 18,
    zIndex: 10,
  },
  sosBtnActive: { backgroundColor: '#CC2A21', shadowOpacity: 0.25 },

  sosLabel: { color: '#fff', fontSize: 64, fontWeight: '800', letterSpacing: 2 },
  sosSubLabel: {
    color: 'rgba(255,255,255,0.8)', fontSize: 13,
    fontWeight: '600', letterSpacing: 5, marginTop: 4,
  },

  hint: { fontSize: 14, textAlign: 'center' },

  footer: {
    flexDirection: 'row', alignItems: 'center',
    borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 1,
  },
  footerItem: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1, justifyContent: 'center' },
  footerDot: { width: 7, height: 7, borderRadius: 4 },
  footerLabel: { fontSize: 12, fontWeight: '500' },
  footerDivider: { width: 1, height: 20 },
});