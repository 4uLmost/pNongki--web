import React, { useId, useRef, useState } from 'react';
import { api, validateImageFile } from '../../lib/api';

const PROMOTION_STATUS_BADGES = {
  PENDING: {
    label: 'Menunggu Review Admin',
    icon: 'schedule',
    className: 'bg-amber-50 text-amber-900 border-amber-300',
  },
  APPROVED: {
    label: 'Disetujui / Aktif',
    icon: 'verified',
    className: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  REJECTED: {
    label: 'Ditolak',
    icon: 'cancel',
    className: 'bg-red-50 text-red-800 border-red-200',
  },
  EXPIRED: {
    label: 'Kedaluwarsa',
    icon: 'event_busy',
    className: 'bg-surface-container text-charcoal-subtle border-border-hairline',
  },
};

function formatDateId(isoString) {
  if (!isoString) return '-';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(isoString));
  } catch {
    return '-';
  }
}

function isSafeHttpUrl(url) {
  if (!url) return true;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

const INITIAL_FORM = {
  title: '',
  subtitle: '',
  bannerUrl: '',
  targetUrl: '',
  startDate: '',
  endDate: '',
};

export default function OwnerPromotionsTab({
  currentPlace,
  promotions = [],
  isLoadingPromotions = false,
  promotionsError = null,
  onReloadPromotions,
  onPromotionCreated,
  showToast,
}) {
  const [formState, setFormState] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [failedBannerIds, setFailedBannerIds] = useState(() => new Set());

  const formHeadingId = useId();
  const historyHeadingId = useId();
  const fileInputId = useId();
  const titleId = useId();
  const subtitleId = useId();
  const targetUrlId = useId();
  const startDateId = useId();
  const endDateId = useId();

  const fileButtonRef = useRef(null);
  const fileInputRef = useRef(null);
  const titleRef = useRef(null);
  const targetUrlRef = useRef(null);
  const startDateRef = useRef(null);
  const endDateRef = useRef(null);

  const validateFields = (state) => {
    const nextErrors = {};
    const cleanTitle = String(state.title || '').trim();
    if (!cleanTitle) {
      nextErrors.title = 'Judul promosi wajib diisi.';
    } else if (cleanTitle.length < 3) {
      nextErrors.title = 'Judul promosi minimal 3 karakter.';
    }

    if (!String(state.bannerUrl || '').trim()) {
      nextErrors.bannerUrl = 'Unggah gambar banner promosi ke Cloudflare R2 terlebih dahulu.';
    }

    const cleanTargetUrl = String(state.targetUrl || '').trim();
    if (cleanTargetUrl && !isSafeHttpUrl(cleanTargetUrl)) {
      nextErrors.targetUrl = 'Tautan tujuan harus diawali http:// atau https://.';
    }

    if (!state.startDate) {
      nextErrors.startDate = 'Tanggal mulai promosi wajib dipilih.';
    }
    if (!state.endDate) {
      nextErrors.endDate = 'Tanggal berakhir promosi wajib dipilih.';
    }
    if (state.startDate && state.endDate && state.endDate < state.startDate) {
      nextErrors.endDate = 'Tanggal berakhir tidak boleh lebih awal dari tanggal mulai.';
    }

    return nextErrors;
  };

  const handleFieldChange = (field, value) => {
    const nextState = { ...formState, [field]: value };
    setFormState(nextState);
    if (errors[field] || (field === 'startDate' && errors.endDate)) {
      const checked = validateFields(nextState);
      setErrors((prev) => ({
        ...prev,
        [field]: checked[field],
        ...(field === 'startDate' ? { endDate: checked.endDate } : {}),
      }));
    }
  };

  const handleFieldBlur = (field) => {
    const checked = validateFields(formState);
    if (checked[field]) {
      setErrors((prev) => ({ ...prev, [field]: checked[field] }));
    }
  };

  const handleBannerFileChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      validateImageFile(file);
    } catch (err) {
      const msg = err?.message || 'Berkas gambar tidak valid.';
      setErrors((prev) => ({ ...prev, bannerUrl: msg }));
      showToast(msg);
      return;
    }

    setIsUploadingBanner(true);
    try {
      const uploaded = await api.uploadImage(file, { folder: 'promotions' });
      const cleanUrl = String(uploaded?.url || '').trim();
      if (!cleanUrl) {
        throw new Error('Server tidak mengembalikan URL banner.');
      }
      setFormState((prev) => ({ ...prev, bannerUrl: cleanUrl }));
      setErrors((prev) => ({ ...prev, bannerUrl: undefined }));
      showToast('Gambar banner berhasil diunggah ke Cloudflare R2.');
    } catch (err) {
      const msg = err?.message || 'Gagal mengunggah gambar banner.';
      setErrors((prev) => ({ ...prev, bannerUrl: msg }));
      showToast(msg);
    } finally {
      setIsUploadingBanner(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validateFields(formState);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      if (validationErrors.bannerUrl) fileButtonRef.current?.focus();
      else if (validationErrors.title) titleRef.current?.focus();
      else if (validationErrors.targetUrl) targetUrlRef.current?.focus();
      else if (validationErrors.startDate) startDateRef.current?.focus();
      else if (validationErrors.endDate) endDateRef.current?.focus();
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await api.createPlacePromotion(currentPlace.id, {
        title: formState.title.trim(),
        subtitle: formState.subtitle.trim() || null,
        bannerUrl: formState.bannerUrl.trim(),
        targetUrl: formState.targetUrl.trim() || null,
        startDate: formState.startDate,
        endDate: formState.endDate,
      });
      onPromotionCreated?.(created);
      setFormState(INITIAL_FORM);
      setErrors({});
      showToast('Pengajuan promosi banner dikirim dan menunggu persetujuan Admin.');
    } catch (err) {
      const msg = err?.message || 'Gagal mengirim pengajuan promosi banner.';
      showToast(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <section
        aria-labelledby={formHeadingId}
        className="bg-surface-card rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-border-hairline flex flex-col gap-5"
      >
        <div>
          <h2 id={formHeadingId} className="font-bold text-base sm:text-lg text-on-surface">
            Ajukan Promosi Hero Banner
          </h2>
          <p className="text-xs text-charcoal-subtle mt-0.5">
            Promosikan acara atau promo khusus {currentPlace?.name || 'tempat Anda'} di Hero Banner Beranda. Pengajuan baru berstatus awal Menunggu Review Admin.
          </p>
        </div>

        <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <span className="text-xs font-bold text-on-surface">
              Gambar Banner Lanskap (R2 CDN) <span aria-hidden="true">*</span>
            </span>

            {formState.bannerUrl ? (
              <div className="relative rounded-2xl overflow-hidden border border-border-hairline bg-surface-container-low">
                <img
                  src={formState.bannerUrl}
                  alt="Preview banner promosi"
                  loading="lazy"
                  decoding="async"
                  className="w-full aspect-[21/9] max-h-56 object-cover block"
                />
                <div className="p-3 bg-surface-card border-t border-border-hairline flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-charcoal-subtle truncate max-w-full sm:max-w-md">
                    Tersimpan di R2 CDN
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      ref={fileButtonRef}
                      type="button"
                      disabled={isUploadingBanner || isSubmitting}
                      onClick={() => fileInputRef.current?.click()}
                      className="min-h-[44px] px-3.5 py-2 rounded-xl border border-border-hairline bg-surface-card hover:border-on-surface text-xs font-bold text-on-surface"
                    >
                      Ganti Gambar
                    </button>
                    <button
                      type="button"
                      disabled={isUploadingBanner || isSubmitting}
                      onClick={() => handleFieldChange('bannerUrl', '')}
                      className="min-h-[44px] px-3.5 py-2 rounded-xl border border-red-200 bg-red-50 text-xs font-bold text-error"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <button
                ref={fileButtonRef}
                type="button"
                disabled={isUploadingBanner || isSubmitting}
                aria-invalid={errors.bannerUrl ? 'true' : 'false'}
                aria-describedby={errors.bannerUrl ? `${fileInputId}-err` : undefined}
                onClick={() => fileInputRef.current?.click()}
                className={`min-h-[128px] w-full p-5 rounded-2xl border border-dashed flex flex-col items-center justify-center gap-2 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                  errors.bannerUrl
                    ? 'border-error bg-red-50/40'
                    : 'border-border-hairline bg-surface-container-low hover:border-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-[28px] text-primary" aria-hidden="true">
                  {isUploadingBanner ? 'progress_activity' : 'add_photo_alternate'}
                </span>
                <span className="text-xs font-bold text-on-surface">
                  {isUploadingBanner ? 'Mengunggah ke Cloudflare R2...' : 'Pilih & Unggah Gambar Banner'}
                </span>
                <span className="text-[11px] text-charcoal-subtle">
                  Format JPG, PNG, atau WEBP maksimal 2 MB (disarankan rasio lanskap 16:6).
                </span>
              </button>
            )}

            <input
              ref={fileInputRef}
              id={fileInputId}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleBannerFileChange}
              hidden
              aria-hidden="true"
            />

            {errors.bannerUrl && (
              <p id={`${fileInputId}-err`} className="text-xs font-semibold text-error">
                {errors.bannerUrl}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor={titleId} className="text-xs font-bold text-on-surface">
                Judul Promosi <span aria-hidden="true">*</span>
              </label>
              <input
                ref={titleRef}
                id={titleId}
                name="title"
                type="text"
                required
                minLength={3}
                maxLength={120}
                value={formState.title}
                aria-invalid={errors.title ? 'true' : 'false'}
                aria-describedby={errors.title ? `${titleId}-err` : undefined}
                onChange={(e) => handleFieldChange('title', e.target.value)}
                onBlur={() => handleFieldBlur('title')}
                placeholder="Contoh: Diskon 20% Nugas Pagi Mahasiswa"
                className={`min-h-[44px] w-full px-3.5 py-2.5 rounded-xl border text-base sm:text-xs text-on-surface bg-surface focus:outline-none focus:border-on-surface ${
                  errors.title ? 'border-error bg-red-50/40' : 'border-border-hairline'
                }`}
              />
              {errors.title && (
                <p id={`${titleId}-err`} className="text-xs font-semibold text-error">
                  {errors.title}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor={subtitleId} className="text-xs font-bold text-on-surface">
                Subjudul Singkat (Opsional)
              </label>
              <input
                id={subtitleId}
                name="subtitle"
                type="text"
                maxLength={200}
                value={formState.subtitle}
                onChange={(e) => handleFieldChange('subtitle', e.target.value)}
                placeholder="Contoh: Tunjukkan KTM aktif sebelum pukul 11.00 WIB"
                className="min-h-[44px] w-full px-3.5 py-2.5 rounded-xl border border-border-hairline text-base sm:text-xs text-on-surface bg-surface focus:outline-none focus:border-on-surface"
              />
            </div>

            <div className="flex flex-col gap-1.5 md:col-span-2">
              <label htmlFor={targetUrlId} className="text-xs font-bold text-on-surface">
                Tautan Tujuan (Opsional)
              </label>
              <input
                ref={targetUrlRef}
                id={targetUrlId}
                name="targetUrl"
                type="url"
                maxLength={500}
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                value={formState.targetUrl}
                aria-invalid={errors.targetUrl ? 'true' : 'false'}
                aria-describedby={
                  errors.targetUrl ? `${targetUrlId}-hint ${targetUrlId}-err` : `${targetUrlId}-hint`
                }
                onChange={(e) => handleFieldChange('targetUrl', e.target.value)}
                onBlur={() => handleFieldBlur('targetUrl')}
                placeholder="https://instagram.com/kafeanda"
                className={`min-h-[44px] w-full px-3.5 py-2.5 rounded-xl border text-base sm:text-xs text-on-surface bg-surface focus:outline-none focus:border-on-surface ${
                  errors.targetUrl ? 'border-error bg-red-50/40' : 'border-border-hairline'
                }`}
              />
              <span id={`${targetUrlId}-hint`} className="text-[11px] text-charcoal-subtle">
                Kosongkan jika banner ingin diarahkan ke halaman detail tempat Anda di pNongki!.
              </span>
              {errors.targetUrl && (
                <p id={`${targetUrlId}-err`} className="text-xs font-semibold text-error">
                  {errors.targetUrl}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor={startDateId} className="text-xs font-bold text-on-surface">
                Tanggal Mulai <span aria-hidden="true">*</span>
              </label>
              <input
                ref={startDateRef}
                id={startDateId}
                name="startDate"
                type="date"
                required
                value={formState.startDate}
                aria-invalid={errors.startDate ? 'true' : 'false'}
                aria-describedby={errors.startDate ? `${startDateId}-err` : undefined}
                onChange={(e) => handleFieldChange('startDate', e.target.value)}
                onBlur={() => handleFieldBlur('startDate')}
                className={`min-h-[44px] w-full px-3.5 py-2.5 rounded-xl border text-base sm:text-xs text-on-surface bg-surface focus:outline-none focus:border-on-surface ${
                  errors.startDate ? 'border-error bg-red-50/40' : 'border-border-hairline'
                }`}
              />
              {errors.startDate && (
                <p id={`${startDateId}-err`} className="text-xs font-semibold text-error">
                  {errors.startDate}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor={endDateId} className="text-xs font-bold text-on-surface">
                Tanggal Berakhir <span aria-hidden="true">*</span>
              </label>
              <input
                ref={endDateRef}
                id={endDateId}
                name="endDate"
                type="date"
                required
                min={formState.startDate || undefined}
                value={formState.endDate}
                aria-invalid={errors.endDate ? 'true' : 'false'}
                aria-describedby={errors.endDate ? `${endDateId}-err` : undefined}
                onChange={(e) => handleFieldChange('endDate', e.target.value)}
                onBlur={() => handleFieldBlur('endDate')}
                className={`min-h-[44px] w-full px-3.5 py-2.5 rounded-xl border text-base sm:text-xs text-on-surface bg-surface focus:outline-none focus:border-on-surface ${
                  errors.endDate ? 'border-error bg-red-50/40' : 'border-border-hairline'
                }`}
              />
              {errors.endDate && (
                <p id={`${endDateId}-err`} className="text-xs font-semibold text-error">
                  {errors.endDate}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end pt-2">
            <button
              type="submit"
              disabled={isSubmitting || isUploadingBanner}
              className="min-h-[44px] w-full sm:w-auto px-5 py-2.5 rounded-xl bg-primary-container text-on-primary-fixed hover:bg-accent-hover text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                campaign
              </span>
              <span>{isSubmitting ? 'Mengirim Pengajuan...' : 'Ajukan Promosi Banner'}</span>
            </button>
          </div>
        </form>
      </section>

      <section
        aria-labelledby={historyHeadingId}
        className="bg-surface-card rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-border-hairline flex flex-col gap-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 id={historyHeadingId} className="font-bold text-base sm:text-lg text-on-surface">
              Riwayat Pengajuan Promosi
            </h2>
            <p className="text-xs text-charcoal-subtle mt-0.5">
              Pantau status persetujuan pengajuan banner Hero untuk {currentPlace?.name || 'tempat Anda'}.
            </p>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span className="px-3 py-1.5 rounded-xl bg-surface-container-low text-on-surface border border-border-hairline text-xs font-bold tabular-nums">
              {promotions.length} Pengajuan
            </span>
            <button
              type="button"
              disabled={isLoadingPromotions}
              onClick={onReloadPromotions}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-border-hairline bg-surface-card hover:border-on-surface text-xs font-bold text-on-surface inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">refresh</span>
              <span>Muat Ulang</span>
            </button>
          </div>
        </div>

        {isLoadingPromotions ? (
          <div className="py-12 text-center" role="status" aria-live="polite">
            <span className="material-symbols-outlined text-[28px] text-primary animate-spin" aria-hidden="true">
              progress_activity
            </span>
            <p className="text-xs font-semibold text-charcoal-subtle mt-2">
              Memuat riwayat pengajuan promosi...
            </p>
          </div>
        ) : promotionsError ? (
          <div
            role="alert"
            className="py-10 px-6 text-center bg-surface-container-low border border-dashed border-error/40 rounded-2xl flex flex-col items-center gap-3"
          >
            <p className="text-xs font-bold text-error">{promotionsError}</p>
            <button
              type="button"
              onClick={onReloadPromotions}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-primary-container text-on-primary-fixed text-xs font-bold"
            >
              Coba Lagi
            </button>
          </div>
        ) : promotions.length === 0 ? (
          <div className="py-12 px-6 text-center border border-dashed border-border-hairline rounded-2xl bg-surface-container-low flex flex-col items-center gap-2">
            <span className="material-symbols-outlined text-[30px] text-charcoal-subtle" aria-hidden="true">
              campaign
            </span>
            <p className="text-xs font-bold text-on-surface">
              Belum ada pengajuan promosi banner
            </p>
            <p className="text-[11px] text-charcoal-subtle max-w-sm">
              Gunakan formulir di atas untuk mengajukan banner promosi acara atau promo spesial mahasiswa.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {promotions.map((promo) => {
              const badge =
                PROMOTION_STATUS_BADGES[String(promo.status || 'PENDING').toUpperCase()] ||
                PROMOTION_STATUS_BADGES.PENDING;
              const imgFailed = failedBannerIds.has(promo.id);

              return (
                <article
                  key={promo.id}
                  className="rounded-2xl bg-surface-container-low border border-border-hairline overflow-hidden flex flex-col"
                >
                  <div className="aspect-[16/7] bg-surface-container border-b border-border-hairline flex items-center justify-center overflow-hidden">
                    {imgFailed || !promo.bannerUrl ? (
                      <span className="text-xs font-semibold text-charcoal-subtle flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          image
                        </span>
                        <span>Pratinjau tidak tersedia</span>
                      </span>
                    ) : (
                      <img
                        src={promo.bannerUrl}
                        alt={`Banner ${promo.title}`}
                        loading="lazy"
                        decoding="async"
                        onError={() =>
                          setFailedBannerIds((prev) => {
                            const next = new Set(prev);
                            next.add(promo.id);
                            return next;
                          })
                        }
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>

                  <div className="p-4 flex flex-col gap-2.5 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-bold text-sm text-on-surface leading-snug">
                        {promo.title}
                      </h3>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold border inline-flex items-center gap-1 shrink-0 ${badge.className}`}
                      >
                        <span className="material-symbols-outlined text-[12px]" aria-hidden="true">
                          {badge.icon}
                        </span>
                        <span>{badge.label}</span>
                      </span>
                    </div>

                    {promo.subtitle && (
                      <p className="text-xs text-charcoal-subtle leading-relaxed">
                        {promo.subtitle}
                      </p>
                    )}

                    <div className="text-[11px] text-charcoal-subtle flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums pt-1">
                      <span className="inline-flex items-center gap-1">
                        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                          date_range
                        </span>
                        <span>
                          {formatDateId(promo.startDate)} s/d {formatDateId(promo.endDate)}
                        </span>
                      </span>
                    </div>

                    {promo.targetUrl && (
                      <a
                        href={promo.targetUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] font-bold text-primary hover:underline truncate inline-flex items-center gap-1 self-start"
                      >
                        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                          open_in_new
                        </span>
                        <span className="truncate">{promo.targetUrl}</span>
                      </a>
                    )}

                    {promo.adminNotes && (
                      <div className="p-2.5 rounded-xl bg-surface-card border border-border-hairline text-[11px] text-on-surface">
                        <strong className="font-bold block text-charcoal-subtle mb-0.5">
                          Catatan Kurator:
                        </strong>
                        <span>{promo.adminNotes}</span>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
