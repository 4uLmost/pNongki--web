import React, { useEffect, useId, useRef, useState } from 'react';
import { api, validateImageFile } from '../../lib/api';

const STATUS_META = {
  PENDING: {
    label: 'Menunggu Review',
    className: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  APPROVED: {
    label: 'Disetujui / Aktif',
    className: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  REJECTED: {
    label: 'Ditolak',
    className: 'bg-rose-50 text-rose-800 border-rose-200',
  },
  EXPIRED: {
    label: 'Nonaktif / Kedaluwarsa',
    className: 'bg-surface-container text-charcoal-subtle border-border-hairline',
  },
};

function toDateInputValue(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toISOString().slice(0, 10);
  } catch {
    return '';
  }
}

function formatDateId(iso) {
  if (!iso) return '-';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return '-';
  }
}

function isPromoActiveTodayWib(promo, wibTodayStr) {
  if (!promo || promo.status !== 'APPROVED' || promo.isFallback) return false;
  if (!promo.startDate || !promo.endDate) return false;
  const startUtc = new Date(`${wibTodayStr}T00:00:00.000Z`).getTime();
  const endUtc = new Date(`${wibTodayStr}T23:59:59.999Z`).getTime();
  return (
    new Date(promo.startDate).getTime() <= endUtc &&
    new Date(promo.endDate).getTime() >= startUtc
  );
}

function isOpenEndedFallback(promo) {
  return Boolean(promo?.isFallback) && String(promo?.endDate || '').startsWith('2099-');
}

const EMPTY_BANNER_FORM = {
  isFallback: false,
  placeId: '',
  title: '',
  subtitle: '',
  bannerUrl: '',
  targetUrl: '',
  startDate: new Date().toISOString().slice(0, 10),
  endDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
  status: 'APPROVED',
};

export default function AdminBannerTab({
  promotions = [],
  filteredPromotions,
  places = [],
  isLoading = false,
  error = null,
  onRetry,
  statusFilter = 'ALL',
  setStatusFilter,
  search = '',
  setSearch,
  onCreateBanner,
  onUpdateBanner,
  onModerateBanner,
  onDeleteBanner,
  actionLoadingId = null,
  showToast,
}) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState(null);
  const [formState, setFormState] = useState(EMPTY_BANNER_FORM);
  const [formError, setFormError] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isPlaceDropdownOpen, setIsPlaceDropdownOpen] = useState(false);
  const [placeSearchQuery, setPlaceSearchQuery] = useState('');
  const [wibTodayStr] = useState(() =>
    new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10),
  );

  const dialogRef = useRef(null);
  const fileInputRef = useRef(null);
  const placeDropdownRef = useRef(null);
  const placeSearchInputRef = useRef(null);

  const searchId = useId();
  const typeSelectId = useId();
  const placeSelectId = useId();
  const placeSearchId = useId();
  const titleId = useId();
  const subtitleId = useId();
  const targetUrlId = useId();
  const startId = useId();
  const endId = useId();
  const statusSelectId = useId();

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (isFormOpen) {
      if (!dlg.open) dlg.showModal();
    } else if (dlg.open) {
      dlg.close();
    }
  }, [isFormOpen]);

  useEffect(() => {
    if (!isPlaceDropdownOpen) return;
    placeSearchInputRef.current?.focus();
    const handleOutsideClick = (event) => {
      if (placeDropdownRef.current && !placeDropdownRef.current.contains(event.target)) {
        setIsPlaceDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isPlaceDropdownOpen]);

  const approvedPlaces = places.filter((p) => p && p.status === 'approved');
  const selectablePlaces = approvedPlaces.length > 0 ? approvedPlaces : places;
  const filteredSelectablePlaces = selectablePlaces.filter((pl) => {
    const q = placeSearchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      String(pl.name || '').toLowerCase().includes(q) ||
      String(pl.city || '').toLowerCase().includes(q) ||
      String(pl.address || '').toLowerCase().includes(q)
    );
  });
  const selectedPlace = selectablePlaces.find((pl) => String(pl.id) === String(formState.placeId)) || null;

  const openCreate = () => {
    setEditingBanner(null);
    setFormState({
      ...EMPTY_BANNER_FORM,
      isFallback: false,
      placeId: '',
    });
    setPlaceSearchQuery('');
    setIsPlaceDropdownOpen(false);
    setFormError('');
    setIsFormOpen(true);
  };

  const openEdit = (banner) => {
    const isFallback = Boolean(banner.isFallback);
    setEditingBanner(banner);
    setFormState({
      isFallback,
      placeId: banner.placeId || '',
      title: banner.title || '',
      subtitle: banner.subtitle || '',
      bannerUrl: banner.bannerUrl || '',
      targetUrl: banner.targetUrl || '',
      startDate: isOpenEndedFallback(banner) ? '' : toDateInputValue(banner.startDate),
      endDate: isOpenEndedFallback(banner) ? '' : toDateInputValue(banner.endDate),
      status: banner.status || 'APPROVED',
    });
    setPlaceSearchQuery('');
    setIsPlaceDropdownOpen(false);
    setFormError('');
    setIsFormOpen(true);
  };

  const handleUploadBannerImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setFormError('');
    try {
      validateImageFile(file);
      const uploaded = await api.uploadImage(file, { folder: 'promotions' });
      setFormState((prev) => ({ ...prev, bannerUrl: uploaded.url }));
      showToast?.('Banner promosi berhasil diunggah ke Cloudflare R2.');
    } catch (err) {
      setFormError(err.message || 'Gagal mengunggah gambar banner ke Cloudflare R2.');
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const isFallback = Boolean(formState.isFallback);
    if (formState.title.trim().length < 3) {
      setFormError('Judul banner minimal 3 karakter.');
      return;
    }
    if (!/^https?:\/\//i.test(formState.bannerUrl.trim())) {
      setFormError('Unggah gambar banner terlebih dahulu.');
      return;
    }
    if (!isFallback) {
      if (!formState.startDate || !formState.endDate || formState.endDate < formState.startDate) {
        setFormError('Tanggal berakhir banner tidak boleh lebih awal dari tanggal mulai.');
        return;
      }
    } else if (formState.startDate && formState.endDate && formState.endDate < formState.startDate) {
      setFormError('Tanggal berakhir banner tidak boleh lebih awal dari tanggal mulai.');
      return;
    }

    setIsSaving(true);
    setFormError('');
    try {
      const payload = {
        isFallback,
        placeId: formState.placeId || null,
        title: formState.title.trim(),
        subtitle: formState.subtitle.trim() || null,
        bannerUrl: formState.bannerUrl.trim(),
        targetUrl: formState.targetUrl.trim() || null,
        status: formState.status,
        ...(formState.startDate ? { startDate: formState.startDate } : {}),
        ...(formState.endDate ? { endDate: formState.endDate } : {}),
      };
      if (editingBanner) {
        await onUpdateBanner(editingBanner.id, payload);
      } else {
        await onCreateBanner(payload);
      }
      setIsFormOpen(false);
    } catch (err) {
      setFormError(err.message || 'Gagal menyimpan banner promosi.');
    } finally {
      setIsSaving(false);
    }
  };

  const livePromos = promotions.filter((p) => isPromoActiveTodayWib(p, wibTodayStr));
  const liveFallbacks = promotions.filter(
    (p) => Boolean(p.isFallback) && p.status === 'APPROVED',
  );
  const liveBannerIds = new Set(
    (livePromos.length > 0 ? livePromos : liveFallbacks).map((p) => p.id),
  );
  const liveModeLabel =
    livePromos.length > 0
      ? `${livePromos.length} banner promosi aktif sedang tayang di Beranda.`
      : liveFallbacks.length > 0
      ? `Tidak ada promo aktif. ${liveFallbacks.length} banner cadangan sedang tayang di Beranda.`
      : 'Belum ada banner promo maupun banner cadangan aktif. Beranda sementara menampilkan spot teratas otomatis.';

  const pendingCount = promotions.filter((p) => p.status === 'PENDING').length;
  const approvedCount = promotions.filter((p) => p.status === 'APPROVED').length;
  const rejectedCount = promotions.filter((p) => p.status === 'REJECTED').length;
  const fallbackCount = promotions.filter((p) => Boolean(p.isFallback)).length;
  const displayPromotions = Array.isArray(filteredPromotions) ? filteredPromotions : promotions;

  return (
    <div className="space-y-5">
      <div className="bg-surface-card border border-border-hairline rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm sm:text-base font-extrabold text-on-surface">
            Approval &amp; CMS Hero Banner Beranda
          </h2>
          <p className="text-xs text-charcoal-subtle mt-0.5">
            {liveModeLabel}
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="min-h-11 px-4 py-2 rounded-xl bg-primary-container hover:bg-accent-hover text-on-primary-fixed text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-xs transition-colors shrink-0"
        >
          <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
            add_photo_alternate
          </span>
          <span>Tambah Banner CMS</span>
        </button>
      </div>

      <search className="bg-surface-card border border-border-hairline rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="relative">
          <label htmlFor={searchId} className="sr-only">
            Cari judul banner atau nama tempat
          </label>
          <span
            className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-charcoal-subtle pointer-events-none"
            aria-hidden="true"
          >
            search
          </span>
          <input
            id={searchId}
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul promo, nama kafe, atau pengaju..."
            className="w-full min-h-11 pl-10 pr-3.5 py-2 rounded-xl bg-surface border border-border-hairline text-xs sm:text-sm text-on-surface placeholder:text-charcoal-subtle focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-border-hairline">
          {[
            { key: 'ALL', label: 'Semua', count: promotions.length },
            { key: 'FALLBACK', label: 'Banner Cadangan', count: fallbackCount },
            { key: 'PENDING', label: 'Pending Review', count: pendingCount },
            { key: 'APPROVED', label: 'Disetujui / Aktif', count: approvedCount },
            { key: 'REJECTED', label: 'Ditolak', count: rejectedCount },
            { key: 'EXPIRED', label: 'Nonaktif', count: promotions.filter((p) => p.status === 'EXPIRED').length },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              aria-pressed={statusFilter === item.key}
              onClick={() => setStatusFilter(item.key)}
              className={`min-h-11 px-3.5 py-2 rounded-full text-xs font-bold transition-colors flex items-center gap-1.5 ${
                statusFilter === item.key
                  ? 'bg-inverse-surface text-inverse-on-surface'
                  : 'bg-surface hover:bg-surface-container text-charcoal-subtle border border-border-hairline'
              }`}
            >
              <span>{item.label}</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums ${
                  statusFilter === item.key
                    ? 'bg-white/20 text-white'
                    : 'bg-surface-container text-on-surface'
                }`}
              >
                {item.count}
              </span>
            </button>
          ))}
        </div>
      </search>

      {isLoading ? (
        <div className="py-16 text-center bg-surface-card border border-border-hairline rounded-2xl" aria-busy="true">
          <span className="material-symbols-outlined text-[32px] text-primary animate-spin" aria-hidden="true">
            progress_activity
          </span>
          <p className="text-xs font-semibold text-charcoal-subtle mt-2">
            Memuat daftar banner promosi...
          </p>
        </div>
      ) : error ? (
        <div role="alert" className="py-12 text-center bg-surface-card border border-dashed border-error/40 rounded-3xl p-8 space-y-2">
          <h2 className="text-base font-bold text-on-surface">Gagal Memuat Banner Promosi</h2>
          <p className="text-xs text-charcoal-subtle">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="min-h-11 px-5 py-2 rounded-xl bg-primary-container text-on-primary-fixed text-xs font-bold"
          >
            Coba Lagi
          </button>
        </div>
      ) : displayPromotions.length === 0 ? (
        <div className="py-14 text-center bg-surface-card border border-dashed border-border-hairline rounded-3xl p-8 space-y-1">
          <h2 className="text-base font-bold text-on-surface">Tidak Ada Banner Promosi</h2>
          <p className="text-xs text-charcoal-subtle">
            Belum ada pengajuan banner Owner maupun banner CMS yang cocok.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {displayPromotions.map((promo) => {
            const meta = STATUS_META[promo.status] || STATUS_META.PENDING;
            const isBusy = actionLoadingId === promo.id;
            const isLiveNow = liveBannerIds.has(promo.id);
            return (
              <article
                key={promo.id}
                className="bg-surface-card border border-border-hairline rounded-2xl p-4 sm:p-5 flex flex-col gap-4 shadow-[0_1px_3px_rgba(0,0,0,0.02)]"
              >
                <div className="flex flex-col sm:flex-row items-start gap-4">
                  <img
                    src={promo.bannerUrl}
                    alt={promo.title}
                    width={220}
                    height={120}
                    loading="lazy"
                    decoding="async"
                    className="w-full sm:w-52 h-32 rounded-xl object-cover shrink-0 border border-border-hairline bg-surface-container"
                  />

                  <div className="flex-1 min-w-0 w-full">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-primary truncate">
                          {promo.placeName || 'Banner Umum pNongki'}
                          {promo.ownerEmail ? ` · Pengaju: ${promo.ownerName || promo.ownerEmail}` : ''}
                        </p>
                        <h3 className="text-base font-extrabold text-on-surface mt-0.5">
                          {promo.title}
                        </h3>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        {isLiveNow && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded text-[10px] font-extrabold border border-primary/40 bg-primary-container text-on-primary-fixed">
                            Tayang di Beranda
                          </span>
                        )}
                        {promo.isFallback && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded text-[10px] font-extrabold border border-border-hairline bg-surface-container text-on-surface">
                            Cadangan
                          </span>
                        )}
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded text-[10px] font-extrabold border ${meta.className}`}
                        >
                          {meta.label}
                        </span>
                      </div>
                    </div>

                    {promo.subtitle && (
                      <p className="text-xs text-charcoal-subtle mt-1 leading-relaxed">
                        {promo.subtitle}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-3 mt-2 text-[11px] text-charcoal-subtle font-medium">
                      <span className="inline-flex items-center gap-1">
                        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                          date_range
                        </span>
                        <span>
                          {isOpenEndedFallback(promo)
                            ? 'Tanpa batas waktu (cadangan)'
                            : `${formatDateId(promo.startDate)} s/d ${formatDateId(promo.endDate)}`}
                        </span>
                      </span>
                      {promo.targetUrl && (
                        <span className="truncate max-w-xs">
                          Tautan: {promo.targetUrl}
                        </span>
                      )}
                    </div>

                    {promo.adminNotes && (
                      <p className="text-[11px] text-charcoal-subtle mt-1.5 bg-surface-container-low px-3 py-1.5 rounded-lg border border-border-hairline">
                        Catatan Admin: {promo.adminNotes}
                      </p>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-border-hairline flex flex-wrap items-center justify-end gap-2">
                  {promo.status === 'PENDING' && (
                    <>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onModerateBanner(promo, 'REJECTED')}
                        className="min-h-11 px-3.5 py-2 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-bold inline-flex items-center gap-1 transition-colors disabled:opacity-50"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          close
                        </span>
                        <span>Tolak</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onModerateBanner(promo, 'APPROVED')}
                        className="min-h-11 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1 transition-colors disabled:opacity-50"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          check
                        </span>
                        <span>Setujui &amp; Tayangkan</span>
                      </button>
                    </>
                  )}

                  {promo.status === 'APPROVED' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        onUpdateBanner(promo.id, { status: 'EXPIRED' })
                      }
                      className="min-h-11 px-3.5 py-2 rounded-xl border border-border-hairline hover:bg-surface-container text-xs font-bold text-charcoal-subtle transition-colors disabled:opacity-50"
                    >
                      Nonaktifkan dari Beranda
                    </button>
                  )}

                  {(promo.status === 'EXPIRED' || promo.status === 'REJECTED') && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        onUpdateBanner(promo.id, { status: 'APPROVED' })
                      }
                      className="min-h-11 px-3.5 py-2 rounded-xl bg-primary-container hover:bg-accent-hover text-on-primary-fixed text-xs font-bold transition-colors disabled:opacity-50"
                    >
                      Aktifkan di Beranda
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => openEdit(promo)}
                    className="min-h-11 px-3.5 py-2 rounded-xl border border-border-hairline hover:bg-surface-container text-xs font-bold text-on-surface inline-flex items-center gap-1 transition-colors disabled:opacity-50"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      edit
                    </span>
                    <span>Sunting</span>
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onDeleteBanner(promo)}
                    className="min-h-11 px-3.5 py-2 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-bold inline-flex items-center gap-1 transition-colors disabled:opacity-50"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      delete
                    </span>
                    <span>Hapus</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <dialog
        ref={dialogRef}
        closedby="any"
        aria-labelledby="banner-form-dialog-title"
        onCancel={(e) => {
          e.preventDefault();
          if (!isSaving) setIsFormOpen(false);
        }}
        onClick={(e) => {
          if (e.target === dialogRef.current && !isSaving) {
            setIsFormOpen(false);
          }
        }}
        className="w-[calc(100vw-2rem)] max-w-xl m-auto p-0 rounded-3xl bg-surface-card text-on-surface border border-border-hairline shadow-2xl backdrop:bg-black/50"
      >
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-border-hairline">
            <h2 id="banner-form-dialog-title" className="text-base font-extrabold text-on-surface">
              {editingBanner ? 'Sunting Banner Promosi CMS' : 'Tambah Banner Promosi Beranda'}
            </h2>
            <button
              type="button"
              onClick={() => !isSaving && setIsFormOpen(false)}
              aria-label="Tutup form banner"
              className="min-w-11 min-h-11 rounded-xl hover:bg-surface-container flex items-center justify-center text-charcoal-subtle"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>

          {formError && (
            <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label htmlFor={typeSelectId} className="block text-xs font-bold text-on-surface mb-1">
                Jenis Banner
              </label>
              <select
                id={typeSelectId}
                value={formState.isFallback ? 'FALLBACK' : 'PROMO'}
                onChange={(e) => {
                  const nextFallback = e.target.value === 'FALLBACK';
                  setFormState((p) => ({
                    ...p,
                    isFallback: nextFallback,
                  }));
                }}
                className="w-full min-h-11 px-3.5 py-2 rounded-xl bg-surface border border-border-hairline text-xs sm:text-sm font-semibold"
              >
                <option value="PROMO">Banner Promosi Tempat</option>
                <option value="FALLBACK">Banner Cadangan / Default Beranda</option>
              </select>
              {formState.isFallback && (
                <p className="text-[11px] text-charcoal-subtle mt-1">
                  Tampil otomatis di Beranda saat tidak ada banner promosi tempat yang sedang aktif.
                </p>
              )}
            </div>

            <div ref={placeDropdownRef} className="sm:col-span-2 relative">
              <label htmlFor={placeSelectId} className="block text-xs font-bold text-on-surface mb-1">
                Pilih Tempat Terkait (Opsional)
              </label>
              <button
                id={placeSelectId}
                type="button"
                aria-haspopup="listbox"
                aria-expanded={isPlaceDropdownOpen}
                onClick={() => setIsPlaceDropdownOpen((prev) => !prev)}
                className="w-full min-h-11 px-3.5 py-2 rounded-xl bg-surface border border-border-hairline text-xs sm:text-sm font-semibold text-on-surface flex items-center justify-between gap-2 text-left hover:bg-surface-container/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span className="truncate">
                  {selectedPlace
                    ? `${selectedPlace.name} (${selectedPlace.city || 'Bandung'})`
                    : 'Tanpa tempat (Banner Umum pNongki)'}
                </span>
                <span className="material-symbols-outlined text-[18px] text-charcoal-subtle shrink-0" aria-hidden="true">
                  {isPlaceDropdownOpen ? 'expand_less' : 'expand_more'}
                </span>
              </button>

              {isPlaceDropdownOpen && (
                <div
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      e.stopPropagation();
                      e.preventDefault();
                      setIsPlaceDropdownOpen(false);
                    }
                  }}
                  className="absolute left-0 right-0 top-full mt-1.5 z-30 rounded-2xl bg-surface-card border border-border-hairline shadow-lg overflow-hidden"
                >
                  <div className="p-2 border-b border-border-hairline relative">
                    <label htmlFor={placeSearchId} className="sr-only">
                      Cari nama tempat atau kota
                    </label>
                    <span
                      className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-[17px] text-charcoal-subtle pointer-events-none"
                      aria-hidden="true"
                    >
                      search
                    </span>
                    <input
                      ref={placeSearchInputRef}
                      id={placeSearchId}
                      type="search"
                      value={placeSearchQuery}
                      onChange={(e) => setPlaceSearchQuery(e.target.value)}
                      placeholder="Cari nama tempat atau kota..."
                      className="w-full min-h-11 pl-9 pr-3 py-1.5 rounded-xl bg-surface border border-border-hairline text-xs sm:text-sm text-on-surface placeholder:text-charcoal-subtle focus:outline-none focus:border-primary"
                    />
                  </div>
                  <div role="listbox" aria-label="Daftar tempat terkait" className="max-h-56 overflow-y-auto p-1.5 space-y-0.5">
                    <button
                      type="button"
                      role="option"
                      aria-selected={!formState.placeId}
                      onClick={() => {
                        setFormState((p) => ({ ...p, placeId: '' }));
                        setIsPlaceDropdownOpen(false);
                        setPlaceSearchQuery('');
                      }}
                      className={`w-full min-h-11 px-3 py-2 rounded-xl text-left text-xs sm:text-sm flex items-center justify-between gap-2 transition-colors ${
                        !formState.placeId
                          ? 'bg-primary-container text-on-primary-fixed font-bold'
                          : 'text-on-surface hover:bg-surface-container font-medium'
                      }`}
                    >
                      <span className="truncate">Tanpa tempat (Banner Umum pNongki)</span>
                    </button>

                    {filteredSelectablePlaces.length === 0 ? (
                      <p className="px-3 py-4 text-center text-xs text-charcoal-subtle">
                        Tidak ada tempat yang cocok dengan pencarian.
                      </p>
                    ) : (
                      filteredSelectablePlaces.map((pl) => {
                        const isSelected = String(formState.placeId) === String(pl.id);
                        return (
                          <button
                            key={pl.id}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            onClick={() => {
                              setFormState((p) => ({ ...p, placeId: String(pl.id) }));
                              setIsPlaceDropdownOpen(false);
                              setPlaceSearchQuery('');
                            }}
                            className={`w-full min-h-11 px-3 py-2 rounded-xl text-left text-xs sm:text-sm flex flex-col justify-center transition-colors ${
                              isSelected
                                ? 'bg-primary-container text-on-primary-fixed font-bold'
                                : 'text-on-surface hover:bg-surface-container'
                            }`}
                          >
                            <span className="truncate font-semibold">{pl.name}</span>
                            <span className="truncate text-[11px] opacity-80">{pl.city || 'Bandung'}</span>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor={titleId} className="block text-xs font-bold text-on-surface mb-1">
                Judul Banner Promosi
              </label>
              <input
                id={titleId}
                type="text"
                required
                minLength={3}
                maxLength={120}
                value={formState.title}
                onChange={(e) => setFormState((p) => ({ ...p, title: e.target.value }))}
                placeholder="Misal: Diskon 25% Spot Nugas Pilihan Pekan Ini"
                className="w-full min-h-11 px-3.5 py-2 rounded-xl bg-surface border border-border-hairline text-xs sm:text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor={subtitleId} className="block text-xs font-bold text-on-surface mb-1">
                Subjudul / Keterangan (Opsional)
              </label>
              <input
                id={subtitleId}
                type="text"
                maxLength={200}
                value={formState.subtitle}
                onChange={(e) => setFormState((p) => ({ ...p, subtitle: e.target.value }))}
                className="w-full min-h-11 px-3.5 py-2 rounded-xl bg-surface border border-border-hairline text-xs sm:text-sm"
              />
            </div>

            <div>
              <label htmlFor={startId} className="block text-xs font-bold text-on-surface mb-1">
                {formState.isFallback ? 'Tanggal Mulai (Opsional)' : 'Tanggal Mulai Tayang'}
              </label>
              <input
                id={startId}
                type="date"
                required={!formState.isFallback}
                value={formState.startDate}
                onChange={(e) => setFormState((p) => ({ ...p, startDate: e.target.value }))}
                className="w-full min-h-11 px-3.5 py-2 rounded-xl bg-surface border border-border-hairline text-xs sm:text-sm"
              />
            </div>

            <div>
              <label htmlFor={endId} className="block text-xs font-bold text-on-surface mb-1">
                {formState.isFallback ? 'Tanggal Berakhir (Opsional)' : 'Tanggal Berakhir'}
              </label>
              <input
                id={endId}
                type="date"
                required={!formState.isFallback}
                value={formState.endDate}
                onChange={(e) => setFormState((p) => ({ ...p, endDate: e.target.value }))}
                className="w-full min-h-11 px-3.5 py-2 rounded-xl bg-surface border border-border-hairline text-xs sm:text-sm"
              />
            </div>

            <div>
              <label htmlFor={statusSelectId} className="block text-xs font-bold text-on-surface mb-1">
                Status Penayangan
              </label>
              <select
                id={statusSelectId}
                value={formState.status}
                onChange={(e) => setFormState((p) => ({ ...p, status: e.target.value }))}
                className="w-full min-h-11 px-3.5 py-2 rounded-xl bg-surface border border-border-hairline text-xs sm:text-sm font-semibold"
              >
                <option value="APPROVED">Disetujui / Aktif di Beranda</option>
                <option value="PENDING">Pending Review</option>
                <option value="REJECTED">Ditolak</option>
                <option value="EXPIRED">Nonaktif</option>
              </select>
            </div>

            <div>
              <label htmlFor={targetUrlId} className="block text-xs font-bold text-on-surface mb-1">
                Tautan Tujuan (Opsional)
              </label>
              <input
                id={targetUrlId}
                type="url"
                value={formState.targetUrl}
                onChange={(e) => setFormState((p) => ({ ...p, targetUrl: e.target.value }))}
                placeholder="https://..."
                className="w-full min-h-11 px-3.5 py-2 rounded-xl bg-surface border border-border-hairline text-xs sm:text-sm"
              />
            </div>

            <div className="sm:col-span-2 space-y-2">
              <span className="block text-xs font-bold text-on-surface">
                Gambar Banner Hero (Cloudflare R2)
              </span>
              {formState.bannerUrl && (
                <img
                  src={formState.bannerUrl}
                  alt="Pratinjau gambar banner promosi"
                  loading="lazy"
                  decoding="async"
                  className="w-full h-36 rounded-2xl object-cover border border-border-hairline"
                />
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleUploadBannerImage}
                className="sr-only"
              />
              <button
                type="button"
                disabled={isUploading}
                onClick={() => fileInputRef.current?.click()}
                className="w-full min-h-11 px-4 py-2 rounded-xl border border-border-hairline bg-surface hover:bg-surface-container text-xs font-bold text-on-surface inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                  cloud_upload
                </span>
                <span>{isUploading ? 'Mengunggah ke R2...' : 'Unggah Banner ke Cloudflare R2'}</span>
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-border-hairline flex justify-end gap-2">
            <button
              type="button"
              disabled={isSaving}
              onClick={() => setIsFormOpen(false)}
              className="min-h-11 px-4 py-2 rounded-xl border border-border-hairline bg-surface hover:bg-surface-container text-xs font-bold text-on-surface"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSaving || isUploading}
              className="min-h-11 px-5 py-2 rounded-xl bg-inverse-surface hover:bg-black text-inverse-on-surface text-xs font-bold disabled:opacity-50"
            >
              {isSaving ? 'Menyimpan...' : editingBanner ? 'Simpan Banner' : 'Terbitkan Banner'}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
