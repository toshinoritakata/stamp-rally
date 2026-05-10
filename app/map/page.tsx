'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import NavBar from '@/components/NavBar';
import { useAuth } from '@/components/AuthProvider';
import { getSpots, getCollectedStamps, collectStamp } from '@/lib/firestore';
import { getCurrentPosition, getDistanceMeters } from '@/lib/geolocation';
import type { Spot, CollectedStamp } from '@/types';

const Map = dynamic(() => import('@/components/Map'), {
  ssr: false,
  loading: () => (
    <div className="flex-1 bg-gray-100 animate-pulse flex items-center justify-center text-gray-400">
      地図を読み込み中...
    </div>
  ),
});

type ScanResult =
  | { type: 'success'; spotName: string }
  | { type: 'out_of_range' }
  | { type: 'already_collected' }
  | { type: 'error'; message: string };

export default function MapPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [spots, setSpots] = useState<Spot[]>([]);
  const [collectedStamps, setCollectedStamps] = useState<CollectedStamp[]>([]);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [locationError, setLocationError] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    if (!loading && !user) router.replace('/');
  }, [user, loading, router]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    Promise.all([getSpots(), getCollectedStamps(user.uid)])
      .then(([s, c]) => {
        if (cancelled) return;
        setSpots(s);
        setCollectedStamps(c);
      })
      .finally(() => {
        if (!cancelled) setLoadingData(false);
      });
    return () => { cancelled = true; };
  }, [user]);

  // Track user location continuously
  useEffect(() => {
    if (!navigator.geolocation) {
      // Defer to a microtask so setState happens outside the effect's sync body
      queueMicrotask(() => setLocationError(true));
      return;
    }
    const id = navigator.geolocation.watchPosition(
      (pos) => {
        setUserLocation([pos.coords.latitude, pos.coords.longitude]);
        setLocationError(false);
      },
      () => setLocationError(true),
      { enableHighAccuracy: true }
    );
    return () => navigator.geolocation.clearWatch(id);
  }, []);

  // Auto-clear scan result after 4 seconds (with proper cleanup)
  useEffect(() => {
    if (!scanResult) return;
    const timer = setTimeout(() => setScanResult(null), 4000);
    return () => clearTimeout(timer);
  }, [scanResult]);

  const handleScan = useCallback(async () => {
    if (!user) return;
    setScanning(true);
    setScanResult(null);
    try {
      // Prefer the already-acquired watchPosition result to avoid timeout on fresh GPS fix.
      // Fall back to getCurrentPosition only when watchPosition hasn't resolved yet.
      let uLat: number;
      let uLng: number;
      if (userLocation) {
        [uLat, uLng] = userLocation;
      } else {
        const coords = await getCurrentPosition();
        uLat = coords.latitude;
        uLng = coords.longitude;
      }

      const collectedIds = new Set(collectedStamps.map((s) => s.spotId));
      const uncollected = spots.filter((s) => !collectedIds.has(s.id));

      if (uncollected.length === 0) {
        setScanResult({ type: 'already_collected' });
        return;
      }

      // Find the nearest uncollected spot within its radius
      const nearest = uncollected
        .map((s) => ({ spot: s, distance: getDistanceMeters(uLat, uLng, s.lat, s.lng) }))
        .filter(({ distance, spot }) => distance <= spot.radius)
        .sort((a, b) => a.distance - b.distance)[0]?.spot;

      if (!nearest) {
        setScanResult({ type: 'out_of_range' });
        return;
      }

      await collectStamp(user.uid, nearest, uLat, uLng);
      const updated = await getCollectedStamps(user.uid);
      setCollectedStamps(updated);
      setScanResult({ type: 'success', spotName: nearest.name });
    } catch (err: unknown) {
      if (err instanceof Error && err.message === 'already_collected') {
        setScanResult({ type: 'already_collected' });
      } else {
        setScanResult({
          type: 'error',
          message: err instanceof Error ? err.message : '不明なエラーが発生しました',
        });
      }
    } finally {
      setScanning(false);
    }
  }, [user, spots, collectedStamps, userLocation]);

  if (loading || loadingData) {
    return (
      <div className="flex flex-col min-h-screen">
        <NavBar />
        <div className="flex-1 flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  const collectedCount = collectedStamps.length;
  const totalCount = spots.length;

  return (
    <div className="flex flex-col min-h-screen">
      <NavBar />
      <div className="flex-1 relative flex flex-col">
        {/* Location permission warning */}
        {locationError && (
          <div className="bg-orange-50 border-b border-orange-200 px-4 py-2 text-xs text-orange-700 text-center">
            📍 位置情報の取得に失敗しました。ブラウザの設定を確認してください。
          </div>
        )}

        {/* Map */}
        <div className="flex-1 relative">
          <div className="absolute inset-0">
            <Map
              spots={spots}
              collectedStamps={collectedStamps}
              userLocation={userLocation}
            />
          </div>
        </div>

        {/* Bottom panel */}
        <div className="bg-white border-t border-gray-200 px-4 py-3 flex flex-col gap-2">
          {scanResult && (
            <div className={`rounded-lg px-4 py-2 text-sm font-medium text-center ${
              scanResult.type === 'success'
                ? 'bg-green-100 text-green-800 border border-green-300'
                : scanResult.type === 'out_of_range'
                ? 'bg-orange-100 text-orange-800 border border-orange-300'
                : scanResult.type === 'already_collected'
                ? 'bg-blue-100 text-blue-800 border border-blue-300'
                : 'bg-red-100 text-red-800 border border-red-300'
            }`}>
              {scanResult.type === 'success' && `🎉 「${scanResult.spotName}」のスタンプを取得しました！`}
              {scanResult.type === 'out_of_range' && '📍 スポットの範囲外です。もっと近づいてください。'}
              {scanResult.type === 'already_collected' && '✓ このエリアのスタンプはすでに取得済みです。'}
              {scanResult.type === 'error' && `⚠️ ${scanResult.message}`}
            </div>
          )}

          <div className="flex items-center justify-between gap-4">
            <div className="text-sm text-gray-600">
              <span className="font-bold text-gray-900 text-base">{collectedCount}</span>
              <span className="text-gray-400 mx-1">/</span>
              <span>{totalCount}</span>
              <span className="ml-1">スタンプ取得済み</span>
            </div>
            <button
              onClick={handleScan}
              disabled={scanning}
              className="px-6 py-2.5 bg-blue-600 text-white rounded-full font-bold text-sm hover:bg-blue-700 active:scale-95 transition-all disabled:opacity-50 shadow-md"
            >
              {scanning ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  スキャン中...
                </span>
              ) : (
                '📍 スキャン'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
