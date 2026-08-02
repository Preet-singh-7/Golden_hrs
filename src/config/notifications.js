import { db } from './firebase';
import { collection, getDocs } from 'firebase/firestore';

// Send SMS via Twilio
export async function sendSMSAlert(phoneNumbers, message) {
  const ACCOUNT_SID = process.env.EXPO_PUBLIC_TWILIO_ACCOUNT_SID;
  const AUTH_TOKEN = process.env.EXPO_PUBLIC_TWILIO_AUTH_TOKEN;
  const FROM_NUMBER = process.env.EXPO_PUBLIC_TWILIO_PHONE_NUMBER;

  const results = [];

  for (const number of phoneNumbers) {
    try {
      const response = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${ACCOUNT_SID}/Messages.json`,
        {
          method: 'POST',
          headers: {
            'Authorization': 'Basic ' + btoa(`${ACCOUNT_SID}:${AUTH_TOKEN}`),
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: `To=${encodeURIComponent(number)}&From=${encodeURIComponent(FROM_NUMBER)}&Body=${encodeURIComponent(message)}`
        }
      );
      const data = await response.json();
      console.log(`SMS to ${number}:`, data.status);
      results.push({ number, status: data.status });
    } catch (error) {
      console.error(`SMS error for ${number}:`, error);
    }
  }

  return results;
}

// Get all verified driver phone numbers from Firestore
export async function getDriverPhoneNumbers() {
  try {
    const driversSnapshot = await getDocs(collection(db, 'drivers'));
    const numbers = new Set(); // Auto removes duplicates

    driversSnapshot.forEach((doc) => {
      const data = doc.data();
      if (data.phone && data.isVerified) {
        let phone = data.phone.toString().trim();
        if (!phone.startsWith('+')) {
          phone = '+91' + phone;
        }
        numbers.add(phone);
      }
    });

    const uniqueNumbers = [...numbers];
    console.log('Driver numbers found:', uniqueNumbers);
    return uniqueNumbers;
  } catch (error) {
    console.error('Error getting phone numbers:', error);
    return [];
  }
}