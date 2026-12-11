import React, { useEffect, useMemo } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';

const USER_PIN_ICON = L.divIcon({
  className: 'pnongki-location-pin',
  html: '<div style="width:22px;height:22px;border-radius:9999px;background:#242424;border:3px solid #ffffff;box-shadow:0 4px 12px rgba(0,0,0,0.28);display:flex;align-items:center;justify-content:center;"><span style="width:8px;height:8px;border-radius:9999px;background:#d4e684;"></span></div>',
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});

function MapSyncController({ latitude, longitude, onPick }) {
  const map = useMap();

  useEffect(() => {
    map.setView([latitude, longitude], map.getZoom(), { animate: true });
  }, [map, latitude, longitude]);

  useEffect(() => {
    const rafId = requestAnimationFrame(() => map.invalidateSize());
    const timerId = setTimeout(() => map.invalidateSize(), 150);
    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
    };
  }, [map]);

  useMapEvents({
    click(event) {
      if (onPick) {
        onPick({
          latitude: Number(event.latlng.lat.toFixed(6)),
          longitude: Number(event.latlng.lng.toFixed(6)),
        });
      }
    },
  });

  return null;
}

export default function LocationMiniMap({ latitude, longitude, onPick }) {
  const markerHandlers = useMemo(
    () => ({
      dragend(event) {
        const marker = event.target;
        const pos = marker.getLatLng();
        if (onPick && pos) {
          onPick({
            latitude: Number(pos.lat.toFixed(6)),
            longitude: Number(pos.lng.toFixed(6)),
          });
        }
      },
    }),
    [onPick],
  );

  return (
    <div className="w-full h-56 rounded-2xl overflow-hidden border border-border-hairline bg-surface-container relative">
      <MapContainer
        center={[latitude, longitude]}
        zoom={14}
        scrollWheelZoom={true}
        className="w-full h-full z-0"
      >
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapSyncController
          latitude={latitude}
          longitude={longitude}
          onPick={onPick}
        />
        <Marker
          position={[latitude, longitude]}
          icon={USER_PIN_ICON}
          draggable={true}
          eventHandlers={markerHandlers}
        />
      </MapContainer>
    </div>
  );
}
