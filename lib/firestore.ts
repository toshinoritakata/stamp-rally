import {
  collection, doc, getDocs, getDoc, setDoc, addDoc,
  updateDoc, deleteDoc, query, orderBy, serverTimestamp,
  runTransaction,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from './firebase';
import type { Spot, CollectedStamp, AppUser } from '@/types';

// ── Spot ────────────────────────────────────────────────────

export async function getSpots(): Promise<Spot[]> {
  const q = query(collection(db, 'spots'), orderBy('order', 'asc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Spot));
}

export async function getSpot(spotId: string): Promise<Spot | null> {
  const snap = await getDoc(doc(db, 'spots', spotId));
  return snap.exists() ? ({ id: snap.id, ...snap.data() } as Spot) : null;
}

export async function createSpot(
  data: Omit<Spot, 'id' | 'createdAt'>
): Promise<string> {
  const ref_ = await addDoc(collection(db, 'spots'), {
    ...data,
    createdAt: serverTimestamp(),
  });
  return ref_.id;
}

export async function updateSpot(
  spotId: string,
  data: Partial<Omit<Spot, 'id' | 'createdAt'>>
): Promise<void> {
  await updateDoc(doc(db, 'spots', spotId), data);
}

export async function deleteSpot(spotId: string): Promise<void> {
  await deleteDoc(doc(db, 'spots', spotId));
}

// ── Stamp ────────────────────────────────────────────────────

export async function getCollectedStamps(userId: string): Promise<CollectedStamp[]> {
  const snap = await getDocs(collection(db, 'stamps', userId, 'collected'));
  return snap.docs.map((d) => d.data() as CollectedStamp);
}

export async function collectStamp(
  userId: string,
  spot: Spot,
  userLat: number,
  userLng: number
): Promise<void> {
  const stampRef = doc(db, 'stamps', userId, 'collected', spot.id);
  await runTransaction(db, async (tx) => {
    const existing = await tx.get(stampRef);
    if (existing.exists()) throw new Error('already_collected');
    tx.set(stampRef, {
      spotId: spot.id,
      spotName: spot.name,
      collectedAt: serverTimestamp(),
      lat: userLat,
      lng: userLng,
    });
  });
}

// ── User ────────────────────────────────────────────────────

export async function createOrUpdateUser(user: User): Promise<void> {
  const userRef = doc(db, 'users', user.uid);
  const snap = await getDoc(userRef);
  if (!snap.exists()) {
    // New user: create with isAdmin: false
    await setDoc(userRef, {
      displayName: user.displayName ?? '',
      email: user.email ?? '',
      isAdmin: false,
      createdAt: serverTimestamp(),
    });
  } else {
    // Existing user: update profile only, never overwrite isAdmin
    await updateDoc(userRef, {
      displayName: user.displayName ?? '',
      email: user.email ?? '',
    });
  }
}

export async function getUserData(userId: string): Promise<AppUser | null> {
  const snap = await getDoc(doc(db, 'users', userId));
  return snap.exists() ? ({ uid: snap.id, ...snap.data() } as AppUser) : null;
}

// ── Storage ──────────────────────────────────────────────────

export async function uploadStampImage(
  spotId: string,
  file: File
): Promise<string> {
  const ext = file.name.split('.').pop() ?? 'jpg';
  const storageRef = ref(storage, `stamps/${spotId}/stamp.${ext}`);
  await uploadBytes(storageRef, file);
  return getDownloadURL(storageRef);
}
