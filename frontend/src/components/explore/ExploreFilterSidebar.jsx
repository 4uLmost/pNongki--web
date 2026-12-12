import React from 'react';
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
  userLocation,
  onOpenLocationModal,
  onCollapse,
  embedded = false,
}) {
  const activeLocationLabel = userLocation?.label || 'Kampus ITB & Dago, Bandung';

  const content = (
    <div className="flex flex-col">
      <FilterAccordionGroup
        title="Lokasi & Radius"
        badgeText={maxDistance < 25 ? `< ${maxDistance} km` : ''}
      >
        <div className="flex flex-col gap-3">
          <div className="rounded-2xl bg-surface border border-border-hairline p-3 flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="material-symbols-outlined text-[18px] text-primary shrink-0"
                aria-hidden="true"
              >
                near_me
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-charcoal-subtle">Titik Acuan Jarak</p>
                <p className="text-xs font-extrabold text-on-surface truncate">
                  {activeLocationLabel}
                </p>
              </div>
            </div>
            {onOpenLocationModal && (
              <button
                type="button"
                onClick={onOpenLocationModal}
                className="min-h-9 px-3 rounded-full border border-outline-variant bg-surface-card hover:bg-primary-container text-on-surface text-xs font-bold shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                Ubah
              </button>
            )}
          </div>

          <div className="flex flex-col gap-1.5 px-0.5">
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

  if (embedded) {
    return content;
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

      {content}
    </aside>
  );
}
