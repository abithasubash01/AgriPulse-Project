
/**
 * Firebase Admin SDK initialization.
 * Uses environment variables instead of a local service-account file.
 */

const admin = require("firebase-admin");
const logger = require("../utils/logger");

let firebaseApp = null;
let firebaseAuth = null;

function initializeFirebase() {
  try {
    if (admin.apps.length > 0) {
      firebaseApp = admin.apps[0];
    } else {
      const projectId = process.env.FIREBASE_PROJECT_ID;
      const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
      const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");

      if (!projectId || !clientEmail || !privateKey) {
        logger.warn("Firebase Admin credentials are not configured");
        return null;
      }

      firebaseApp = admin.initializeApp({
        credential: admin.credential.cert({
          projectId,
          clientEmail,
          privateKey,
        }),
      });

      logger.info("Firebase Admin SDK initialized");
    }

    firebaseAuth = admin.auth(firebaseApp);
    return firebaseAuth;
  } catch (error) {
    logger.error(`Firebase initialization failed: ${error.message}`);
    return null;
  }
}

async function verifyFirebaseToken(idToken) {
  if (!firebaseAuth) {
    throw new Error("Firebase authentication is not initialized");
  }

  return firebaseAuth.verifyIdToken(idToken);
}

async function getOrCreateFirebaseUser(phone) {
  if (!firebaseAuth) {
    throw new Error("Firebase authentication is not initialized");
  }

  try {
    return await firebaseAuth.getUserByPhoneNumber(phone);
  } catch (error) {
    if (error.code === "auth/user-not-found") {
      return await firebaseAuth.createUser({ phoneNumber: phone });
    }

    throw error;
  }
}

module.exports = {
  initializeFirebase,
  verifyFirebaseToken,
  getOrCreateFirebaseUser,
};

