import React, { useEffect, useMemo, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import {
  Circle,
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  Tooltip,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import { isPlacePartner } from '../explore/exploreData';
import {
  CATEGORY_PIN_CONFIG,
  computeMapFocusBounds,
  createSpotPinHtml,
  createUserPinHtml,
  hasValidCoordinates,
  resolveCategoryPinKey,
} from './mapPins';

const FALLBACK_SPOT_IMAGE =
  'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=600&q=80';

const SPOT_ICON_CACHE = new Map();

function getSpotDivIcon({ categoryKey, isPartner, isHighlighted, isActivePage }) {
  const cacheKey = `${categoryKey}:${isPartner ? 1 : 0}:${isHighlighted ? 1 : 0}:${isActivePage ? 1 : 0}`;
  const cached = SPOT_ICON_CACHE.get(cacheKey);
  if (cached) return cached;

  const size = isHighlighted ? 38 : isActivePage ? 32 : 28;
  const icon = L.divIcon({
    className: 'pnongki-map-pin',
    html: createSpotPinHtml({ categoryKey, isPartner, isHighlighted, isActivePage }),
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -(size / 2 + 4)],
  });
  SPOT_ICON_CACHE.set(cacheKey, icon);
  return icon;
}

const USER_LOCATION_ICON = L.divIcon({
  className: 'pnongki-map-pin',
  html: createUserPinHtml(),
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

function MapController({
  focusBounds,
  boundsSignature,
  viewMode,
  userOrigin,
  allValidPoints,
  actionsRef,
  onPopupOpenChange,
}) {
  const map = useMap();

  useMapEvents({
    popupopen: () => onPopupOpenChange?.(true),
    popupclose: () => onPopupOpenChange?.(false),
  });

  useEffect(() => {
    actionsRef.current = {
      focusUser: () => {
        map.setView(userOrigin, 15, { animate: true });
      },
      fitAllSpots: () => {
        if (allValidPoints.length === 0) {
          map.setView(userOrigin, 13, { animate: true });
          return;
        }
        if (allValidPoints.length === 1) {
          map.setView(allValidPoints[0], 15, { animate: true });
          return;
        }
        map.fitBounds(L.latLngBounds(allValidPoints), {
          padding: [44, 44],
          maxZoom: 15,
          animate: true,
        });
      },
    };
  }, [map, userOrigin, allValidPoints, actionsRef]);

  useEffect(() => {
    const container = map.getContainer();
    const rafId = requestAnimationFrame(() => map.invalidateSize({ animate: false }));
    const timerId = setTimeout(() => map.invalidateSize({ animate: false }), 180);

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
  }, [map, viewMode]);

  useEffect(() => {
    if (focusBounds.mode === 'radius') {
      const bounds = L.latLng(focusBounds.center[0], focusBounds.center[1]).toBounds(
        focusBounds.radiusMeters * 2,
      );
      map.fitBounds(bounds, { padding: [24, 24], maxZoom: 15, animate: true });
      return;
    }

    if (focusBounds.mode === 'center') {
      map.setView(focusBounds.center, focusBounds.zoom || 14, { animate: true });
      return;
    }

    if (focusBounds.mode === 'bounds' && focusBounds.points.length > 0) {
      map.fitBounds(L.latLngBounds(focusBounds.points), {
        padding: [44, 44],
        maxZoom: 15,
        animate: true,
      });
    }
  }, [map, boundsSignature, focusBounds]);

  return null;
}

export default function InteractiveSpotsMap({
  places = [],
  activePageIds = null,
  highlightedPlaceIds = null,
  hoveredPlaceId = null,
  userLocation,
  radiusKm = null,
  viewMode = 'split',
  isLoading = false,
  onSelectPlace,
  onResetFilters,
  topRightSlot = null,
  interactive = true,
}) {
  const [isLegendOpenMobile, setIsLegendOpenMobile] = useState(false);
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const actionsRef = useRef({ focusUser: () => {}, fitAllSpots: () => {} });

  const originLat = hasValidCoordinates(userLocation) ? Number(userLocation.latitude) : -6.8915;
  const originLng = hasValidCoordinates(userLocation) ? Number(userLocation.longitude) : 107.6107;
  const userOrigin = useMemo(() => [originLat, originLng], [originLat, originLng]);

  const validPlaces = useMemo(
    () => (Array.isArray(places) ? places.filter(hasValidCoordinates) : []),
    [places],
  );

  const allValidPoints = useMemo(
    () => validPlaces.map((p) => [Number(p.latitude), Number(p.longitude)]),
    [validPlaces],
  );

  const highlightedSet = useMemo(() => {
    if (!highlightedPlaceIds) return new Set();
    return highlightedPlaceIds instanceof Set
      ? highlightedPlaceIds
      : new Set(Array.from(highlightedPlaceIds, (id) => String(id)));
  }, [highlightedPlaceIds]);

  const focusBounds = useMemo(
    () =>
      computeMapFocusBounds({
        places: validPlaces,
        activePageIds,
        highlightedPlaceIds: highlightedSet,
        userLocation: { latitude: originLat, longitude: originLng },
        radiusKm,
        viewMode,
      }),
    [validPlaces, activePageIds, highlightedSet, originLat, originLng, radiusKm, viewMode],
  );

  const boundsSignature = useMemo(() => {
    const pointKey =
      focusBounds.mode === 'bounds'
        ? focusBounds.points.map(([lat, lng]) => `${lat.toFixed(4)},${lng.toFixed(4)}`).join('|')
        : focusBounds.center.map((n) => n.toFixed(4)).join(',');
    const highlightKey = Array.from(highlightedSet).sort().join(',');
    return `${viewMode}:${focusBounds.mode}:${radiusKm ?? 'all'}:${originLat.toFixed(4)},${originLng.toFixed(4)}:${highlightKey}:${pointKey}`;
  }, [focusBounds, highlightedSet, viewMode, radiusKm, originLat, originLng]);

  return (
    <div
      className={`relative isolate z-0 w-full h-full rounded-2xl overflow-hidden border border-border-hairline bg-surface-container shadow-xs ${
        interactive ? '' : 'pointer-events-none select-none'
      }`}
      role={interactive ? 'region' : undefined}
      aria-label={interactive ? 'Peta interaktif lokasi spot nongkrong' : undefined}
      aria-hidden={interactive ? undefined : 'true'}
    >
      <MapContainer
        center={userOrigin}
        zoom={13}
        dragging={interactive}
        touchZoom={interactive}
        doubleClickZoom={interactive}
        scrollWheelZoom={interactive}
        boxZoom={interactive}
        keyboard={interactive}
        zoomControl={interactive}
        className="w-full h-full z-0"
      >
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapController
          focusBounds={focusBounds}
          boundsSignature={boundsSignature}
          viewMode={viewMode}
          userOrigin={userOrigin}
          allValidPoints={allValidPoints}
          actionsRef={actionsRef}
          onPopupOpenChange={setIsPopupOpen}
        />

        {typeof radiusKm === 'number' && radiusKm > 0 && radiusKm < 25 && (
          <Circle
            center={userOrigin}
            radius={radiusKm * 1000}
            pathOptions={{
              color: '#56650f',
              fillColor: '#d4e684',
              fillOpacity: 0.16,
              weight: 2,
              dashArray: '6 6',
            }}
          />
        )}

        <Marker position={userOrigin} icon={USER_LOCATION_ICON} zIndexOffset={900} interactive={interactive}>
          {interactive && (
            <Tooltip direction="top" offset={[0, -10]}>
              Lokasi Anda: {userLocation?.label || 'Bandung'}
            </Tooltip>
          )}
        </Marker>

        {validPlaces.map((place) => {
          const categoryKey = resolveCategoryPinKey(place);
          const isPartner = isPlacePartner(place);
          const isHighlighted =
            String(hoveredPlaceId ?? '') === String(place.id) ||
            highlightedSet.has(String(place.id));
          const isActivePage = !activePageIds || activePageIds.has(String(place.id));

          const icon = getSpotDivIcon({
            categoryKey,
            isPartner,
            isHighlighted,
            isActivePage,
          });

          const zIndexOffset = isHighlighted ? 800 : isPartner ? 500 : isActivePage ? 300 : 100;
          const coverUrl = place.cover_image_url || place.imageUrl || FALLBACK_SPOT_IMAGE;
          const distanceLabel =
            typeof place.distanceKm === 'number'
              ? `${place.distanceKm.toFixed(1)} km dari Anda`
              : place.city || 'Bandung';

          return (
            <Marker
              key={place.id}
              position={[Number(place.latitude), Number(place.longitude)]}
              icon={icon}
              zIndexOffset={zIndexOffset}
              interactive={interactive}
            >
              {interactive && (
              <Popup className="pnongki-spot-popup" minWidth={248} maxWidth={264}>
                <div className="w-[256px] bg-surface-card text-on-surface">
                  <div className="relative w-full h-28 sm:h-36 bg-surface-container overflow-hidden">
                    <img
                      src={coverUrl}
                      alt={place.name}
                      width="256"
                      height="160"
                      loading="lazy"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        if (e.currentTarget.src !== FALLBACK_SPOT_IMAGE) {
                          e.currentTarget.src = FALLBACK_SPOT_IMAGE;
                        }
                      }}
                    />
                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                      <span className="bg-black/80 text-white px-2 py-0.5 rounded-full text-[11px] font-extrabold inline-flex items-center gap-1">
                        <span
                          className="material-symbols-outlined text-[12px] text-amber-400 fill-1"
                          aria-hidden="true"
                        >
                          star
                        </span>
                        <span>{Number(place.rating) > 0 ? Number(place.rating).toFixed(1) : '0.0'}</span>
                      </span>
                      {isPartner && (
                        <span className="bg-inverse-surface text-primary-container px-2 py-0.5 rounded-full text-[10px] font-extrabold inline-flex items-center gap-1">
                          <span className="material-symbols-outlined text-[11px]" aria-hidden="true">
                            verified
                          </span>
                          <span>Mitra Resmi</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-3.5 flex flex-col gap-1.5">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-primary">
                      {place.category}
                    </span>
                    <h4 className="font-extrabold text-sm text-on-surface leading-snug line-clamp-1">
                      {place.name}
                    </h4>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-charcoal-subtle font-semibold">
                      <span>{place.price || 'Harga bervariasi'}</span>
                      <span aria-hidden="true">•</span>
                      <span className="text-on-surface">{distanceLabel}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectPlace?.(place)}
                      className="w-full mt-2 min-h-[38px] px-3 py-2 rounded-xl bg-inverse-surface text-inverse-on-surface hover:bg-black text-xs font-bold flex items-center justify-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      <span>Lihat Detail Tempat</span>
                      <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                        arrow_forward
                      </span>
                    </button>
                  </div>
                </div>
              </Popup>
              )}
            </Marker>
          );
        })}
      </MapContainer>

      {interactive && !isPopupOpen && (
        <div className="pointer-events-none absolute top-3 left-14 right-14 z-[450] flex flex-wrap items-center gap-2">
          <div className="pointer-events-auto bg-surface-card/95 border border-border-hairline rounded-xl px-3 py-1.5 shadow-xs text-xs font-bold text-on-surface inline-flex items-center gap-2">
            {isLoading ? (
              <>
                <span
                  className="material-symbols-outlined text-[15px] text-primary animate-spin"
                  aria-hidden="true"
                >
                  progress_activity
                </span>
                <span>Memperbarui pin peta...</span>
              </>
            ) : (
              <>
                <span
                  className="material-symbols-outlined text-[15px] text-primary"
                  aria-hidden="true"
                >
                  location_on
                </span>
                <span>{validPlaces.length} spot di peta</span>
                {typeof radiusKm === 'number' && radiusKm < 25 && (
                  <span className="px-2 py-0.5 rounded-full bg-primary-container text-on-primary-fixed text-[10px] font-extrabold">
                    Radius {radiusKm} km
                  </span>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {interactive && (
      <div className="absolute top-3 right-3 z-[450] flex flex-col items-end gap-1.5">
        {topRightSlot}
        <button
          type="button"
          onClick={() => actionsRef.current.focusUser()}
          aria-label="Fokus ke lokasi saya"
          title="Fokus ke lokasi saya"
          className="w-10 h-10 rounded-xl bg-surface-card/95 border border-border-hairline text-on-surface hover:bg-surface-container shadow-xs flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
            my_location
          </span>
        </button>

        {validPlaces.length > 0 && (
          <button
            type="button"
            onClick={() => actionsRef.current.fitAllSpots()}
            aria-label="Tampilkan seluruh spot pada peta"
            title="Tampilkan seluruh spot"
            className="w-10 h-10 rounded-xl bg-surface-card/95 border border-border-hairline text-on-surface hover:bg-surface-container shadow-xs flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
              fit_screen
            </span>
          </button>
        )}
      </div>
      )}

      {interactive && !isPopupOpen && (
        <div className="absolute bottom-3 left-3 z-[450] max-w-[calc(100%-24px)]">
        <button
          type="button"
          onClick={() => setIsLegendOpenMobile((prev) => !prev)}
          aria-expanded={isLegendOpenMobile}
          className="sm:hidden mb-1.5 px-3 py-1.5 rounded-xl bg-surface-card/95 border border-border-hairline shadow-xs text-[11px] font-bold text-on-surface inline-flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <span className="material-symbols-outlined text-[14px] text-primary" aria-hidden="true">
            layers
          </span>
          <span>Legenda Peta</span>
        </button>

        <div
          className={`${
            isLegendOpenMobile ? 'flex' : 'hidden sm:flex'
          } bg-surface-card/95 border border-border-hairline rounded-xl px-3 py-2 shadow-xs flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] font-semibold text-on-surface`}
        >
          {Object.values(CATEGORY_PIN_CONFIG).map((item) => (
            <span key={item.key} className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0 border border-white shadow-xs"
                style={{ backgroundColor: item.bg }}
                aria-hidden="true"
              />
              <span>{item.label}</span>
            </span>
          ))}
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0 bg-primary ring-2 ring-primary-container"
              aria-hidden="true"
            />
            <span>Mitra Resmi</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0 bg-[#2563eb] border border-white"
              aria-hidden="true"
            />
            <span>Lokasi Anda</span>
          </span>
        </div>
      </div>
      )}

      {interactive && !isLoading && validPlaces.length === 0 && (
        <div className="absolute inset-0 z-[460] flex items-center justify-center p-4 pointer-events-none">
          <div className="pointer-events-auto w-full max-w-xs bg-surface-card/95 border border-border-hairline rounded-2xl p-5 shadow-md text-center">
            <span
              className="material-symbols-outlined text-[28px] text-charcoal-subtle mb-2"
              aria-hidden="true"
            >
              location_off
            </span>
            <p className="font-bold text-sm text-on-surface">
              Tidak ada spot yang cocok pada filter ini
            </p>
            <p className="text-xs text-charcoal-subtle mt-1">
              Ubah kategori, kata kunci, atau perbesar radius jarak untuk melihat pin di peta.
            </p>
            {onResetFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="mt-3.5 px-4 py-2 rounded-xl bg-inverse-surface text-inverse-on-surface hover:bg-black text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                Reset Filter
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
