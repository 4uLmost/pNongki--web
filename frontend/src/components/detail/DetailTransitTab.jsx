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
  const facilities = Array.isArray(currentPlace?.facilities)
    ? currentPlace.facilities
    : [];
  const hasParking = facilities.some((f) => String(f).toLowerCase().includes('parkir'));
  const resolvedDistance =
    distanceKm !== null && Number.isFinite(Number(distanceKm))
      ? Number(distanceKm)
      : Number.isFinite(Number(currentPlace?.distanceKm))
      ? Number(currentPlace.distanceKm)
      : null;

  const hasUserCoords = hasValidCoordinates(userLocation);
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
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-primary-container text-on-surface flex items-center justify-center">
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">location_on</span>
          </div>
          <div>
            <h2 className="text-xl md:text-2xl font-bold text-on-surface">Lokasi & Rute</h2>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 flex flex-col gap-2.5">
          <EmbeddedMapViewer
            place={currentPlace}
            userLocation={userLocation}
            onRequestGps={onRequestGps}
            isLocatingGps={isLocatingGps}
            heightClass="h-80 sm:h-96"
            showUserToggle={true}
          />
          <div className="flex items-center justify-between text-xs text-charcoal-subtle px-1">
            <span>Gunakan kontrol +/- atau scroll untuk memperbesar dan menggeser peta OpenStreetMap.</span>
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="bg-surface-container-low rounded-xl p-5 flex flex-col gap-3.5 border border-border-hairline">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[20px]" aria-hidden="true">pin_drop</span>
                <h3 className="text-sm font-bold text-on-surface">Alamat Lengkap</h3>
              </div>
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

            <div className="flex items-center gap-2 flex-wrap pt-1">
              {hasValidCoordinates(currentPlace) && (
                <span className="px-2.5 py-1 rounded-md bg-surface-card text-on-surface text-[11px] font-medium border border-border-hairline flex items-center gap-1">
                  <span className="material-symbols-outlined text-[13px] text-status-open" aria-hidden="true">check_circle</span>
                  Titik Koordinat Terverifikasi
                </span>
              )}
              {hasParking && (
                <span className="px-2.5 py-1 rounded-md bg-surface-card text-on-surface text-[11px] font-medium border border-border-hairline flex items-center gap-1">
                  <span className="material-symbols-outlined text-[13px] text-primary" aria-hidden="true">local_parking</span>
                  Area Parkir Tersedia
                </span>
              )}
            </div>

            <div className="pt-2 border-t border-border-hairline flex flex-col gap-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-charcoal-subtle flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px] text-primary" aria-hidden="true">near_me</span>
                  Jarak dari {userLocation?.label || 'posisi kamu'}:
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

      <div id="transportasi-umum-section" className="mt-4 pt-6 border-t border-border-hairline flex flex-col gap-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-container text-on-surface flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">directions_bus</span>
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg md:text-xl font-bold text-on-surface">
                  Akomodasi & Rute Transportasi Umum
                </h3>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-primary-container text-on-surface">
                  {currentTransitRoute.badge}
                </span>
              </div>
              <p className="text-xs text-charcoal-subtle mt-0.5">
                Panduan rute transportasi umum menuju {currentPlace.name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto flex-wrap">
            <button
              type="button"
              onClick={() => handleCopyTransitRoute(currentTransitRoute)}
              className="min-h-[44px] py-2 px-3.5 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-semibold flex items-center gap-1.5 border border-border-hairline transition-all cursor-pointer active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">content_copy</span>
              <span>Salin Panduan Rute</span>
            </button>
            <a
              href={transitMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] py-2 px-3.5 rounded-xl bg-inverse-surface hover:bg-black text-inverse-on-surface text-xs font-semibold flex items-center gap-1.5 transition-all shadow-2xs cursor-pointer active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span className="material-symbols-outlined text-[16px] text-primary-container" aria-hidden="true">open_in_new</span>
              <span>Google Maps Transit</span>
            </a>
          </div>
        </div>

        <div className="bg-surface-container-low rounded-xl p-4 md:p-5 border border-border-hairline flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex flex-col items-center">
              <span className="w-3 h-3 rounded-full bg-status-open ring-4 ring-status-open/20" aria-hidden="true" />
              <span className="w-0.5 h-6 bg-border-hairline my-0.5" aria-hidden="true" />
              <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">location_on</span>
            </div>
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-2 text-xs">
                <span className="text-charcoal-subtle font-medium min-w-[42px]">Dari:</span>
                <span className="font-bold text-on-surface">{transitInfo.userOrigin}</span>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="text-charcoal-subtle font-medium min-w-[42px]">Tujuan:</span>
                <span className="font-bold text-on-surface">{currentPlace.name}</span>
                {currentPlace.address && (
                  <span className="text-[11px] text-charcoal-subtle hidden sm:inline">{currentPlace.address}</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 flex-wrap border-t md:border-t-0 pt-3 md:pt-0 border-border-hairline text-xs">
            <div className="flex flex-col items-start md:items-end">
              <span className="text-[10px] text-charcoal-subtle uppercase tracking-wider font-semibold">Estimasi Waktu</span>
              <span className="font-bold text-on-surface flex items-center gap-1">
                <span className="material-symbols-outlined text-[15px] text-primary" aria-hidden="true">schedule</span>
                {currentTransitRoute.duration}
              </span>
            </div>
            <div className="h-7 w-px bg-border-hairline hidden md:block" />
            <div className="flex flex-col items-start md:items-end">
              <span className="text-[10px] text-charcoal-subtle uppercase tracking-wider font-semibold">Estimasi Tarif</span>
              <span className="font-bold text-primary flex items-center gap-1">
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">payments</span>
                {currentTransitRoute.fare}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          <button
            type="button"
            onClick={() => setActiveTransitMode('angkot')}
            className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
              activeTransitMode === 'angkot'
                ? 'bg-inverse-surface text-inverse-on-surface shadow-xs font-bold'
                : 'bg-surface-card hover:bg-surface-container text-on-surface border border-border-hairline'
            }`}
          >
            <span className="material-symbols-outlined text-[17px]" aria-hidden="true">local_taxi</span>
            <span>Angkot (Angkutan Kota)</span>
            <span className={`text-[10px] px-2 py-0.5 rounded-full ${activeTransitMode === 'angkot' ? 'bg-white/20 text-white' : 'bg-primary-container text-on-surface'}`}>
              Paling Hemat
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTransitMode('bus')}
            className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
              activeTransitMode === 'bus'
                ? 'bg-inverse-surface text-inverse-on-surface shadow-xs font-bold'
                : 'bg-surface-card hover:bg-surface-container text-on-surface border border-border-hairline'
            }`}
          >
            <span className="material-symbols-outlined text-[17px]" aria-hidden="true">directions_bus</span>
            <span>Bus Trans / Teman Bus</span>
            <span className={`text-[10px] px-2 py-0.5 rounded-full ${activeTransitMode === 'bus' ? 'bg-white/20 text-white' : 'bg-surface-container text-on-surface'}`}>
              Ber-AC
            </span>
          </button>
        </div>

        <div className="relative pl-8 md:pl-10 space-y-5 before:absolute before:left-3.5 md:before:left-4 before:top-4 before:bottom-4 before:w-0.5 before:bg-border-hairline">
          <div className="relative">
            <div className="absolute -left-8 md:-left-10 w-7 h-7 md:w-8 md:h-8 rounded-full bg-surface-card border border-border-hairline text-on-surface flex items-center justify-center font-bold text-xs shadow-xs">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">directions_walk</span>
            </div>
            <div className="bg-surface-container-low rounded-xl p-4 border border-border-hairline flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-on-surface">
                  Langkah 1: Menuju Titik Keberangkatan
                </span>
                <span className="text-[11px] font-semibold text-charcoal-subtle bg-surface-card px-2 py-0.5 rounded border border-border-hairline">
                  {currentTransitRoute.walkToPickup}
                </span>
              </div>
              <p className="text-xs text-charcoal-subtle leading-relaxed">
                Dari posisi Anda saat ini ({transitInfo.userOrigin}), jalan santai menuju <strong className="text-on-surface font-semibold">{currentTransitRoute.pickupPoint}</strong>.
              </p>
            </div>
          </div>

          <div className="relative">
            <div className="absolute -left-8 md:-left-10 w-7 h-7 md:w-8 md:h-8 rounded-full bg-primary-container text-on-surface flex items-center justify-center font-bold text-xs shadow-xs">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                {activeTransitMode === 'bus' ? 'directions_bus' : 'local_taxi'}
              </span>
            </div>
            <div className="bg-surface-container-low rounded-xl p-4 border border-border-hairline flex flex-col gap-2">
              <div className="flex items-center justify-between flex-wrap gap-1">
                <span className="text-xs font-bold text-on-surface flex items-center gap-1.5">
                  <span>Langkah 2: Naik {currentTransitRoute.type}</span>
                  <span className="text-[11px] font-bold text-on-surface bg-primary-container px-2 py-0.5 rounded-full">
                    {currentTransitRoute.code}
                  </span>
                </span>
                <span className="text-[11px] font-semibold text-on-surface bg-surface-card px-2 py-0.5 rounded border border-border-hairline">
                  {currentTransitRoute.fare} | {currentTransitRoute.duration}
                </span>
              </div>
              {currentTransitRoute.color && (
                <div className="text-[11px] font-medium text-charcoal-subtle flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-primary" aria-hidden="true" />
                  <span>Ciri Kendaraan: {currentTransitRoute.color} ({currentTransitRoute.routeDescription})</span>
                </div>
              )}
              <p className="text-xs text-on-surface leading-relaxed bg-surface-card p-3 rounded-lg border border-border-hairline">
                {currentTransitRoute.instruction}
              </p>
            </div>
          </div>

          <div className="relative">
            <div className="absolute -left-8 md:-left-10 w-7 h-7 md:w-8 md:h-8 rounded-full bg-surface-card border border-border-hairline text-on-surface flex items-center justify-center font-bold text-xs shadow-xs">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">signpost</span>
            </div>
            <div className="bg-surface-container-low rounded-xl p-4 border border-border-hairline flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-on-surface">
                  Langkah 3: Turun di Titik Pemberhentian
                </span>
                <span className="text-[11px] font-semibold text-charcoal-subtle bg-surface-card px-2 py-0.5 rounded border border-border-hairline">
                  Titik Turun
                </span>
              </div>
              <p className="text-xs text-charcoal-subtle leading-relaxed">
                Turun di <strong className="text-on-surface font-semibold">{currentTransitRoute.dropPoint}</strong>.
              </p>
              <div className="mt-1 flex items-center gap-1.5 text-xs bg-primary-container/30 text-on-surface px-3 py-2 rounded-lg border border-primary/20">
                <span className="material-symbols-outlined text-[16px] text-primary" aria-hidden="true">record_voice_over</span>
                <span className="font-semibold">{currentTransitRoute.dropTips}</span>
              </div>
            </div>
          </div>

          <div className="relative">
            <div className="absolute -left-8 md:-left-10 w-7 h-7 md:w-8 md:h-8 rounded-full bg-inverse-surface text-inverse-on-surface flex items-center justify-center font-bold text-xs shadow-xs">
              <span className="material-symbols-outlined text-[16px] text-primary-container" aria-hidden="true">verified</span>
            </div>
            <div className="bg-surface-container-low rounded-xl p-4 border border-border-hairline flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-on-surface">
                  Langkah 4: Tiba di Tempat Tujuan
                </span>
                <span className="text-[11px] font-semibold text-charcoal-subtle bg-surface-card px-2 py-0.5 rounded border border-border-hairline">
                  {currentTransitRoute.walkToDest}
                </span>
              </div>
              <p className="text-xs text-on-surface leading-relaxed">
                Jalan santai <strong className="font-semibold">{currentTransitRoute.walkToDest}</strong> menuju <strong className="font-bold text-primary">{currentPlace.name}</strong>.
              </p>
            </div>
          </div>
        </div>

        <div className="bg-surface-container-low rounded-xl p-4 border border-border-hairline flex flex-col sm:flex-row items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-700 flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">lightbulb</span>
          </div>
          <div className="flex flex-col gap-1 text-xs">
            <h4 className="font-bold text-on-surface">Tips Naik Angkutan Umum:</h4>
            <p className="text-charcoal-subtle leading-relaxed">
              Siapkan uang pas (pecahan Rp 2.000 atau Rp 5.000) atau pastikan saldo QRIS/E-Money aktif sebelum berangkat.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
