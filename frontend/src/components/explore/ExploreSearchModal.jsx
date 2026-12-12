import React, { useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../../lib/api';
import { clearRecentPlaces, getRecentPlaces, isPlacePartner } from './exploreData';

const FALLBACK_PLACE_IMAGE =
  'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=400&q=80';

function PlaceSuggestionRow({ place, onSelect }) {
  const thumb = place.cover_image_url || place.imageUrl || FALLBACK_PLACE_IMAGE;
  const isPartner = isPlacePartner(place);
  const subtitleParts = [
    place.category || 'Spot Nongkrong',
    place.city || 'Bandung',
    typeof place.distanceKm === 'number' ? `${place.distanceKm.toFixed(1)} km` : null,
  ].filter(Boolean);

  return (
    <button
      type="button"
      onClick={() => onSelect(place)}
      className="w-full min-h-[60px] px-4 py-2.5 hover:bg-surface flex items-center gap-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary"
    >
      <img
        src={thumb}
        alt={place.name}
        width="52"
        height="52"
        loading="lazy"
        className="w-[52px] h-[52px] rounded-xl object-cover bg-surface-container shrink-0 border border-border-hairline"
        onError={(e) => {
          if (e.currentTarget.src !== FALLBACK_PLACE_IMAGE) {
            e.currentTarget.src = FALLBACK_PLACE_IMAGE;
          }
        }}
      />

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <p className="text-sm font-bold text-on-surface truncate">{place.name}</p>
          {isPartner && (
            <span className="px-1.5 py-0.5 rounded-md bg-primary-container text-on-primary-fixed text-[10px] font-extrabold shrink-0">
              Mitra Resmi
            </span>
          )}
        </div>
        <p className="text-xs text-charcoal-subtle truncate mt-0.5">
          {subtitleParts.join(' · ')}
        </p>
      </div>

      <span
        className="material-symbols-outlined text-[18px] text-charcoal-subtle shrink-0"
        aria-hidden="true"
      >
        chevron_right
      </span>
    </button>
  );
}

function SearchModalBody({
  initialQuery,
  isDesktop,
  userLocation,
  suggestedPlaces,
  onSubmitQuery,
  onSelectPlace,
  onRequestClose,
}) {
  const inputRef = useRef(null);
  const [draftQuery, setDraftQuery] = useState(initialQuery || '');
  const [liveResults, setLiveResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [recentPlaces, setRecentPlaces] = useState(() => getRecentPlaces());

  useEffect(() => {
    const rafId = requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => cancelAnimationFrame(rafId);
  }, []);

  const trimmedQuery = draftQuery.trim();
  const isLiveSearchActive = trimmedQuery.length >= 2;

  useEffect(() => {
    if (!isLiveSearchActive) return;

    const controller = new AbortController();
    let cancelled = false;
    const timer = setTimeout(async () => {
      setIsSearching(true);
      setSearchError('');
      try {
        const res = await api.getPlacesCatalog({
          page: 1,
          limit: 6,
          query: trimmedQuery,
          lat: userLocation?.latitude,
          lng: userLocation?.longitude,
          sort: 'distance',
          signal: controller.signal,
        });
        if (!cancelled) {
          setLiveResults(Array.isArray(res.data) ? res.data : []);
        }
      } catch (err) {
        if (cancelled || err.name === 'AbortError') return;
        setLiveResults([]);
        setSearchError(err.message || 'Gagal memuat saran pencarian.');
      } finally {
        if (!cancelled) {
          setIsSearching(false);
        }
      }
    }, 200);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, [isLiveSearchActive, trimmedQuery, userLocation?.latitude, userLocation?.longitude]);

  const featuredPlaces = useMemo(() => {
    const source = Array.isArray(suggestedPlaces) ? suggestedPlaces : [];
    const sorted = [...source].sort((a, b) => {
      const aPartner = isPlacePartner(a) ? 1 : 0;
      const bPartner = isPlacePartner(b) ? 1 : 0;
      if (aPartner !== bPartner) return bPartner - aPartner;
      const aDist = typeof a.distanceKm === 'number' ? a.distanceKm : 9999;
      const bDist = typeof b.distanceKm === 'number' ? b.distanceKm : 9999;
      return aDist - bDist;
    });
    return sorted.slice(0, 4);
  }, [suggestedPlaces]);

  const handleFormSubmit = (event) => {
    event.preventDefault();
    onSubmitQuery(trimmedQuery);
  };

  return (
    <div
      className={
        isDesktop
          ? 'mt-4 w-[min(42rem,calc(100%-2rem))] mx-auto rounded-3xl bg-surface-card border border-border-hairline shadow-2xl overflow-hidden flex flex-col max-h-[min(78dvh,640px)] text-on-surface'
          : 'w-full h-full bg-surface-card flex flex-col text-on-surface'
      }
    >
      <form
        onSubmit={handleFormSubmit}
        className="px-3 sm:px-4 py-2.5 border-b border-border-hairline flex items-center gap-2 shrink-0 bg-surface-card"
      >
        {!isDesktop && (
          <button
            type="button"
            onClick={onRequestClose}
            aria-label="Kembali ke Explore"
            className="min-w-11 min-h-11 rounded-full flex items-center justify-center text-on-surface hover:bg-surface-container transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary shrink-0"
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              arrow_back
            </span>
          </button>
        )}

        {isDesktop && (
          <span
            className="material-symbols-outlined text-[20px] text-primary ml-1 shrink-0"
            aria-hidden="true"
          >
            search
          </span>
        )}

        <label htmlFor="explore-search-modal-input" className="sr-only">
          Cari tempat nongkrong, nugas, atau fasilitas publik
        </label>
        <input
          id="explore-search-modal-input"
          ref={inputRef}
          type="text"
          inputMode="search"
          enterKeyHint="search"
          maxLength={60}
          value={draftQuery}
          onChange={(e) => setDraftQuery(e.target.value)}
          placeholder="Cari nama kafe, kawasan, atau fasilitas..."
          className="flex-1 min-w-0 min-h-11 px-2 bg-transparent text-sm font-semibold text-on-surface placeholder:text-charcoal-subtle border-0 focus:outline-none"
        />

        {draftQuery && (
          <button
            type="button"
            onClick={() => {
              setDraftQuery('');
              setLiveResults([]);
              inputRef.current?.focus();
            }}
            aria-label="Bersihkan kata kunci"
            className="min-w-10 min-h-10 rounded-full flex items-center justify-center text-charcoal-subtle hover:text-on-surface hover:bg-surface-container transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              close
            </span>
          </button>
        )}

        <button
          type="submit"
          aria-label="Terapkan pencarian"
          className="min-w-11 min-h-11 px-3 rounded-xl flex items-center justify-center text-primary hover:bg-surface-container font-bold text-xs gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary shrink-0"
        >
          <span className="material-symbols-outlined text-[21px]" aria-hidden="true">
            search
          </span>
          {isDesktop && <span className="text-on-surface">Cari</span>}
        </button>
      </form>

      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain custom-scrollbar py-2">
        {isLiveSearchActive ? (
          <div>
            {isSearching ? (
              <div className="px-4 py-8 text-center flex flex-col items-center gap-2 text-charcoal-subtle">
                <span
                  className="material-symbols-outlined text-[26px] text-primary animate-spin"
                  aria-hidden="true"
                >
                  progress_activity
                </span>
                <p className="text-xs font-semibold">Mencari tempat yang cocok...</p>
              </div>
            ) : searchError ? (
              <div role="alert" className="px-4 py-6 text-center text-xs text-error font-semibold">
                {searchError}
              </div>
            ) : liveResults.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <p className="text-sm font-bold text-on-surface">
                  Tidak ada hasil untuk &quot;{trimmedQuery}&quot;
                </p>
                <p className="text-xs text-charcoal-subtle mt-1">
                  Coba kata kunci lain atau tekan Cari untuk menyaring halaman Explore.
                </p>
              </div>
            ) : (
              <div>
                <div className="px-4 py-2 flex items-center justify-between">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-charcoal-subtle">
                    Hasil Pencarian
                  </span>
                  <button
                    type="button"
                    onClick={() => onSubmitQuery(trimmedQuery)}
                    className="text-xs font-bold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    Lihat semua hasil
                  </button>
                </div>
                <div className="divide-y divide-border-hairline/60">
                  {liveResults.map((place) => (
                    <PlaceSuggestionRow
                      key={place.id}
                      place={place}
                      onSelect={onSelectPlace}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-3 pb-4">
            {draftQuery.trim().length === 1 && (
              <p className="px-4 pt-1 text-xs text-charcoal-subtle">
                Ketik minimal 2 karakter untuk melihat saran cepat.
              </p>
            )}

            {featuredPlaces.length > 0 && (
              <div>
                <p className="px-4 py-2 text-xs font-extrabold text-on-surface">
                  Mitra Resmi &amp; Spot Terdekat
                </p>
                <div className="divide-y divide-border-hairline/60">
                  {featuredPlaces.map((place) => (
                    <PlaceSuggestionRow
                      key={`featured-${place.id}`}
                      place={place}
                      onSelect={onSelectPlace}
                    />
                  ))}
                </div>
              </div>
            )}

            <div className="pt-1 border-t border-border-hairline">
              <div className="px-4 py-2 flex items-center justify-between">
                <p className="text-xs font-extrabold text-on-surface">Baru Dilihat</p>
                {recentPlaces.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      clearRecentPlaces();
                      setRecentPlaces([]);
                    }}
                    className="text-[11px] font-semibold text-charcoal-subtle hover:text-error focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    Hapus riwayat
                  </button>
                )}
              </div>

              {recentPlaces.length === 0 ? (
                <p className="px-4 py-3 text-xs text-charcoal-subtle">
                  Belum ada tempat yang dibuka. Tempat yang Anda lihat akan tampil di sini.
                </p>
              ) : (
                <div className="divide-y divide-border-hairline/60">
                  {recentPlaces.map((place) => (
                    <PlaceSuggestionRow
                      key={`recent-${place.id}`}
                      place={place}
                      onSelect={onSelectPlace}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ExploreSearchModal({
  isOpen,
  onClose,
  initialQuery = '',
  isDesktop = true,
  userLocation,
  suggestedPlaces = [],
  onSubmitQuery,
  onSelectPlace,
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  const handleBackdropClick = (event) => {
    if (event.target === dialogRef.current) {
      dialogRef.current?.close();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-label="Pencarian spot Explore"
      closedby="any"
      onClose={onClose}
      onClick={handleBackdropClick}
      className={isDesktop ? 'pnongki-popup-dialog' : 'pnongki-fullscreen-dialog'}
    >
      {isOpen && (
        <SearchModalBody
          initialQuery={initialQuery}
          isDesktop={isDesktop}
          userLocation={userLocation}
          suggestedPlaces={suggestedPlaces}
          onSubmitQuery={(query) => {
            onSubmitQuery(query);
            dialogRef.current?.close();
          }}
          onSelectPlace={(place) => {
            dialogRef.current?.close();
            onSelectPlace(place);
          }}
          onRequestClose={() => dialogRef.current?.close()}
        />
      )}
    </dialog>
  );
}
