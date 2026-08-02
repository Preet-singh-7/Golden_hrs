import React, { useState } from 'react';
import {
  StyleSheet, View, Text, TextInput, TouchableOpacity, Image,
  Alert, ActivityIndicator, ScrollView, useColorScheme,
  KeyboardAvoidingView, Platform
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { db, auth } from '../config/firebase';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';

const lightColors = {
  bg: '#F2F2F7',
  card: '#FFFFFF',
  text: '#1C1C1E',
  secondary: '#8E8E93',
  border: '#E5E5EA',
  placeholder: '#C7C7CC',
};

const darkColors = {
  bg: '#000000',
  card: '#1C1C1E',
  text: '#FFFFFF',
  secondary: '#8E8E93',
  border: '#2C2C2E',
  placeholder: '#48484A',
};

// ── Validation rules ──────────────────────────────────────────────
const validate = (key, value) => {
  const v = value.trim();
  switch (key) {
    case 'name':
      if (!v) return 'Name is required';
      if (v.length < 2) return 'Name must be at least 2 characters';
      return null;

    case 'phone':
      if (!v) return 'Phone number is required';
      if (!/^\+91[6-9]\d{9}$/.test(v.replace(/\s/g, '')))
        return 'Enter a valid Indian number e.g. +91 98765 43210';
      return null;

    case 'email':
      if (!v) return 'Email is required';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))
        return 'Enter a valid email address';
      return null;

    case 'idNumber':
      if (!v) return 'ID number is required';
      return null;

    case 'licenseNumber':
      if (!v) return 'License number is required';
      return null;

    case 'hospitalAddress':
      if (!v) return 'Hospital address is required';
      return null;

    case 'vehicleNumber':
      if (!v) return 'Vehicle number is required';
      // Accepts formats like PB10AB1234 or PB 10 AB 1234
      if (!/^[A-Z]{2}\s?\d{2}\s?[A-Z]{1,2}\s?\d{4}$/.test(v.toUpperCase().replace(/\s/g, ' ').trim()))
        return 'Enter a valid number e.g. PB 10 AB 1234';
      return null;

    default:
      return null;
  }
};

function CameraField({ label, c, imageUri, uploading, onCapture }) {
  return (
    <View style={[styles.cameraCard, { backgroundColor: c.card, borderColor: c.border }]}>
      <Text style={[styles.stackLabel, { color: c.secondary }]}>{label}</Text>
      <TouchableOpacity
        style={[styles.uploadBox, { borderColor: c.border, backgroundColor: c.bg }]}
        activeOpacity={0.7}
        onPress={onCapture}
        disabled={uploading}
      >
        {uploading ? (
          <ActivityIndicator color={c.secondary} />
        ) : imageUri ? (
          <Image source={{ uri: imageUri }} style={styles.previewImage} />
        ) : (
          <Text style={[styles.uploadText, { color: c.secondary }]}>Tap to take photo</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

// ── Field definitions ─────────────────────────────────────────────
const FIELDS = [
  { key: 'name',            label: 'Full Name',        placeholder: 'Enter your NAME',         keyboard: 'default',       capitalize: 'words' },
  { key: 'phone',           label: 'Phone Number',     placeholder: '+91 1234567890',          keyboard: 'phone-pad',     capitalize: 'none' },
  { key: 'email',           label: 'Email',            placeholder: 'you@example.com',         keyboard: 'email-address', capitalize: 'none' },
  { key: 'idNumber',        label: 'ID Number',        placeholder: 'Government ID number',    keyboard: 'default',       capitalize: 'characters' },
  { key: 'licenseNumber',   label: 'License Number',   placeholder: 'PB-0000000000000',        keyboard: 'default',       capitalize: 'characters' },
  { key: 'hospitalAddress', label: 'Hospital Address', placeholder: 'Hospital name & address', keyboard: 'default',       capitalize: 'words', multiline: true },
  { key: 'vehicleNumber',   label: 'Vehicle Number',   placeholder: 'PB 00 AB 0000',           keyboard: 'default',       capitalize: 'characters' },
];

// ── Main component ────────────────────────────────────────────────
export default function RegistrationScreen() {
  const [form, setForm]     = useState({ name: '', phone: '', email: '', idNumber: '', licenseNumber: '', hospitalAddress: '', vehicleNumber: '' });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [loading, setLoading] = useState(false);

  // Photo upload state
  const [photos, setPhotos] = useState({ idPhoto: null, vehiclePhoto: null, aadharPhoto: null });
  const [uploadingKey, setUploadingKey] = useState(null);

  const dark = useColorScheme() === 'dark';
  const c = dark ? darkColors : lightColors;

  // Validate a single field when user leaves it (only if they typed something wrong)
  const handleBlur = (key) => {
    const error = validate(key, form[key]);
    // Only show error on blur if field was actually touched and has content or an error
    if (touched[key]) {
      setErrors(prev => ({ ...prev, [key]: error }));
    }
  };

  const handleChange = (key, val) => {
    setForm(prev => ({ ...prev, [key]: val }));
    setTouched(prev => ({ ...prev, [key]: true }));
    // Clear error as user types if it was previously showing
    if (errors[key]) {
      const error = validate(key, val);
      setErrors(prev => ({ ...prev, [key]: error }));
    }
  };

  // Uploads a photo to Cloudinary (free tier, no card required) and returns its hosted URL
  const uploadImageAsync = async (uri) => {
    const formData = new FormData();
    formData.append('file', {
      uri,
      type: 'image/jpeg',
      name: 'upload.jpg',
    });
    formData.append('upload_preset', process.env.EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET);

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME}/image/upload`,
      { method: 'POST', body: formData }
    );

    const data = await response.json();
    if (!data.secure_url) throw new Error('Cloudinary upload failed');
    return data.secure_url;
  };

  const handleCapture = async (key) => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Camera permission needed', 'Please enable camera access in Settings to upload verification photos.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({ quality: 0.5 });
    if (result.canceled) return;

    const uri = result.assets[0].uri;
    setUploadingKey(key);
    try {
      const downloadUrl = await uploadImageAsync(uri);
      setPhotos(prev => ({ ...prev, [key]: downloadUrl }));
    } catch (error) {
      console.error('Photo upload failed:', error);
      Alert.alert('Upload failed', 'Could not upload photo. Please try again.');
    } finally {
      setUploadingKey(null);
    }
  };

  const handleSubmit = async () => {
    // Validate all fields on submit
    const newErrors = {};
    let hasError = false;
    FIELDS.forEach(({ key }) => {
      const error = validate(key, form[key]);
      if (error) { newErrors[key] = error; hasError = true; }
    });

    if (hasError) {
      setErrors(newErrors);
      // Mark all as touched so errors show
      const allTouched = {};
      FIELDS.forEach(({ key }) => { allTouched[key] = true; });
      setTouched(allTouched);
      return;
    }

    if (!photos.idPhoto || !photos.vehiclePhoto || !photos.aadharPhoto) {
      Alert.alert('Photos required', 'Please capture all three verification photos before submitting.');
      return;
    }

    setLoading(true);
    try {
      await setDoc(doc(db, "drivers", auth.currentUser.uid), {
        uid: auth.currentUser.uid,
        ...form,
        idPhotoUrl: photos.idPhoto,
        vehiclePhotoUrl: photos.vehiclePhoto,
        aadharPhotoUrl: photos.aadharPhoto,
        isVerified: false,
        status: 'pending',
        createdAt: serverTimestamp(),
      });
      Alert.alert("Submitted", "Your registration has been sent for approval.");
    } catch (error) {
      console.error("Registration error:", error);
      Alert.alert("Error", "Could not submit. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const hasError = (key) => touched[key] && errors[key];

  return (
    <View style={[styles.container, { backgroundColor: c.bg }]}>
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

            {/* Title */}
            <View style={styles.header}>
              <Text style={[styles.welcome, { color: c.secondary }]}>welcome to,</Text>
              <Text style={[styles.title, { color: c.text }]}>Golden Hour</Text>
            </View>

            {/* Text fields */}
            <View style={[styles.group, { backgroundColor: c.card, borderColor: c.border }]}>
              {FIELDS.map((field, index) => (
                <View key={field.key}>
                  <View style={styles.fieldBlock}>
                    <Text style={[styles.stackLabel, { color: c.secondary }]}>{field.label}</Text>
                    <TextInput
                      style={[
                        styles.stackInput,
                        { color: c.text },
                        field.multiline && styles.multiline,
                        hasError(field.key) && styles.inputError,
                      ]}
                      placeholder={field.placeholder}
                      placeholderTextColor={c.placeholder}
                      keyboardType={field.keyboard}
                      autoCapitalize={field.capitalize}
                      multiline={field.multiline || false}
                      numberOfLines={field.multiline ? 2 : 1}
                      value={form[field.key]}
                      onChangeText={v => handleChange(field.key, v)}
                      onBlur={() => handleBlur(field.key)}
                    />
                    {hasError(field.key) && (
                      <Text style={styles.errorText}>{errors[field.key]}</Text>
                    )}
                  </View>
                  {index < FIELDS.length - 1 && (
                    <View style={[styles.sep, { backgroundColor: hasError(field.key) ? '#FF3B3020' : c.border }]} />
                  )}
                </View>
              ))}
            </View>

            {/* Camera upload fields */}
            <CameraField
              label="ID Photo"
              c={c}
              imageUri={photos.idPhoto}
              uploading={uploadingKey === 'idPhoto'}
              onCapture={() => handleCapture('idPhoto')}
            />
            <CameraField
              label="Vehicle Photo"
              c={c}
              imageUri={photos.vehiclePhoto}
              uploading={uploadingKey === 'vehiclePhoto'}
              onCapture={() => handleCapture('vehiclePhoto')}
            />
            <CameraField
              label="Aadhar Card"
              c={c}
              imageUri={photos.aadharPhoto}
              uploading={uploadingKey === 'aadharPhoto'}
              onCapture={() => handleCapture('aadharPhoto')}
            />

            {/* Submit */}
            <TouchableOpacity
              style={[styles.submitBtn, loading && { opacity: 0.7 }]}
              onPress={handleSubmit}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading
                ? <ActivityIndicator color="#fff" />
                : <Text style={styles.submitText}>Sign in</Text>
              }
            </TouchableOpacity>

          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1, paddingHorizontal: 20 },
  scroll: { paddingBottom: 50 },

  header: { paddingTop: 16, marginBottom: 28 },
  welcome: { fontSize: 16, fontWeight: '500' },
  title: { fontSize: 38, fontWeight: '800', letterSpacing: -1, marginTop: 2 },

  group: { borderRadius: 16, borderWidth: 1, overflow: 'hidden', marginBottom: 12 },

  fieldBlock: { paddingHorizontal: 16, paddingVertical: 12 },

  stackLabel: { fontSize: 12, fontWeight: '600', letterSpacing: 0.2, marginBottom: 5 },

  stackInput: { fontSize: 16 },

  inputError: { color: '#FF3B30' },

  multiline: { minHeight: 44, textAlignVertical: 'top' },

  sep: { height: 1, marginHorizontal: 16 },

  errorText: {
    color: '#FF3B30', fontSize: 12,
    fontWeight: '500', marginTop: 5,
  },

  cameraCard: { borderRadius: 16, borderWidth: 1, paddingHorizontal: 16, paddingVertical: 12, marginBottom: 12 },
  uploadBox: { borderWidth: 1, borderStyle: 'dashed', borderRadius: 10, paddingVertical: 18, alignItems: 'center', marginTop: 8 },
  uploadText: { fontSize: 14, fontWeight: '500' },
  previewImage: { width: '100%', height: 120, borderRadius: 8, resizeMode: 'cover' },

  submitBtn: {
    backgroundColor: '#FF3B30', borderRadius: 14,
    padding: 16, alignItems: 'center', marginTop: 8,
    shadowColor: '#FF3B30', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 10, elevation: 6,
  },
  submitText: { color: '#fff', fontSize: 17, fontWeight: '600' },
});