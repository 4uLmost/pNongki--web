import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  MapContainer,
  TileLayer,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import {
  CATEGORY_PIN_CONFIG,
  formatPickerCoordinate,
  parsePickerCoordinates,
  resolveCategoryPinKey,
} from './mapPins';

const DEFAULT_CENTER = [-6.8915, 107.6107];

function MapPickerController({
  targetCenter,
  onCenterChange,
  onMovingChange,
}) {
  const map = useMap();
  const isFirstMountRef = useRef(true);
  const lastProgrammaticRef = useRef('');

  useMapEvents({
    movestart() {
      onMovingChange(true);
    },
    moveend() {
      onMovingChange(false);
      const center = map.getCenter();
      onCenterChange(center.lat, center.lng, 'pan');
    },
  });

  useEffect(() => {
    if (!targetCenter) return;
    const key = `${targetCenter[0].toFixed(6)},${targetCenter[1].toFixed(6)}`;
    if (lastProgrammaticRef.current === key) return;

    const currentCenter = map.getCenter();
    const isAlreadyClose =
      Math.abs(currentCenter.lat - targetCenter[0]) < 1e-5 &&
      Math.abs(currentCenter.lng - targetCenter[1]) < 1e-5;

    if (isAlreadyClose && !isFirstMountRef.current) {
      return;
    }

    lastProgrammaticRef.current = key;
    isFirstMountRef.current = false;
    map.setView(targetCenter, Math.max(map.getZoom(), 16), { animate: true });
  }, [map, targetCenter]);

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
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [isMoving, setIsMoving] = useState(false);
  const [programmaticCenter, setProgrammaticCenter] = useState(() => {
    const initial = parsePickerCoordinates(latitude, longitude);
    return initial ? [initial.latitude, initial.longitude] : null;
  });

  const searchAbortRef = useRef(null);
  const lastEmittedRef = useRef('');
  const searchInputId = useId();
  const coordsErrorId = useId();

  useEffect(() => {
    return () => {
      searchAbortRef.current?.abort();
    };
  }, []);

  const parsedCoords = useMemo(
    () => parsePickerCoordinates(latitude, longitude),
    [latitude, longitude],
  );

  const normalizedCategory = resolveCategoryPinKey({ categoryKey });
  const pinConfig =
    CATEGORY_PIN_CONFIG[normalizedCategory] || CATEGORY_PIN_CONFIG.nongkrong;

  const emitCoordinates = (nextLat, nextLng, source) => {
    const formattedLat = formatPickerCoordinate(nextLat);
    const formattedLng = formatPickerCoordinate(nextLng);
    if (!formattedLat || !formattedLng) return;

    const key = `${formattedLat},${formattedLng}`;
    if (lastEmittedRef.current === key) return;
    lastEmittedRef.current = key;

    setGpsError('');
    if (onChange) {
      onChange({
        latitude: formattedLat,
        longitude: formattedLng,
        source,
      });
    }
  };

  const handleSearchLocation = async () => {
    const cleanQuery = searchQuery.trim();
    if (cleanQuery.length < 2) {
      setSearchResults([]);
      setSearchError('');
      setHasSearched(false);
      return;
    }

    searchAbortRef.current?.abort();
    const controller = new AbortController();
    searchAbortRef.current = controller;

    setIsSearching(true);
    setSearchError('');
    setHasSearched(true);

    try {
      const params = new URLSearchParams({
        format: 'jsonv2',
        q: cleanQuery,
        countrycodes: 'id',
        limit: '5',
      });
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?${params.toString()}`,
        {
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        },
      );
      if (!res.ok) {
        throw new Error('Gagal mencari lokasi.');
      }
      const data = await res.json();
      setSearchResults(Array.isArray(data) ? data : []);
    } catch (err) {
      if (err?.name === 'AbortError') return;
      setSearchResults([]);
      setSearchError('Pencarian lokasi gagal dimuat. Silakan geser peta ke titik lokasi.');
    } finally {
      if (!controller.signal.aborted) {
        setIsSearching(false);
      }
    }
  };

  const handleSelectSearchResult = (item) => {
    const lat = Number(item?.lat);
    const lon = Number(item?.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;

    setProgrammaticCenter([lat, lon]);
    emitCoordinates(lat, lon, 'search');
    setSearchQuery(item.display_name || '');
    setSearchResults([]);
    setHasSearched(false);
    if (onToast) {
      onToast('Lokasi ditemukan. Geser peta untuk menyesuaikan titik pin.');
    }
  };

  const handleRequestGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsError(
        'Browser ini tidak mendukung geolokasi perangkat. Gunakan pencarian atau geser peta.',
      );
      return;
    }

    setIsLocatingGps(true);
    setGpsError('');

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocatingGps(false);
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setProgrammaticCenter([lat, lng]);
        emitCoordinates(lat, lng, 'gps');
        if (onToast) {
          onToast('Lokasi Anda berhasil diterapkan ke peta.');
        }
      },
      (err) => {
        setIsLocatingGps(false);
        let msg = 'Gagal mendeteksi lokasi perangkat.';
        if (err?.code === 1) {
          msg = 'Izin akses lokasi ditolak oleh browser. Aktifkan izin lokasi atau geser peta secara manual.';
        } else if (err?.code === 2) {
          msg = 'Lokasi perangkat tidak tersedia. Silakan cari alamat atau geser peta secara manual.';
        } else if (err?.code === 3) {
          msg = 'Permintaan lokasi habis waktu. Coba lagi atau geser peta secara manual.';
        }
        setGpsError(msg);
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 },
    );
  };

  const initialCenter = parsedCoords
    ? [parsedCoords.latitude, parsedCoords.longitude]
    : DEFAULT_CENTER;

  return (
    <div className="pt-4 border-t border-border-hairline flex flex-col gap-3">
      <div>
        <h3 className="text-xs font-bold text-on-surface">
          Titik Peta Lokasi <span className="text-red-600">*</span>
        </h3>
        <p className="text-[11px] text-charcoal-subtle">
          Geser peta hingga garis bawah pin tepat berada di lokasi tempat, cari alamat, atau gunakan lokasi Anda.
        </p>
      </div>

      <div className="relative" role="search" aria-label="Cari lokasi di peta">
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
          <div className="relative w-full sm:w-auto sm:flex-1 min-w-0">
            <label htmlFor={searchInputId} className="sr-only">
              Cari alamat atau nama lokasi di peta
            </label>
            <span
              className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-charcoal-subtle text-[18px] pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              id={searchInputId}
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (!e.target.value.trim()) {
                  setSearchResults([]);
                  setHasSearched(false);
                  setSearchError('');
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSearchLocation();
                } else if (e.key === 'Escape') {
                  setSearchResults([]);
                  setHasSearched(false);
                }
              }}
              placeholder="Cari jalan, area, atau patokan lokasi (cth: Jl. Dago Bandung)..."
              className="w-full min-h-[44px] rounded-xl pl-10 pr-9 py-2.5 text-xs bg-surface-card text-on-surface border border-border-hairline focus:outline-none focus:border-on-surface"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Hapus pencarian lokasi"
                onClick={() => {
                  setSearchQuery('');
                  setSearchResults([]);
                  setHasSearched(false);
                  setSearchError('');
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full text-charcoal-subtle hover:text-on-surface hover:bg-surface-container flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  close
                </span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
            <button
              type="button"
              onClick={handleSearchLocation}
              disabled={isSearching || searchQuery.trim().length < 2}
              className="min-h-[44px] px-4 rounded-xl bg-inverse-surface text-inverse-on-surface hover:bg-black text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {isSearching ? 'Mencari...' : 'Cari'}
            </button>

            <button
              type="button"
              onClick={handleRequestGps}
              disabled={isLocatingGps}
              className="min-h-[44px] flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary-container text-on-primary-fixed text-xs font-bold hover:brightness-95 transition-all cursor-pointer disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary shrink-0"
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
                {isLocatingGps ? 'Mendeteksi...' : 'Gunakan Lokasi Saya'}
              </span>
            </button>
          </div>
        </div>

        {(searchResults.length > 0 || (hasSearched && !isSearching && !searchError)) && (
          <div className="mt-1.5 rounded-2xl bg-surface-card border border-border-hairline shadow-lg overflow-hidden z-[500] relative">
            {searchResults.length > 0 ? (
              <ul
                role="listbox"
                aria-label="Hasil pencarian lokasi"
                className="divide-y divide-border-hairline max-h-56 overflow-y-auto"
              >
                {searchResults.map((item) => (
                  <li key={item.place_id}>
                    <button
                      type="button"
                      onClick={() => handleSelectSearchResult(item)}
                      className="w-full min-h-[44px] px-3.5 py-2.5 text-left text-xs text-on-surface hover:bg-surface-container-low flex items-start gap-2.5 cursor-pointer transition-colors"
                    >
                      <span
                        className="material-symbols-outlined text-[18px] text-primary shrink-0 mt-0.5"
                        aria-hidden="true"
                      >
                        location_on
                      </span>
                      <span className="leading-snug line-clamp-2">{item.display_name}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-3.5 py-3 text-xs text-charcoal-subtle">
                Lokasi tidak ditemukan. Coba kata kunci jalan atau kawasan lain, lalu geser peta.
              </p>
            )}
          </div>
        )}
      </div>

      {(gpsError || searchError) && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-start gap-2"
        >
          <span className="material-symbols-outlined text-[16px] shrink-0 mt-0.5" aria-hidden="true">
            error
          </span>
          <span>{gpsError || searchError}</span>
        </div>
      )}

      <div
        aria-describedby={hasError && errorMessage ? coordsErrorId : undefined}
        className={`relative isolate z-0 w-full h-72 sm:h-80 rounded-2xl overflow-hidden bg-surface-container border ${
          hasError ? 'border-2 border-red-500 ring-2 ring-red-400/20' : 'border-border-hairline'
        }`}
      >
        <MapContainer
          center={initialCenter}
          zoom={15}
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
            targetCenter={programmaticCenter}
            onCenterChange={emitCoordinates}
            onMovingChange={setIsMoving}
          />
        </MapContainer>

        {/* Pin selalu di tengah peta dengan garis penunjuk di bawahnya tepat ke titik pusat */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full z-[450] flex flex-col items-center"
        >
          <div
            className={`flex flex-col items-center transition-transform duration-150 ${
              isMoving ? '-translate-y-1.5 scale-105' : ''
            }`}
          >
            <div
              className="w-9 h-9 rounded-full border-2 border-white shadow-lg flex items-center justify-center"
              style={{ backgroundColor: pinConfig.bg, color: pinConfig.fg }}
              dangerouslySetInnerHTML={{ __html: pinConfig.iconSvg }}
            />
            <span className="w-[3px] h-4 bg-[#242424] rounded-b-full shadow-xs" />
          </div>
          <span className="w-2.5 h-2.5 rounded-full bg-[#242424]/80 border-2 border-white -mt-0.5 shadow-xs" />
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
