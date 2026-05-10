# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Commands

```bash
npm run dev      # Start dev server (http://localhost:3000)
npm run build    # Production build
npm run lint     # ESLint check
```

No test suite exists yet.

## Environment setup

Copy `.env.example` to `.env.local` and fill in the Firebase project values. All vars are `NEXT_PUBLIC_FIREBASE_*`.

## Architecture

This is a GPS-based stamp rally app: users log in with Google, visit physical locations, and "scan" to collect stamps when they are within a spot's radius.

**Stack:** Next.js 16 App Router · React 19 · Firebase 12 (Auth, Firestore, Storage) · Leaflet/react-leaflet · Tailwind CSS v4

### Routing

| Route | Access | Purpose |
|---|---|---|
| `/` | Public | Login page; redirects to `/map` if authenticated |
| `/map` | Auth required | Live map + stamp scan button |
| `/stamps` | Auth required | Stamp collection progress |
| `/admin` | `isAdmin == true` | Spot CRUD management |

All protected routes redirect via `useEffect` checking `useAuth()`.

### Auth & user data

`components/AuthProvider.tsx` owns the auth state via `onAuthStateChanged`. It exposes two values via context:
- `user` — raw Firebase `User` object
- `appUser` — `AppUser` from Firestore (`users/{uid}`), which carries `isAdmin`

**Admin status is set manually in the Firebase Console** — users cannot self-escalate (enforced in both Firestore rules and `lib/firestore.ts`).

### Firestore collections

- `spots` — rally spots ordered by `order` field; admin-write, auth-read
- `stamps/{userId}/collected/{spotId}` — per-user collected stamps; owner-only read/write
- `users/{uid}` — user profile with `isAdmin`; `isAdmin` is immutable from the client

All Firestore logic lives in `lib/firestore.ts`. `lib/firebase.ts` exports `auth`, `db`, and `storage` singletons.

### Map component

`components/Map.tsx` uses Leaflet and must not be server-rendered. It is always imported with `next/dynamic` and `{ ssr: false }` (see `app/map/page.tsx`). Leaflet's default icon URLs are overridden at module load to point to unpkg CDN because the webpack asset pipeline breaks them.

### Stamp collection flow

1. User taps "Scan" on `/map`
2. App uses `navigator.geolocation.watchPosition` result (already running) or falls back to `getCurrentPosition`
3. Finds the nearest uncollected spot within its `radius` (meters), using Haversine distance from `lib/geolocation.ts`
4. Calls `collectStamp()` which uses a Firestore transaction to prevent double-collection
