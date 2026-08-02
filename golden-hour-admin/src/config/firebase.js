import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// Your professional Golden Hour Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCi-I_yMRkI7NL7Jj4f5FafP4pgWsG-fNY",
  authDomain: "golden-hour-52af6.firebaseapp.com",
  projectId: "golden-hour-52af6",
  storageBucket: "golden-hour-52af6.firebasestorage.app",
  messagingSenderId: "804322069571",
  appId: "1:804322069571:web:b62c3849013cebe5e898f6",
  measurementId: "G-EV3TVJV3Y6"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Export these for use in your screens
export const db = getFirestore(app);      // The Database (for driver text info)
export const storage = getStorage(app);   // The File Cabinet (for Aadhaar/ID photos)