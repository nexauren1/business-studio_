/* Public Firebase Web configuration for the Business Studio test environment. */
window.BUSINESS_STUDIO_FIREBASE_CONFIG = {
  apiKey: "AIzaSyDcIsmKkKHz9IMigh2_GWpRTjMa88t4rYQ",
  authDomain: "studio-5739835328-59443.firebaseapp.com",
  projectId: "studio-5739835328-59443",
  storageBucket: "studio-5739835328-59443.firebasestorage.app",
  messagingSenderId: "937570437367",
  appId: "1:937570437367:web:fe2394eaacc8b9c92debf2"
};
if (window.firebase && !window.firebase.apps.length) {
  window.firebase.initializeApp(window.BUSINESS_STUDIO_FIREBASE_CONFIG);
}
