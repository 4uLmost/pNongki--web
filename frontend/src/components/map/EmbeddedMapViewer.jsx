import React, { useEffect, useMemo, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import {
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  Tooltip,
  useMap,
} from 'react-leaflet';
import { isPlacePartner } from '../explore/exploreData';
import {
  buildGoogleMapsDirectionsUrl,
  createSpotPinHtml,
  createUserPinHtml,
  hasValidCoordinates,
  resolveCategoryPinKey,
} from './mapPins';

const USER_LOCATION_ICON = L.divIcon({
  className: 'pnongki-map-pin',
  html: createUserPinHtml(),
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

function EmbeddedMapController({
  placeCoords,
  userCoords,
  showUserLocation,
  actionsRef,
}) {
  const map = useMap();

  useEffect(() => {
    actionsRef.current = {
      focusSpot: () => {
        map.setView(placeCoords, 16, { animate: true });
      },
      fitBoth: () => {
        if (showUserLocation && userCoords) {
          map.fitBounds(L.latLngBounds([placeCoords, userCoords]), {
            padding: [48, 48],
            maxZoom: 15,
            animate: true,
          });
          return;
        }
        map.setView(placeCoords, 16, { animate: true });
      },
    };
  }, [map, placeCoords, userCoords, showUserLocation, actionsRef]);

  useEffect(() => {
    const container = map.getContainer();
    const rafId = requestAnimationFrame(() => map.invalidateSize({ animate: false }));
    const timerId = setTimeout(() => map.invalidateSize({ animate: false }), 160);

    let observer;
    if (typeof ResizeObserver !== 'undefined' && container) {
      observer = new ResizeObserver(() => {
        map.invalidateSize({ animate: false });
      });
      observer.observe(container);
    }

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      observer?.disconnect();
    };
  }, [map]);

  useEffect(() => {
    if (showUserLocation && userCoords) {
      map.fitBounds(L.latLngBounds([placeCoords, userCoords]), {
        padding: [48, 48],
        maxZoom: 15,
        animate: true,
      });
      return;
    }
    map.setView(placeCoords, 16, { animate: true });
  }, [map, placeCoords, userCoords, showUserLocation]);

  return null;
}

export default function EmbeddedMapViewer({
  place,
  userLocation = null,
  onRequestGps,
  isLocatingGps = false,
  heightClass = 'h-80 sm:h-96',
  showUserToggle = true,
  interactive = true,
}) {
  const hasPlaceCoords = hasValidCoordinates(place);
  const hasUserCoords = hasValidCoordinates(userLocation);
  const [showUserLocation, setShowUserLocation] = useState(
    () => Boolean(hasUserCoords && userLocation?.source === 'gps'),
  );
  const actionsRef = useRef({ focusSpot: () => {}, fitBoth: () => {} });

  const placeLat = hasPlaceCoords ? Number(place.latitude) : -6.8915;
  const placeLng = hasPlaceCoords ? Number(place.longitude) : 107.6107;
  const placeCoords = useMemo(() => [placeLat, placeLng], [placeLat, placeLng]);

  const userCoords = useMemo(
    () =>
      hasUserCoords
        ? [Number(userLocation.latitude), Number(userLocation.longitude)]
        : null,
    [hasUserCoords, userLocation],
  );

  const categoryKey = resolveCategoryPinKey(place);
  const isPartner = isPlacePartner(place);

  const spotIcon = useMemo(
    () =>
      L.divIcon({
        className: 'pnongki-map-pin',
        html: createSpotPinHtml({
          categoryKey,
          isPartner,
          isHighlighted: true,
          isActivePage: true,
        }),
        iconSize: [38, 38],
        iconAnchor: [19, 19],
        popupAnchor: [0, -22],
      }),
    [categoryKey, isPartner],
  );

  const googleMapsUrl = buildGoogleMapsDirectionsUrl({
    latitude: placeLat,
    longitude: placeLng,
    originLatitude: userCoords?.[0] ?? null,
    originLongitude: userCoords?.[1] ?? null,
  });

  if (!hasPlaceCoords) {
    return (
      <div
        className={`w-full ${heightClass} rounded-2xl border border-dashed border-border-hairline bg-surface-container-low flex flex-col items-center justify-center p-6 text-center gap-2`}
      >
        <span
          className="material-symbols-outlined text-[32px] text-charcoal-subtle"
          aria-hidden="true"
        >
          location_off
        </span>
        <p className="text-sm font-bold text-on-surface">
          Koordinat peta belum tersedia
        </p>
        <p className="text-xs text-charcoal-subtle max-w-xs">
          Lokasi tempat ini belum memiliki koordinat lintang dan bujur yang valid.
        </p>
      </div>
    );
  }

  return (
    <div
      className={`relative isolate z-0 w-full ${heightClass} rounded-2xl overflow-hidden border border-border-hairline bg-surface-container shadow-xs`}
      role="region"
      aria-label={
        interactive
          ? `Peta interaktif lokasi ${place?.name || 'tempat'}`
          : `Peta lokasi ${place?.name || 'tempat'}`
      }
    >
      <div
        className={interactive ? 'w-full h-full' : 'w-full h-full pointer-events-none select-none'}
        aria-hidden={interactive ? undefined : 'true'}
      >
        <MapContainer
          center={placeCoords}
          zoom={16}
          dragging={interactive}
          touchZoom={interactive}
          doubleClickZoom={interactive}
          scrollWheelZoom={interactive}
          boxZoom={interactive}
          keyboard={interactive}
          zoomControl={interactive}
          attributionControl={false}
          className="w-full h-full z-0"
        >
          <TileLayer
            attribution="&copy; OpenStreetMap contributors"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <EmbeddedMapController
            placeCoords={placeCoords}
            userCoords={userCoords}
            showUserLocation={showUserLocation}
            actionsRef={actionsRef}
          />

          {showUserLocation && userCoords && (
            <>
              <Polyline
                positions={[userCoords, placeCoords]}
                pathOptions={{
                  color: '#56650f',
                  weight: 2.5,
                  dashArray: '6 6',
                  opacity: 0.75,
                }}
              />
              <Marker
                position={userCoords}
                icon={USER_LOCATION_ICON}
                zIndexOffset={600}
                interactive={interactive}
              >
                {interactive && (
                  <Tooltip direction="top" offset={[0, -10]}>
                    Posisi Kamu ({userLocation?.label || 'Lokasi Saat Ini'})
                  </Tooltip>
                )}
              </Marker>
            </>
          )}

          <Marker
            position={placeCoords}
            icon={spotIcon}
            zIndexOffset={900}
            interactive={interactive}
          >
            {interactive && (
              <Popup className="pnongki-spot-popup" minWidth={230} maxWidth={260}>
                <div className="p-3.5 bg-surface-card text-on-surface flex flex-col gap-1.5">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-primary">
                    {place?.category || 'Spot pNongki'}
                  </span>
                  <h4 className="font-bold text-sm text-on-surface leading-snug">
                    {place?.name || 'Lokasi Spot'}
                  </h4>
                  {place?.address && (
                    <p className="text-[11px] text-charcoal-subtle leading-snug line-clamp-2">
                      {place.address}
                    </p>
                  )}
                  <a
                    href={googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1.5 min-h-[38px] px-3 py-1.5 rounded-xl bg-inverse-surface text-inverse-on-surface hover:bg-black text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <span className="material-symbols-outlined text-[15px] text-primary-container" aria-hidden="true">
                      directions
                    </span>
                    <span>Buka Rute Google Maps</span>
                  </a>
                </div>
              </Popup>
            )}
          </Marker>
        </MapContainer>
      </div>

      {interactive && (
        <div className="absolute top-3 right-3 z-[450] flex flex-col items-end gap-1.5">
          <button
            type="button"
            onClick={() => actionsRef.current.focusSpot()}
            aria-label="Fokus ke lokasi tempat"
            title="Fokus ke lokasi tempat"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-surface-card/95 border border-border-hairline text-on-surface hover:bg-surface-container shadow-xs flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              place
            </span>
          </button>

          {showUserToggle && userCoords && (
            <button
              type="button"
              onClick={() => setShowUserLocation((prev) => !prev)}
              aria-pressed={showUserLocation}
              aria-label={
                showUserLocation ? 'Sembunyikan posisi saya di peta' : 'Tampilkan posisi saya di peta'
              }
              title={showUserLocation ? 'Sembunyikan Posisi Saya' : 'Tampilkan Posisi Saya'}
              className={`min-h-[44px] px-3 rounded-xl border shadow-xs flex items-center gap-1.5 text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                showUserLocation
                  ? 'bg-inverse-surface text-inverse-on-surface border-inverse-surface'
                  : 'bg-surface-card/95 text-on-surface border-border-hairline hover:bg-surface-container'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                my_location
              </span>
              <span className="hidden sm:inline">Posisi Saya</span>
            </button>
          )}

          {onRequestGps && (
            <button
              type="button"
              onClick={() => {
                setShowUserLocation(true);
                onRequestGps();
              }}
              disabled={isLocatingGps}
              aria-label="Perbarui posisi GPS perangkat"
              title="Perbarui posisi GPS perangkat"
              className="min-h-[44px] px-3 rounded-xl bg-surface-card/95 border border-border-hairline text-on-surface hover:bg-surface-container shadow-xs flex items-center gap-1.5 text-xs font-semibold transition-colors disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span
                className={`material-symbols-outlined text-[18px] text-primary ${
                  isLocatingGps ? 'animate-spin' : ''
                }`}
                aria-hidden="true"
              >
                {isLocatingGps ? 'progress_activity' : 'gps_fixed'}
              </span>
              <span className="hidden sm:inline">
                {isLocatingGps ? 'Mencari GPS...' : 'GPS Saya'}
              </span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
