import React from 'react';
import EmbeddedMapViewer from '../map/EmbeddedMapViewer';
import { buildGoogleMapsDirectionsUrl, hasValidCoordinates } from '../map/mapPins';

export default function DetailTransitTab({
  currentPlace,
  userLocation = null,
  distanceKm = null,
  onRequestGps,
  isLocatingGps = false,
  handleCopyAddress,
  currentTransitRoute,
  transitInfo,
  handleCopyTransitRoute,
  activeTransitMode,
  setActiveTransitMode,
}) {
  const resolvedDistance =
    distanceKm !== null && Number.isFinite(Number(distanceKm))
      ? Number(distanceKm)
      : Number.isFinite(Number(currentPlace?.distanceKm))
      ? Number(currentPlace.distanceKm)
      : null;

  const hasUserCoords = hasValidCoordinates(userLocation);
  const hasTransitRoute = transitInfo?.status === 'available' && Boolean(currentTransitRoute);
  const effectiveMode = currentTransitRoute?.mode || activeTransitMode;
  const hasAngkotOption = Boolean(transitInfo?.angkot);
  const hasBusOption = Boolean(transitInfo?.bus);
  const isUsingGps = userLocation?.source === 'gps';
  const directMapsUrl = buildGoogleMapsDirectionsUrl({
    latitude: currentPlace?.latitude,
    longitude: currentPlace?.longitude,
    originLatitude: hasUserCoords ? userLocation.latitude : null,
    originLongitude: hasUserCoords ? userLocation.longitude : null,
  });
  const transitMapsUrl = buildGoogleMapsDirectionsUrl({
    latitude: currentPlace?.latitude,
    longitude: currentPlace?.longitude,
    originLatitude: hasUserCoords ? userLocation.latitude : null,
    originLongitude: hasUserCoords ? userLocation.longitude : null,
    travelMode: 'transit',
  });

  return (
    <div className="bg-surface-card rounded-2xl md:rounded-3xl p-6 md:p-8 shadow-xs border border-border-hairline flex flex-col gap-6">
      <div className="flex items-center justify-between pb-2 border-b border-border-hairline">
        <h2 className="text-xl md:text-2xl font-bold text-on-surface">Lokasi & Rute</h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 flex flex-col">
          <EmbeddedMapViewer
            place={currentPlace}
            userLocation={userLocation}
            onRequestGps={onRequestGps}
            isLocatingGps={isLocatingGps}
            heightClass="h-80 sm:h-96"
            showUserToggle={false}
            interactive={false}
          />
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="bg-surface-card rounded-xl p-5 flex flex-col gap-3.5 border border-border-hairline">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-on-surface">Alamat Lengkap</h3>
              <button
                type="button"
                onClick={handleCopyAddress}
                className="min-h-[36px] px-2 text-xs font-semibold text-primary hover:underline flex items-center gap-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">content_copy</span>
                <span>Salin</span>
              </button>
            </div>

            <div className="flex flex-col gap-1">
              <p className="text-sm font-medium text-on-surface leading-snug">
                {currentPlace.address || currentPlace.city || 'Alamat belum dilengkapi'}
              </p>
              {currentPlace.city && (
                <p className="text-xs text-charcoal-subtle">
                  Area: <strong className="text-on-surface font-medium">{currentPlace.city}</strong>
                </p>
              )}
            </div>

            <div className="pt-2 border-t border-border-hairline flex flex-col gap-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-charcoal-subtle">
                  Jarak dari lokasi Anda:
                </span>
                <span className="font-bold text-on-surface shrink-0">
                  {resolvedDistance !== null ? `${resolvedDistance.toFixed(2)} km` : 'Tidak tersedia'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            <a
              className="w-full min-h-[44px] py-3 px-4 rounded-xl bg-inverse-surface text-inverse-on-surface hover:bg-black text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-xs cursor-pointer active:scale-98 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              href={directMapsUrl}
              rel="noopener noreferrer"
              target="_blank"
            >
              <span className="material-symbols-outlined text-[20px] text-primary-container" aria-hidden="true">directions</span>
              Buka Rute di Google Maps
            </a>

            <button
              type="button"
              onClick={() => {
                document.getElementById('transportasi-umum-section')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-semibold flex items-center justify-center gap-2 border border-border-hairline transition-all cursor-pointer active:scale-98 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">directions_bus</span>
              <span>Lihat Panduan Transportasi Umum (Angkot & Bus)</span>
            </button>
          </div>
        </div>
      </div>

      <div id="transportasi-umum-section" className="mt-4 pt-6 border-t border-border-hairline flex flex-col gap-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="text-lg md:text-xl font-bold text-on-surface">
              Rute Transportasi Umum
            </h3>
            <p className="text-xs text-charcoal-subtle mt-0.5">
              Rekomendasi angkutan dari lokasi Anda menuju {currentPlace.name}
            </p>
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto flex-wrap">
            {hasTransitRoute && (
              <button
                type="button"
                onClick={() => handleCopyTransitRoute(currentTransitRoute)}
                className="min-h-[44px] py-2 px-3.5 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-semibold flex items-center gap-1.5 border border-border-hairline transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">content_copy</span>
                <span>Salin Rute</span>
              </button>
            )}
            <a
              href={transitMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] py-2 px-3.5 rounded-xl bg-inverse-surface hover:bg-black text-inverse-on-surface text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span className="material-symbols-outlined text-[16px] text-primary-container" aria-hidden="true">open_in_new</span>
              <span>Google Maps Transit</span>
            </a>
          </div>
        </div>

        {!isUsingGps && onRequestGps && (
          <div className="rounded-xl p-4 border border-primary/25 bg-primary-container flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs font-semibold text-on-surface leading-relaxed">
              Saat ini rute yang ditampilkan belum dari lokasi Anda. Izinkan akses lokasi untuk melihat rute dari lokasi Anda.
            </p>
            <button
              type="button"
              onClick={onRequestGps}
              disabled={isLocatingGps}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-inverse-surface hover:bg-black text-inverse-on-surface text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors cursor-pointer disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span className="material-symbols-outlined text-[16px] text-primary-container" aria-hidden="true">
                {isLocatingGps ? 'progress_activity' : 'my_location'}
              </span>
              <span>{isLocatingGps ? 'Mendeteksi...' : 'Gunakan Lokasi Saya'}</span>
            </button>
          </div>
        )}

        <div className="bg-surface-container-low rounded-xl p-4 md:p-5 border border-border-hairline flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <div className="flex flex-col items-center pt-1 shrink-0" aria-hidden="true">
              <span className="w-2.5 h-2.5 rounded-full bg-primary" />
              <span className="w-px h-6 bg-border-hairline my-1" />
              <span className="material-symbols-outlined text-[18px] text-primary">location_on</span>
            </div>
            <div className="flex flex-col gap-2 min-w-0">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                <span className="text-charcoal-subtle font-medium min-w-[44px]">Dari:</span>
                <span className="font-bold text-on-surface">{transitInfo?.userOrigin || 'Lokasi Anda'}</span>
              </div>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                <span className="text-charcoal-subtle font-medium min-w-[44px]">Tujuan:</span>
                <span className="font-bold text-on-surface">{currentPlace.name}</span>
              </div>
            </div>
          </div>

          {hasTransitRoute && (
            <div className="flex items-center gap-4 flex-wrap border-t md:border-t-0 pt-3 md:pt-0 border-border-hairline text-xs shrink-0">
              <div className="flex flex-col items-start md:items-end">
                <span className="text-[10px] text-charcoal-subtle uppercase tracking-wider font-semibold">Estimasi Waktu</span>
                <span className="font-bold text-on-surface tabular-nums">
                  {currentTransitRoute.duration}
                </span>
              </div>
              <div className="h-7 w-px bg-border-hairline hidden md:block" />
              <div className="flex flex-col items-start md:items-end">
                <span className="text-[10px] text-charcoal-subtle uppercase tracking-wider font-semibold">Estimasi Tarif</span>
                <span className="font-bold text-primary tabular-nums">
                  {currentTransitRoute.fare}
                </span>
              </div>
            </div>
          )}
        </div>

        {transitInfo?.status === 'walk_only' && (
          <div className="rounded-xl p-5 border border-border-hairline bg-surface-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary-container text-on-primary-fixed flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">directions_walk</span>
              </div>
              <div className="flex flex-col gap-1">
                <h4 className="text-sm font-bold text-on-surface">
                  Dapat Ditempuh dengan Jalan Kaki ({transitInfo.walkMeters} m)
                </h4>
                <p className="text-xs text-charcoal-subtle leading-relaxed">
                  {transitInfo.reason}
                </p>
              </div>
            </div>
          </div>
        )}

        {(transitInfo?.status === 'no_route' || transitInfo?.status === 'unavailable') && (
          <div className="rounded-xl p-5 border border-border-hairline bg-surface-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-surface-container text-charcoal-subtle flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">wrong_location</span>
              </div>
              <div className="flex flex-col gap-1">
                <h4 className="text-sm font-bold text-on-surface">
                  Tidak ada rute transportasi umum yang tersedia dari lokasi Anda
                </h4>
                <p className="text-xs text-charcoal-subtle leading-relaxed">
                  {transitInfo.reason}
                </p>
              </div>
            </div>
            <a
              href={directMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-4 py-2 rounded-xl border border-border-hairline bg-surface-container-low hover:bg-surface-container text-on-surface text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span>Cek Google Maps</span>
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">open_in_new</span>
            </a>
          </div>
        )}

        {hasTransitRoute && (
          <>
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
              <button
                type="button"
                disabled={!hasAngkotOption}
                onClick={() => setActiveTransitMode('angkot')}
                className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center gap-2 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                  !hasAngkotOption
                    ? 'bg-surface-container-low text-charcoal-subtle/60 border border-border-hairline cursor-not-allowed'
                    : effectiveMode === 'angkot'
                    ? 'bg-inverse-surface text-inverse-on-surface font-bold cursor-pointer'
                    : 'bg-surface-card hover:bg-surface-container text-on-surface border border-border-hairline cursor-pointer'
                }`}
              >
                <span className="material-symbols-outlined text-[17px]" aria-hidden="true">local_taxi</span>
                <span>Angkot</span>
                {!hasAngkotOption && <span className="text-[11px] font-normal">(Tidak tersedia)</span>}
              </button>

              <button
                type="button"
                disabled={!hasBusOption}
                onClick={() => setActiveTransitMode('bus')}
                className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center gap-2 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                  !hasBusOption
                    ? 'bg-surface-container-low text-charcoal-subtle/60 border border-border-hairline cursor-not-allowed'
                    : effectiveMode === 'bus'
                    ? 'bg-inverse-surface text-inverse-on-surface font-bold cursor-pointer'
                    : 'bg-surface-card hover:bg-surface-container text-on-surface border border-border-hairline cursor-pointer'
                }`}
              >
                <span className="material-symbols-outlined text-[17px]" aria-hidden="true">directions_bus</span>
                <span>Bus Kota / Trans</span>
                {!hasBusOption && <span className="text-[11px] font-normal">(Tidak tersedia)</span>}
              </button>
            </div>

            <ol className="relative pl-8 md:pl-10 space-y-3 before:absolute before:left-3.5 md:before:left-4 before:top-4 before:bottom-4 before:w-px before:bg-border-hairline">
              <li className="relative">
                <span
                  className="absolute -left-8 md:-left-10 w-7 h-7 md:w-8 md:h-8 rounded-full bg-surface-card border border-border-hairline text-on-surface flex items-center justify-center"
                  aria-hidden="true"
                >
                  <span className="material-symbols-outlined text-[16px]">directions_walk</span>
                </span>
                <div className="bg-surface-card rounded-xl p-4 border border-border-hairline flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs font-bold text-on-surface">
                      Jalan kaki ke titik naik
                    </span>
                    <span className="text-[11px] font-semibold text-charcoal-subtle tabular-nums">
                      {currentTransitRoute.walkToPickup}
                    </span>
                  </div>
                  <p className="text-xs text-charcoal-subtle">
                    Menuju <strong className="text-on-surface font-semibold">{currentTransitRoute.pickupPoint}</strong>
                  </p>
                </div>
              </li>

              {(currentTransitRoute.legs || []).map((leg, index) => (
                <li key={`${leg.code}-${index}`} className="relative">
                  <span
                    className={`absolute -left-8 md:-left-10 w-7 h-7 md:w-8 md:h-8 rounded-full flex items-center justify-center ${
                      index === 0
                        ? 'bg-primary-container text-on-primary-fixed'
                        : 'bg-surface-card border border-border-hairline text-on-surface'
                    }`}
                    aria-hidden="true"
                  >
                    <span className="material-symbols-outlined text-[16px]">
                      {effectiveMode === 'bus' ? 'directions_bus' : 'local_taxi'}
                    </span>
                  </span>
                  <div className="bg-surface-card rounded-xl p-4 border border-border-hairline flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-xs font-bold text-on-surface">
                        {index > 0 ? 'Oper ke ' : 'Naik '}
                        {leg.code}
                      </span>
                      <span className="text-[11px] font-semibold text-primary tabular-nums">
                        {leg.fare}
                      </span>
                    </div>
                    <p className="text-xs text-charcoal-subtle">
                      Naik di <strong className="text-on-surface font-semibold">{leg.fromStop}</strong> dan turun di{' '}
                      <strong className="text-on-surface font-semibold">{leg.toStop}</strong>
                    </p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-charcoal-subtle pt-1 border-t border-border-hairline">
                      {leg.color && <span>Ciri: {leg.color}</span>}
                      <span>Bayar: {leg.paymentMethod}</span>
                      <span>Layanan: {leg.operatingHours}</span>
                    </div>
                  </div>
                </li>
              ))}

              <li className="relative">
                <span
                  className="absolute -left-8 md:-left-10 w-7 h-7 md:w-8 md:h-8 rounded-full bg-inverse-surface text-inverse-on-surface flex items-center justify-center"
                  aria-hidden="true"
                >
                  <span className="material-symbols-outlined text-[16px] text-primary-container">flag</span>
                </span>
                <div className="bg-surface-card rounded-xl p-4 border border-border-hairline flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs font-bold text-on-surface">
                      Tiba di {currentPlace.name}
                    </span>
                    <span className="text-[11px] font-semibold text-charcoal-subtle tabular-nums">
                      {currentTransitRoute.walkToDest}
                    </span>
                  </div>
                  <p className="text-xs text-charcoal-subtle">
                    Jalan kaki dari <strong className="text-on-surface font-semibold">{currentTransitRoute.dropPoint}</strong> menuju pintu masuk tujuan
                  </p>
                </div>
              </li>
            </ol>
          </>
        )}
      </div>
    </div>
  );
}
