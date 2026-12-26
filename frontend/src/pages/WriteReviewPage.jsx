import React, { useEffect, useId, useRef, useState } from 'react';
import { api, validateImageFile } from '../lib/api';
import { useAuth } from '../context/useAuth';
import AiWritingAssistantBox, { AiWriteTriggerButton } from '../components/ai/AiWritingAssistantBox';
import {
  DEFAULT_SLIDES,
  REVIEW_ASPECTS,
  REVIEW_VERDICT_LABELS,
  VISIT_WITH_OPTIONS,
} from '../components/detail/detailData';

const MAX_REVIEW_PHOTOS = 4;

function InteractiveRatingDots({
  value,
  onChange,
  labelId,
  size = 'lg',
  allowClear = false,
}) {
  const [hoverVal, setHoverVal] = useState(null);
  const displayVal = hoverVal ?? (value || 0);
  const dotSizeClass = size === 'lg' ? 'w-9 h-9 sm:w-10 sm:h-10' : 'w-6 h-6';
  const hitSizeClass = size === 'lg' ? 'p-1' : 'p-1.5';

  return (
    <div
      role="radiogroup"
      aria-labelledby={labelId}
      onMouseLeave={() => setHoverVal(null)}
      className="inline-flex items-center flex-wrap gap-0.5"
    >
      {[1, 2, 3, 4, 5].map((scoreOption) => {
        const isFilled = displayVal >= scoreOption;
        const isSelected = value === scoreOption;
        return (
          <button
            key={scoreOption}
            type="button"
            role="radio"
            aria-checked={isSelected}
            aria-label={`${scoreOption} dari 5 (${REVIEW_VERDICT_LABELS[scoreOption - 1]})`}
            onMouseEnter={() => setHoverVal(scoreOption)}
            onClick={() => {
              if (allowClear && isSelected) {
                onChange(null);
              } else {
                onChange(scoreOption);
              }
            }}
            className={`${hitSizeClass} rounded-full transition-transform active:scale-95 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary`}
          >
            <span
              className={`${dotSizeClass} rounded-full block transition-colors ${
                isFilled
                  ? 'bg-primary border-2 border-primary'
                  : 'bg-transparent border-2 border-primary/45 hover:border-primary'
              }`}
              aria-hidden="true"
            />
          </button>
        );
      })}
    </div>
  );
}

export default function WriteReviewPage({
  place = null,
  selectedPlaceId = null,
  existingReview = null,
  isPlacesLoading = false,
  onCancel,
  onSuccess,
  onNavigate,
}) {
  const auth = useAuth() || {};
  const currentUser = auth.user;

  const [resolvedPlace, setResolvedPlace] = useState(place);
  const [placeLoading, setPlaceLoading] = useState(
    () => Boolean(!place && selectedPlaceId),
  );
  const [resolvedExisting, setResolvedExisting] = useState(existingReview);

  const [score, setScore] = useState(() =>
    Number(existingReview?.score ?? existingReview?.rating ?? 5),
  );
  const [visitWith, setVisitWith] = useState(
    () => existingReview?.visitWith ?? null,
  );
  const [aspectScores, setAspectScores] = useState(() => ({
    facilityScore: existingReview?.facilityScore ?? null,
    atmosphereScore: existingReview?.atmosphereScore ?? null,
    valueScore: existingReview?.valueScore ?? null,
    serviceScore: existingReview?.serviceScore ?? null,
  }));
  const [reviewText, setReviewText] = useState(
    () => existingReview?.reviewText ?? existingReview?.text ?? '',
  );
  const [photoUrls, setPhotoUrls] = useState(() =>
    Array.isArray(existingReview?.photoUrls) ? existingReview.photoUrls : [],
  );
  const [isCertified, setIsCertified] = useState(() =>
    Boolean(existingReview),
  );

  const [isDragging, setIsDragging] = useState(false);
  const [uploadingCount, setUploadingCount] = useState(0);
  const [uploadError, setUploadError] = useState('');
  const [textTouched, setTextTouched] = useState(false);
  const [certTouched, setCertTouched] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAiReviewOpen, setIsAiReviewOpen] = useState(false);
  const [failedPreviewUrls, setFailedPreviewUrls] = useState(() => new Set());

  const userEditedRef = useRef(false);
  const overallLabelId = useId();
  const textareaId = useId();
  const textareaErrId = useId();
  const fileInputId = useId();
  const certId = useId();

  useEffect(() => {
    if (place) {
      setResolvedPlace(place);
      setPlaceLoading(false);
    }
  }, [place]);

  const targetPlaceId = resolvedPlace?.id || selectedPlaceId || null;

  useEffect(() => {
    if (resolvedPlace || !targetPlaceId) return;
    const controller = new AbortController();
    setPlaceLoading(true);
    api
      .getPlaceById(targetPlaceId, { signal: controller.signal })
      .then((fetched) => setResolvedPlace(fetched))
      .catch(() => {})
      .finally(() => setPlaceLoading(false));
    return () => controller.abort();
  }, [resolvedPlace, targetPlaceId]);

  useEffect(() => {
    if (!existingReview) return;
    setResolvedExisting(existingReview);
    if (!userEditedRef.current) {
      setScore(Number(existingReview.score ?? existingReview.rating ?? 5));
      setVisitWith(existingReview.visitWith ?? null);
      setAspectScores({
        facilityScore: existingReview.facilityScore ?? null,
        atmosphereScore: existingReview.atmosphereScore ?? null,
        valueScore: existingReview.valueScore ?? null,
        serviceScore: existingReview.serviceScore ?? null,
      });
      setReviewText(existingReview.reviewText ?? existingReview.text ?? '');
      setPhotoUrls(
        Array.isArray(existingReview.photoUrls) ? existingReview.photoUrls : [],
      );
      setIsCertified(true);
    }
  }, [existingReview]);

  useEffect(() => {
    if (existingReview || !targetPlaceId || !currentUser?.id) return;
    const controller = new AbortController();
    api
      .getPlaceReviews(targetPlaceId, { signal: controller.signal })
      .then((list) => {
        if (!Array.isArray(list)) return;
        const found = list.find((r) => r.userId === currentUser.id) || null;
        if (found) {
          setResolvedExisting(found);
          if (!userEditedRef.current) {
            setScore(Number(found.score ?? found.rating ?? 5));
            setVisitWith(found.visitWith ?? null);
            setAspectScores({
              facilityScore: found.facilityScore ?? null,
              atmosphereScore: found.atmosphereScore ?? null,
              valueScore: found.valueScore ?? null,
              serviceScore: found.serviceScore ?? null,
            });
            setReviewText(found.reviewText ?? found.text ?? '');
            setPhotoUrls(Array.isArray(found.photoUrls) ? found.photoUrls : []);
            setIsCertified(true);
          }
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, [existingReview, targetPlaceId, currentUser?.id]);

  const handleFilesSelected = async (rawFiles) => {
    const files = Array.from(rawFiles || []).filter(Boolean);
    if (files.length === 0) return;

    setUploadError('');
    const remainingSlots = MAX_REVIEW_PHOTOS - photoUrls.length;
    if (remainingSlots <= 0) {
      setUploadError('Maksimal 4 foto per ulasan sudah tercapai.');
      return;
    }

    const filesToProcess = files.slice(0, remainingSlots);
    if (files.length > remainingSlots) {
      setUploadError(
        `Hanya ${remainingSlots} foto tambahan yang diproses (maksimal 4 foto per ulasan).`,
      );
    }

    const validFiles = [];
    for (const file of filesToProcess) {
      try {
        validateImageFile(file);
        validFiles.push(file);
      } catch (err) {
        setUploadError(err?.message || 'Berkas foto tidak valid.');
      }
    }

    if (validFiles.length === 0) return;

    userEditedRef.current = true;
    setUploadingCount((c) => c + validFiles.length);

    try {
      const uploadedUrls = [];
      for (const file of validFiles) {
        try {
          const res = await api.uploadImage(file, { folder: 'reviews' });
          if (res?.url) {
            uploadedUrls.push(res.url);
          }
        } catch (err) {
          setUploadError(
            err?.message ||
              'Gagal mengunggah foto ke penyimpanan media. Periksa koneksi lalu coba lagi.',
          );
        }
      }
      if (uploadedUrls.length > 0) {
        setPhotoUrls((prev) =>
          [...prev, ...uploadedUrls].slice(0, MAX_REVIEW_PHOTOS),
        );
      }
    } finally {
      setUploadingCount((c) => Math.max(0, c - validFiles.length));
    }
  };

  const handleRemovePhoto = (indexToRemove) => {
    userEditedRef.current = true;
    setUploadError('');
    setPhotoUrls((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const trimmedText = reviewText.trim();
  const textError =
    textTouched && trimmedText.length < 3
      ? 'Tulis ulasan minimal 3 karakter.'
      : '';
  const certError =
    certTouched && !isCertified
      ? 'Centang pernyataan ulasan jujur terlebih dahulu.'
      : '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setTextTouched(true);
    setCertTouched(true);

    if (!currentUser?.id) {
      onNavigate?.('login', {
        notice: 'Silakan masuk terlebih dahulu untuk mengirim ulasan.',
      });
      return;
    }

    if (!resolvedPlace?.id) {
      setSubmitError('Data tempat tidak ditemukan.');
      return;
    }

    if (uploadingCount > 0) {
      setSubmitError('Tunggu hingga proses unggah foto selesai.');
      return;
    }

    if (trimmedText.length < 3 || !isCertified) {
      return;
    }

    setIsSubmitting(true);
    const isEdit = Boolean(resolvedExisting);
    try {
      const result = await api.upsertPlaceReview(resolvedPlace.id, {
        score,
        reviewText: trimmedText,
        photoUrls,
        visitWith: visitWith ?? null,
        facilityScore: aspectScores.facilityScore ?? null,
        atmosphereScore: aspectScores.atmosphereScore ?? null,
        valueScore: aspectScores.valueScore ?? null,
        serviceScore: aspectScores.serviceScore ?? null,
        method: isEdit ? 'PUT' : 'POST',
      });

      if (result?.gamification && auth.updateUserData) {
        auth.updateUserData({
          xpPoints: result.gamification.xpPoints,
          pointsBalance: result.gamification.pointsBalance,
          badgeId: result.gamification.badgeId,
          badge: result.gamification.badge,
        });
      }

      const toast =
        result?.gamification?.xpAwarded > 0
          ? `+${result.gamification.xpAwarded} XP & +${result.gamification.pointsAwarded} Poin Hadiah! Ulasan kamu tersimpan.`
          : 'Ulasan kamu berhasil diperbarui.';

      onSuccess?.({
        placeId: resolvedPlace.id,
        result,
        toast,
      });
    } catch (err) {
      setSubmitError(
        err?.message || 'Gagal menyimpan ulasan. Silakan coba lagi.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if ((isPlacesLoading || placeLoading) && !resolvedPlace) {
    return (
      <div className="max-w-[1120px] w-full mx-auto px-4 sm:px-6 lg:px-10 py-10">
        <div className="animate-pulse grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-4 space-y-4">
            <div className="h-16 bg-surface-container-high rounded-xl" />
            <div className="h-64 bg-surface-container rounded-2xl" />
          </div>
          <div className="lg:col-span-8 space-y-5">
            <div className="h-12 w-64 bg-surface-container-high rounded-xl" />
            <div className="h-36 bg-surface-container rounded-2xl" />
            <div className="h-32 bg-surface-container rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (!resolvedPlace) {
    return (
      <div className="max-w-[640px] w-full mx-auto px-4 py-20 text-center flex flex-col items-center gap-3">
        <span
          className="material-symbols-outlined text-[40px] text-charcoal-subtle"
          aria-hidden="true"
        >
          store_off
        </span>
        <h1 className="text-xl font-extrabold text-on-surface">
          Tempat Belum Dipilih
        </h1>
        <p className="text-sm text-charcoal-subtle">
          Pilih tempat nongkrong atau nugas terlebih dahulu sebelum menulis ulasan.
        </p>
        <button
          type="button"
          onClick={() => onNavigate?.('explore')}
          className="mt-2 min-h-11 px-6 rounded-full bg-inverse-surface hover:bg-black text-inverse-on-surface text-sm font-bold cursor-pointer"
        >
          Jelajahi Tempat
        </button>
      </div>
    );
  }

  const isEditing = Boolean(resolvedExisting);
  const coverImage =
    resolvedPlace.cover_image_url ||
    resolvedPlace.imageUrl ||
    resolvedPlace.image ||
    DEFAULT_SLIDES[0].image;

  return (
    <div className="w-full bg-surface min-h-screen text-on-surface antialiased">
      <div className="max-w-[1120px] w-full mx-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12 items-start">
          <aside className="md:col-span-4 md:sticky md:top-24 lg:top-28 flex flex-col gap-5">
            <h1 className="text-2xl sm:text-3xl lg:text-[34px] font-extrabold text-on-surface tracking-tight leading-[1.15]">
              {isEditing
                ? 'Perbarui ulasanmu'
                : 'Ceritakan, bagaimana pengalamanmu?'}
            </h1>

            <div className="bg-surface-card rounded-2xl border border-border-hairline p-3.5 sm:p-4 shadow-xs flex flex-row md:flex-col items-center md:items-stretch gap-3.5">
              <img
                src={coverImage}
                alt={resolvedPlace.name}
                width={320}
                height={200}
                loading="lazy"
                decoding="async"
                className="w-20 h-20 sm:w-24 sm:h-24 md:w-full md:h-44 lg:h-48 rounded-xl object-cover shrink-0 border border-border-hairline"
              />
              <div className="min-w-0 flex flex-col gap-1">
                <h2 className="text-sm sm:text-base font-extrabold text-on-surface line-clamp-2">
                  {resolvedPlace.name}
                </h2>
                <p className="text-xs text-charcoal-subtle line-clamp-2">
                  {resolvedPlace.address || resolvedPlace.city || 'Bandung'}
                </p>
                {!isEditing && (
                  <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-primary">
                    <span
                      className="material-symbols-outlined text-[14px]"
                      aria-hidden="true"
                    >
                      stars
                    </span>
                    <span>+20 XP & +20 Poin Hadiah</span>
                  </p>
                )}
              </div>
            </div>
          </aside>

          <form
            onSubmit={handleSubmit}
            noValidate
            className="md:col-span-8 md:border-l md:border-border-hairline md:pl-8 lg:pl-10 flex flex-col gap-7 min-w-0"
          >
            <div className="flex flex-col gap-2.5">
              <span
                id={overallLabelId}
                className="text-sm sm:text-base font-extrabold text-on-surface"
              >
                Bagaimana kamu menilai pengalamanmu?
              </span>
              <div className="flex flex-wrap items-center gap-3">
                <InteractiveRatingDots
                  labelId={overallLabelId}
                  value={score}
                  onChange={(val) => {
                    userEditedRef.current = true;
                    setScore(val);
                  }}
                  size="lg"
                />
                <span className="text-sm font-bold text-on-surface">
                  {REVIEW_VERDICT_LABELS[score - 1]}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <div className="flex items-baseline gap-2">
                <span className="text-sm sm:text-base font-extrabold text-on-surface">
                  Datang bersama siapa?
                </span>
                <span className="text-xs font-medium text-charcoal-subtle">
                  Opsional
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {VISIT_WITH_OPTIONS.map((option) => {
                  const active = visitWith === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        userEditedRef.current = true;
                        setVisitWith((prev) => (prev === option ? null : option));
                      }}
                      className={`min-h-11 px-4 rounded-full border text-xs sm:text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                        active
                          ? 'bg-inverse-surface text-inverse-on-surface border-inverse-surface'
                          : 'bg-surface-card hover:bg-surface-container border-outline-variant text-on-surface'
                      }`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <div className="flex items-baseline gap-2">
                <span className="text-sm sm:text-base font-extrabold text-on-surface">
                  Nilai aspek tempat ini
                </span>
                <span className="text-xs font-medium text-charcoal-subtle">
                  Opsional
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {REVIEW_ASPECTS.map((aspect) => {
                  const currentVal = aspectScores[aspect.key];
                  const aspectLabelId = `${textareaId}-${aspect.key}`;
                  return (
                    <div
                      key={aspect.key}
                      className="bg-surface-card rounded-xl border border-border-hairline p-3.5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <span
                          id={aspectLabelId}
                          className="text-xs sm:text-sm font-bold text-on-surface block truncate"
                        >
                          {aspect.label}
                        </span>
                        <span className="text-[11px] text-charcoal-subtle">
                          {currentVal
                            ? REVIEW_VERDICT_LABELS[currentVal - 1]
                            : 'Belum dinilai'}
                        </span>
                      </div>
                      <InteractiveRatingDots
                        labelId={aspectLabelId}
                        value={currentVal}
                        allowClear
                        size="sm"
                        onChange={(val) => {
                          userEditedRef.current = true;
                          setAspectScores((prev) => ({
                            ...prev,
                            [aspect.key]: val,
                          }));
                        }}
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <label
                  htmlFor={textareaId}
                  className="text-sm sm:text-base font-extrabold text-on-surface"
                >
                  Tulis ulasanmu
                </label>
                {!isAiReviewOpen && (
                  <AiWriteTriggerButton
                    label="Buat dengan AI"
                    onClick={() => setIsAiReviewOpen(true)}
                  />
                )}
              </div>

              {isAiReviewOpen ? (
                <AiWritingAssistantBox
                  mode="review"
                  title="Tulis Ulasan dengan AI"
                  currentText={reviewText}
                  maxLength={1000}
                  context={{
                    placeName: resolvedPlace?.name || undefined,
                    categories: Array.isArray(resolvedPlace?.categories)
                      ? resolvedPlace.categories
                      : resolvedPlace?.category
                        ? [resolvedPlace.category]
                        : undefined,
                    city: resolvedPlace?.city || undefined,
                    overallScore: Number.isFinite(score) ? score : undefined,
                    visitWith: visitWith || undefined,
                    aspectScores: {
                      ...(aspectScores.facilityScore ? { facilityScore: aspectScores.facilityScore } : {}),
                      ...(aspectScores.atmosphereScore ? { atmosphereScore: aspectScores.atmosphereScore } : {}),
                      ...(aspectScores.valueScore ? { valueScore: aspectScores.valueScore } : {}),
                      ...(aspectScores.serviceScore ? { serviceScore: aspectScores.serviceScore } : {}),
                    },
                  }}
                  onApplyDraft={(draft) => {
                    userEditedRef.current = true;
                    setTextTouched(true);
                    setReviewText(draft);
                    setIsAiReviewOpen(false);
                  }}
                  onClose={() => setIsAiReviewOpen(false)}
                />
              ) : (
                <>
                  <textarea
                    id={textareaId}
                    rows={5}
                    required
                    minLength={3}
                    maxLength={1000}
                    value={reviewText}
                    aria-invalid={textError ? 'true' : 'false'}
                    aria-describedby={textError ? textareaErrId : undefined}
                    onBlur={() => setTextTouched(true)}
                    onChange={(e) => {
                      userEditedRef.current = true;
                      setReviewText(e.target.value);
                    }}
                    placeholder="Ceritakan pengalaman nugas atau nongkrong kamu di sini, mulai dari kecepatan WiFi, colokan, suasana, hingga menu favorit..."
                    className="w-full min-h-[140px] p-4 rounded-xl bg-surface-card border border-outline-variant focus:outline-none focus:border-on-surface text-sm text-on-surface placeholder:text-charcoal-subtle transition-colors resize-y"
                  />
                  <div className="flex items-center justify-between gap-3">
                    <div
                      id={textareaErrId}
                      role={textError ? 'alert' : undefined}
                      className={`text-xs font-medium text-error flex items-center gap-1 ${
                        textError ? 'visible' : 'invisible'
                      }`}
                    >
                      <span
                        className="material-symbols-outlined text-[15px]"
                        aria-hidden="true"
                      >
                        error
                      </span>
                      <span>{textError || 'Tulis ulasan minimal 3 karakter.'}</span>
                    </div>
                    <span className="text-xs font-medium text-charcoal-subtle tabular-nums shrink-0">
                      {trimmedText.length}/1000 karakter
                    </span>
                  </div>
                </>
              )}
            </div>

            <div className="flex flex-col gap-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <span className="text-sm sm:text-base font-extrabold text-on-surface block">
                    Tambahkan foto
                  </span>
                  <span className="text-xs text-charcoal-subtle">
                    Opsional (maks. 4 foto JPG/PNG/WEBP, masing-masing maks. 2 MB)
                  </span>
                </div>
                <span className="text-xs font-bold text-charcoal-subtle tabular-nums">
                  {photoUrls.length}/{MAX_REVIEW_PHOTOS}
                </span>
              </div>

              <label
                htmlFor={fileInputId}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  if (photoUrls.length < MAX_REVIEW_PHOTOS) {
                    handleFilesSelected(e.dataTransfer?.files);
                  }
                }}
                className={`rounded-2xl border-2 border-dashed p-6 sm:p-8 flex flex-col items-center justify-center text-center gap-1.5 transition-colors cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary ${
                  isDragging
                    ? 'border-primary bg-primary-container/25'
                    : photoUrls.length >= MAX_REVIEW_PHOTOS
                    ? 'border-border-hairline bg-surface-container-low opacity-60 cursor-not-allowed'
                    : 'border-border-hairline bg-surface-container-low hover:bg-surface-container'
                }`}
              >
                <input
                  id={fileInputId}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  disabled={photoUrls.length >= MAX_REVIEW_PHOTOS || uploadingCount > 0}
                  onChange={(e) => {
                    handleFilesSelected(e.target.files);
                    e.target.value = '';
                  }}
                  className="sr-only"
                />
                <span
                  className="material-symbols-outlined text-[26px] text-on-surface"
                  aria-hidden="true"
                >
                  {uploadingCount > 0 ? 'hourglass_top' : 'add_photo_alternate'}
                </span>
                <span className="text-xs sm:text-sm font-bold text-on-surface">
                  {uploadingCount > 0
                    ? `Mengunggah ${uploadingCount} foto...`
                    : photoUrls.length >= MAX_REVIEW_PHOTOS
                    ? 'Maksimal 4 foto sudah diunggah'
                    : 'Klik untuk tambah foto'}
                </span>
                {uploadingCount === 0 && photoUrls.length < MAX_REVIEW_PHOTOS && (
                  <span className="text-xs text-charcoal-subtle">
                    atau seret dan lepas berkas gambar ke area ini
                  </span>
                )}
              </label>

              {uploadError && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-error flex items-center gap-2"
                >
                  <span
                    className="material-symbols-outlined text-[16px] shrink-0"
                    aria-hidden="true"
                  >
                    error
                  </span>
                  <span>{uploadError}</span>
                </div>
              )}

              {photoUrls.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                  {photoUrls.map((url, idx) => {
                    const hasFailed = failedPreviewUrls.has(url);
                    return (
                      <div
                        key={`${url}-${idx}`}
                        className="relative aspect-square rounded-xl overflow-hidden border border-border-hairline bg-surface-container flex items-center justify-center group"
                      >
                        {hasFailed ? (
                          <div className="flex flex-col items-center justify-center gap-1 text-charcoal-subtle px-2 text-center">
                            <span
                              className="material-symbols-outlined text-[24px] text-primary"
                              aria-hidden="true"
                            >
                              check_circle
                            </span>
                            <span className="text-[11px] font-bold text-on-surface leading-tight">
                              Foto #{idx + 1} terunggah
                            </span>
                          </div>
                        ) : (
                          <img
                            src={url}
                            alt={`Foto ulasan ${idx + 1}`}
                            width={160}
                            height={160}
                            loading="lazy"
                            decoding="async"
                            onError={() =>
                              setFailedPreviewUrls((prev) => {
                                const next = new Set(prev);
                                next.add(url);
                                return next;
                              })
                            }
                            className="w-full h-full object-cover"
                          />
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemovePhoto(idx)}
                          aria-label={`Hapus foto ${idx + 1}`}
                          className="absolute top-1.5 right-1.5 w-8 h-8 rounded-full bg-inverse-surface/90 hover:bg-black text-inverse-on-surface flex items-center justify-center shadow-sm cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-container"
                        >
                          <span
                            className="material-symbols-outlined text-[16px]"
                            aria-hidden="true"
                          >
                            close
                          </span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor={certId}
                className="flex items-start gap-3 text-xs text-charcoal-subtle leading-relaxed cursor-pointer select-none"
              >
                <input
                  id={certId}
                  type="checkbox"
                  checked={isCertified}
                  onChange={(e) => {
                    setCertTouched(true);
                    setIsCertified(e.target.checked);
                  }}
                  aria-invalid={certError ? 'true' : 'false'}
                  className="mt-0.5 w-4 h-4 rounded border-outline-variant text-primary focus:ring-primary shrink-0 cursor-pointer"
                />
                <span>
                  Saya menyatakan ulasan ini berdasarkan pengalaman pribadi saya yang jujur di tempat ini, tidak dibuat sebagai promosi berbayar, serta mematuhi pedoman komunitas pNongki.
                </span>
              </label>
              {certError && (
                <p role="alert" className="text-xs font-medium text-error pl-7">
                  {certError}
                </p>
              )}
            </div>

            {submitError && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-error flex items-center gap-2"
              >
                <span
                  className="material-symbols-outlined text-[17px] shrink-0"
                  aria-hidden="true"
                >
                  error
                </span>
                <span>{submitError}</span>
              </div>
            )}

            <div className="flex flex-col gap-2.5 pt-1">
              <button
                type="submit"
                disabled={isSubmitting || uploadingCount > 0}
                className="w-full min-h-12 px-6 rounded-full bg-inverse-surface hover:bg-black text-inverse-on-surface text-sm font-bold transition-colors shadow-xs cursor-pointer active:scale-[0.99] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                {isSubmitting
                  ? 'Menyimpan ulasan...'
                  : uploadingCount > 0
                  ? 'Menunggu unggah foto...'
                  : isEditing
                  ? 'Simpan Perubahan'
                  : 'Kirim Ulasan'}
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={onCancel}
                className="w-full min-h-11 px-6 rounded-full border border-border-hairline hover:bg-surface-container text-sm font-bold text-on-surface transition-colors cursor-pointer"
              >
                Batal
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
