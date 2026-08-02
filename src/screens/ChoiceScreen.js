import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Linking, Platform, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { sendSMSAlert, getDriverPhoneNumbers } from '../config/notifications';

const lightColors = {
  bg: '#F2F2F7',
  card: '#FFFFFF',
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

const CONDITIONS = [
  { emoji: '❤️', label: 'Cardiac',   color: '#FF3B30', condition: 'Cardiac' },
  { emoji: '🚗', label: 'Accident',  color: '#FF9500', condition: 'Trauma/Accident' },
  { emoji: '👶', label: 'Pediatric', color: '#34C759', condition: 'Pediatric' },
  { emoji: '⚡', label: 'Other',     color: '#8E8E93', condition: 'General Emergency' },
];

export default function ChoiceScreen({ route, navigation }) {
  const { latitude, longitude, registeredHospital } = route.params || {};
  const dark = useColorScheme() === 'dark';
  const c = dark ? darkColors : lightColors;

  const handleToYourHospital = async () => {
    const destination = registeredHospital || "Fortis Hospital, Ludhiana";
    try {
      const phoneNumbers = await getDriverPhoneNumbers();
      if (phoneNumbers.length > 0) {
        const message = `GOLDEN HOUR: Ambulance heading to ${destination}. Clear the road!`;
        await sendSMSAlert(phoneNumbers, message);
      }
    } catch (e) {
      console.log('SMS error:', e);
    }
    const url = Platform.select({
      ios: `maps:0,0?q=${encodeURIComponent(destination)}`,
      android: `geo:0,0?q=${encodeURIComponent(destination)}`,
    });
    Linking.openURL(url);
  };

  const navigateToHospitals = (condition) => {
    navigation.navigate('HospitalList', { latitude, longitude, condition });
  };

  return (
    <View style={[styles.container, { backgroundColor: c.bg }]}>
      <SafeAreaView style={styles.safeArea}>

        <View style={styles.header}>
          <Text style={[styles.title, { color: c.text }]}>Where to?</Text>
          <Text style={[styles.subtitle, { color: c.secondary }]}>Select a destination to alert drivers</Text>
        </View>

        {/* Destination group — iOS Settings-style list */}
        <View style={[styles.group, { backgroundColor: c.card, borderColor: c.border }]}>
          <TouchableOpacity style={styles.row} onPress={handleToYourHospital} activeOpacity={0.7}>
            <View style={styles.rowLeft}>
              <Text style={[styles.rowTitle, { color: c.text }]}>Your Hospital</Text>
              <Text style={[styles.rowSub, { color: c.secondary }]}>{registeredHospital || 'Fortis Hospital, Ludhiana'}</Text>
            </View>
            <Text style={[styles.chevron, { color: c.secondary }]}>›</Text>
          </TouchableOpacity>

          <View style={[styles.separator, { backgroundColor: c.border }]} />

          <TouchableOpacity style={styles.row} onPress={() => navigateToHospitals('General')} activeOpacity={0.7}>
            <View style={styles.rowLeft}>
              <Text style={[styles.rowTitle, { color: c.text }]}>Nearest Hospital</Text>
              <Text style={[styles.rowSub, { color: c.secondary }]}>AI recommended for your location</Text>
            </View>
            <Text style={[styles.chevron, { color: c.secondary }]}>›</Text>
          </TouchableOpacity>
        </View>

        {/* Emergency type */}
        <Text style={[styles.sectionLabel, { color: c.secondary }]}>EMERGENCY TYPE — OPTIONAL</Text>

        <View style={styles.grid}>
          {CONDITIONS.map((item) => (
            <TouchableOpacity
              key={item.label}
              style={[styles.condCard, { backgroundColor: c.card, borderColor: c.border }]}
              onPress={() => navigateToHospitals(item.condition)}
              activeOpacity={0.7}
            >
              <View style={[styles.condIconBg, { backgroundColor: item.color + '18' }]}>
                <Text style={styles.condEmoji}>{item.emoji}</Text>
              </View>
              <Text style={[styles.condLabel, { color: c.text }]}>{item.label}</Text>
              <Text style={[styles.condSub, { color: c.secondary }]}>Tap to route</Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={styles.cancelBtn} onPress={() => navigation.navigate('Emergency')} activeOpacity={0.7}>
          <Text style={styles.cancelText}>Cancel SOS</Text>
        </TouchableOpacity>

      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1, paddingHorizontal: 20 },
  header: { paddingTop: 12, marginBottom: 28 },
  title: { fontSize: 34, fontWeight: '700', letterSpacing: -0.5 },
  subtitle: { fontSize: 15, marginTop: 4 },
  group: { borderRadius: 16, borderWidth: 1, marginBottom: 32, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', padding: 16 },
  rowLeft: { flex: 1 },
  rowTitle: { fontSize: 16, fontWeight: '600' },
  rowSub: { fontSize: 13, marginTop: 2 },
  chevron: { fontSize: 24, fontWeight: '300', marginLeft: 8 },
  separator: { height: 1, marginHorizontal: 16 },
  sectionLabel: { fontSize: 12, fontWeight: '600', letterSpacing: 0.5, marginBottom: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 28 },
  condCard: { width: '47%', borderRadius: 16, borderWidth: 1, padding: 16, alignItems: 'flex-start' },
  condIconBg: { width: 44, height: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  condEmoji: { fontSize: 22 },
  condLabel: { fontSize: 15, fontWeight: '600' },
  condSub: { fontSize: 12, marginTop: 2 },
  cancelBtn: { alignSelf: 'center', padding: 12 },
  cancelText: { color: '#FF3B30', fontSize: 16, fontWeight: '500' },
});