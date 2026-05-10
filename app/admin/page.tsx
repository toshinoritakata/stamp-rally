'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import NavBar from '@/components/NavBar';
import AdminSpotForm from '@/components/AdminSpotForm';
import { useAuth } from '@/components/AuthProvider';
import { getSpots, deleteSpot } from '@/lib/firestore';
import type { Spot } from '@/types';

export default function AdminPage() {
  const { appUser, loading } = useAuth();
  const router = useRouter();
  // undefined = not yet loaded; [] = loaded with no spots
  const [spots, setSpots] = useState<Spot[] | undefined>(undefined);
  const [editingSpot, setEditingSpot] = useState<Spot | undefined>(undefined);
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState('');
  const loadingSpots = spots === undefined;

  useEffect(() => {
    if (!loading && !appUser?.isAdmin) {
      router.replace('/map');
    }
  }, [appUser, loading, router]);

  // Refresh from event handlers (delete/save) — no sync setState in effect
  const refreshSpots = useCallback(async () => {
    setSpots(await getSpots());
  }, []);

  // Initial load: setState is deferred into the Promise callback
  useEffect(() => {
    if (!appUser?.isAdmin) return;
    let cancelled = false;
    getSpots().then((s) => {
      if (!cancelled) setSpots(s);
    });
    return () => { cancelled = true; };
  }, [appUser?.isAdmin]);

  const handleDelete = async (spot: Spot) => {
    if (!confirm(`「${spot.name}」を削除しますか？`)) return;
    setDeletingId(spot.id);
    setDeleteError('');
    try {
      await deleteSpot(spot.id);
      await refreshSpots();
    } catch {
      setDeleteError(`「${spot.name}」の削除に失敗しました。`);
    } finally {
      setDeletingId(null);
    }
  };

  const openCreate = () => { setEditingSpot(undefined); setShowForm(true); };
  const openEdit = (spot: Spot) => { setEditingSpot(spot); setShowForm(true); };
  const closeForm = () => { setShowForm(false); setEditingSpot(undefined); };
  const handleSaved = () => { closeForm(); void refreshSpots(); };

  if (loading || !appUser?.isAdmin) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen">
      <NavBar />
      <main className="flex-1 max-w-3xl mx-auto w-full px-4 py-6 space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-gray-900">スポット管理</h1>
          <button
            onClick={openCreate}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
          >
            ＋ スポットを追加
          </button>
        </div>

        {deleteError && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
            {deleteError}
          </div>
        )}

        {/* Form panel */}
        {showForm && (
          <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
            <h2 className="font-semibold text-gray-800 mb-4">
              {editingSpot ? 'スポットを編集' : '新しいスポットを作成'}
            </h2>
            <AdminSpotForm
              spot={editingSpot}
              nextOrder={spots?.length ?? 0}
              onSave={handleSaved}
              onCancel={closeForm}
            />
          </div>
        )}

        {/* Spot list */}
        {loadingSpots ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : spots.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <div className="text-4xl mb-2">📍</div>
            <p>スポットがまだありません。<br />「＋ スポットを追加」から作成してください。</p>
          </div>
        ) : (
          <div className="space-y-2">
            {spots.map((spot) => (
              <div
                key={spot.id}
                className="bg-white border border-gray-200 rounded-xl px-4 py-3 flex items-center gap-3 shadow-sm"
              >
                {spot.stampImageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={spot.stampImageUrl} alt="" className="w-10 h-10 rounded-lg object-cover shrink-0" />
                ) : (
                  <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600 text-lg shrink-0">
                    📍
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 truncate">{spot.name}</p>
                  <p className="text-xs text-gray-500">
                    {spot.lat.toFixed(5)}, {spot.lng.toFixed(5)} ／ 半径 {spot.radius}m
                  </p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button
                    onClick={() => openEdit(spot)}
                    className="px-3 py-1 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    編集
                  </button>
                  <button
                    onClick={() => handleDelete(spot)}
                    disabled={deletingId === spot.id}
                    className="px-3 py-1 text-sm border border-red-300 text-red-600 rounded-lg hover:bg-red-50 transition-colors disabled:opacity-50"
                  >
                    {deletingId === spot.id ? '削除中...' : '削除'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
