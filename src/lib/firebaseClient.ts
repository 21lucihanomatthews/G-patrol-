import { initializeApp } from 'firebase/app';
import { getFirestore, collection, doc, setDoc, getDocs, getDoc, addDoc, updateDoc, deleteDoc, query, orderBy, onSnapshot } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyAkILhd18bXHyyWiJRDUfPZrqp2_gz3zBg",
  authDomain: "project-4b4106ec-d6fd-42be-a63.firebaseapp.com",
  projectId: "project-4b4106ec-d6fd-42be-a63",
  storageBucket: "project-4b4106ec-d6fd-42be-a63.firebasestorage.app",
  messagingSenderId: "254915185754",
  appId: "1:254915185754:web:3bd871cb71cbf22e865c63",
};

let app: any = null;
let db: any = null;

try {
  app = initializeApp(firebaseConfig);
  db = getFirestore(app, "ai-studio-patrolshiftmanag-b402ce24-e6a6-4c02-a05a-6b410149a7d7");
} catch (e) {
  console.error("Firebase initialization error:", e);
}

export { db };

// Firestore sync helpers for Real Users, Shifts, Profits & Proof Documents
export async function syncUserToFirestore(userData: { email: string; registeredAt: string }) {
  if (!db) return;
  try {
    const userRef = doc(db, 'users', userData.email.replace(/[^a-zA-Z0-9]/g, '_'));
    await setDoc(userRef, { ...userData, lastActive: new Date().toISOString() }, { merge: true });
  } catch (e) {
    console.error("Failed to sync user to Firestore:", e);
  }
}

export async function fetchUsersFromFirestore(): Promise<any[]> {
  if (!db) return [];
  try {
    const querySnapshot = await getDocs(collection(db, 'users'));
    return querySnapshot.docs.map(d => d.data());
  } catch (e) {
    console.error("Failed to fetch users from Firestore:", e);
    return [];
  }
}

export async function syncShiftToFirestore(shift: any) {
  if (!db) return;
  try {
    const shiftRef = doc(db, 'shifts', String(shift.id));
    await setDoc(shiftRef, shift, { merge: true });
  } catch (e) {
    console.error("Failed to sync shift:", e);
  }
}

export async function fetchShiftsFromFirestore(): Promise<any[]> {
  if (!db) return [];
  try {
    const snap = await getDocs(collection(db, 'shifts'));
    return snap.docs.map(d => d.data());
  } catch (e) {
    console.error("Failed to fetch shifts:", e);
    return [];
  }
}

export async function syncProofToFirestore(proof: any) {
  if (!db) return;
  try {
    const proofRef = doc(db, 'proofs', String(proof.id));
    await setDoc(proofRef, proof, { merge: true });
  } catch (e) {
    console.error("Failed to sync proof:", e);
  }
}

export async function fetchProofsFromFirestore(): Promise<any[]> {
  if (!db) return [];
  try {
    const snap = await getDocs(collection(db, 'proofs'));
    return snap.docs.map(d => d.data());
  } catch (e) {
    console.error("Failed to fetch proofs:", e);
    return [];
  }
}

export async function syncNotificationToFirestore(notification: any, userEmail: string) {
  if (!db) return;
  try {
    const safeEmail = userEmail.replace(/[^a-zA-Z0-9]/g, '_');
    const notifRef = doc(db, 'users', safeEmail, 'notifications', String(notification.id));
    await setDoc(notifRef, notification, { merge: true });
  } catch (e) {
    console.error("Failed to sync notification:", e);
  }
}

export async function fetchNotificationsFromFirestore(userEmail: string): Promise<any[]> {
  if (!db) return [];
  try {
    const safeEmail = userEmail.replace(/[^a-zA-Z0-9]/g, '_');
    const snap = await getDocs(collection(db, 'users', safeEmail, 'notifications'));
    return snap.docs.map(d => d.data());
  } catch (e) {
    console.error("Failed to fetch notifications:", e);
    return [];
  }
}

export function subscribeToNotifications(userEmail: string, callback: (notifications: any[]) => void): () => void {
  if (!db) return () => {};
  try {
    const safeEmail = userEmail.replace(/[^a-zA-Z0-9]/g, '_');
    const unsubscribe = onSnapshot(collection(db, 'users', safeEmail, 'notifications'), (snapshot) => {
      const notifs = snapshot.docs.map(d => d.data());
      callback(notifs);
    });
    return unsubscribe;
  } catch (e) {
    console.error("Failed to subscribe to notifications:", e);
    return () => {};
  }
}

export async function clearUsersFromFirestore() {
  if (!db) return;
  try {
    const snap = await getDocs(collection(db, 'users'));
    for (const docSnap of snap.docs) {
      await deleteDoc(docSnap.ref);
    }
  } catch (e) {
    console.error("Failed to clear users:", e);
  }
}

export async function clearShiftsFromFirestore() {
  if (!db) return;
  try {
    const snap = await getDocs(collection(db, 'shifts'));
    for (const docSnap of snap.docs) {
      await deleteDoc(docSnap.ref);
    }
  } catch (e) {
    console.error("Failed to clear shifts:", e);
  }
}

export async function clearProofsFromFirestore() {
  if (!db) return;
  try {
    const snap = await getDocs(collection(db, 'proofs'));
    for (const docSnap of snap.docs) {
      await deleteDoc(docSnap.ref);
    }
  } catch (e) {
    console.error("Failed to clear proofs:", e);
  }
}
