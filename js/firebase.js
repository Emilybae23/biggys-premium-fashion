// ==========================================
// FIREBASE CONFIGURATION
// ==========================================

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import {
  getFirestore,
  collection,
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyBvnDrHgiKmxdk6Cja6q0Wj9KqDKbUbUOc",
  authDomain: "biggys-premium-fashion.firebaseapp.com",
  projectId: "biggys-premium-fashion",
  storageBucket: "biggys-premium-fashion.firebasestorage.app",
  messagingSenderId: "1046832305312",
  appId: "1:1046832305312:web:9c7e6e7242eac0f32ba5c5",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize services
const db = getFirestore(app);
const auth = getAuth(app);

// Collection reference
const productsCollection = collection(db, "products");

console.log("Firebase initialized successfully");

// Export for use in other modules
export { app, db, auth, productsCollection };
