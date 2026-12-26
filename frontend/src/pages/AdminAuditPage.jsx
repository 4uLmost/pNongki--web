import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import AdminAiAuditPanel from '../components/admin/AdminAiAuditPanel';
import EmbeddedMapViewer from '../components/map/EmbeddedMapViewer';
import { buildGoogleMapsDirectionsUrl, hasValidCoordinates } from '../components/map/mapPins';
import {
  CATEGORY_OPTIONS,
  DAYS_OF_WEEK,
  FACILITY_OPTIONS,
  STEP_TITLES,
  hydrateCategoriesForForm,
  hydrateCityAndDistrictForForm,
  hydrateFacilitiesForForm,
  hydrateOpeningHoursForForm,
} from '../components/tambah-tempat/tambahTempatData';
import { api } from '../lib/api';

const FALLBACK_PLACE_IMG =
  'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=800&q=80';

function isSafeHttpUrl(url) {
  if (!url) return false;
  try {
    const parsed = new URL(String(url).trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function extractSafeUrls(text) {
  if (!text) return [];
  const matches = String(text).match(/https?:\/\/[^\s,)]+/gi) || [];
  return [...new Set(matches.filter(isSafeHttpUrl))];
}

function ReadOnlyField({
  label,
  value,
  meta = null,
  icon,
  mono = false,
  multiline = false,
  rows = 2,
}) {
  const display = value && String(value).trim() ? String(value) : '-';
  const minHeightClass = multiline ? (rows >= 3 ? 'min-h-[84px]' : 'min-h-[64px]') : 'min-h-[44px]';
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-[#242424]">{label}</span>
        {meta && <span className="text-[11px] text-[#6E6E6B] font-normal tabular-nums">{meta}</span>}
      </div>
      <div
        className={`w-full rounded-xl px-4 py-3 text-xs sm:text-sm bg-[#F8F8F6] border border-[#E8E8E4] text-[#242424] flex items-start ${minHeightClass} ${
          icon ? 'pl-10 relative' : ''
        } ${mono ? 'font-mono text-xs tabular-nums' : 'font-medium'} ${
          multiline ? 'whitespace-pre-line leading-relaxed' : 'break-words leading-snug items-center'
        }`}
      >
        {icon && (
          <span
            className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6E6E6B] text-[18px]"
            aria-hidden="true"
          >
            {icon}
          </span>
        )}
        <span className="w-full break-words">{display}</span>
      </div>
    </div>
  );
}

function resolveStatusBadge(status, type = 'place') {
  const clean = String(status || '').toLowerCase();
  if (type === 'partnership') {
    if (clean === 'approved') {
      return {
        label: 'Mitra Resmi Aktif',
        className: 'bg-[#d4e684] text-[#181e00] border-[#b8cc68]',
      };
    }
    if (clean === 'pending') {
      return {
        label: 'Kemitraan Menunggu Review',
        className: 'bg-amber-600 text-white border-amber-600',
      };
    }
    if (clean === 'rejected') {
      return {
        label: 'Kemitraan Ditolak',
        className: 'bg-rose-700 text-white border-rose-700',
      };
    }
    return {
      label: 'Reguler (Non-Mitra)',
      className: 'bg-[#242424] text-white border-[#242424]',
    };
  }

  if (clean === 'approved') {
    return {
      label: 'Disetujui & Tayang',
      className: 'bg-emerald-700 text-white border-emerald-700',
    };
  }
  if (clean === 'rejected') {
    return {
      label: 'Ditolak',
      className: 'bg-rose-700 text-white border-rose-700',
    };
  }
  return {
    label: 'Menunggu Review',
    className: 'bg-amber-600 text-white border-amber-600',
  };
}

function formatMenuCategoryLabel(category) {
  const clean = String(category || '').toLowerCase();
  if (clean === 'kopi') return 'Kopi / Minuman';
  if (clean === 'makanan') return 'Makanan Utama';
  if (clean === 'pastry') return 'Pastry / Cemilan';
  return category || 'Menu';
}

export default function AdminAuditPage({
  auditContext = null,
  onBack,
  onSelectPlace,
  onModerationComplete,
}) {
  const initialPlace = auditContext?.place || null;
  const auditMode = auditContext?.mode === 'partnership' ? 'partnership' : 'place';
  const returnTab =
    auditContext?.returnTab ||
    (auditMode === 'partnership' ? 'approval-partner' : 'approval-tempat');

  const [stepState, setStepState] = useState({ placeId: initialPlace?.id, step: 1 });
  const currentStep = stepState.placeId === initialPlace?.id ? stepState.step : 1;
  const totalSteps = STEP_TITLES.length;

  const [fetchedDetail, setFetchedDetail] = useState(null);
  const [resolvedPlaceId, setResolvedPlaceId] = useState(null);
  const [moderationNote, setModerationNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionError, setActionError] = useState('');
  const [failedImages, setFailedImages] = useState(() => new Set());
  const noteInputId = useId();
  const noteInputRef = useRef(null);

  useEffect(() => {
    const placeId = initialPlace?.id;
    if (!placeId) return undefined;

    const controller = new AbortController();

    api
      .getPlaceById(placeId, { signal: controller.signal })
      .then((fresh) => {
        if (!fresh || controller.signal.aborted) return;
        setFetchedDetail(fresh);
      })
      .catch(() => {
        // Tetap tampilkan data awal dari antrean admin bila endpoint detail gagal
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setResolvedPlaceId(placeId);
        }
      });

    return () => controller.abort();
  }, [initialPlace?.id]);

  const isRefreshingDetail = Boolean(
    initialPlace?.id && resolvedPlaceId !== initialPlace.id,
  );

  const place = useMemo(() => {
    if (!initialPlace) return null;
    if (!fetchedDetail || String(fetchedDetail.id) !== String(initialPlace.id)) {
      return initialPlace;
    }
    return {
      ...initialPlace,
      ...fetchedDetail,
      latestClaim: initialPlace.latestClaim || fetchedDetail.latestClaim || null,
      addedByName: initialPlace.addedByName || fetchedDetail.addedByName || null,
      addedByEmail: initialPlace.addedByEmail || fetchedDetail.addedByEmail || null,
      ownerName: initialPlace.ownerName || fetchedDetail.ownerName || null,
      ownerEmail: initialPlace.ownerEmail || fetchedDetail.ownerEmail || null,
    };
  }, [initialPlace, fetchedDetail]);

  const galleryPhotos = useMemo(() => {
    if (!place) return [];
    const rawList = [
      place.cover_image_url || place.imageUrl || place.image,
      ...(Array.isArray(place.venue_photos) ? place.venue_photos : []),
    ].filter((url) => typeof url === 'string' && url.trim() !== '');
    return [...new Set(rawList)];
  }, [place]);

  const goToStep = (nextStep) => {
    const bounded = Math.min(Math.max(1, nextStep), totalSteps);
    setStepState({ placeId: initialPlace?.id, step: bounded });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const markImageFailed = (key) => {
    setFailedImages((prev) => {
      if (prev.has(key)) return prev;
      const next = new Set(prev);
      next.add(key);
      return next;
    });
  };

  if (!place) {
    return (
      <div className="w-full bg-[#F8F8F6] min-h-screen text-[#242424] antialiased flex flex-col">
        <div className="max-w-[720px] w-full mx-auto px-4 py-16 text-center flex flex-col items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#d4e684]/40 text-[#181e00] flex items-center justify-center">
            <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
              fact_check
            </span>
          </div>
          <h1 className="text-xl font-extrabold text-[#242424]">
            Belum Ada Tempat Dipilih untuk Diaudit
          </h1>
          <p className="text-xs text-[#6E6E6B] max-w-md leading-relaxed">
            Pilih pengajuan tempat atau kemitraan dari antrean Dashboard Admin untuk membuka halaman pemeriksaan lengkap.
          </p>
          <button
            type="button"
            onClick={() => onBack?.(returnTab)}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#242424] text-white text-xs font-bold hover:bg-black transition-colors cursor-pointer"
          >
            Kembali ke Dashboard Admin
          </button>
        </div>
      </div>
    );
  }

  const hasCoords = hasValidCoordinates(place);
  const latFormatted = hasCoords ? Number(place.latitude).toFixed(6) : '-';
  const lngFormatted = hasCoords ? Number(place.longitude).toFixed(6) : '-';
  const mapsUrl = hasCoords
    ? buildGoogleMapsDirectionsUrl({
        latitude: place.latitude,
        longitude: place.longitude,
      })
    : null;

  const placeBadge = resolveStatusBadge(place.status, 'place');
  const partnerBadge = resolveStatusBadge(place.partnership_status, 'partnership');
  const selectedCategoryKeys = hydrateCategoriesForForm(place);
  const locationInfo = hydrateCityAndDistrictForForm(place);
  const hoursInfo = hydrateOpeningHoursForForm(place);
  const facilitiesInfo = hydrateFacilitiesForForm(place);
  const activeHoursMode = hoursInfo.is24Hours ? '24-hours' : hoursInfo.hoursMode;
  const menusList = Array.isArray(place.menus) ? place.menus : [];
  const menuBookImages = Array.isArray(place.menu_images) ? place.menu_images : [];
  const totalFacilitiesCount =
    facilitiesInfo.facilities.length + facilitiesInfo.customFacilities.length;
  const latestClaim = place.latestClaim || null;
  const claimProofUrls = extractSafeUrls(latestClaim?.adminNotes);

  const hasPartnershipData = Boolean(
    auditMode === 'partnership' ||
      latestClaim ||
      place.is_partner ||
      (place.partnership_status && place.partnership_status !== 'none'),
  );

  const handlePlaceDecision = async (nextStatus) => {
    setIsSubmitting(true);
    setActionError('');
    try {
      const updated = await api.updatePlaceStatus(place.id, nextStatus, moderationNote.trim());
      const toastMessage =
        nextStatus === 'approved'
          ? `Tempat "${updated?.name || place.name}" berhasil disetujui & tayang di direktori.`
          : `Tempat "${updated?.name || place.name}" telah ditolak.`;
      onModerationComplete?.({
        placeId: place.id,
        updatedPlace: { ...place, ...updated, status: nextStatus },
        mode: auditMode,
        returnTab,
        toastMessage,
      });
    } catch (err) {
      setActionError(err.message || 'Gagal menyimpan keputusan moderasi tempat.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePartnershipDecision = async (nextPartnershipStatus, nextIsPartner) => {
    setIsSubmitting(true);
    setActionError('');
    try {
      const updated = await api.updatePartnershipStatus(
        place.id,
        nextPartnershipStatus,
        nextIsPartner,
        moderationNote.trim(),
      );
      const targetName = updated?.name || place.name;
      const toastMessage = nextIsPartner
        ? `Kemitraan "${targetName}" diterima. Pemohon dinaikkan menjadi Owner Resmi.`
        : nextPartnershipStatus === 'rejected'
        ? `Pengajuan kemitraan "${targetName}" ditolak.`
        : `Status kemitraan "${targetName}" telah dinonaktifkan.`;
      onModerationComplete?.({
        placeId: place.id,
        updatedPlace: {
          ...place,
          ...updated,
          partnership_status: nextPartnershipStatus,
          is_partner: Boolean(nextIsPartner),
        },
        mode: auditMode,
        returnTab,
        toastMessage,
      });
    } catch (err) {
      setActionError(err.message || 'Gagal menyimpan keputusan moderasi kemitraan.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full bg-[#F8F8F6] min-h-screen text-[#242424] antialiased flex flex-col overflow-x-clip selection:bg-[#d4e684] selection:text-[#181e00]">
      <div className="max-w-[1120px] w-full mx-auto px-4 md:px-8 py-6 md:py-10 flex flex-col gap-6">
        <nav aria-label="Breadcrumb" className="flex items-center flex-wrap gap-1.5 text-xs text-[#6E6E6B]">
          <button
            type="button"
            onClick={() => onBack?.(returnTab)}
            className="hover:text-[#242424] transition-colors cursor-pointer"
          >
            Dashboard Admin
          </button>
          <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
            chevron_right
          </span>
          <button
            type="button"
            onClick={() => onBack?.(returnTab)}
            className="hover:text-[#242424] transition-colors cursor-pointer"
          >
            {auditMode === 'partnership' ? 'Persetujuan Kemitraan' : 'Persetujuan Tempat'}
          </button>
          <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
            chevron_right
          </span>
          <span className="text-[#242424] font-semibold truncate max-w-[260px]">
            Audit: {place.name}
          </span>
        </nav>

        <div className="pb-3 border-b border-[#E8E8E4] flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#181e00] bg-[#d4e684] px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 border border-[#b8cc68]">
                <span className="material-symbols-outlined text-[12px]" aria-hidden="true">
                  fact_check
                </span>
                <span>
                  {auditMode === 'partnership'
                    ? 'Audit Pengajuan Kemitraan'
                    : 'Audit Pengajuan Tempat'}
                </span>
              </span>
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${placeBadge.className}`}
              >
                {placeBadge.label}
              </span>
              {(auditMode === 'partnership' || place.partnership_status !== 'none') && (
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${partnerBadge.className}`}
                >
                  {partnerBadge.label}
                </span>
              )}
            </div>

            <h1 className="text-2xl md:text-3xl font-extrabold text-[#242424] tracking-tight break-words">
              Audit Tempat: {place.name}
            </h1>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#6E6E6B]">
              {(place.addedByName || place.addedByEmail) && (
                <span>
                  Pengaju:{' '}
                  <strong className="text-[#242424]">
                    {place.addedByName || place.addedByEmail}
                  </strong>
                  {place.addedByName && place.addedByEmail ? ` (${place.addedByEmail})` : ''}
                </span>
              )}
              {(place.ownerName || place.ownerEmail) && (
                <span>
                  Owner Terdaftar:{' '}
                  <strong className="text-[#242424]">
                    {place.ownerName || place.ownerEmail}
                  </strong>
                </span>
              )}
              {isRefreshingDetail && (
                <span className="inline-flex items-center gap-1 text-primary font-semibold">
                  <span className="material-symbols-outlined text-[14px] animate-spin" aria-hidden="true">
                    progress_activity
                  </span>
                  <span>Menyinkronkan detail...</span>
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onBack?.(returnTab)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E8E8E4] bg-white hover:bg-[#F8F8F6] text-xs font-bold text-[#242424] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                arrow_back
              </span>
              <span>Kembali ke Dashboard</span>
            </button>
            {onSelectPlace && (
              <button
                type="button"
                onClick={() => onSelectPlace(place)}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E8E8E4] bg-white hover:bg-[#F8F8F6] text-xs font-bold text-[#242424] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[17px] text-primary" aria-hidden="true">
                  open_in_new
                </span>
                <span>Detail Publik</span>
              </button>
            )}
          </div>
        </div>

        <nav aria-label="Tahapan audit" className="w-full py-1">
          <ol className="flex items-center w-full gap-1.5 sm:gap-3">
            {STEP_TITLES.map((s, idx) => {
              const isActive = currentStep === s.step;
              const isCompleted = currentStep > s.step;
              const isLast = idx === STEP_TITLES.length - 1;
              return (
                <React.Fragment key={s.step}>
                  <li className={`flex items-center min-w-0 ${isActive ? 'shrink' : 'shrink-0'}`}>
                    <button
                      type="button"
                      aria-current={isActive ? 'step' : undefined}
                      onClick={() => goToStep(s.step)}
                      className="min-h-[44px] max-w-full min-w-0 inline-flex items-center gap-1.5 sm:gap-2 cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      <span
                        className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 transition-colors ${
                          isActive
                            ? 'bg-[#242424] text-white'
                            : isCompleted
                              ? 'bg-[#d4e684] text-[#181e00]'
                              : 'bg-white text-[#6E6E6B] border border-[#E8E8E4]'
                        }`}
                      >
                        {s.step}
                      </span>
                      <span
                        className={
                          isActive
                            ? 'inline min-w-0 text-[11px] sm:text-xs font-bold text-[#242424] truncate'
                            : 'hidden md:inline text-xs font-semibold text-[#6E6E6B] whitespace-nowrap'
                        }
                      >
                        {s.title}
                      </span>
                    </button>
                  </li>
                  {!isLast && (
                    <li
                      aria-hidden="true"
                      className={`flex-1 min-w-[8px] h-[2px] rounded-full transition-colors ${
                        currentStep > s.step ? 'bg-[#d4e684]' : 'bg-[#E8E8E4]'
                      }`}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </ol>
        </nav>

        {/* LANGKAH 1: INFORMASI TEMPAT & TITIK LOKASI */}
        {currentStep === 1 && (
          <section className="bg-white rounded-3xl p-6 md:p-8 border border-[#E8E8E4] shadow-[0_4px_24px_rgba(0,0,0,0.03)] flex flex-col gap-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E8E4] gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#242424]">
                  Informasi Tempat &amp; Titik Lokasi
                </h2>
                <p className="text-xs text-[#6E6E6B]">
                  Data identitas usaha, kategori, dan pin koordinat yang diajukan (mode baca)
                </p>
              </div>
              <span className="text-[11px] font-semibold text-[#6E6E6B] uppercase tracking-wider shrink-0">
                Langkah 1 dari 4
              </span>
            </div>

            <ReadOnlyField
              label="Nama Tempat / Usaha"
              value={place.name}
              meta={`${String(place.name || '').length}/60`}
            />

            <div className="flex flex-col gap-2">
              <span className="text-xs font-bold text-[#242424]">Kategori Utama</span>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
                {CATEGORY_OPTIONS.map((cat) => {
                  const isSelected = selectedCategoryKeys.includes(cat.val);
                  return (
                    <div
                      key={cat.val}
                      className={`min-h-[44px] px-3.5 py-3 rounded-2xl border flex items-center justify-between gap-2 text-left ${
                        isSelected
                          ? 'bg-[#d4e684]/20 border-[#242424] text-[#242424] shadow-xs'
                          : 'bg-[#F8F8F6] border-[#E8E8E4] text-[#6E6E6B] opacity-60'
                      }`}
                    >
                      <span className="text-xs font-bold leading-snug">{cat.label}</span>
                      <span
                        className={`w-5 h-5 rounded-md flex items-center justify-center border shrink-0 ${
                          isSelected
                            ? 'bg-[#242424] text-white border-[#242424]'
                            : 'border-[#E8E8E4] bg-white'
                        }`}
                      >
                        {isSelected && (
                          <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                            check
                          </span>
                        )}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <ReadOnlyField
                label="Kota / Wilayah"
                value={locationInfo.city || place.city}
                icon="location_city"
              />
              <ReadOnlyField
                label="Kawasan / Kecamatan"
                value={locationInfo.district || '-'}
                icon="map"
              />
            </div>

            <ReadOnlyField
              label="Estimasi Pengeluaran per Menu / Orang"
              value={place.price || place.priceRange}
              icon="payments"
            />

            <ReadOnlyField label="Alamat Lengkap" value={place.address} multiline rows={2} />

            <ReadOnlyField
              label="Deskripsi Singkat & Suasana Tempat"
              value={place.description || 'Pengaju tidak menyertakan deskripsi tambahan.'}
              meta={`${String(place.description || '').length}/350`}
              multiline
              rows={3}
            />

            <div className="space-y-3 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#242424] inline-flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[17px] text-primary" aria-hidden="true">
                    pin_drop
                  </span>
                  <span>Verifikasi Titik Lokasi Peta</span>
                </span>
                <div className="flex flex-wrap items-center gap-3 text-xs text-[#6E6E6B] tabular-nums">
                  <span>
                    Koordinat:{' '}
                    <strong className="text-[#242424]">
                      {latFormatted}, {lngFormatted}
                    </strong>
                  </span>
                  {mapsUrl && (
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-bold text-primary underline hover:text-on-primary-fixed-variant inline-flex items-center gap-1"
                    >
                      <span>Cek di Google Maps</span>
                      <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                        open_in_new
                      </span>
                    </a>
                  )}
                </div>
              </div>

              <EmbeddedMapViewer
                place={place}
                heightClass="h-64 sm:h-72"
                showUserToggle={false}
              />
            </div>
          </section>
        )}

        {/* LANGKAH 2: JAM OPERASIONAL & FASILITAS */}
        {currentStep === 2 && (
          <section className="bg-white rounded-3xl p-6 md:p-8 border border-[#E8E8E4] shadow-[0_4px_24px_rgba(0,0,0,0.03)] flex flex-col gap-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E8E4] gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#242424]">
                  Jam Operasional &amp; Fasilitas
                </h2>
                <p className="text-xs text-[#6E6E6B]">
                  Jadwal buka harian dan fasilitas penunjang yang didaftarkan (mode baca)
                </p>
              </div>
              <span className="text-[11px] font-semibold text-[#6E6E6B] uppercase tracking-wider shrink-0">
                Langkah 2 dari 4
              </span>
            </div>

            <div className="flex flex-col gap-3">
              <div className="pb-2 border-b border-[#E8E8E4]">
                <span className="text-xs font-bold text-[#242424]">Jadwal Jam Buka &amp; Tutup</span>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {[
                  { id: 'everyday', label: 'Buka Setiap Hari Sama' },
                  { id: 'weekday-weekend', label: 'Beda Hari Kerja & Akhir Pekan' },
                  { id: 'custom-days', label: 'Buka Setiap Hari Beda' },
                  { id: '24-hours', label: 'Buka 24 Jam' },
                ].map((opt) => {
                  const active = activeHoursMode === opt.id;
                  return (
                    <span
                      key={opt.id}
                      className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold border inline-flex items-center ${
                        active
                          ? 'bg-[#242424] text-white border-[#242424] shadow-xs'
                          : 'bg-[#F8F8F6] text-[#6E6E6B] border-[#E8E8E4] opacity-60'
                      }`}
                    >
                      {opt.label}
                    </span>
                  );
                })}
              </div>

              <ReadOnlyField
                label="Ringkasan Status Jam Operasional"
                value={
                  hoursInfo.is24Hours
                    ? 'Buka 24 Jam Nonstop'
                    : place.openStatus || 'Belum dicantumkan'
                }
                icon="schedule"
              />

              {hoursInfo.is24Hours ? (
                <p className="text-xs font-medium text-[#242424] pt-1">
                  Tempat didaftarkan beroperasi penuh 24 jam setiap hari.
                </p>
              ) : hoursInfo.hoursMode === 'custom-days' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {DAYS_OF_WEEK.map((day) => {
                    const entry = hoursInfo.dailyHours[day.id] || {
                      isOpen: true,
                      open: '08:00',
                      close: '22:00',
                    };
                    return (
                      <div
                        key={day.id}
                        className="p-3.5 rounded-xl bg-[#F8F8F6] border border-[#E8E8E4] flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="font-bold text-[#242424]">{day.label}</span>
                        {entry.isOpen ? (
                          <span className="font-bold text-[#242424] tabular-nums">
                            {entry.open} - {entry.close}
                          </span>
                        ) : (
                          <span className="font-semibold text-[#6E6E6B]">Libur / Tutup</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="p-3.5 rounded-xl bg-[#F8F8F6] border border-[#E8E8E4] flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#242424]">
                        {hoursInfo.hoursMode === 'everyday'
                          ? 'Senin - Minggu (Setiap Hari)'
                          : 'Senin - Jumat (Hari Kerja)'}
                      </span>
                      <span className="text-[10px] bg-[#d4e684] text-[#181e00] px-2 py-0.5 rounded-full font-bold">
                        Buka
                      </span>
                    </div>
                    <p className="text-xs font-bold text-[#242424] tabular-nums">
                      {hoursInfo.weekdayOpen} - {hoursInfo.weekdayClose}
                    </p>
                  </div>

                  {hoursInfo.hoursMode === 'weekday-weekend' && (
                    <div className="p-3.5 rounded-xl bg-[#F8F8F6] border border-[#E8E8E4] flex flex-col gap-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#242424]">
                          Sabtu - Minggu (Akhir Pekan)
                        </span>
                        <span className="text-[10px] bg-[#d4e684] text-[#181e00] px-2 py-0.5 rounded-full font-bold">
                          Buka
                        </span>
                      </div>
                      <p className="text-xs font-bold text-[#242424] tabular-nums">
                        {hoursInfo.weekendOpen} - {hoursInfo.weekendClose}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-3 pt-3 border-t border-[#E8E8E4]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#242424]">
                  Fasilitas Tersedia ({totalFacilitiesCount})
                </span>
              </div>

              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1">
                {FACILITY_OPTIONS.map((item) => {
                  const isChecked = facilitiesInfo.facilities.includes(item.id);
                  return (
                    <li
                      key={item.id}
                      className={`min-h-[44px] flex items-center gap-2.5 py-1.5 text-xs ${
                        isChecked ? 'text-[#242424]' : 'text-[#6E6E6B] opacity-55'
                      }`}
                    >
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                          isChecked
                            ? 'bg-[#242424] border-[#242424] text-white'
                            : 'bg-[#F8F8F6] border-[#D4D4CE]'
                        }`}
                      >
                        {isChecked && (
                          <span className="material-symbols-outlined text-[12px]" aria-hidden="true">
                            check
                          </span>
                        )}
                      </span>
                      <span className={isChecked ? 'font-bold' : 'font-medium'}>{item.label}</span>
                    </li>
                  );
                })}
              </ul>

              {facilitiesInfo.customFacilities.length > 0 && (
                <div className="flex flex-col gap-2 pt-3 border-t border-[#E8E8E4]">
                  <span className="text-xs font-bold text-[#242424]">
                    Fasilitas Kustom Lainnya ({facilitiesInfo.customFacilities.length})
                  </span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {facilitiesInfo.customFacilities.map((fac) => (
                      <span
                        key={fac}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#d4e684]/25 border border-[#242424]/25 text-xs font-semibold text-[#242424]"
                      >
                        <span className="material-symbols-outlined text-[14px] text-primary" aria-hidden="true">
                          check_circle
                        </span>
                        <span>{fac}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {totalFacilitiesCount === 0 && (
                <p className="text-xs text-[#6E6E6B] italic">
                  Belum ada fasilitas spesifik yang dipilih pengaju.
                </p>
              )}
            </div>
          </section>
        )}

        {/* LANGKAH 3: FOTO TEMPAT & SUASANA */}
        {currentStep === 3 && (
          <section className="bg-white rounded-3xl p-6 md:p-8 border border-[#E8E8E4] shadow-[0_4px_24px_rgba(0,0,0,0.03)] flex flex-col gap-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E8E4] gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#242424]">Foto Tempat &amp; Suasana</h2>
                <p className="text-xs text-[#6E6E6B]">
                  Periksa kelayakan foto sudut ruangan dan foto sampul yang diajukan (mode baca)
                </p>
              </div>
              <span className="text-[11px] font-semibold text-[#6E6E6B] uppercase tracking-wider shrink-0">
                Langkah 3 dari 4
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#242424]">Foto Terunggah</span>
              <span className="text-[11px] font-semibold bg-[#d4e684] text-[#181e00] px-2.5 py-0.5 rounded-full">
                {galleryPhotos.length} Foto
              </span>
            </div>

            {galleryPhotos.length === 0 ? (
              <div className="p-8 border border-dashed border-[#E8E8E4] rounded-2xl bg-[#F8F8F6] text-center flex flex-col items-center justify-center">
                <span className="material-symbols-outlined text-[36px] text-[#A0A09C] mb-2" aria-hidden="true">
                  add_photo_alternate
                </span>
                <p className="text-xs font-semibold text-[#6E6E6B]">
                  Tidak ada foto tempat yang dilampirkan.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {galleryPhotos.map((url, idx) => {
                  const key = `venue-${idx}`;
                  const broken = failedImages.has(key);
                  const isCover = idx === 0;
                  const safeUrl = isSafeHttpUrl(url) ? url : undefined;
                  return (
                    <div
                      key={`${url}-${idx}`}
                      className={`relative rounded-2xl overflow-hidden border bg-[#F8F8F6] shadow-xs ${
                        isCover
                          ? 'border-2 border-[#242424] ring-2 ring-[#d4e684]'
                          : 'border-[#E8E8E4]'
                      }`}
                    >
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="aspect-[16/10] w-full overflow-hidden relative bg-[#EFEFE9] flex items-center justify-center group block"
                      >
                        <img
                          src={broken ? FALLBACK_PLACE_IMG : url}
                          alt={`Foto ${place.name} ${idx + 1}`}
                          loading="lazy"
                          decoding="async"
                          onError={() => markImageFailed(key)}
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                        />
                        <span className="absolute bottom-2.5 right-2.5 px-2 py-1 rounded-lg bg-black/65 text-white text-[10px] font-semibold opacity-0 group-hover:opacity-100 transition-opacity inline-flex items-center gap-1">
                          <span className="material-symbols-outlined text-[12px]" aria-hidden="true">
                            open_in_new
                          </span>
                          <span>Buka Asli</span>
                        </span>
                      </a>

                      <div className="p-3 flex items-center justify-between gap-2 bg-white border-t border-[#E8E8E4] text-xs">
                        <span className="font-bold truncate text-[#242424]">
                          Foto {idx + 1}
                        </span>
                        {isCover ? (
                          <span className="text-[10px] bg-[#d4e684] text-[#181e00] px-2 py-0.5 rounded-md font-bold shrink-0">
                            Sampul
                          </span>
                        ) : safeUrl ? (
                          <a
                            href={safeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[11px] text-[#6E6E6B] hover:text-[#242424] font-semibold shrink-0 inline-flex items-center gap-0.5"
                          >
                            <span>Lihat</span>
                            <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                              open_in_new
                            </span>
                          </a>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* LANGKAH 4: DAFTAR MENU, KONTAK, KEMITRAAN & KEPUTUSAN AUDIT */}
        {currentStep === 4 && (
          <>
            <section className="bg-white rounded-3xl p-6 md:p-8 border border-[#E8E8E4] shadow-[0_4px_24px_rgba(0,0,0,0.03)] flex flex-col gap-6">
              <div className="flex items-center justify-between pb-3 border-b border-[#E8E8E4] gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[#242424]">
                    Menu Rekomendasi &amp; Konfirmasi Akhir
                  </h2>
                  <p className="text-xs text-[#6E6E6B]">
                    Tinjau rekomendasi menu, buku menu, kontak publik, dan berkas kemitraan (mode baca)
                  </p>
                </div>
                <span className="text-[11px] font-semibold text-[#6E6E6B] uppercase tracking-wider shrink-0">
                  Langkah 4 dari 4
                </span>
              </div>

              <div className="flex flex-col gap-3">
                <div>
                  <span className="text-xs font-bold text-[#242424]">
                    Rekomendasi Menu Favorit ({menusList.length})
                  </span>
                  <p className="text-[11px] text-[#6E6E6B]">
                    Nama, foto makanan/minuman, kategori, dan estimasi harga yang didaftarkan
                  </p>
                </div>

                {menusList.length > 0 ? (
                  <div className="space-y-2.5">
                    {menusList.map((menu, idx) => {
                      const key = `menu-${menu.id || idx}`;
                      const imgSrc = menu.image || '';
                      const broken = !imgSrc || failedImages.has(key);
                      return (
                        <div
                          key={key}
                          className="p-3 rounded-2xl bg-[#F8F8F6] border border-[#E8E8E4] flex flex-col sm:flex-row sm:items-center gap-3 text-xs"
                        >
                          <div className="w-12 h-12 rounded-xl overflow-hidden bg-[#EFEFE9] border border-[#E8E8E4] shrink-0 flex items-center justify-center">
                            {broken ? (
                              <span className="material-symbols-outlined text-[20px] text-[#6E6E6B]" aria-hidden="true">
                                restaurant_menu
                              </span>
                            ) : (
                              <img
                                src={imgSrc}
                                alt={menu.name || 'Foto Menu'}
                                loading="lazy"
                                decoding="async"
                                onError={() => markImageFailed(key)}
                                className="w-full h-full object-cover"
                              />
                            )}
                          </div>

                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold text-[#242424] truncate">
                              {menu.name || 'Menu Andalan'}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {menu.price && (
                              <span className="px-3 py-1.5 rounded-xl bg-white border border-[#E8E8E4] font-bold text-[#242424] tabular-nums">
                                {menu.price}
                              </span>
                            )}
                            {menu.category && (
                              <span className="px-3 py-1.5 rounded-xl bg-white border border-[#E8E8E4] text-[#6E6E6B] font-semibold">
                                {formatMenuCategoryLabel(menu.category)}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : place.recommendedMenu ? (
                  <ReadOnlyField
                    label="Menu Unggulan"
                    value={place.recommendedMenu}
                    icon="restaurant_menu"
                  />
                ) : (
                  <div className="p-6 border border-dashed border-[#E8E8E4] rounded-2xl bg-[#F8F8F6] text-center flex flex-col items-center justify-center">
                    <span className="material-symbols-outlined text-[32px] text-[#A0A09C] mb-1" aria-hidden="true">
                      restaurant_menu
                    </span>
                    <p className="text-xs font-semibold text-[#6E6E6B]">
                      Belum ada rekomendasi menu yang ditambahkan.
                    </p>
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-3 pt-3 border-t border-[#E8E8E4]">
                <span className="text-xs font-bold text-[#242424] flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[18px] text-[#242424]" aria-hidden="true">
                    menu_book
                  </span>
                  <span>Foto Lembar Buku Menu Fisik ({menuBookImages.length})</span>
                </span>
                {menuBookImages.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {menuBookImages.map((url, idx) => {
                      const key = `book-${idx}`;
                      const broken = failedImages.has(key);
                      return (
                        <a
                          key={`${url}-${idx}`}
                          href={isSafeHttpUrl(url) ? url : undefined}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="relative rounded-xl overflow-hidden border border-[#E8E8E4] aspect-[16/10] bg-[#EFEFE9] flex items-center justify-center group"
                        >
                          {broken ? (
                            <span className="material-symbols-outlined text-[20px] text-[#6E6E6B]" aria-hidden="true">
                              menu_book
                            </span>
                          ) : (
                            <img
                              src={url}
                              alt={`Buku menu ${idx + 1}`}
                              loading="lazy"
                              decoding="async"
                              onError={() => markImageFailed(key)}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                            />
                          )}
                          <div className="absolute bottom-0 inset-x-0 bg-black/65 px-2 py-1 text-[10px] text-white truncate">
                            Lembar Menu {idx + 1}
                          </div>
                        </a>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-[#6E6E6B] italic">
                    Tidak ada foto buku menu fisik yang dilampirkan.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[#E8E8E4]">
                <ReadOnlyField
                  label="Nomor WhatsApp / Telepon"
                  value={place.contact_phone}
                  icon="call"
                />
                <ReadOnlyField
                  label="Akun Instagram Tempat"
                  value={place.instagram}
                  icon="photo_camera"
                />
              </div>

              {place.booking_url && (
                <ReadOnlyField
                  label="Tautan Reservasi / WhatsApp Booking Mitra"
                  value={place.booking_url}
                  icon="link"
                />
              )}

              {hasPartnershipData ? (
                <div className="p-5 md:p-6 rounded-3xl bg-[#F8F8F6] border border-[#E8E8E4] flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E8E8E4]">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-[#d4e684] text-[#181e00] flex items-center justify-center">
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          verified
                        </span>
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-[#242424]">
                          Berkas Kemitraan &amp; Klaim Bisnis
                        </h3>
                        <p className="text-[11px] text-[#6E6E6B]">
                          Data penanggung jawab (PIC) dan verifikasi kepemilikan tempat usaha
                        </p>
                      </div>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase border ${partnerBadge.className}`}>
                      {partnerBadge.label}
                    </span>
                  </div>

                  {latestClaim ? (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <ReadOnlyField
                          label="Nama Usaha Terdaftar"
                          value={latestClaim.businessName || place.name}
                          icon="storefront"
                        />
                        <ReadOnlyField
                          label="Penanggung Jawab (PIC)"
                          value={latestClaim.contactPerson}
                          icon="person"
                        />
                        <ReadOnlyField
                          label="Nomor WhatsApp PIC"
                          value={latestClaim.whatsappNumber}
                          icon="call"
                        />
                        <ReadOnlyField
                          label="Akun Sosial Media / Tautan"
                          value={latestClaim.socialMediaLink}
                          icon="link"
                        />
                      </div>

                      {(latestClaim.applicantName || latestClaim.applicantEmail) && (
                        <ReadOnlyField
                          label="Akun Pemohon Kemitraan"
                          value={
                            latestClaim.applicantName && latestClaim.applicantEmail
                              ? `${latestClaim.applicantName} (${latestClaim.applicantEmail})`
                              : latestClaim.applicantName || latestClaim.applicantEmail
                          }
                          icon="badge"
                        />
                      )}

                      {latestClaim.adminNotes && (
                        <ReadOnlyField
                          label="Detail Dokumen, Layanan & Catatan Pengajuan"
                          value={latestClaim.adminNotes}
                          multiline
                          rows={3}
                        />
                      )}

                      {claimProofUrls.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          {claimProofUrls.map((url) => (
                            <a
                              key={url}
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white border border-[#E8E8E4] hover:border-[#242424] text-xs font-bold text-[#242424] inline-flex items-center gap-1.5 transition-colors"
                            >
                              <span className="material-symbols-outlined text-[16px] text-primary" aria-hidden="true">
                                description
                              </span>
                              <span>Buka Tautan Berkas Pendukung</span>
                              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                                open_in_new
                              </span>
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-[#6E6E6B]">
                      Tempat ini memiliki status kemitraan <strong>{partnerBadge.label}</strong> tanpa rincian tiket klaim terbaru.
                    </p>
                  )}
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-[#F8F8F6] border border-[#E8E8E4] text-xs text-[#6E6E6B]">
                  Pengajuan tempat reguler (tanpa permintaan kemitraan bisnis resmi).
                </div>
              )}
            </section>

            {/* PANEL KEPUTUSAN AUDIT ADMIN (HANYA DI TAHAP 4) */}
            <section
              id="audit-decision"
              className="bg-white rounded-3xl p-6 md:p-8 border-2 border-[#242424]/15 shadow-sm flex flex-col gap-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E8E8E4]">
                <div>
                  <h2 className="text-lg font-extrabold text-[#242424]">
                    Keputusan Moderasi Admin
                  </h2>
                  <p className="text-xs text-[#6E6E6B]">
                    {auditMode === 'partnership'
                      ? 'Setelah keputusan disimpan, Anda akan langsung kembali ke tab Persetujuan Bisnis & Mitra.'
                      : 'Setelah keputusan disimpan, Anda akan langsung kembali ke tab Persetujuan Tempat.'}
                  </p>
                </div>
              </div>

              <AdminAiAuditPanel
                key={`${place.id}-${auditMode}`}
                placeId={place.id}
                mode={auditMode}
                onApplyNote={(note) => {
                  setModerationNote(String(note || '').slice(0, 500));
                  noteInputRef.current?.focus();
                }}
              />

              {actionError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    error
                  </span>
                  <span>{actionError}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor={noteInputId}
                  className="block text-xs font-bold text-[#242424] mb-1.5"
                >
                  Catatan Moderasi untuk Pengaju (Opsional saat disetujui, disarankan saat menolak)
                </label>
                <textarea
                  ref={noteInputRef}
                  id={noteInputId}
                  rows={3}
                  maxLength={500}
                  value={moderationNote}
                  onChange={(e) => setModerationNote(e.target.value)}
                  placeholder="Tulis catatan hasil pemeriksaan (misal: pin lokasi peta akurat / dokumen usaha belum terbaca)..."
                  className="w-full px-4 py-3 rounded-xl bg-[#F8F8F6] border border-[#E8E8E4] text-xs sm:text-sm text-[#242424] placeholder:text-[#6E6E6B] focus:outline-none focus:bg-white focus:border-[#242424]"
                />
                <p className="text-[11px] text-[#6E6E6B] mt-1">
                  Catatan ini dikirimkan ke notifikasi akun pengaju setelah keputusan disimpan.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E8E8E4]">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => onBack?.(returnTab)}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E8E8E4] hover:bg-[#F8F8F6] text-xs font-bold text-[#242424] transition-colors cursor-pointer disabled:opacity-50"
                >
                  Batal &amp; Kembali
                </button>

                <div className="flex flex-wrap items-center gap-2.5 ml-auto">
                  {auditMode === 'partnership' ? (
                    <>
                      {place.partnership_status === 'approved' && place.is_partner ? (
                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => handlePartnershipDecision('none', false)}
                          className="min-h-[44px] px-5 py-2 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                        >
                          {isSubmitting ? 'Memproses...' : 'Cabut Status Mitra'}
                        </button>
                      ) : (
                        <>
                          {place.partnership_status !== 'rejected' && (
                            <button
                              type="button"
                              disabled={isSubmitting}
                              onClick={() => handlePartnershipDecision('rejected', false)}
                              className="min-h-[44px] px-5 py-2 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                            >
                              {isSubmitting ? 'Memproses...' : 'Tolak Kemitraan'}
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={isSubmitting}
                            onClick={() => handlePartnershipDecision('approved', true)}
                            className="min-h-[44px] px-6 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                          >
                            {isSubmitting ? 'Memproses...' : 'Terima & Aktifkan Mitra'}
                          </button>
                        </>
                      )}
                    </>
                  ) : (
                    <>
                      {place.status !== 'rejected' && (
                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => handlePlaceDecision('rejected')}
                          className="min-h-[44px] px-5 py-2 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                        >
                          {isSubmitting
                            ? 'Memproses...'
                            : place.status === 'approved'
                            ? 'Tarik & Tolak'
                            : 'Tolak Tempat'}
                        </button>
                      )}

                      {place.status !== 'approved' && (
                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => handlePlaceDecision('approved')}
                          className="min-h-[44px] px-6 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                        >
                          {isSubmitting
                            ? 'Memproses...'
                            : place.status === 'rejected'
                            ? 'Pulihkan & Setujui'
                            : 'Setujui & Tayangkan'}
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            </section>
          </>
        )}

        {/* FOOTER NAVIGASI TAHAPAN (SERAGAM DENGAN TAMBAH/EDIT TEMPAT) */}
        <div className="p-4 rounded-2xl bg-white border border-[#E8E8E4] flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <div>
            {currentStep > 1 ? (
              <button
                type="button"
                onClick={() => goToStep(currentStep - 1)}
                className="min-h-[44px] px-4 py-2.5 rounded-xl text-xs font-bold text-[#242424] bg-[#F8F8F6] hover:bg-[#E8E8E4] transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  arrow_back
                </span>
                <span>Sebelumnya</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onBack?.(returnTab)}
                className="min-h-[44px] px-4 py-2.5 rounded-xl text-xs font-bold text-[#6E6E6B] hover:text-[#242424] transition-colors cursor-pointer"
              >
                Kembali ke Dashboard
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {currentStep < totalSteps ? (
              <button
                type="button"
                onClick={() => goToStep(currentStep + 1)}
                className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#242424] text-white hover:bg-black text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer active:scale-98 shadow-sm"
              >
                <span>Lanjut Tahap {currentStep + 1}</span>
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  arrow_forward
                </span>
              </button>
            ) : (
              <span className="text-xs font-semibold text-[#6E6E6B]">
                Tahap 4 dari 4 · Simpan keputusan pada panel di atas
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
