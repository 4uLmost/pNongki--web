import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';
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

function MapPreviewSync({ center, zoom }) {
  const map = useMap();

  useEffect(() => {
    map.setView(center, zoom, { animate: false });
  }, [map, center, zoom]);

  useEffect(() => {
    const container = map.getContainer();
    const rafId = requestAnimationFrame(() => map.invalidateSize({ animate: false }));

    let observer;
    if (typeof ResizeObserver !== 'undefined' && container) {
      observer = new ResizeObserver(() => {
        map.invalidateSize({ animate: false });
      });
      observer.observe(container);
    }

    return () => {
      cancelAnimationFrame(rafId);
      observer?.disconnect();
    };
  }, [map]);

  return null;
}

function MapCenterPin({ pinConfig, isMoving = false, muted = false }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full z-[450] flex flex-col items-center transition-opacity ${
        muted ? 'opacity-70' : 'opacity-100'
      }`}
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
  );
}

function requestDeviceLocation({ onStart, onSuccess, onError }) {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    onError(
      'Browser ini tidak mendukung geolokasi perangkat. Gunakan pencarian atau pilih di peta.',
    );
    return;
  }

  onStart();
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      onSuccess(pos.coords.latitude, pos.coords.longitude);
    },
    (err) => {
      let msg = 'Gagal mendeteksi lokasi perangkat.';
      if (err?.code === 1) {
        msg = 'Izin akses lokasi ditolak oleh browser. Aktifkan izin lokasi atau pilih titik di peta.';
      } else if (err?.code === 2) {
        msg = 'Lokasi perangkat tidak tersedia. Silakan cari alamat atau pilih titik di peta.';
      } else if (err?.code === 3) {
        msg = 'Permintaan lokasi habis waktu. Coba lagi atau pilih titik di peta.';
      }
      onError(msg);
    },
    { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 },
  );
}

function LocationSearchAndGpsBar({
  searchInputId,
  searchQuery,
  onSearchQueryChange,
  onSearchSubmit,
  onClearSearch,
  isSearching,
  hasSearched,
  searchResults,
  searchError,
  onSelectSearchResult,
  onRequestGps,
  isLocatingGps,
  gpsError,
  dropdownOverlay = false,
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="relative" role="search" aria-label="Cari lokasi di peta">
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
          <div className="relative flex-1 min-w-0">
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
              onChange={(e) => onSearchQueryChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  onSearchSubmit();
                } else if (e.key === 'Escape' && (searchResults.length > 0 || hasSearched)) {
                  // Stop propagation so Escape clears the dropdown before closing a parent dialog.
                  e.stopPropagation();
                  onClearSearch({ keepQuery: true });
                }
              }}
              placeholder="Cari jalan, area, atau patokan lokasi (cth: Jl. Dago Bandung)..."
              className="w-full min-h-[44px] rounded-xl pl-10 pr-9 py-2.5 text-xs bg-surface-card text-on-surface border border-border-hairline focus:outline-none focus:border-on-surface"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Hapus pencarian lokasi"
                onClick={() => onClearSearch({ keepQuery: false })}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full text-charcoal-subtle hover:text-on-surface hover:bg-surface-container flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  close
                </span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onSearchSubmit}
            disabled={isSearching || searchQuery.trim().length < 2}
            className="min-h-[44px] px-4 rounded-xl bg-inverse-surface text-inverse-on-surface hover:bg-black text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {isSearching ? 'Mencari...' : 'Cari'}
          </button>

          <button
            type="button"
            onClick={onRequestGps}
            disabled={isLocatingGps}
            className="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary-container text-on-primary-fixed text-xs font-bold hover:brightness-95 transition-all cursor-pointer disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary shrink-0"
          >
            <span
              className={`material-symbols-outlined text-[16px] ${
                isLocatingGps ? 'animate-spin' : ''
              }`}
              aria-hidden="true"
            >
              {isLocatingGps ? 'progress_activity' : 'my_location'}
            </span>
            <span>{isLocatingGps ? 'Mendeteksi...' : 'Gunakan Lokasi Saya'}</span>
          </button>
        </div>

        {(searchResults.length > 0 || (hasSearched && !isSearching && !searchError)) && (
          <div
            className={`mt-1.5 rounded-2xl bg-surface-card border border-border-hairline shadow-lg overflow-hidden z-[650] ${
              dropdownOverlay ? 'absolute left-0 right-0 top-full' : 'relative'
            }`}
          >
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
                      onClick={() => onSelectSearchResult(item)}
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
    </div>
  );
}

function MapPickerDialog({
  isOpen,
  initialCoords,
  pinConfig,
  onConfirm,
  onClose,
  onToast,
}) {
  const dialogRef = useRef(null);
  const searchAbortRef = useRef(null);
  const searchInputId = useId();
  const titleId = useId();

  const [draftCoords, setDraftCoords] = useState(
    () => initialCoords || { latitude: DEFAULT_CENTER[0], longitude: DEFAULT_CENTER[1] },
  );
  const [programmaticCenter, setProgrammaticCenter] = useState(
    () =>
      initialCoords
        ? [initialCoords.latitude, initialCoords.longitude]
        : DEFAULT_CENTER,
  );
  const [isMoving, setIsMoving] = useState(false);
  const [isLocatingGps, setIsLocatingGps] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [hasSearched, setHasSearched] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      const startCoords = initialCoords || {
        latitude: DEFAULT_CENTER[0],
        longitude: DEFAULT_CENTER[1],
      };
      setDraftCoords(startCoords);
      setProgrammaticCenter([startCoords.latitude, startCoords.longitude]);
      setGpsError('');
      setSearchError('');
      setSearchResults([]);
      setHasSearched(false);
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen, initialCoords]);

  useEffect(() => {
    return () => {
      searchAbortRef.current?.abort();
    };
  }, []);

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
    setDraftCoords({ latitude: lat, longitude: lon });
    setSearchQuery(item.display_name || '');
    setSearchResults([]);
    setHasSearched(false);
    setGpsError('');
    if (onToast) {
      onToast('Lokasi ditemukan. Geser peta bila perlu, lalu klik Simpan Lokasi.');
    }
  };

  const handleRequestGps = () => {
    requestDeviceLocation({
      onStart: () => {
        setIsLocatingGps(true);
        setGpsError('');
      },
      onSuccess: (lat, lng) => {
        setIsLocatingGps(false);
        setProgrammaticCenter([lat, lng]);
        setDraftCoords({ latitude: lat, longitude: lng });
        if (onToast) {
          onToast('Lokasi Anda berhasil diterapkan ke peta.');
        }
      },
      onError: (msg) => {
        setIsLocatingGps(false);
        setGpsError(msg);
      },
    });
  };

  const formattedDraftLat = formatPickerCoordinate(draftCoords?.latitude);
  const formattedDraftLng = formatPickerCoordinate(draftCoords?.longitude);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      closedby="any"
      onClose={onClose}
      className="pnongki-popup-dialog"
    >
      {isOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              dialogRef.current?.close();
            }
          }}
          className="w-full h-[100dvh] flex items-stretch sm:items-center justify-center sm:p-6"
        >
          <div className="w-full h-[100dvh] sm:h-[min(88dvh,720px)] sm:max-w-3xl bg-surface-card text-on-surface sm:rounded-3xl sm:border sm:border-border-hairline sm:shadow-2xl flex flex-col overflow-hidden">
            <div className="px-4 py-3 sm:px-6 sm:py-4 border-b border-border-hairline flex items-center justify-between gap-3 shrink-0 bg-surface-card">
              <div className="min-w-0">
                <h3 id={titleId} className="text-sm sm:text-base font-extrabold text-on-surface truncate">
                  Pilih Titik Lokasi di Peta
                </h3>
                <p className="text-[11px] text-charcoal-subtle">
                  Cari alamat, gunakan GPS, atau geser peta hingga pin tepat di lokasi tempat.
                </p>
              </div>
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                aria-label="Tutup popup peta"
                className="w-11 h-11 rounded-full border border-border-hairline bg-surface-card hover:bg-surface-container text-on-surface flex items-center justify-center shrink-0 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <div className="px-4 py-3 sm:px-6 border-b border-border-hairline bg-surface-container-low shrink-0 relative z-[600]">
              <LocationSearchAndGpsBar
                searchInputId={searchInputId}
                searchQuery={searchQuery}
                onSearchQueryChange={(val) => {
                  setSearchQuery(val);
                  if (!val.trim()) {
                    setSearchResults([]);
                    setHasSearched(false);
                    setSearchError('');
                  }
                }}
                onSearchSubmit={handleSearchLocation}
                onClearSearch={({ keepQuery }) => {
                  if (!keepQuery) setSearchQuery('');
                  setSearchResults([]);
                  setHasSearched(false);
                  setSearchError('');
                }}
                isSearching={isSearching}
                hasSearched={hasSearched}
                searchResults={searchResults}
                searchError={searchError}
                onSelectSearchResult={handleSelectSearchResult}
                onRequestGps={handleRequestGps}
                isLocatingGps={isLocatingGps}
                gpsError={gpsError}
                dropdownOverlay={true}
              />
            </div>

            <div className="relative isolate flex-1 min-h-[240px] bg-surface-container">
              <MapContainer
                center={
                  initialCoords
                    ? [initialCoords.latitude, initialCoords.longitude]
                    : DEFAULT_CENTER
                }
                zoom={initialCoords ? 16 : 15}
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
                  onCenterChange={(lat, lng) => {
                    setDraftCoords({ latitude: lat, longitude: lng });
                  }}
                  onMovingChange={setIsMoving}
                />
              </MapContainer>

              <MapCenterPin pinConfig={pinConfig} isMoving={isMoving} />
            </div>

            <div className="px-4 py-3 sm:px-6 sm:py-3.5 border-t border-border-hairline bg-surface-card flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 shrink-0 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <p className="text-[11px] font-medium text-charcoal-subtle tabular-nums">
                Koordinat pin:{' '}
                <span className="font-bold text-on-surface">
                  {formattedDraftLat && formattedDraftLng
                    ? `${formattedDraftLat}, ${formattedDraftLng}`
                    : '-'}
                </span>
              </p>

              <div className="grid grid-cols-2 sm:flex sm:items-center gap-2.5 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => dialogRef.current?.close()}
                  className="min-h-[44px] px-4 rounded-xl border border-border-hairline bg-surface-card hover:bg-surface-container text-on-surface text-xs font-bold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onConfirm(draftCoords.latitude, draftCoords.longitude);
                  }}
                  className="min-h-[44px] px-5 rounded-xl bg-primary-container text-on-primary-fixed hover:brightness-95 text-xs font-extrabold transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    check
                  </span>
                  <span>Simpan Lokasi</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}

export default function InteractiveMapPicker({
  latitude,
  longitude,
  onChange,
  categoryKey = 'nongkrong',
  hasError = false,
  errorMessage = '',
  onToast,
  variant = 'inline',
}) {
  const [isLocatingGps, setIsLocatingGps] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [isMoving, setIsMoving] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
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
    requestDeviceLocation({
      onStart: () => {
        setIsLocatingGps(true);
        setGpsError('');
      },
      onSuccess: (lat, lng) => {
        setIsLocatingGps(false);
        setProgrammaticCenter([lat, lng]);
        emitCoordinates(lat, lng, 'gps');
        if (onToast) {
          onToast('Lokasi Anda berhasil diterapkan ke peta.');
        }
      },
      onError: (msg) => {
        setIsLocatingGps(false);
        setGpsError(msg);
      },
    });
  };

  const initialCenter = parsedCoords
    ? [parsedCoords.latitude, parsedCoords.longitude]
    : DEFAULT_CENTER;

  if (variant === 'preview-modal') {
    const previewZoom = parsedCoords ? 16 : 14;

    return (
      <div className="pt-4 border-t border-border-hairline flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
          <div>
            <h3 className="text-xs font-bold text-on-surface">
              Titik Peta Lokasi <span className="text-red-600">*</span>
            </h3>
            <p className="text-[11px] text-charcoal-subtle">
              Gunakan lokasi saat ini atau pilih titik persis melalui peta popup.
            </p>
          </div>

          <div className="flex flex-wrap items-stretch gap-2 w-full sm:w-auto shrink-0">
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
              <span>{isLocatingGps ? 'Mendeteksi...' : 'Gunakan Lokasi Saya'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="min-h-[44px] flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-inverse-surface text-inverse-on-surface hover:bg-black text-xs font-bold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary shrink-0"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                map
              </span>
              <span>Pilih di Peta</span>
            </button>
          </div>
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

        <div
          aria-describedby={hasError && errorMessage ? coordsErrorId : undefined}
          className={`relative isolate z-0 w-full h-52 sm:h-60 rounded-2xl overflow-hidden bg-surface-container border ${
            hasError ? 'border-2 border-red-500 ring-2 ring-red-400/20' : 'border-border-hairline'
          }`}
        >
          <div className="w-full h-full pointer-events-none" aria-hidden="true">
            <MapContainer
              center={initialCenter}
              zoom={previewZoom}
              dragging={false}
              scrollWheelZoom={false}
              doubleClickZoom={false}
              touchZoom={false}
              boxZoom={false}
              keyboard={false}
              zoomControl={false}
              attributionControl={false}
              className="w-full h-full z-0"
            >
              <TileLayer
                attribution="&copy; OpenStreetMap contributors"
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <MapPreviewSync center={initialCenter} zoom={previewZoom} />
            </MapContainer>
          </div>

          <MapCenterPin pinConfig={pinConfig} muted={!parsedCoords} />

          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            aria-label={
              parsedCoords
                ? 'Ubah titik lokasi di peta popup'
                : 'Pilih titik lokasi di peta popup'
            }
            className="group absolute inset-0 z-[500] w-full h-full flex flex-col justify-between p-3 text-left bg-transparent hover:bg-black/5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
          >
            <span className="self-end inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-card/95 border border-border-hairline text-[11px] font-bold text-on-surface shadow-xs group-hover:border-on-surface transition-colors">
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                open_in_full
              </span>
              <span>{parsedCoords ? 'Ubah di Peta' : 'Ketuk untuk Pilih di Peta'}</span>
            </span>

            <span className="self-start inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-surface-card/95 border border-border-hairline text-[11px] text-on-surface shadow-xs max-w-full">
              <span
                className={`material-symbols-outlined text-[15px] shrink-0 ${
                  parsedCoords ? 'text-primary' : 'text-charcoal-subtle'
                }`}
                aria-hidden="true"
              >
                {parsedCoords ? 'check_circle' : 'location_searching'}
              </span>
              <span className="font-bold truncate tabular-nums">
                {parsedCoords
                  ? `Titik dipilih: ${parsedCoords.latitude.toFixed(5)}, ${parsedCoords.longitude.toFixed(5)}`
                  : 'Belum ada titik lokasi dipilih (preview area default)'}
              </span>
            </span>
          </button>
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

        <MapPickerDialog
          isOpen={isModalOpen}
          initialCoords={parsedCoords}
          pinConfig={pinConfig}
          onToast={onToast}
          onClose={() => setIsModalOpen(false)}
          onConfirm={(nextLat, nextLng) => {
            emitCoordinates(nextLat, nextLng, 'modal');
            setIsModalOpen(false);
            if (onToast) {
              onToast('Titik lokasi pada peta berhasil disimpan.');
            }
          }}
        />
      </div>
    );
  }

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

      <LocationSearchAndGpsBar
        searchInputId={searchInputId}
        searchQuery={searchQuery}
        onSearchQueryChange={(val) => {
          setSearchQuery(val);
          if (!val.trim()) {
            setSearchResults([]);
            setHasSearched(false);
            setSearchError('');
          }
        }}
        onSearchSubmit={handleSearchLocation}
        onClearSearch={({ keepQuery }) => {
          if (!keepQuery) setSearchQuery('');
          setSearchResults([]);
          setHasSearched(false);
          setSearchError('');
        }}
        isSearching={isSearching}
        hasSearched={hasSearched}
        searchResults={searchResults}
        searchError={searchError}
        onSelectSearchResult={handleSelectSearchResult}
        onRequestGps={handleRequestGps}
        isLocatingGps={isLocatingGps}
        gpsError={gpsError}
      />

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

        <MapCenterPin pinConfig={pinConfig} isMoving={isMoving} />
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
