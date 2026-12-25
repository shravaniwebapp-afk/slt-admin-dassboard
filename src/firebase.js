// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getDatabase } from "firebase/database";
import { getAuth } from "firebase/auth";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyB6OIQjpnijK5oSMXNRpCYioRtBAWI2wMo",
  authDomain: "shravaniladiestailor-4aad6.firebaseapp.com",
  projectId: "shravaniladiestailor-4aad6",
  storageBucket: "shravaniladiestailor-4aad6.firebasestorage.app",
  messagingSenderId: "613044913278",
  appId: "1:613044913278:web:04b4add3141173b29b042f",
  measurementId: "G-Q3FFGBYHMY",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Export the services you need in other files
export const db = getFirestore(app);      // Firestore Database
export const rtdb = getDatabase(app);     // Realtime Database
export const auth = getAuth(app);         // Authentication

export default app;
