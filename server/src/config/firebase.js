const admin = require('firebase-admin');
const config = require('./index');

let initialized = false;

const initFirebase = () => {
  if (initialized || admin.apps.length > 0) return;

  if (!config.FIREBASE.projectId) {
    console.warn('[Firebase] No FIREBASE_PROJECT_ID set — Firebase auth disabled (test mode)');
    return;
  }

  admin.initializeApp({
    credential: admin.credential.cert({
      projectId: config.FIREBASE.projectId,
      clientEmail: config.FIREBASE.clientEmail,
      privateKey: config.FIREBASE.privateKey,
    }),
  });

  initialized = true;
  console.log('[Firebase] Admin SDK initialized');
};

const verifyIdToken = async (idToken) => {
  if (!initialized && admin.apps.length === 0) {
    throw new Error('Firebase not initialized');
  }
  return admin.auth().verifyIdToken(idToken);
};

const setCustomClaims = async (uid, claims) => {
  if (!initialized && admin.apps.length === 0) return;
  return admin.auth().setCustomUserClaims(uid, claims);
};

module.exports = { initFirebase, verifyIdToken, setCustomClaims };
