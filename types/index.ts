import type { Timestamp } from 'firebase/firestore';

export interface Spot {
  id: string;
  name: string;
  description: string;
  lat: number;
  lng: number;
  radius: number;
  stampImageUrl: string;
  order: number;
  createdAt: Timestamp | null;
}

export interface CollectedStamp {
  spotId: string;
  spotName: string;
  collectedAt: Timestamp | null;
  lat: number;
  lng: number;
}

export interface AppUser {
  uid: string;
  displayName: string;
  email: string;
  isAdmin: boolean;
  createdAt: Timestamp | null;
}
