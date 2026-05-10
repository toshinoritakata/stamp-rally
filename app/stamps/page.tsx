'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import NavBar from '@/components/NavBar';
import StampCard from '@/components/StampCard';
import { useAuth } from '@/components/AuthProvider';
import { getSpots, getCollectedStamps } from '@/lib/firestore';
import type { Spot, CollectedStamp } from '@/types';

export default function StampsPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [spots, setSpots] = useState<Spot[]>([]);
  const [collectedStamps, setCollectedStamps] = useState<CollectedStamp[]>([]);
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

  const stampMap = new Map(collectedStamps.map((s) => [s.spotId, s]));
  const collectedCount = collectedStamps.length;
  const totalCount = spots.length;
  const progress = totalCount > 0 ? (collectedCount / totalCount) * 100 : 0;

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

  return (
    <div className="flex flex-col min-h-screen">
      <NavBar />
      <main className="flex-1 max-w-3xl mx-auto w-full px-4 py-6 space-y-6">
        {/* Progress header */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h1 className="text-lg font-bold text-gray-900">マイスタンプ帳</h1>
            <span className="text-sm font-medium text-gray-600">
              <span className="text-2xl font-bold text-blue-600">{collectedCount}</span>
              <span className="text-gray-400 mx-1">/</span>
              {totalCount} 取得済み
            </span>
          </div>

          {/* Progress bar */}
          <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-500 to-green-500 rounded-full transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>

          {totalCount > 0 && collectedCount === totalCount && (
            <p className="text-center text-green-600 font-bold text-sm">
              🎉 全スタンプ制覇おめでとうございます！
            </p>
          )}
        </div>

        {/* Stamp grid */}
        {spots.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <div className="text-4xl mb-2">🗺️</div>
            <p>スポットがまだ登録されていません。</p>
          </div>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
            {spots.map((spot) => (
              <StampCard
                key={spot.id}
                spot={spot}
                stamp={stampMap.get(spot.id) ?? null}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
