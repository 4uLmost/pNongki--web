import React, { useEffect, useRef } from 'react';
import InteractiveSpotsMap from '../map/InteractiveSpotsMap';
import ExplorePlaceCard from './ExplorePlaceCard';

export default function ExploreMobileMapModal({
  isOpen,
  onClose,
  onOpenFilter,
  places = [],
  totalItems = 0,
  favorites = [],
  onToggleFavorite,
  onSelectPlace,
  userLocation,
  radiusKm = null,
  activeFilterCount = 0,
  highlightedPlaceIds = null,
  aiSummary = '',
  onClearAiHighlight = null,
  isLoading = false,
  loadError = null,
  onRetry,
  onResetFilters,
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

  return (
    <dialog
      ref={dialogRef}
      aria-label="Peta interaktif Explore"
      closedby="any"
      onClose={onClose}
      className="pnongki-fullscreen-dialog"
    >
      {isOpen && (
        <div className="w-full h-[100dvh] flex flex-col bg-surface text-on-surface overflow-hidden">
          <div className="h-[46dvh] min-h-[260px] max-h-[420px] shrink-0 relative bg-surface-container">
            <InteractiveSpotsMap
              places={places}
              activePageIds={null}
              hoveredPlaceId={null}
              highlightedPlaceIds={highlightedPlaceIds}
              userLocation={userLocation}
              radiusKm={radiusKm}
              viewMode="map"
              isLoading={isLoading}
              onSelectPlace={(place) => {
                dialogRef.current?.close();
                onSelectPlace?.(place);
              }}
              onResetFilters={() => {
                onResetFilters?.();
              }}
              topRightSlot={
                <button
                  type="button"
                  onClick={() => dialogRef.current?.close()}
                  aria-label="Tutup tampilan peta"
                  title="Tutup Peta"
                  className="w-11 h-11 rounded-full bg-surface-card border border-border-hairline text-on-surface hover:bg-surface-container shadow-md flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <span className="material-symbols-outlined text-[21px]" aria-hidden="true">
                    close
                  </span>
                </button>
              }
            />
          </div>

          <div className="px-4 py-3 bg-surface-card border-y border-border-hairline flex items-center justify-between gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenFilter}
              className="min-h-11 px-4 rounded-full border border-on-surface/30 bg-surface-card hover:bg-surface-container text-on-surface text-xs font-extrabold inline-flex items-center gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                tune
              </span>
              <span>
                Filter{activeFilterCount > 0 ? ` · ${activeFilterCount}` : ''}
              </span>
            </button>

            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="min-h-11 px-4 rounded-full bg-inverse-surface hover:bg-black text-inverse-on-surface text-xs font-extrabold inline-flex items-center gap-2 shadow-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                format_list_bulleted
              </span>
              <span>List</span>
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain custom-scrollbar px-4 py-4">
            {highlightedPlaceIds?.size > 0 && aiSummary && (
              <div className="mb-3 p-3 rounded-2xl bg-[#f4f7e4] border border-primary/25 flex items-start justify-between gap-2.5">
                <div className="min-w-0 flex items-start gap-2">
                  <span
                    className="material-symbols-outlined text-[18px] text-primary-dark shrink-0 mt-0.5"
                    aria-hidden="true"
                  >
                    auto_awesome
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-extrabold text-primary-dark">
                      Sorotan AI ({highlightedPlaceIds.size} tempat)
                    </p>
                    <p className="text-xs text-charcoal-subtle line-clamp-2 mt-0.5">{aiSummary}</p>
                  </div>
                </div>
                {onClearAiHighlight && (
                  <button
                    type="button"
                    onClick={onClearAiHighlight}
                    className="shrink-0 px-2.5 py-1.5 rounded-full bg-surface-card border border-border-hairline text-[11px] font-bold text-on-surface hover:bg-surface-container"
                  >
                    Hapus
                  </button>
                )}
              </div>
            )}
            <p className="text-xs font-bold text-charcoal-subtle mb-3">
              {isLoading ? 'Memuat daftar tempat...' : `${totalItems} spot sesuai filter`}
            </p>

            {loadError ? (
              <div className="bg-surface-card rounded-2xl p-6 text-center border border-dashed border-error/40">
                <p className="font-bold text-sm text-on-surface">Peta dan daftar gagal dimuat</p>
                <p className="text-xs text-charcoal-subtle mt-1">{loadError}</p>
                <button
                  type="button"
                  onClick={onRetry}
                  className="mt-3 min-h-10 px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold"
                >
                  Coba Lagi
                </button>
              </div>
            ) : !isLoading && places.length === 0 ? (
              <div className="bg-surface-card rounded-2xl p-6 text-center border border-dashed border-border-hairline">
                <p className="font-bold text-sm text-on-surface">Tidak ada spot yang cocok</p>
                <p className="text-xs text-charcoal-subtle mt-1">
                  Ubah filter atau perbesar radius jarak untuk melihat hasil lain.
                </p>
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="mt-3 min-h-10 px-4 py-2 rounded-xl bg-inverse-surface text-inverse-on-surface text-xs font-bold"
                >
                  Reset Filter
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-3.5 pb-4">
                {places.map((place, index) => (
                  <div key={place.id} className="relative">
                    <span className="sr-only">{index + 1}. </span>
                    <ExplorePlaceCard
                      place={place}
                      isFav={
                        Array.isArray(favorites) &&
                        favorites.some((favId) => String(favId) === String(place.id))
                      }
                      onToggleFavorite={onToggleFavorite}
                      onSelectPlaceWithState={(selected) => {
                        dialogRef.current?.close();
                        onSelectPlace?.(selected);
                      }}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}
