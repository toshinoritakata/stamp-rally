'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';
import { createSpot } from '@/lib/firestore';

const MINATO_SPOTS = [
  {
    name: '東京タワー',
    description: '港区のシンボル。高さ333mの電波塔。',
    lat: 35.65861,
    lng: 139.74543,
    radius: 100,
    order: 1,
    stampImageUrl: '',
  },
  {
    name: '増上寺',
    description: '徳川家の菩提寺。東京タワーと並ぶ絶景スポット。',
    lat: 35.65583,
    lng: 139.74549,
    radius: 80,
    order: 2,
    stampImageUrl: '',
  },
  {
    name: '芝公園',
    description: '都内最古の公園のひとつ。東京タワーを望む緑豊かな公園。',
    lat: 35.65647,
    lng: 139.74780,
    radius: 100,
    order: 3,
    stampImageUrl: '',
  },
  {
    name: '六本木ヒルズ',
    description: '森ビルが開発した複合施設。展望台・美術館・レストランが集まる。',
    lat: 35.66038,
    lng: 139.72917,
    radius: 100,
    order: 4,
    stampImageUrl: '',
  },
  {
    name: '国立新美術館',
    description: '六本木に位置する日本最大級の展示スペースを持つ美術館。',
    lat: 35.66511,
    lng: 139.72685,
    radius: 80,
    order: 5,
    stampImageUrl: '',
  },
  {
    name: '麻布十番',
    description: '下町情緒と高級感が混在する人気の商店街エリア。',
    lat: 35.65564,
    lng: 139.73729,
    radius: 100,
    order: 6,
    stampImageUrl: '',
  },
  {
    name: '虎ノ門ヒルズ',
    description: '再開発が進む虎ノ門エリアのランドマーク超高層ビル。',
    lat: 35.66698,
    lng: 139.74944,
    radius: 80,
    order: 7,
    stampImageUrl: '',
  },
  {
    name: 'アークヒルズ',
    description: '赤坂・六本木エリアの複合施設。サントリーホールが併設。',
    lat: 35.67094,
    lng: 139.73929,
    radius: 80,
    order: 8,
    stampImageUrl: '',
  },
];

export default function SeedPage() {
  const { appUser, loading } = useAuth();
  const router = useRouter();
  const [status, setStatus] = useState<string[]>([]);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);

  if (loading) return null;
  if (!appUser?.isAdmin) {
    router.replace('/map');
    return null;
  }

  const handleSeed = async () => {
    setRunning(true);
    setStatus([]);
    for (const spot of MINATO_SPOTS) {
      try {
        await createSpot(spot);
        setStatus((prev) => [...prev, `✓ ${spot.name}`]);
      } catch (err) {
        setStatus((prev) => [...prev, `✗ ${spot.name}: ${err instanceof Error ? err.message : 'エラー'}`]);
      }
    }
    setRunning(false);
    setDone(true);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-8 gap-6">
      <div className="bg-white border border-gray-200 rounded-xl p-6 max-w-md w-full shadow-sm space-y-4">
        <h1 className="text-lg font-bold text-gray-900">港区スポット 一括登録</h1>
        <p className="text-sm text-gray-500">
          以下の {MINATO_SPOTS.length} スポットを Firestore に登録します。
          既存のスポットは削除されません。
        </p>
        <ul className="text-sm text-gray-700 space-y-1">
          {MINATO_SPOTS.map((s) => (
            <li key={s.name}>・{s.name}</li>
          ))}
        </ul>

        {status.length > 0 && (
          <ul className="text-sm space-y-1 font-mono">
            {status.map((line, i) => (
              <li key={i} className={line.startsWith('✓') ? 'text-green-700' : 'text-red-700'}>
                {line}
              </li>
            ))}
          </ul>
        )}

        {done ? (
          <button
            onClick={() => router.push('/admin')}
            className="w-full py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
          >
            管理画面へ戻る
          </button>
        ) : (
          <button
            onClick={handleSeed}
            disabled={running}
            className="w-full py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors disabled:opacity-50"
          >
            {running ? '登録中...' : '登録する'}
          </button>
        )}
      </div>
    </div>
  );
}
