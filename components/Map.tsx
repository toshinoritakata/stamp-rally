'use client';

import { Fragment, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Circle, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import type { Spot, CollectedStamp } from '@/types';

delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const collectedIcon = L.divIcon({
  html: `<div style="width:36px;height:36px;border-radius:50%;background:#22c55e;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.4);line-height:30px;text-align:center;font-size:16px;color:#fff;font-weight:bold;">✓</div>`,
  className: '',
  iconSize: [36, 36],
  iconAnchor: [18, 18],
});

const uncollectedIcon = L.divIcon({
  html: `<div style="width:36px;height:36px;border-radius:50%;background:#3b82f6;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.4);line-height:36px;text-align:center;font-size:20px;">📍</div>`,
  className: '',
  iconSize: [36, 36],
  iconAnchor: [18, 18],
});

const userIcon = L.divIcon({
  html: `<div style="width:16px;height:16px;border-radius:50%;background:#3b82f6;border:3px solid #fff;box-shadow:0 0 0 4px rgba(59,130,246,0.3);"></div>`,
  className: '',
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

// Fit map to show all spots once on first load (before user location is known).
function SpotsBoundsInitializer({ spots }: { spots: Spot[] }) {
  const map = useMap();
  const fittedRef = useRef(false);
  useEffect(() => {
    if (spots.length > 0 && !fittedRef.current) {
      const latlngs = spots.map((s) => [s.lat, s.lng] as [number, number]);
      map.fitBounds(latlngs, { padding: [48, 48], maxZoom: 15 });
      fittedRef.current = true;
    }
  }, [spots, map]);
  return null;
}

// One-shot auto-pan when the user's location first becomes available.
// Uses a ref so a successful pan doesn't fight with later manual map interactions.
function FirstLocationCenterer({ userLocation }: { userLocation: [number, number] | null }) {
  const map = useMap();
  const centeredRef = useRef(false);
  useEffect(() => {
    if (userLocation && !centeredRef.current) {
      map.setView(userLocation, 16);
      centeredRef.current = true;
    }
  }, [userLocation, map]);
  return null;
}

function RecenterButton({ userLocation }: { userLocation: [number, number] | null }) {
  const map = useMap();
  if (!userLocation) return null;
  return (
    <button
      onClick={() => map.setView(userLocation, 16)}
      className="absolute bottom-4 right-4 z-[1000] bg-white border border-gray-300 rounded-full w-10 h-10 flex items-center justify-center shadow-md hover:bg-gray-50 text-lg"
      title="現在地に戻る"
    >
      ◎
    </button>
  );
}

interface Props {
  spots: Spot[];
  collectedStamps: CollectedStamp[];
  userLocation: [number, number] | null;
}

export default function Map({ spots, collectedStamps, userLocation }: Props) {
  const collectedIds = new Set(collectedStamps.map((s) => s.spotId));
  const center = userLocation ?? [35.6812, 139.7671];

  return (
    <MapContainer
      center={center}
      zoom={14}
      style={{ height: '100%', width: '100%' }}
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      />

      {userLocation && (
        <Marker position={userLocation} icon={userIcon}>
          <Popup>現在地</Popup>
        </Marker>
      )}

      {spots.map((spot) => {
        const collected = collectedIds.has(spot.id);
        return (
          <Fragment key={spot.id}>
            <Circle
              center={[spot.lat, spot.lng]}
              radius={spot.radius}
              color={collected ? '#22c55e' : '#3b82f6'}
              fillOpacity={0.1}
              weight={2}
            />
            <Marker
              position={[spot.lat, spot.lng]}
              icon={collected ? collectedIcon : uncollectedIcon}
            >
              <Popup>
                <div className="text-sm space-y-1 min-w-32">
                  <p className="font-semibold">{spot.name}</p>
                  {spot.description && <p className="text-gray-600">{spot.description}</p>}
                  <p className={collected ? 'text-green-600 font-medium' : 'text-gray-500'}>
                    {collected ? '✓ 取得済み' : `半径 ${spot.radius}m 以内でスキャン`}
                  </p>
                </div>
              </Popup>
            </Marker>
          </Fragment>
        );
      })}

      <SpotsBoundsInitializer spots={spots} />
      <FirstLocationCenterer userLocation={userLocation} />
      <RecenterButton userLocation={userLocation} />
    </MapContainer>
  );
}
