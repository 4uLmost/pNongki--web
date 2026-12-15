import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import {
  createSpotPinHtml,
  formatPickerCoordinate,
  parsePickerCoordinates,
  resolveCategoryPinKey,
} from './mapPins';

const DEFAULT_CENTER = [-6.8915, 107.6107];

function MapPickerController({ markerCoords, onPickCoords, focusTriggerRef }) {
  const map = useMap();

  useMapEvents({
    click(e) {
      onPickCoords(e.latlng.lat, e.latlng.lng, 'map');
    },
  });

  useEffect(() => {
    focusTriggerRef.current = () => {
      if (markerCoords) {
        map.setView(markerCoords, Math.max(map.getZoom(), 16), { animate: true });
      }
    };
  }, [map, markerCoords, focusTriggerRef]);

  useEffect(() => {
    if (markerCoords) {
      map.setView(markerCoords, Math.max(map.getZoom(), 15), { animate: true });
    }
  }, [map, markerCoords]);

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

  return null;
}

export default function InteractiveMapPicker({
  latitude,
  longitude,
  onChange,
  categoryKey = 'nongkrong',
  hasError = false,
  errorMessage = '',
  onToast,
}) {
  const [isLocatingGps, setIsLocatingGps] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const [accuracyMeters, setAccuracyMeters] = useState(null);
  const focusTriggerRef = useRef(() => {});
  const latInputId = useId();
  const lngInputId = useId();
  const coordsErrorId = useId();

  const parsedCoords = useMemo(
    () => parsePickerCoordinates(latitude, longitude),
    [latitude, longitude],
  );

  const markerCoords = useMemo(
    () =>
      parsedCoords
        ? [parsedCoords.latitude, parsedCoords.longitude]
        : null,
    [parsedCoords],
  );

  const normalizedCategory = resolveCategoryPinKey({ categoryKey });

  const spotIcon = useMemo(
    () =>
      L.divIcon({
        className: 'pnongki-map-pin',
        html: createSpotPinHtml({
          categoryKey: normalizedCategory,
          isPartner: false,
          isHighlighted: true,
          isActivePage: true,
        }),
        iconSize: [38, 38],
        iconAnchor: [19, 19],
      }),
    [normalizedCategory],
  );

  const emitCoordinates = (nextLat, nextLng, source, nextAccuracy = null) => {
    const formattedLat = formatPickerCoordinate(nextLat);
    const formattedLng = formatPickerCoordinate(nextLng);
    setGpsError('');
    setAccuracyMeters(nextAccuracy);
    if (onChange) {
      onChange({
        latitude: formattedLat,
        longitude: formattedLng,
        source,
      });
    }
  };

  const handleMapPick = (latVal, lngVal, source) => {
    emitCoordinates(latVal, lngVal, source, null);
    if (onToast) {
      onToast(
        source === 'drag'
          ? 'Posisi pin diperbarui.'
          : 'Titik lokasi dipilih di peta.',
      );
    }
  };

  const handleRequestGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsError(
        'Browser ini tidak mendukung geolokasi perangkat. Klik peta atau isi koordinat secara manual.',
      );
      return;
    }

    setIsLocatingGps(true);
    setGpsError('');

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocatingGps(false);
        const accuracy = Number.isFinite(pos.coords.accuracy)
          ? Math.round(pos.coords.accuracy)
          : null;
        emitCoordinates(
          pos.coords.latitude,
          pos.coords.longitude,
          'gps',
          accuracy,
        );
        if (onToast) {
          onToast(
            `Lokasi GPS terdeteksi: ${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`,
          );
        }
      },
      (err) => {
        setIsLocatingGps(false);
        let msg = 'Gagal mendeteksi lokasi GPS perangkat.';
        if (err?.code === 1) {
          msg = 'Izin akses lokasi ditolak oleh browser. Aktifkan izin lokasi atau pilih titik langsung di peta.';
        } else if (err?.code === 2) {
          msg = 'Sinyal lokasi perangkat tidak tersedia. Silakan klik langsung pada peta.';
        } else if (err?.code === 3) {
          msg = 'Permintaan lokasi GPS habis waktu. Coba lagi atau klik titik pada peta.';
        }
        setGpsError(msg);
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 },
    );
  };

  return (
    <div className="pt-4 border-t border-border-hairline flex flex-col gap-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div>
          <h3 className="text-xs font-bold text-on-surface">
            Titik Peta Lokasi <span className="text-red-600">*</span>
          </h3>
          <p className="text-[11px] text-charcoal-subtle">
            Klik peta, geser penanda, atau gunakan GPS perangkat untuk mengisi koordinat tempat.
          </p>
        </div>
        <button
          type="button"
          onClick={handleRequestGps}
          disabled={isLocatingGps}
          className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary-container text-on-primary-fixed text-xs font-bold hover:brightness-95 transition-all cursor-pointer disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary shrink-0"
        >
          <span
            className={`material-symbols-outlined text-[16px] ${
              isLocatingGps ? 'animate-spin' : ''
            }`}
            aria-hidden="true"
          >
            {isLocatingGps ? 'progress_activity' : 'my_location'}
          </span>
          <span>
            {isLocatingGps ? 'Mendeteksi GPS...' : 'Gunakan Lokasi GPS Saya'}
          </span>
        </button>
      </div>

      {gpsError && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-start gap-2"
        >
          <span className="material-symbols-outlined text-[16px] shrink-0 mt-0.5" aria-hidden="true">
            error
          </span>
          <span>{gpsError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
        <div
          className={`md:col-span-8 relative isolate z-0 h-64 sm:h-72 rounded-2xl overflow-hidden bg-surface-container border ${
            hasError ? 'border-2 border-red-500 ring-2 ring-red-400/20' : 'border-border-hairline'
          }`}
        >
          <MapContainer
            center={markerCoords || DEFAULT_CENTER}
            zoom={markerCoords ? 16 : 14}
            scrollWheelZoom={true}
            zoomControl={true}
            attributionControl={false}
            className="w-full h-full z-0"
          >
            <TileLayer
              attribution="&copy; OpenStreetMap contributors"
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <MapPickerController
              markerCoords={markerCoords}
              onPickCoords={handleMapPick}
              focusTriggerRef={focusTriggerRef}
            />
            {markerCoords && (
              <Marker
                position={markerCoords}
                icon={spotIcon}
                draggable={true}
                eventHandlers={{
                  dragend(e) {
                    const pos = e.target.getLatLng();
                    handleMapPick(pos.lat, pos.lng, 'drag');
                  },
                }}
              />
            )}
          </MapContainer>

          {markerCoords ? (
            <button
              type="button"
              onClick={() => focusTriggerRef.current()}
              aria-label="Fokus ke pin lokasi terpilih"
              title="Fokus ke pin lokasi"
              className="absolute top-3 right-3 z-[450] min-w-[44px] min-h-[44px] rounded-xl bg-surface-card/95 border border-border-hairline text-on-surface hover:bg-surface-container shadow-xs flex items-center justify-center cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                center_focus_strong
              </span>
            </button>
          ) : (
            <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-[450] flex justify-center">
              <span className="bg-surface-card/95 text-on-surface border border-border-hairline px-3 py-1.5 rounded-xl text-xs font-semibold shadow-xs inline-flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  touch_app
                </span>
                <span>Klik peta atau gunakan GPS untuk menaruh pin</span>
              </span>
            </div>
          )}
        </div>

        <div className="md:col-span-4 flex flex-col justify-between gap-3 p-4 bg-surface-container-low rounded-2xl border border-border-hairline text-xs">
          <div className="flex flex-col gap-3">
            <span className="font-bold text-[11px] uppercase tracking-wider text-charcoal-subtle">
              Koordinat Peta
            </span>

            <div className="flex flex-col gap-1">
              <label htmlFor={latInputId} className="font-semibold text-on-surface text-xs">
                Latitude
              </label>
              <input
                id={latInputId}
                type="number"
                step="0.000001"
                min="-90"
                max="90"
                inputMode="decimal"
                placeholder="-6.891500"
                value={latitude}
                aria-invalid={hasError || undefined}
                aria-describedby={hasError ? coordsErrorId : undefined}
                onChange={(e) => {
                  setGpsError('');
                  setAccuracyMeters(null);
                  if (onChange) {
                    onChange({
                      latitude: e.target.value,
                      longitude,
                      source: 'manual',
                    });
                  }
                }}
                className="w-full rounded-xl px-3 py-2.5 text-xs font-mono bg-surface-card text-on-surface border border-border-hairline focus:outline-none focus:border-on-surface focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor={lngInputId} className="font-semibold text-on-surface text-xs">
                Longitude
              </label>
              <input
                id={lngInputId}
                type="number"
                step="0.000001"
                min="-180"
                max="180"
                inputMode="decimal"
                placeholder="107.610700"
                value={longitude}
                aria-invalid={hasError || undefined}
                aria-describedby={hasError ? coordsErrorId : undefined}
                onChange={(e) => {
                  setGpsError('');
                  setAccuracyMeters(null);
                  if (onChange) {
                    onChange({
                      latitude,
                      longitude: e.target.value,
                      source: 'manual',
                    });
                  }
                }}
                className="w-full rounded-xl px-3 py-2.5 text-xs font-mono bg-surface-card text-on-surface border border-border-hairline focus:outline-none focus:border-on-surface focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary"
              />
            </div>
          </div>

          <p className="text-[11px] text-charcoal-subtle pt-2 border-t border-border-hairline leading-relaxed">
            {accuracyMeters !== null
              ? `Akurasi GPS perangkat: ±${accuracyMeters} m.`
              : markerCoords
                ? 'Geser penanda di peta jika titik masuk bangunan kurang tepat.'
                : 'Belum ada titik dipilih. Klik peta, pakai GPS, atau ketik koordinat.'}
          </p>
        </div>
      </div>

      {hasError && errorMessage && (
        <p
          id={coordsErrorId}
          className="text-xs text-red-600 font-semibold flex items-center gap-1"
        >
          <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
            error
          </span>
          <span>{errorMessage}</span>
        </p>
      )}
    </div>
  );
}
