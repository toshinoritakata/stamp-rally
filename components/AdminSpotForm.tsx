'use client';

import { useState, useRef, useCallback } from 'react';
import dynamic from 'next/dynamic';
import type { Spot } from '@/types';
import { createSpot, updateSpot, uploadStampImage } from '@/lib/firestore';

const MapPicker = dynamic(() => import('./MapPicker'), { ssr: false });

const MAX_IMAGE_SIZE_MB = 5;

interface Props {
  spot?: Spot;
  nextOrder: number;
  onSave: () => void;
  onCancel: () => void;
}

export default function AdminSpotForm({ spot, nextOrder, onSave, onCancel }: Props) {
  const isEdit = !!spot;
  const [name, setName] = useState(spot?.name ?? '');
  const [description, setDescription] = useState(spot?.description ?? '');
  const [lat, setLat] = useState<number>(spot?.lat ?? 35.6812);
  const [lng, setLng] = useState<number>(spot?.lng ?? 139.7671);
  const [radius, setRadius] = useState<number>(spot?.radius ?? 50);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const handleMapClick = useCallback((newLat: number, newLng: number) => {
    setLat(newLat);
    setLng(newLng);
  }, []);

  const handleLatChange = (raw: string) => {
    const val = parseFloat(raw);
    if (!isNaN(val) && val >= -90 && val <= 90) setLat(val);
  };

  const handleLngChange = (raw: string) => {
    const val = parseFloat(raw);
    if (!isNaN(val) && val >= -180 && val <= 180) setLng(val);
  };

  const handleRadiusChange = (raw: string) => {
    const val = parseInt(raw, 10);
    if (!isNaN(val)) setRadius(Math.max(10, Math.min(500, val)));
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_IMAGE_SIZE_MB * 1024 * 1024) {
      setError(`画像は ${MAX_IMAGE_SIZE_MB}MB 以下にしてください`);
      e.target.value = '';
      return;
    }
    setError('');
    setImageFile(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { setError('スポット名を入力してください'); return; }
    setSaving(true);
    setError('');
    try {
      const baseData = {
        name: name.trim(),
        description: description.trim(),
        lat, lng, radius,
        order: spot?.order ?? nextOrder,
        stampImageUrl: spot?.stampImageUrl ?? '',
      };

      if (isEdit) {
        let stampImageUrl = spot!.stampImageUrl;
        if (imageFile) {
          stampImageUrl = await uploadStampImage(spot!.id, imageFile);
        }
        await updateSpot(spot!.id, { ...baseData, stampImageUrl });
      } else {
        // Create spot first to get the Firestore-generated ID, then upload image
        const spotId = await createSpot(baseData);
        if (imageFile) {
          const stampImageUrl = await uploadStampImage(spotId, imageFile);
          await updateSpot(spotId, { stampImageUrl });
        }
      }
      onSave();
    } catch (err) {
      setError('保存に失敗しました。もう一度お試しください。');
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          {error}
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">スポット名 *</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          disabled={saving}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
          placeholder="例：東京駅"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">説明</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          disabled={saving}
          rows={2}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none disabled:opacity-50"
          placeholder="スポットの説明"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          場所を選択（地図をクリック）
        </label>
        <div className="h-48 rounded-lg overflow-hidden border border-gray-300">
          <MapPicker lat={lat} lng={lng} radius={radius} onClick={handleMapClick} />
        </div>
        <div className="flex gap-3 mt-2">
          <div className="flex-1">
            <label className="block text-xs text-gray-500 mb-1">緯度 (-90〜90)</label>
            <input
              type="number"
              step="any"
              min="-90"
              max="90"
              value={lat}
              onChange={(e) => handleLatChange(e.target.value)}
              disabled={saving}
              className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
            />
          </div>
          <div className="flex-1">
            <label className="block text-xs text-gray-500 mb-1">経度 (-180〜180)</label>
            <input
              type="number"
              step="any"
              min="-180"
              max="180"
              value={lng}
              onChange={(e) => handleLngChange(e.target.value)}
              disabled={saving}
              className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
            />
          </div>
          <div className="w-28">
            <label className="block text-xs text-gray-500 mb-1">半径 (10〜500m)</label>
            <input
              type="number"
              min={10}
              max={500}
              value={radius}
              onChange={(e) => handleRadiusChange(e.target.value)}
              disabled={saving}
              className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
            />
          </div>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          スタンプ画像（{MAX_IMAGE_SIZE_MB}MB 以下）
        </label>
        {spot?.stampImageUrl && !imageFile && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={spot.stampImageUrl} alt="stamp" className="w-16 h-16 object-cover rounded-lg mb-2" />
        )}
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleImageChange}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={saving}
          className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
        >
          {imageFile ? imageFile.name : '画像を選択'}
        </button>
      </div>

      <div className="flex gap-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="flex-1 py-2 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors disabled:opacity-50"
        >
          キャンセル
        </button>
        <button
          type="submit"
          disabled={saving}
          className="flex-1 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors disabled:opacity-50"
        >
          {saving ? '保存中...' : isEdit ? '更新' : '作成'}
        </button>
      </div>
    </form>
  );
}
