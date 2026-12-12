import React, { useMemo, useState } from 'react';
import {
  DEFAULT_USER_LOCATION,
  PRESET_LOCATIONS,
  buildLocationFromCoords,
  formatCoordinatesLabel,
} from '../../lib/location';
import { SORT_OPTIONS } from './exploreData';

const FACILITY_ITEMS = [
  { id: 'WiFi Kencang', label: 'WiFi Kencang' },
  { id: 'Stopkontak / Colokan', label: 'Stopkontak Tiap Meja' },
  { id: 'Kursi Ergonomis', label: 'Kursi Nyaman' },
  { id: 'Outdoor Area', label: 'Area Outdoor' },
  { id: 'Parkir Luas', label: 'Parkir Luas' },
];

const RATING_ITEMS = [
  { key: 'all', label: 'Semua' },
  { key: '4.0', label: '4.0+', star: true },
  { key: '4.5', label: '4.5+', star: true },
];

function getGeolocationErrorMessage(error) {
  if (!error) {
    return 'Gagal membaca GPS perangkat. Pilih kawasan dari daftar di bawah.';
  }
  switch (error.code) {
    case 1:
      return 'Izin lokasi ditolak browser. Aktifkan izin lokasi atau pilih kawasan manual.';
    case 2:
      return 'Sinyal GPS tidak tersedia saat ini. Pilih kawasan manual di bawah.';
    case 3:
      return 'Permintaan GPS melebihi batas waktu. Coba lagi atau pilih kawasan manual.';
    default:
      return 'Geolokasi tidak didukung pada perangkat ini.';
  }
}

function isSameCoords(locA, locB) {
  if (!locA || !locB) return false;
  return (
    Math.abs(Number(locA.latitude) - Number(locB.latitude)) < 0.002 &&
    Math.abs(Number(locA.longitude) - Number(locB.longitude)) < 0.002
  );
}

function FilterAccordionGroup({ title, badgeText = '', defaultOpen = true, children }) {
  return (
    <details
      open={defaultOpen}
      className="pnongki-accordion border-b border-border-hairline last:border-b-0 py-3.5 first:pt-1"
    >
      <summary className="w-full min-h-10 flex items-center justify-between gap-2 cursor-pointer select-none rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
        <span className="flex items-center gap-2 min-w-0">
          <span className="font-extrabold text-sm text-on-surface truncate">{title}</span>
          {badgeText && (
            <span className="px-2 py-0.5 rounded-full bg-primary-container text-on-primary-fixed text-[10px] font-extrabold shrink-0">
              {badgeText}
            </span>
          )}
        </span>
        <span
          className="material-symbols-outlined text-[20px] text-on-surface-variant pnongki-accordion-chevron shrink-0"
          aria-hidden="true"
        >
          expand_less
        </span>
      </summary>
      <div className="pt-2.5">{children}</div>
    </details>
  );
}

function getChipClassName(isActive, embedded) {
  const heightClass = embedded ? 'min-h-11 px-4 text-xs' : 'min-h-9 px-3.5 text-xs';
  if (isActive) {
    return `${heightClass} rounded-full border border-inverse-surface bg-inverse-surface text-inverse-on-surface font-bold inline-flex items-center gap-1.5 shadow-2xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary`;
  }
  return `${heightClass} rounded-full border border-outline-variant/80 bg-surface-card hover:bg-surface-container text-on-surface font-medium inline-flex items-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary`;
}

export default function ExploreFilterSidebar({
  resetFilters,
  spotCategories,
  specialCategories,
  selectedCategory,
  setSelectedCategory,
  openNowOnly,
  setOpenNowOnly,
  open24HoursOnly,
  setOpen24HoursOnly,
  selectedFacilities,
  toggleFacility,
  minRating,
  setMinRating,
  maxDistance,
  setMaxDistance,
  sortBy = 'distance',
  setSortBy,
  userLocation = DEFAULT_USER_LOCATION,
  onSelectLocation,
  onCollapse,
  embedded = false,
}) {
  const [isLocationListExpanded, setIsLocationListExpanded] = useState(false);
  const [locationSearch, setLocationSearch] = useState('');
  const [isDetectingGps, setIsDetectingGps] = useState(false);
  const [gpsError, setGpsError] = useState('');

  const isGpsSelected = userLocation?.source === 'gps';

  const quickLocationPresets = useMemo(() => {
    const base = PRESET_LOCATIONS.slice(0, 6);
    if (isGpsSelected) return base;
    const selectedPreset = PRESET_LOCATIONS.find((preset) =>
      isSameCoords(userLocation, preset),
    );
    if (selectedPreset && !base.some((item) => item.id === selectedPreset.id)) {
      return [selectedPreset, ...base.slice(0, 5)];
    }
    return base;
  }, [userLocation, isGpsSelected]);

  const filteredPresetLocations = useMemo(() => {
    const q = locationSearch.trim().toLowerCase();
    if (!q) return PRESET_LOCATIONS;
    return PRESET_LOCATIONS.filter(
      (loc) =>
        loc.label.toLowerCase().includes(q) || loc.region.toLowerCase().includes(q),
    );
  }, [locationSearch]);

  const handleSelectMyLocation = () => {
    setGpsError('');
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setGpsError('Browser ini tidak mendukung deteksi GPS perangkat.');
      return;
    }

    setIsDetectingGps(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const nextLocation = buildLocationFromCoords(
          position.coords.latitude,
          position.coords.longitude,
          'gps',
          position.coords.accuracy,
        );
        setIsDetectingGps(false);
        onSelectLocation?.(nextLocation);
      },
      (error) => {
        setIsDetectingGps(false);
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
    setGpsError('');
    onSelectLocation?.({
      label: preset.label,
      latitude: preset.latitude,
      longitude: preset.longitude,
      source: 'area',
      accuracyMeters: null,
    });
  };

  const activeCoordsText = formatCoordinatesLabel(
    userLocation?.latitude,
    userLocation?.longitude,
  );

  const locationAllView = (
    <div className="flex flex-col gap-3 pb-2">
      <button
        type="button"
        onClick={() => {
          setIsLocationListExpanded(false);
          setLocationSearch('');
        }}
        className="self-start min-h-10 pr-3 -ml-1 rounded-xl inline-flex items-center gap-1.5 text-xs font-bold text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
          chevron_left
        </span>
        <span>Semua filter</span>
      </button>

      <h4 className="text-lg font-extrabold text-on-surface">Lokasi</h4>

      <div className="relative flex items-center">
        <span
          className="material-symbols-outlined text-[18px] text-charcoal-subtle absolute left-3.5 pointer-events-none"
          aria-hidden="true"
        >
          search
        </span>
        <label htmlFor={embedded ? 'mobile-loc-search' : 'desktop-loc-search'} className="sr-only">
          Cari kawasan Bandung atau Malang
        </label>
        <input
          id={embedded ? 'mobile-loc-search' : 'desktop-loc-search'}
          type="text"
          value={locationSearch}
          onChange={(e) => setLocationSearch(e.target.value)}
          placeholder="Cari kawasan Bandung atau Malang..."
          className="w-full min-h-11 pl-10 pr-9 rounded-full border border-outline-variant bg-surface-card text-xs font-medium text-on-surface placeholder:text-charcoal-subtle focus:outline-none focus:border-primary"
        />
        {locationSearch && (
          <button
            type="button"
            onClick={() => setLocationSearch('')}
            aria-label="Hapus pencarian lokasi"
            className="absolute right-1.5 w-8 h-8 rounded-full flex items-center justify-center text-charcoal-subtle hover:text-on-surface"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              close
            </span>
          </button>
        )}
      </div>

      {gpsError && (
        <p role="alert" className="text-xs font-semibold text-error">
          {gpsError}
        </p>
      )}

      <div className="flex flex-col divide-y divide-border-hairline/60">
        <button
          type="button"
          onClick={handleSelectMyLocation}
          disabled={isDetectingGps}
          aria-pressed={isGpsSelected}
          className="w-full min-h-12 py-2.5 px-1 flex items-center gap-3 text-left hover:bg-surface rounded-xl transition-colors disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary"
        >
          <span
            className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-colors ${
              isGpsSelected
                ? 'bg-inverse-surface border-inverse-surface text-inverse-on-surface'
                : 'border-outline bg-surface-card'
            }`}
            aria-hidden="true"
          >
            {isGpsSelected && (
              <span className="material-symbols-outlined text-[14px]">check</span>
            )}
          </span>
          <span
            className={`material-symbols-outlined text-[18px] text-primary shrink-0 ${
              isDetectingGps ? 'animate-spin' : ''
            }`}
            aria-hidden="true"
          >
            {isDetectingGps ? 'sync' : 'my_location'}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-extrabold text-on-surface">
              {isDetectingGps ? 'Mendeteksi GPS...' : 'Lokasi Saya (GPS)'}
            </p>
            <p className="text-[11px] text-charcoal-subtle truncate">
              {isGpsSelected
                ? `${userLocation.label} (${activeCoordsText})`
                : 'Gunakan koordinat GPS perangkat saat ini'}
            </p>
          </div>
        </button>

        {filteredPresetLocations.length === 0 ? (
          <p className="py-6 text-center text-xs text-charcoal-subtle">
            Kawasan tidak ditemukan. Coba kata kunci lain.
          </p>
        ) : (
          filteredPresetLocations.map((loc) => {
            const isSelected = !isGpsSelected && isSameCoords(userLocation, loc);
            return (
              <button
                key={loc.id}
                type="button"
                onClick={() => handleSelectPreset(loc)}
                aria-pressed={isSelected}
                className="w-full min-h-12 py-2.5 px-1 flex items-center gap-3 text-left hover:bg-surface rounded-xl transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary"
              >
                <span
                  className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-colors ${
                    isSelected
                      ? 'bg-inverse-surface border-inverse-surface text-inverse-on-surface'
                      : 'border-outline bg-surface-card'
                  }`}
                  aria-hidden="true"
                >
                  {isSelected && (
                    <span className="material-symbols-outlined text-[14px]">check</span>
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-on-surface truncate">{loc.label}</p>
                  <p className="text-[11px] text-charcoal-subtle truncate">{loc.region}</p>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );

  const mainAccordions = (
    <div className="flex flex-col">
      <FilterAccordionGroup
        title="Lokasi & Radius"
        badgeText={maxDistance < 25 ? `< ${maxDistance} km` : ''}
      >
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleSelectMyLocation}
              disabled={isDetectingGps}
              aria-pressed={isGpsSelected}
              className={getChipClassName(isGpsSelected, embedded)}
            >
              <span
                className={`material-symbols-outlined text-[15px] ${
                  isDetectingGps
                    ? 'animate-spin'
                    : isGpsSelected
                    ? 'text-primary-container'
                    : 'text-primary'
                }`}
                aria-hidden="true"
              >
                {isDetectingGps ? 'sync' : 'my_location'}
              </span>
              <span>{isDetectingGps ? 'Membaca GPS...' : 'Lokasi Saya'}</span>
            </button>

            {quickLocationPresets.map((preset) => {
              const isSelected = !isGpsSelected && isSameCoords(userLocation, preset);
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleSelectPreset(preset)}
                  className={getChipClassName(isSelected, embedded)}
                >
                  <span>{preset.label}</span>
                </button>
              );
            })}
          </div>

          {gpsError && (
            <p role="alert" className="text-[11px] font-semibold text-error">
              {gpsError}
            </p>
          )}

          <button
            type="button"
            onClick={() => setIsLocationListExpanded(true)}
            className="self-start min-h-9 px-1 text-xs font-extrabold text-on-surface hover:text-primary underline underline-offset-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Tampilkan semua
          </button>

          <div className="flex flex-col gap-1.5 px-0.5 pt-1 border-t border-border-hairline/70">
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor={embedded ? 'mobile-radius-range' : 'desktop-radius-range'}
                className="font-semibold text-charcoal-subtle"
              >
                Jarak Maksimal
              </label>
              <span className="font-extrabold text-primary">
                {maxDistance >= 25 ? 'Semua Jarak' : `< ${maxDistance.toFixed(1)} km`}
              </span>
            </div>
            <input
              id={embedded ? 'mobile-radius-range' : 'desktop-radius-range'}
              className="w-full h-2 bg-surface-container rounded-lg accent-primary cursor-pointer"
              max="25"
              min="1"
              step="0.5"
              type="range"
              value={maxDistance}
              onChange={(e) => setMaxDistance(parseFloat(e.target.value))}
            />
            <div className="flex justify-between text-[11px] text-charcoal-subtle font-medium">
              <span>1 km</span>
              <span>12 km</span>
              <span>Semua</span>
            </div>
          </div>
        </div>
      </FilterAccordionGroup>

      {setSortBy && (
        <FilterAccordionGroup title="Urutkan">
          <div className="flex flex-wrap gap-2">
            {SORT_OPTIONS.map((opt) => {
              const isSelected = sortBy === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSortBy(opt.id)}
                  className={getChipClassName(isSelected, embedded)}
                >
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </FilterAccordionGroup>
      )}

      <FilterAccordionGroup title="Kategori Spot">
        <div className="flex flex-wrap gap-2">
          {spotCategories.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setSelectedCategory(cat.id)}
                className={getChipClassName(isSelected, embedded)}
              >
                <span>{cat.label}</span>
                <span
                  className={`text-[11px] font-bold ${
                    isSelected ? 'text-primary-container' : 'text-charcoal-subtle'
                  }`}
                >
                  {cat.count}
                </span>
              </button>
            );
          })}
        </div>
      </FilterAccordionGroup>

      <FilterAccordionGroup title="Kategori Khusus">
        <div className="flex flex-wrap gap-2">
          {specialCategories.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setSelectedCategory(isSelected ? 'all' : cat.id)}
                className={getChipClassName(isSelected, embedded)}
              >
                <span>{cat.label}</span>
                <span
                  className={`text-[11px] font-bold ${
                    isSelected ? 'text-primary-container' : 'text-charcoal-subtle'
                  }`}
                >
                  {cat.count}
                </span>
              </button>
            );
          })}
        </div>
      </FilterAccordionGroup>

      <FilterAccordionGroup title="Jam Operasional">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            aria-pressed={openNowOnly}
            onClick={() => setOpenNowOnly(!openNowOnly)}
            className={getChipClassName(openNowOnly, embedded)}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                openNowOnly ? 'bg-primary-container' : 'bg-status-open'
              }`}
              aria-hidden="true"
            />
            <span>Buka Sekarang</span>
          </button>

          <button
            type="button"
            aria-pressed={open24HoursOnly}
            onClick={() => setOpen24HoursOnly(!open24HoursOnly)}
            className={getChipClassName(open24HoursOnly, embedded)}
          >
            <span>Buka 24 Jam</span>
          </button>
        </div>
      </FilterAccordionGroup>

      <FilterAccordionGroup
        title="Fasilitas"
        badgeText={selectedFacilities.length > 0 ? `${selectedFacilities.length}` : ''}
      >
        <div className="flex flex-wrap gap-2">
          {FACILITY_ITEMS.map((item) => {
            const isChecked = selectedFacilities.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={isChecked}
                onClick={() => toggleFacility(item.id)}
                className={getChipClassName(isChecked, embedded)}
              >
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </FilterAccordionGroup>

      <FilterAccordionGroup title="Rating Minimal">
        <div className="flex flex-wrap gap-2">
          {RATING_ITEMS.map((item) => {
            const isSelected = minRating === item.key;
            return (
              <button
                key={item.key}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setMinRating(item.key)}
                className={getChipClassName(isSelected, embedded)}
              >
                {item.star && (
                  <span
                    className={`material-symbols-outlined text-[14px] fill-1 ${
                      isSelected ? 'text-primary-container' : 'text-amber-500'
                    }`}
                    aria-hidden="true"
                  >
                    star
                  </span>
                )}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </FilterAccordionGroup>
    </div>
  );

  const bodyContent = isLocationListExpanded ? locationAllView : mainAccordions;

  if (embedded) {
    return bodyContent;
  }

  return (
    <aside className="w-full shrink-0 bg-surface-card border border-border-hairline rounded-2xl p-5 shadow-xs flex flex-col transition-all">
      <div className="flex items-center justify-between pb-3 border-b border-border-hairline gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
            tune
          </span>
          <h3 className="font-extrabold text-sm text-on-surface truncate">Filter</h3>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={resetFilters}
            className="min-h-8 px-2.5 rounded-lg text-xs font-semibold text-on-surface-variant hover:text-primary hover:bg-surface-container flex items-center gap-1 transition-colors underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            type="button"
          >
            Reset
          </button>
          {onCollapse && (
            <button
              type="button"
              onClick={onCollapse}
              aria-label="Sembunyikan panel filter"
              title="Sembunyikan Filter"
              className="w-8 h-8 rounded-lg border border-border-hairline text-charcoal-subtle hover:text-on-surface hover:bg-surface-container flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                chevron_left
              </span>
            </button>
          )}
        </div>
      </div>

      {bodyContent}
    </aside>
  );
}
