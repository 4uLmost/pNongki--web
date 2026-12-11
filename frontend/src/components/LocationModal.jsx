import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_USER_LOCATION,
  PRESET_LOCATIONS,
  buildLocationFromCoords,
  formatCoordinatesLabel,
} from '../lib/location';

function getGeolocationErrorMessage(error) {
  if (!error) {
    return 'Gagal mendeteksi koordinat GPS perangkat. Pilih kawasan secara manual dari daftar di bawah.';
  }
  switch (error.code) {
    case 1:
      return 'Izin lokasi ditolak oleh browser. Aktifkan izin lokasi atau pilih area secara manual di bawah.';
    case 2:
      return 'Sinyal posisi perangkat tidak tersedia saat ini. Gunakan daftar kawasan manual di bawah.';
    case 3:
      return 'Permintaan GPS melebihi batas waktu. Coba lagi atau pilih kawasan secara manual.';
    default:
      return 'Geolokasi tidak tersedia pada perangkat ini. Pilih kawasan secara manual di bawah.';
  }
}

function getSourceBadgeLabel(source) {
  if (source === 'gps') return 'GPS Aktif';
  if (source === 'area') return 'Kawasan Manual';
  return 'Default';
}

export default function LocationModal({
  isOpen,
  onClose,
  userLocation = DEFAULT_USER_LOCATION,
  onSelectLocation,
}) {
  const dialogRef = useRef(null);
  const searchInputRef = useRef(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [isDetecting, setIsDetecting] = useState(false);
  const [gpsError, setGpsError] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
      requestAnimationFrame(() => {
        searchInputRef.current?.focus();
      });
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return undefined;

    let pressedOutside = false;
    const isOutside = (event) => {
      const rect = dialog.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    };

    const handlePointerDown = (event) => {
      pressedOutside = isOutside(event);
    };

    const handlePointerUp = (event) => {
      if (pressedOutside && isOutside(event)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', handlePointerDown);
    dialog.addEventListener('pointerup', handlePointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', handlePointerDown);
      dialog.removeEventListener('pointerup', handlePointerUp);
    };
  }, []);

  const filteredLocations = useMemo(() => {
    if (!searchQuery.trim()) return PRESET_LOCATIONS;
    const q = searchQuery.toLowerCase().trim();
    return PRESET_LOCATIONS.filter(
      (loc) =>
        loc.label.toLowerCase().includes(q) ||
        loc.region.toLowerCase().includes(q),
    );
  }, [searchQuery]);

  const handleUseCurrentLocation = () => {
    setGpsError('');

    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setGpsError(
        'Browser ini tidak mendukung API geolokasi. Pilih kawasan secara manual dari daftar di bawah.',
      );
      return;
    }

    setIsDetecting(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const nextLocation = buildLocationFromCoords(
          position.coords.latitude,
          position.coords.longitude,
          'gps',
          position.coords.accuracy,
        );
        setIsDetecting(false);
        onSelectLocation?.(nextLocation);
        onClose();
      },
      (error) => {
        setIsDetecting(false);
        setGpsError(getGeolocationErrorMessage(error));
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      },
    );
  };

  const handleSelectPreset = (preset) => {
    onSelectLocation?.({
      label: preset.label,
      latitude: preset.latitude,
      longitude: preset.longitude,
      source: 'area',
      accuracyMeters: null,
    });
    setSearchQuery('');
    onClose();
  };

  const activeCoordsText = formatCoordinatesLabel(
    userLocation?.latitude,
    userLocation?.longitude,
  );

  const handleDialogClose = () => {
    setGpsError('');
    onClose?.();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="location-modal-title"
      closedby="any"
      onClose={handleDialogClose}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-3xl bg-surface-card p-0 shadow-2xl border border-border-hairline text-on-surface backdrop:bg-black/60 backdrop:backdrop-blur-xs"
    >
      <div className="flex flex-col max-h-[88vh] p-6">
        <div className="flex items-start justify-between gap-3 pb-3.5 border-b border-border-hairline mb-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1
                id="location-modal-title"
                className="text-lg font-bold text-on-surface"
              >
                Pilih Lokasi Kamu
              </h1>
              <span className="px-2 py-0.5 rounded-full bg-surface-container text-[11px] font-bold text-on-surface border border-border-hairline">
                {getSourceBadgeLabel(userLocation?.source)}
              </span>
            </div>
            <p className="text-xs text-charcoal-subtle mt-1 truncate">
              Aktif:{' '}
              <strong className="text-primary font-semibold">
                {userLocation?.label || DEFAULT_USER_LOCATION.label}
              </strong>
            </p>
            <p className="text-[11px] text-charcoal-subtle font-mono mt-0.5">
              Koordinat: {activeCoordsText}
            </p>
          </div>

          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="min-w-11 min-h-11 -mr-2 -mt-2 flex items-center justify-center text-charcoal-subtle hover:text-on-surface rounded-full hover:bg-surface-container cursor-pointer transition-colors"
            aria-label="Tutup modal lokasi"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleUseCurrentLocation}
          disabled={isDetecting}
          className="w-full min-h-12 py-3 px-4 rounded-2xl bg-primary-container hover:bg-accent-hover text-on-surface text-xs font-bold transition-all shadow-xs flex items-center justify-between mb-3 cursor-pointer active:scale-98 disabled:opacity-60"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-surface-card/90 flex items-center justify-center text-primary shrink-0 shadow-2xs">
              <span
                className={`material-symbols-outlined text-[18px] ${
                  isDetecting ? 'animate-spin' : ''
                }`}
              >
                {isDetecting ? 'sync' : 'my_location'}
              </span>
            </div>
            <div className="text-left min-w-0">
              <p className="font-bold text-xs text-on-surface">
                {isDetecting
                  ? 'Membaca Koordinat GPS...'
                  : 'Gunakan Lokasi Saat Ini'}
              </p>
              <p className="text-[11px] font-normal text-on-surface/80 truncate">
                Baca lintang dan bujur perangkat secara langsung
              </p>
            </div>
          </div>
          <span className="material-symbols-outlined text-[18px] shrink-0">
            chevron_right
          </span>
        </button>

        {gpsError && (
          <div
            role="alert"
            className="mb-3 rounded-xl border border-error/30 bg-error/10 px-3.5 py-2.5 text-xs text-error font-medium flex items-start gap-2"
          >
            <span className="material-symbols-outlined text-[16px] shrink-0 mt-0.5">
              location_off
            </span>
            <span>{gpsError}</span>
          </div>
        )}

        <div className="flex flex-col flex-1 min-h-0">
          <div className="relative mb-3">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 material-symbols-outlined text-[18px] text-charcoal-subtle">
              search
            </span>
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari area Bandung atau Malang..."
              aria-label="Cari area kawasan"
              className="w-full min-h-11 pl-10 pr-10 py-2.5 rounded-xl bg-surface-container-low border border-border-hairline text-xs font-medium text-on-surface placeholder:text-charcoal-subtle focus:outline-none focus:border-primary focus:bg-surface-card transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Hapus pencarian kawasan"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-charcoal-subtle hover:text-on-surface cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">
                  cancel
                </span>
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar space-y-1.5 pr-1 max-h-[320px]">
            {filteredLocations.length === 0 ? (
              <div className="py-8 text-center text-xs text-charcoal-subtle">
                Area tidak ditemukan. Coba kata kunci kawasan lain.
              </div>
            ) : (
              filteredLocations.map((loc) => {
                const isSelected =
                  Math.abs(
                    Number(userLocation?.latitude) - loc.latitude,
                  ) < 0.002 &&
                  Math.abs(
                    Number(userLocation?.longitude) - loc.longitude,
                  ) < 0.002;
                return (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => handleSelectPreset(loc)}
                    className={`w-full min-h-11 p-2.5 rounded-xl text-left text-xs font-semibold flex items-center justify-between gap-2 transition-colors border cursor-pointer ${
                      isSelected
                        ? 'bg-primary-container text-on-surface border-primary/30 font-bold'
                        : 'bg-surface-container-low hover:bg-surface-container border-border-hairline text-on-surface'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`material-symbols-outlined text-[16px] shrink-0 ${
                          isSelected ? 'text-primary' : 'text-charcoal-subtle'
                        }`}
                      >
                        location_on
                      </span>
                      <div className="min-w-0">
                        <p className="truncate">{loc.label}</p>
                        <p className="text-[11px] font-normal text-charcoal-subtle">
                          {loc.region} ({loc.latitude.toFixed(3)},{' '}
                          {loc.longitude.toFixed(3)})
                        </p>
                      </div>
                    </div>
                    {isSelected && (
                      <span className="material-symbols-outlined text-[16px] text-primary shrink-0">
                        check
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}
