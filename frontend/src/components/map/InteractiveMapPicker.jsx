import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  MapContainer,
  Marker,
  TileLayer,
  useMap,
} from 'react-leaflet';
import {
  createSpotPinHtml,
  formatPickerCoordinate,
  parsePickerCoordinates,
  resolveCategoryPinKey,
} from './mapPins';

const DEFAULT_CENTER = [-6.8915, 107.6107];

function MapPickerController({ markerCoords, focusTriggerRef }) {
  const map = useMap();

  useEffect(() => {
    focusTriggerRef.current = () => {
      const target = markerCoords || DEFAULT_CENTER;
      map.setView(target, Math.max(map.getZoom(), 16), { animate: true });
    };
  }, [map, markerCoords, focusTriggerRef]);

  useEffect(() => {
    if (markerCoords) {
      map.setView(markerCoords, Math.max(map.getZoom(), 16), { animate: true });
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
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [hasSearched, setHasSearched] = useState(false);

  const focusTriggerRef = useRef(() => {});
  const searchAbortRef = useRef(null);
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

  const emitCoordinates = (nextLat, nextLng, source) => {
    const formattedLat = formatPickerCoordinate(nextLat);
    const formattedLng = formatPickerCoordinate(nextLng);
    setGpsError('');
    if (onChange) {
      onChange({
        latitude: formattedLat,
        longitude: formattedLng,
        source,
      });
    }
  };

  const handlePinDrag = (latVal, lngVal) => {
    emitCoordinates(latVal, lngVal, 'drag');
    if (onToast) {
      onToast('Posisi pin lokasi diperbarui.');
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
      setSearchError('Pencarian lokasi gagal dimuat. Silakan geser pin langsung di peta.');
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

    emitCoordinates(lat, lon, 'search');
    setSearchQuery(item.display_name || '');
    setSearchResults([]);
    setHasSearched(false);
    if (onToast) {
      onToast('Lokasi ditemukan. Geser pin jika perlu penyesuaian.');
    }
  };

  const handleRequestGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsError(
        'Browser ini tidak mendukung geolokasi perangkat. Gunakan pencarian lokasi atau geser pin di peta.',
      );
      return;
    }

    setIsLocatingGps(true);
    setGpsError('');

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocatingGps(false);
        emitCoordinates(pos.coords.latitude, pos.coords.longitude, 'gps');
        if (onToast) {
          onToast('Lokasi Anda berhasil diterapkan ke pin peta.');
        }
      },
      (err) => {
        setIsLocatingGps(false);
        let msg = 'Gagal mendeteksi lokasi perangkat.';
        if (err?.code === 1) {
          msg = 'Izin akses lokasi ditolak oleh browser. Aktifkan izin lokasi atau geser pin langsung di peta.';
        } else if (err?.code === 2) {
          msg = 'Lokasi perangkat tidak tersedia. Silakan cari alamat atau geser pin pada peta.';
        } else if (err?.code === 3) {
          msg = 'Permintaan lokasi habis waktu. Coba lagi atau geser pin pada peta.';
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
            Cari lokasi, geser pin pada peta, atau gunakan lokasi perangkat Anda.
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
            {isLocatingGps ? 'Mendeteksi Lokasi...' : 'Gunakan Lokasi Saya'}
          </span>
        </button>
      </div>

      <div className="relative" role="search" aria-label="Cari lokasi di peta">
        <div className="flex items-center gap-2">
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
          <button
            type="button"
            onClick={handleSearchLocation}
            disabled={isSearching || searchQuery.trim().length < 2}
            className="min-h-[44px] px-4 rounded-xl bg-inverse-surface text-inverse-on-surface hover:bg-black text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {isSearching ? 'Mencari...' : 'Cari'}
          </button>
        </div>

        {(searchResults.length > 0 || (hasSearched && !isSearching && !searchError)) && (
          <div className="mt-1.5 rounded-2xl bg-surface-card border border-border-hairline shadow-lg overflow-hidden z-[500] relative">
            {searchResults.length > 0 ? (
              <ul role="listbox" aria-label="Hasil pencarian lokasi" className="divide-y divide-border-hairline max-h-56 overflow-y-auto">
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
                Lokasi tidak ditemukan. Coba kata kunci jalan atau kawasan lain, lalu geser pin di peta.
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
        className={`relative isolate z-0 w-full h-72 sm:h-80 rounded-2xl overflow-hidden bg-surface-container border ${
          hasError ? 'border-2 border-red-500 ring-2 ring-red-400/20' : 'border-border-hairline'
        }`}
      >
        <MapContainer
          center={markerCoords || DEFAULT_CENTER}
          zoom={markerCoords ? 16 : 15}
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
            focusTriggerRef={focusTriggerRef}
          />
          <Marker
            position={markerCoords || DEFAULT_CENTER}
            icon={spotIcon}
            draggable={true}
            eventHandlers={{
              dragend(e) {
                const pos = e.target.getLatLng();
                handlePinDrag(pos.lat, pos.lng);
              },
            }}
          />
        </MapContainer>

        <button
          type="button"
          onClick={() => focusTriggerRef.current()}
          aria-label="Fokus ke pin lokasi"
          title="Fokus ke pin lokasi"
          className="absolute top-3 right-3 z-[450] min-w-[44px] min-h-[44px] rounded-xl bg-surface-card/95 border border-border-hairline text-on-surface hover:bg-surface-container shadow-xs flex items-center justify-center cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            center_focus_strong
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
    </div>
  );
}
