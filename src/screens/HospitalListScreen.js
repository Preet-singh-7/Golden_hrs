import React, { useEffect, useState } from 'react';
import {
  StyleSheet, Text, View, FlatList, ActivityIndicator,
  TouchableOpacity, Linking, Platform, useColorScheme
} from 'react-native';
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
  secondary: '#636366',
  border: '#2C2C2E',
};

export default function HospitalListScreen({ route, navigation }) {
  const { latitude, longitude, condition } = route.params || {
    latitude: 30.901, longitude: 75.857, condition: 'General'
  };

  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sendingSMS, setSendingSMS] = useState(false);
  const GEMINI_API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY;

  const dark = useColorScheme() === 'dark';
  const c = dark ? darkColors : lightColors;

  useEffect(() => { fetchHospitals(); }, []);

  const fetchHospitals = async () => {
    setLoading(true);
    const prompt = `
      Location: ${latitude}, ${longitude} (Punjab, India). Condition: ${condition}. 
      Find 3 nearest real hospitals. Return ONLY a JSON array, no extra text, no markdown: 
      [{"name": "Hospital Name", "address": "City, Punjab", "dist": "2 km"}]
    `;
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
        }
      );
      const data = await response.json();
      const rawText = data.candidates[0].content.parts[0].text;
      const cleanJson = rawText.replace(/```json|```/g, "").trim();
      setList(JSON.parse(cleanJson));
    } catch (e) {
      console.log("Gemini error:", e.message);
      setList([
        { name: "CMC Hospital", address: "Brown Road, Ludhiana", dist: "2 km" },
        { name: "Fortis Hospital", address: "Mundian Kalan, Ludhiana", dist: "4 km" },
        { name: "Deep Hospital", address: "Model Town, Ludhiana", dist: "3 km" },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const startNavigation = async (hospitalName, address) => {
    setSendingSMS(true);
    try {
      const phoneNumbers = await getDriverPhoneNumbers();
      if (phoneNumbers.length > 0) {
        const message = `GOLDEN HOUR: ${condition} emergency. Ambulance heading to ${hospitalName}. Clear the road!`;
        await sendSMSAlert(phoneNumbers, message);
        console.log('SMS sent for hospital:', hospitalName);
      }
    } catch (e) {
      console.log('SMS error:', e);
    } finally {
      setSendingSMS(false);
    }
    const query = encodeURIComponent(`${hospitalName}, ${address}`);
    const url = Platform.select({
      ios: `maps:0,0?q=${query}`,
      android: `geo:0,0?q=${query}`,
    });
    Linking.openURL(url);
  };

  return (
    <View style={[styles.container, { backgroundColor: c.bg }]}>
      <SafeAreaView style={styles.safeArea}>

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={[styles.backBtn, { backgroundColor: c.card }]}
            activeOpacity={0.7}
          >
            <Text style={[styles.backIcon, { color: c.text }]}>‹</Text>
          </TouchableOpacity>
          <View style={styles.headerText}>
            <Text style={[styles.headerTitle, { color: c.text }]}>Nearby Hospitals</Text>
            <Text style={[styles.headerSub, { color: c.secondary }]}>{condition} · Tap to navigate & alert</Text>
          </View>
        </View>

        {/* SMS banner */}
        {sendingSMS && (
          <View style={styles.smsBanner}>
            <ActivityIndicator size="small" color="#fff" />
            <Text style={styles.smsBannerText}>Sending road alerts...</Text>
          </View>
        )}

        {loading ? (
          <View style={styles.loaderContainer}>
            <ActivityIndicator size="large" color="#FF3B30" />
            <Text style={[styles.loaderText, { color: c.secondary }]}>Finding best hospitals with AI...</Text>
          </View>
        ) : (
          <FlatList
            data={list}
            keyExtractor={(_, index) => index.toString()}
            contentContainerStyle={{ paddingBottom: 40 }}
            ListHeaderComponent={
              <View style={[styles.aiTag, { backgroundColor: c.card, borderColor: c.border }]}>
                <Text style={[styles.aiTagText, { color: c.secondary }]}>✦  Sorted by AI for {condition} cases</Text>
              </View>
            }
            renderItem={({ item, index }) => (
              <TouchableOpacity
                style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}
                onPress={() => startNavigation(item.name, item.address)}
                disabled={sendingSMS}
                activeOpacity={0.75}
              >
                <View style={[styles.rank, { backgroundColor: index === 0 ? '#FF3B30' : c.bg, borderColor: index === 0 ? '#FF3B30' : c.border }]}>
                  <Text style={[styles.rankText, { color: index === 0 ? '#fff' : c.secondary }]}>{index + 1}</Text>
                </View>

                <View style={styles.info}>
                  <Text style={[styles.name, { color: c.text }]}>{item.name}</Text>
                  <Text style={[styles.address, { color: c.secondary }]}>{item.address}</Text>
                  <Text style={styles.navLabel}>Navigate & Alert →</Text>
                </View>

                <View style={styles.distBadge}>
                  <Text style={[styles.distText, { color: c.text }]}>{item.dist}</Text>
                </View>
              </TouchableOpacity>
            )}
          />
        )}

      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1, paddingHorizontal: 20 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 8, marginBottom: 20 },
  backBtn: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  backIcon: { fontSize: 26, lineHeight: 30, fontWeight: '300' },
  headerText: { flex: 1 },
  headerTitle: { fontSize: 22, fontWeight: '700', letterSpacing: -0.3 },
  headerSub: { fontSize: 13, marginTop: 2 },
  smsBanner: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: '#FF3B30', borderRadius: 12, padding: 12, marginBottom: 14,
  },
  smsBannerText: { color: '#fff', fontWeight: '600', fontSize: 14 },
  loaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16 },
  loaderText: { fontSize: 15, fontWeight: '500' },
  aiTag: {
    borderRadius: 12, borderWidth: 1, padding: 10,
    marginBottom: 16, alignItems: 'center',
  },
  aiTagText: { fontSize: 13, fontWeight: '500' },
  card: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    borderRadius: 16, borderWidth: 1, padding: 16, marginBottom: 10,
  },
  rank: {
    width: 34, height: 34, borderRadius: 17,
    justifyContent: 'center', alignItems: 'center', borderWidth: 1.5, flexShrink: 0,
  },
  rankText: { fontSize: 14, fontWeight: '700' },
  info: { flex: 1 },
  name: { fontSize: 16, fontWeight: '600' },
  address: { fontSize: 13, marginTop: 3 },
  navLabel: { color: '#FF3B30', fontSize: 12, fontWeight: '600', marginTop: 7 },
  distBadge: { alignItems: 'flex-end' },
  distText: { fontSize: 14, fontWeight: '700' },
});