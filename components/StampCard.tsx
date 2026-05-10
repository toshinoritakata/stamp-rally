import { useState } from 'react';
import type { Spot, CollectedStamp } from '@/types';

interface Props {
  spot: Spot;
  stamp: CollectedStamp | null;
}

function formatDate(stamp: CollectedStamp): string {
  if (!stamp.collectedAt) return '';
  // Firestore Timestamp has .toDate(); plain Date objects also work here
  const date = typeof stamp.collectedAt.toDate === 'function'
    ? stamp.collectedAt.toDate()
    : new Date(stamp.collectedAt as unknown as number);
  return date.toLocaleDateString('ja-JP', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export default function StampCard({ spot, stamp }: Props) {
  const collected = stamp !== null;
  const [imgError, setImgError] = useState(false);

  return (
    <div className={`rounded-xl border-2 p-3 flex flex-col items-center gap-2 transition-all ${
      collected
        ? 'border-green-400 bg-green-50 shadow-sm'
        : 'border-gray-200 bg-white opacity-60'
    }`}>
      {/* Stamp image or placeholder */}
      <div className={`w-16 h-16 rounded-full flex items-center justify-center text-3xl overflow-hidden ${
        collected ? 'ring-2 ring-green-400 ring-offset-2' : ''
      }`}>
        {spot.stampImageUrl && !imgError ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={spot.stampImageUrl}
            alt={spot.name}
            className={`w-full h-full object-cover ${collected ? '' : 'grayscale'}`}
            onError={() => setImgError(true)}
          />
        ) : (
          <span className={collected ? '' : 'grayscale'}>{collected ? '🏆' : '❓'}</span>
        )}
      </div>

      {/* Spot name */}
      <p className="text-xs font-semibold text-center text-gray-800 leading-tight line-clamp-2">
        {spot.name}
      </p>

      {/* Collection status */}
      {collected ? (
        <p className="text-xs text-green-600 font-medium">{formatDate(stamp!)}</p>
      ) : (
        <p className="text-xs text-gray-400">未取得</p>
      )}
    </div>
  );
}
