import React, { useEffect, useId, useRef, useState } from 'react';
import InteractiveMapPicker from '../map/InteractiveMapPicker';
import { parsePickerCoordinates } from '../map/mapPins';
import {
  DAYS_OF_WEEK,
  FACILITY_OPTIONS,
  OPERATING_HOUR_PRESETS,
  hydrateCategoriesForForm,
} from '../tambah-tempat/tambahTempatData';
import { api, validateImageFile } from '../../lib/api';

const CATEGORY_RADIOS = [
  { val: 'nongkrong', label: 'Nongkrong & Santai' },
  { val: 'nugas', label: 'Nugas & Co-working' },
  { val: 'olahraga', label: 'Olahraga & Aktivitas' },
  { val: 'fasilitas_publik', label: 'Fasilitas Publik / Taman' },
];

const PRICE_SUGGESTIONS = [
  'Gratis Akses',
  '< Rp 20.000',
  'Rp 20.000 - Rp 45.000',
  'Rp 45.000 - Rp 75.000',
  '> Rp 75.000',
];

function parseTimeRangeText(text) {
  if (!text || typeof text !== 'string') return null;
  const rangeMatch = text.match(/(\d{1,2})[:.](\d{2})\s*(?:-|–|s\/d)\s*(\d{1,2})[:.](\d{2})/i);
  if (rangeMatch) {
    const pad = (v) => String(v).padStart(2, '0');
    return {
      open: `${pad(rangeMatch[1])}:${pad(rangeMatch[2])}`,
      close: `${pad(rangeMatch[3])}:${pad(rangeMatch[4])}`,
    };
  }
  const untilMatch = text.match(/s\/d\s*(\d{1,2})[:.](\d{2})/i);
  if (untilMatch) {
    const pad = (v) => String(v).padStart(2, '0');
    return {
      open: '08:00',
      close: `${pad(untilMatch[1])}:${pad(untilMatch[2])}`,
    };
  }
  return null;
}

function createDefaultDailyHours(open = '08:00', close = '22:00') {
  return DAYS_OF_WEEK.reduce((acc, day) => {
    acc[day.id] = { isOpen: true, open, close };
    return acc;
  }, {});
}

function hydrateOpeningHoursState(place) {
  const oh =
    place?.opening_hours && typeof place.opening_hours === 'object'
      ? place.opening_hours
      : {};
  const openStatus = String(place?.openStatus || place?.open_status || '').toLowerCase();
  const is24 = Boolean(oh.is24Hours) || openStatus.includes('24 jam');

  const fallbackRange = parseTimeRangeText(place?.openStatus) || {
    open: '08:00',
    close: '22:00',
  };
  const weekdayRange =
    parseTimeRangeText(oh.weekday || oh.senin_jumat) || fallbackRange;
  const weekendRange =
    parseTimeRangeText(oh.weekend || oh.sabtu_minggu) || weekdayRange;

  const dailyHours = createDefaultDailyHours(weekdayRange.open, weekdayRange.close);
  if (oh.days && typeof oh.days === 'object') {
    for (const day of DAYS_OF_WEEK) {
      const rawDay = oh.days[day.id];
      if (!rawDay) continue;
      if (String(rawDay).toLowerCase() === 'tutup') {
        dailyHours[day.id] = { isOpen: false, open: '08:00', close: '22:00' };
      } else {
        const parsedDay = parseTimeRangeText(String(rawDay));
        if (parsedDay) {
          dailyHours[day.id] = {
            isOpen: true,
            open: parsedDay.open,
            close: parsedDay.close,
          };
        }
      }
    }
  }

  let mode = 'everyday';
  if (is24) {
    mode = '24-hours';
  } else if (oh.mode === 'custom-days' || (oh.days && Object.keys(oh.days).length > 0)) {
    mode = 'custom-days';
  } else if (
    oh.mode === 'weekday-weekend' ||
    weekdayRange.open !== weekendRange.open ||
    weekdayRange.close !== weekendRange.close
  ) {
    mode = 'weekday-weekend';
  }

  return {
    is24Hours: is24,
    hoursMode: mode,
    weekdayOpen: weekdayRange.open,
    weekdayClose: weekdayRange.close,
    weekendOpen: weekendRange.open,
    weekendClose: weekendRange.close,
    dailyHours,
  };
}

function hydrateFacilitiesState(place) {
  const existing = Array.isArray(place?.facilities)
    ? place.facilities.map((f) => String(f || '').trim()).filter(Boolean)
    : [];
  const labelMap = new Map(
    FACILITY_OPTIONS.map((opt) => [opt.label.toLowerCase(), opt.id]),
  );
  const selectedIds = [];
  const custom = [];

  for (const label of existing) {
    const matchedId = labelMap.get(label.toLowerCase());
    if (matchedId) {
      if (!selectedIds.includes(matchedId)) selectedIds.push(matchedId);
    } else if (!custom.includes(label)) {
      custom.push(label);
    }
  }

  return { selectedIds, custom };
}

function hydrateGalleryState(place) {
  const coverUrl = String(place?.cover_image_url || place?.imageUrl || '').trim();
  const rawVenue = Array.isArray(place?.venue_photos) ? place.venue_photos : [];
  const urls = [];

  if (coverUrl) urls.push(coverUrl);
  for (const item of rawVenue) {
    const candidate = typeof item === 'object' ? item?.url || item?.image : item;
    const clean = String(candidate || '').trim();
    if (clean && !urls.includes(clean)) {
      urls.push(clean);
    }
  }

  return urls.map((url, idx) => ({
    id: `existing-${idx}-${url.slice(-10)}`,
    url,
    previewUrl: '',
    name: idx === 0 ? 'Foto Sampul Utama' : `Foto Area #${idx + 1}`,
    isCover: coverUrl ? url === coverUrl : idx === 0,
  }));
}

function isValidHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export default function OwnerEditProfileTab({
  currentPlace,
  onPlaceSaved,
  showToast,
}) {
  const initialHours = hydrateOpeningHoursState(currentPlace);
  const initialFacilities = hydrateFacilitiesState(currentPlace);

  const [name, setName] = useState(() => currentPlace?.name || '');
  const [categories, setCategories] = useState(() =>
    hydrateCategoriesForForm(currentPlace),
  );
  const [priceRange, setPriceRange] = useState(
    () => currentPlace?.priceRange || '',
  );
  const [description, setDescription] = useState(
    () => currentPlace?.description || '',
  );
  const [address, setAddress] = useState(() => currentPlace?.address || '');
  const [city, setCity] = useState(() => currentPlace?.city || '');
  const [latitude, setLatitude] = useState(() =>
    currentPlace?.latitude !== undefined && currentPlace?.latitude !== null
      ? String(currentPlace.latitude)
      : '',
  );
  const [longitude, setLongitude] = useState(() =>
    currentPlace?.longitude !== undefined && currentPlace?.longitude !== null
      ? String(currentPlace.longitude)
      : '',
  );

  const [is24Hours, setIs24Hours] = useState(initialHours.is24Hours);
  const [hoursMode, setHoursMode] = useState(initialHours.hoursMode);
  const [weekdayOpen, setWeekdayOpen] = useState(initialHours.weekdayOpen);
  const [weekdayClose, setWeekdayClose] = useState(initialHours.weekdayClose);
  const [weekendOpen, setWeekendOpen] = useState(initialHours.weekendOpen);
  const [weekendClose, setWeekendClose] = useState(initialHours.weekendClose);
  const [dailyHours, setDailyHours] = useState(initialHours.dailyHours);

  const [selectedFacilityIds, setSelectedFacilityIds] = useState(
    initialFacilities.selectedIds,
  );
  const [customFacilities, setCustomFacilities] = useState(
    initialFacilities.custom,
  );
  const [customFacilityInput, setCustomFacilityInput] = useState('');

  const [contactPhone, setContactPhone] = useState(
    () => currentPlace?.contact_phone || '',
  );
  const [instagram, setInstagram] = useState(
    () => currentPlace?.instagram || '',
  );
  const [bookingUrl, setBookingUrl] = useState(
    () => currentPlace?.booking_url || '',
  );

  const [galleryPhotos, setGalleryPhotos] = useState(() =>
    hydrateGalleryState(currentPlace),
  );
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [photoUploadError, setPhotoUploadError] = useState('');
  const [failedPhotoIds, setFailedPhotoIds] = useState(() => new Set());

  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const objectUrlsRef = useRef(new Set());
  const nameRef = useRef(null);
  const addressRef = useRef(null);
  const cityRef = useRef(null);
  const bookingUrlRef = useRef(null);
  const mapSectionRef = useRef(null);

  const formId = useId();
  const priceListId = useId();
  const fileUploadId = useId();
  const customFacInputId = useId();

  useEffect(() => {
    const tracked = objectUrlsRef.current;
    return () => {
      for (const url of tracked) {
        URL.revokeObjectURL(url);
      }
      tracked.clear();
    };
  }, []);

  const releaseObjectUrl = (url) => {
    if (!url) return;
    if (objectUrlsRef.current.has(url)) {
      URL.revokeObjectURL(url);
      objectUrlsRef.current.delete(url);
    }
  };

  const resetToCurrentPlace = () => {
    const resetHours = hydrateOpeningHoursState(currentPlace);
    const resetFacs = hydrateFacilitiesState(currentPlace);
    for (const url of objectUrlsRef.current) {
      URL.revokeObjectURL(url);
    }
    objectUrlsRef.current.clear();

    setName(currentPlace?.name || '');
    setCategories(hydrateCategoriesForForm(currentPlace));
    setPriceRange(currentPlace?.priceRange || '');
    setDescription(currentPlace?.description || '');
    setAddress(currentPlace?.address || '');
    setCity(currentPlace?.city || '');
    setLatitude(
      currentPlace?.latitude !== undefined && currentPlace?.latitude !== null
        ? String(currentPlace.latitude)
        : '',
    );
    setLongitude(
      currentPlace?.longitude !== undefined && currentPlace?.longitude !== null
        ? String(currentPlace.longitude)
        : '',
    );
    setIs24Hours(resetHours.is24Hours);
    setHoursMode(resetHours.hoursMode);
    setWeekdayOpen(resetHours.weekdayOpen);
    setWeekdayClose(resetHours.weekdayClose);
    setWeekendOpen(resetHours.weekendOpen);
    setWeekendClose(resetHours.weekendClose);
    setDailyHours(resetHours.dailyHours);
    setSelectedFacilityIds(resetFacs.selectedIds);
    setCustomFacilities(resetFacs.custom);
    setCustomFacilityInput('');
    setContactPhone(currentPlace?.contact_phone || '');
    setInstagram(currentPlace?.instagram || '');
    setBookingUrl(currentPlace?.booking_url || '');
    setGalleryPhotos(hydrateGalleryState(currentPlace));
    setFailedPhotoIds(new Set());
    setFieldErrors({});
    setSubmitError('');
    setPhotoUploadError('');
    showToast('Perubahan formulir dikembalikan ke data tersimpan.');
  };

  const validateSingleField = (fieldName, value = undefined) => {
    if (fieldName === 'name') {
      const val = String(value ?? name).trim();
      return val.length < 3 ? 'Nama tempat minimal 3 karakter.' : '';
    }
    if (fieldName === 'address') {
      const val = String(value ?? address).trim();
      return val.length < 5 ? 'Alamat lengkap minimal 5 karakter.' : '';
    }
    if (fieldName === 'city') {
      const val = String(value ?? city).trim();
      return val.length < 2 ? 'Kota/wilayah minimal 2 karakter.' : '';
    }
    if (fieldName === 'bookingUrl') {
      const val = String(value ?? bookingUrl).trim();
      return val && !isValidHttpUrl(val)
        ? 'Tautan reservasi harus diawali http:// atau https://.'
        : '';
    }
    return '';
  };

  const handleFieldBlur = (fieldName) => {
    const err = validateSingleField(fieldName);
    setFieldErrors((prev) => ({
      ...prev,
      [fieldName]: err || undefined,
    }));
  };

  const clearFieldError = (fieldName) => {
    if (fieldErrors[fieldName]) {
      setFieldErrors((prev) => ({ ...prev, [fieldName]: undefined }));
    }
  };

  const selectHoursMode = (mode) => {
    if (mode === '24-hours') {
      setIs24Hours(true);
      setHoursMode('24-hours');
    } else {
      setIs24Hours(false);
      setHoursMode(mode);
    }
    clearFieldError('hours');
  };

  const applyHourPreset = (open, close) => {
    setIs24Hours(false);
    if (hoursMode === '24-hours') {
      setHoursMode('everyday');
    }
    setWeekdayOpen(open);
    setWeekdayClose(close);
    setWeekendOpen(open);
    setWeekendClose(close);
    setDailyHours((prev) => {
      const next = {};
      for (const day of DAYS_OF_WEEK) {
        const current = prev[day.id] || { isOpen: true, open, close };
        next[day.id] = { ...current, open, close };
      }
      return next;
    });
    clearFieldError('hours');
    showToast(`Jam operasional diterapkan: ${open} - ${close}`);
  };

  const handleChangeDailyHour = (dayId, field, value) => {
    setDailyHours((prev) => ({
      ...prev,
      [dayId]: {
        ...(prev[dayId] || { isOpen: true, open: '08:00', close: '22:00' }),
        [field]: value,
      },
    }));
    clearFieldError('hours');
  };

  const toggleFacility = (id) => {
    setSelectedFacilityIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleAddCustomFacility = () => {
    const clean = customFacilityInput.trim();
    if (!clean) return;
    if (!customFacilities.some((item) => item.toLowerCase() === clean.toLowerCase())) {
      setCustomFacilities((prev) => [...prev, clean]);
    }
    setCustomFacilityInput('');
  };

  const handleGalleryUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setPhotoUploadError('');
    try {
      validateImageFile(file);
    } catch (err) {
      const msg = err?.message || 'Berkas gambar tidak valid.';
      setPhotoUploadError(msg);
      showToast(msg);
      return;
    }

    setIsUploadingPhoto(true);
    try {
      const res = await api.uploadImage(file, { folder: 'places' });
      const uploadedUrl = res?.url;
      if (!uploadedUrl) {
        throw new Error('URL foto dari Cloudflare R2 tidak tersedia.');
      }
      const previewUrl = URL.createObjectURL(file);
      objectUrlsRef.current.add(previewUrl);
      setGalleryPhotos((prev) => [
        ...prev,
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          url: uploadedUrl,
          previewUrl,
          name: file.name,
          isCover: prev.length === 0,
        },
      ]);
      showToast('Foto area berhasil diunggah ke Cloudflare R2.');
    } catch (err) {
      const msg = err?.message || 'Gagal mengunggah foto ke Cloudflare R2.';
      setPhotoUploadError(msg);
      showToast(msg);
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleSetCover = (photoId) => {
    setGalleryPhotos((prev) =>
      prev.map((photo) => ({
        ...photo,
        isCover: photo.id === photoId,
      })),
    );
    showToast('Foto sampul utama dipilih. Klik Simpan Profil untuk menerapkan.');
  };

  const handleDeleteGalleryPhoto = (photoId) => {
    setGalleryPhotos((prev) => {
      const target = prev.find((photo) => photo.id === photoId);
      if (target?.previewUrl) releaseObjectUrl(target.previewUrl);
      const remaining = prev.filter((photo) => photo.id !== photoId);
      if (remaining.length > 0 && !remaining.some((photo) => photo.isCover)) {
        remaining[0] = { ...remaining[0], isCover: true };
      }
      return remaining;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isUploadingPhoto) {
      showToast('Tunggu unggahan foto selesai terlebih dahulu.');
      return;
    }

    const errors = {};
    const nameErr = validateSingleField('name');
    if (nameErr) errors.name = nameErr;
    const addressErr = validateSingleField('address');
    if (addressErr) errors.address = addressErr;
    const cityErr = validateSingleField('city');
    if (cityErr) errors.city = cityErr;
    const bookingErr = validateSingleField('bookingUrl');
    if (bookingErr) errors.bookingUrl = bookingErr;

    const parsedCoords = parsePickerCoordinates(latitude, longitude);
    if (!parsedCoords) {
      errors.coordinates =
        'Pilih titik koordinat pada peta atau gunakan lokasi perangkat Anda.';
    }

    if (!is24Hours) {
      if (hoursMode === 'custom-days') {
        const hasOpenDay = DAYS_OF_WEEK.some((day) => {
          const entry = dailyHours[day.id];
          return entry?.isOpen && entry.open && entry.close;
        });
        if (!hasOpenDay) {
          errors.hours = 'Aktifkan minimal satu jadwal hari operasional.';
        }
      } else if (!weekdayOpen || !weekdayClose) {
        errors.hours = 'Jam buka dan tutup wajib diisi.';
      } else if (
        hoursMode === 'weekday-weekend' &&
        (!weekendOpen || !weekendClose)
      ) {
        errors.hours = 'Jam buka dan tutup akhir pekan wajib diisi.';
      }
    }

    if (categories.length === 0) {
      errors.categories = 'Pilih minimal satu kategori utama.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      if (errors.name && nameRef.current) {
        nameRef.current.focus();
      } else if (errors.address && addressRef.current) {
        addressRef.current.focus();
      } else if (errors.city && cityRef.current) {
        cityRef.current.focus();
      } else if (errors.coordinates && mapSectionRef.current) {
        mapSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else if (errors.bookingUrl && bookingUrlRef.current) {
        bookingUrlRef.current.focus();
      }
      showToast('Periksa kembali kolom formulir yang masih perlu dilengkapi.');
      return;
    }

    setIsSaving(true);
    setSubmitError('');

    try {
      const facilityLabels = selectedFacilityIds.map((id) => {
        const found = FACILITY_OPTIONS.find((opt) => opt.id === id);
        return found ? found.label : id;
      });
      const allFacilities = Array.from(
        new Set([...facilityLabels, ...customFacilities]),
      );

      const isCustomDays = hoursMode === 'custom-days' && !is24Hours;
      const customDaysMap = isCustomDays
        ? DAYS_OF_WEEK.reduce((acc, day) => {
            const entry = dailyHours[day.id];
            acc[day.id] =
              entry?.isOpen && entry.open && entry.close
                ? `${entry.open} - ${entry.close}`
                : 'Tutup';
            return acc;
          }, {})
        : undefined;
      const firstOpenDay = isCustomDays
        ? DAYS_OF_WEEK.map((d) => dailyHours[d.id]).find(
            (entry) => entry?.isOpen && entry.open && entry.close,
          )
        : null;

      const weekdayStr = is24Hours
        ? 'Buka 24 Jam'
        : isCustomDays
          ? customDaysMap?.senin && customDaysMap.senin !== 'Tutup'
            ? customDaysMap.senin
            : firstOpenDay
              ? `${firstOpenDay.open} - ${firstOpenDay.close}`
              : '08:00 - 22:00'
          : `${weekdayOpen} - ${weekdayClose}`;

      const weekendStr = is24Hours
        ? 'Buka 24 Jam'
        : isCustomDays
          ? customDaysMap?.sabtu && customDaysMap.sabtu !== 'Tutup'
            ? customDaysMap.sabtu
            : weekdayStr
          : hoursMode === 'weekday-weekend'
            ? `${weekendOpen} - ${weekendClose}`
            : weekdayStr;

      const openStatusText = is24Hours
        ? 'Buka 24 Jam'
        : isCustomDays
          ? firstOpenDay
            ? `Buka ${firstOpenDay.open} - ${firstOpenDay.close}`
            : 'Sesuai jadwal harian'
          : `Buka ${weekdayOpen} - ${weekdayClose}`;

      const venuePhotos = galleryPhotos.map((p) => p.url).filter(Boolean);
      const coverPhoto = galleryPhotos.find((p) => p.isCover) || galleryPhotos[0];

      const updated = await api.updatePlace(currentPlace.id, {
        name: name.trim(),
        category: categories[0] || 'nongkrong',
        categories,
        priceRange: priceRange.trim(),
        description: description.trim(),
        address: address.trim(),
        city: city.trim(),
        latitude: parsedCoords.latitude,
        longitude: parsedCoords.longitude,
        openStatus: openStatusText,
        openingHours: {
          is24Hours,
          mode: is24Hours ? '24-hours' : hoursMode,
          weekday: weekdayStr,
          weekend: weekendStr,
          senin_jumat: weekdayStr,
          sabtu_minggu: weekendStr,
          ...(customDaysMap ? { days: customDaysMap } : {}),
        },
        facilities: allFacilities,
        contactPhone: contactPhone.trim(),
        instagram: instagram.trim(),
        bookingUrl: bookingUrl.trim(),
        coverImageUrl: coverPhoto?.url || '',
        venuePhotos,
      });

      onPlaceSaved?.(updated);
      showToast('Profil bisnis, peta lokasi, dan galeri foto berhasil disimpan.');
    } catch (err) {
      const msg = err?.message || 'Gagal menyimpan pembaruan profil tempat.';
      setSubmitError(msg);
      showToast(msg);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form
      id={formId}
      noValidate
      onSubmit={handleSubmit}
      aria-label="Formulir edit profil bisnis tempat"
      className="flex flex-col gap-6"
    >
      {submitError && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs font-semibold flex items-start gap-2.5"
        >
          <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5" aria-hidden="true">
            error
          </span>
          <span>{submitError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 flex flex-col gap-6">
          <fieldset className="bg-surface-card rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-border-hairline flex flex-col gap-4">
            <legend className="sr-only">Identitas dan Deskripsi Bisnis</legend>
            <div className="pb-3 border-b border-border-hairline">
              <h2 className="text-base font-bold text-on-surface">Identitas &amp; Deskripsi Bisnis</h2>
              <p className="text-xs text-charcoal-subtle mt-0.5">
                Perbarui nama tempat, kategori, kisaran harga, dan deskripsi resmi.
              </p>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${formId}-name`} className="text-xs font-bold text-on-surface">
                Nama Tempat <span aria-hidden="true" className="text-error">*</span>
              </label>
              <input
                ref={nameRef}
                id={`${formId}-name`}
                name="name"
                type="text"
                required
                minLength={3}
                maxLength={100}
                value={name}
                aria-invalid={fieldErrors.name ? 'true' : 'false'}
                aria-describedby={fieldErrors.name ? `${formId}-name-err` : undefined}
                onChange={(e) => {
                  setName(e.target.value);
                  clearFieldError('name');
                }}
                onBlur={() => handleFieldBlur('name')}
                placeholder="Nama kafe atau ruang komunitas"
                className={`pnongki-field min-h-[44px] w-full rounded-xl px-3.5 py-2.5 text-sm sm:text-xs font-semibold bg-surface-card text-on-surface border focus:outline-none focus:border-on-surface ${
                  fieldErrors.name ? 'border-error bg-red-50' : 'border-border-hairline'
                }`}
              />
              {fieldErrors.name && (
                <p
                  id={`${formId}-name-err`}
                  className="text-xs text-error font-semibold flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">error</span>
                  <span>{fieldErrors.name}</span>
                </p>
              )}
            </div>

            <fieldset className="flex flex-col gap-2">
              <legend className="text-xs font-bold text-on-surface mb-1">
                Kategori Utama <span aria-hidden="true" className="text-error">*</span>
              </legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {CATEGORY_RADIOS.map((opt) => {
                  const checked = categories.includes(opt.val);
                  return (
                    <label
                      key={opt.val}
                      className={`min-h-[44px] px-3.5 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-2.5 cursor-pointer transition-colors ${
                        checked
                          ? 'bg-primary-container text-on-primary-fixed border-on-surface'
                          : 'bg-surface-container-low text-on-surface border-border-hairline hover:border-on-surface'
                      }`}
                    >
                      <input
                        type="checkbox"
                        name="owner-place-category"
                        value={opt.val}
                        checked={checked}
                        onChange={() => {
                          setCategories((prev) =>
                            prev.includes(opt.val)
                              ? prev.filter((item) => item !== opt.val)
                              : [...prev, opt.val],
                          );
                          clearFieldError('categories');
                        }}
                        className="w-4 h-4 accent-[#242424] cursor-pointer"
                      />
                      <span>{opt.label}</span>
                    </label>
                  );
                })}
              </div>
              {fieldErrors.categories && (
                <p className="text-xs text-error font-semibold flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">error</span>
                  <span>{fieldErrors.categories}</span>
                </p>
              )}
            </fieldset>

            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${formId}-price`} className="text-xs font-bold text-on-surface">
                Kisaran Harga Menu
              </label>
              <input
                id={`${formId}-price`}
                name="priceRange"
                type="text"
                list={priceListId}
                maxLength={80}
                value={priceRange}
                onChange={(e) => setPriceRange(e.target.value)}
                placeholder="Contoh: Rp 20.000 - Rp 45.000"
                className="min-h-[44px] w-full rounded-xl px-3.5 py-2.5 text-sm sm:text-xs font-semibold bg-surface-card text-on-surface border border-border-hairline focus:outline-none focus:border-on-surface"
              />
              <datalist id={priceListId}>
                {PRICE_SUGGESTIONS.map((item) => (
                  <option key={item} value={item} />
                ))}
              </datalist>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${formId}-desc`} className="text-xs font-bold text-on-surface">
                Deskripsi Tempat
              </label>
              <textarea
                id={`${formId}-desc`}
                name="description"
                rows={4}
                maxLength={1000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Jelaskan suasana tempat, kapasitas meja kerja, kualitas internet, dan keunggulan utama..."
                className="w-full rounded-xl px-3.5 py-2.5 text-sm sm:text-xs bg-surface-card text-on-surface border border-border-hairline focus:outline-none focus:border-on-surface leading-relaxed"
              />
              <span className="text-[11px] text-charcoal-subtle text-right tabular-nums">
                {description.length}/1000 karakter
              </span>
            </div>
          </fieldset>

          <fieldset className="bg-surface-card rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-border-hairline flex flex-col gap-4">
            <legend className="sr-only">Jam Operasional Harian</legend>
            <div className="pb-3 border-b border-border-hairline">
              <h2 className="text-base font-bold text-on-surface">Jam Operasional Harian</h2>
              <p className="text-xs text-charcoal-subtle mt-0.5">
                Atur jadwal harian atau pilih mode 24 jam agar status Buka/Tutup akurat.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                { id: 'everyday', label: 'Setiap Hari Sama' },
                { id: 'weekday-weekend', label: 'Beda Akhir Pekan' },
                { id: 'custom-days', label: 'Jadwal 7 Hari' },
                { id: '24-hours', label: 'Buka 24 Jam' },
              ].map((option) => {
                const activeMode = is24Hours ? '24-hours' : hoursMode;
                const isSelected = activeMode === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => selectHoursMode(option.id)}
                    className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors ${
                      isSelected
                        ? 'bg-inverse-surface text-inverse-on-surface border-inverse-surface'
                        : 'bg-surface-container-low text-on-surface border-border-hairline hover:border-on-surface'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            {!is24Hours && (
              <div className="flex flex-wrap gap-2">
                {OPERATING_HOUR_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => applyHourPreset(preset.open, preset.close)}
                    className="min-h-[44px] px-3 py-1.5 rounded-xl bg-surface-container-low hover:bg-primary-container border border-border-hairline text-xs font-semibold text-on-surface transition-colors"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            )}

            {is24Hours ? (
              <p className="p-3.5 rounded-xl bg-surface-container-low border border-border-hairline text-xs font-semibold text-on-surface">
                Tempat terdaftar beroperasi 24 jam setiap hari.
              </p>
            ) : hoursMode === 'custom-days' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {DAYS_OF_WEEK.map((day) => {
                  const entry = dailyHours[day.id] || {
                    isOpen: true,
                    open: '08:00',
                    close: '22:00',
                  };
                  return (
                    <div
                      key={day.id}
                      className="p-3.5 rounded-xl bg-surface-container-low border border-border-hairline flex flex-col gap-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-on-surface">{day.label}</span>
                        <label className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-semibold text-on-surface cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(entry.isOpen)}
                            onChange={(e) =>
                              handleChangeDailyHour(day.id, 'isOpen', e.target.checked)
                            }
                            className="w-4 h-4 accent-[#242424] cursor-pointer"
                          />
                          <span>{entry.isOpen ? 'Buka' : 'Tutup'}</span>
                        </label>
                      </div>

                      {entry.isOpen ? (
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label
                              htmlFor={`${formId}-${day.id}-open`}
                              className="text-[11px] font-semibold text-charcoal-subtle block mb-1"
                            >
                              Jam Buka
                            </label>
                            <input
                              id={`${formId}-${day.id}-open`}
                              type="time"
                              value={entry.open}
                              onChange={(e) =>
                                handleChangeDailyHour(day.id, 'open', e.target.value)
                              }
                              className="min-h-[44px] w-full bg-surface-card px-2.5 py-2 rounded-lg border border-border-hairline text-xs font-bold text-on-surface focus:outline-none focus:border-on-surface"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor={`${formId}-${day.id}-close`}
                              className="text-[11px] font-semibold text-charcoal-subtle block mb-1"
                            >
                              Jam Tutup
                            </label>
                            <input
                              id={`${formId}-${day.id}-close`}
                              type="time"
                              value={entry.close}
                              onChange={(e) =>
                                handleChangeDailyHour(day.id, 'close', e.target.value)
                              }
                              className="min-h-[44px] w-full bg-surface-card px-2.5 py-2 rounded-lg border border-border-hairline text-xs font-bold text-on-surface focus:outline-none focus:border-on-surface"
                            />
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs text-charcoal-subtle py-1">Tutup / Libur</p>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-surface-container-low border border-border-hairline flex flex-col gap-2">
                  <span className="text-xs font-bold text-on-surface">
                    {hoursMode === 'everyday'
                      ? 'Senin - Minggu (Setiap Hari)'
                      : 'Senin - Jumat (Hari Kerja)'}
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label
                        htmlFor={`${formId}-wd-open`}
                        className="text-[11px] font-semibold text-charcoal-subtle block mb-1"
                      >
                        Jam Buka
                      </label>
                      <input
                        id={`${formId}-wd-open`}
                        type="time"
                        value={weekdayOpen}
                        onChange={(e) => {
                          setWeekdayOpen(e.target.value);
                          clearFieldError('hours');
                        }}
                        className="min-h-[44px] w-full bg-surface-card px-2.5 py-2 rounded-lg border border-border-hairline text-xs font-bold text-on-surface focus:outline-none focus:border-on-surface"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`${formId}-wd-close`}
                        className="text-[11px] font-semibold text-charcoal-subtle block mb-1"
                      >
                        Jam Tutup
                      </label>
                      <input
                        id={`${formId}-wd-close`}
                        type="time"
                        value={weekdayClose}
                        onChange={(e) => {
                          setWeekdayClose(e.target.value);
                          clearFieldError('hours');
                        }}
                        className="min-h-[44px] w-full bg-surface-card px-2.5 py-2 rounded-lg border border-border-hairline text-xs font-bold text-on-surface focus:outline-none focus:border-on-surface"
                      />
                    </div>
                  </div>
                </div>

                {hoursMode === 'weekday-weekend' && (
                  <div className="p-3.5 rounded-xl bg-surface-container-low border border-border-hairline flex flex-col gap-2">
                    <span className="text-xs font-bold text-on-surface">
                      Sabtu - Minggu (Akhir Pekan)
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label
                          htmlFor={`${formId}-we-open`}
                          className="text-[11px] font-semibold text-charcoal-subtle block mb-1"
                        >
                          Jam Buka
                        </label>
                        <input
                          id={`${formId}-we-open`}
                          type="time"
                          value={weekendOpen}
                          onChange={(e) => {
                            setWeekendOpen(e.target.value);
                            clearFieldError('hours');
                          }}
                          className="min-h-[44px] w-full bg-surface-card px-2.5 py-2 rounded-lg border border-border-hairline text-xs font-bold text-on-surface focus:outline-none focus:border-on-surface"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor={`${formId}-we-close`}
                          className="text-[11px] font-semibold text-charcoal-subtle block mb-1"
                        >
                          Jam Tutup
                        </label>
                        <input
                          id={`${formId}-we-close`}
                          type="time"
                          value={weekendClose}
                          onChange={(e) => {
                            setWeekendClose(e.target.value);
                            clearFieldError('hours');
                          }}
                          className="min-h-[44px] w-full bg-surface-card px-2.5 py-2 rounded-lg border border-border-hairline text-xs font-bold text-on-surface focus:outline-none focus:border-on-surface"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {fieldErrors.hours && (
              <p className="text-xs text-error font-semibold flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px]" aria-hidden="true">error</span>
                <span>{fieldErrors.hours}</span>
              </p>
            )}
          </fieldset>

          <fieldset className="bg-surface-card rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-border-hairline flex flex-col gap-4">
            <legend className="sr-only">Fasilitas Tempat</legend>
            <div className="pb-3 border-b border-border-hairline">
              <h2 className="text-base font-bold text-on-surface">Fasilitas Tersedia</h2>
              <p className="text-xs text-charcoal-subtle mt-0.5">
                Pilih fasilitas utama atau tambahkan fasilitas kustom tempat Anda.
              </p>
            </div>

            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-1">
              {FACILITY_OPTIONS.map((item) => {
                const isChecked = selectedFacilityIds.includes(item.id);
                return (
                  <li key={item.id}>
                    <label className="min-h-[44px] flex items-center gap-2.5 py-1.5 cursor-pointer text-xs text-on-surface">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleFacility(item.id)}
                        className="w-4 h-4 accent-[#242424] cursor-pointer shrink-0"
                      />
                      <span className={isChecked ? 'font-bold' : 'font-medium'}>
                        {item.label}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>

            <div className="flex flex-col gap-2 pt-3 border-t border-border-hairline">
              <label htmlFor={customFacInputId} className="text-xs font-bold text-on-surface">
                Tambah Fasilitas Lainnya
              </label>
              <div className="flex items-center gap-2">
                <input
                  id={customFacInputId}
                  type="text"
                  value={customFacilityInput}
                  onChange={(e) => setCustomFacilityInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      handleAddCustomFacility();
                    }
                  }}
                  placeholder="Contoh: Private Meeting Room, Meja Biliar..."
                  className="min-h-[44px] flex-1 min-w-0 rounded-xl px-3.5 py-2 text-sm sm:text-xs bg-surface-card text-on-surface border border-border-hairline focus:outline-none focus:border-on-surface"
                />
                <button
                  type="button"
                  onClick={handleAddCustomFacility}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-inverse-surface hover:bg-black text-inverse-on-surface text-xs font-bold shrink-0"
                >
                  Tambah
                </button>
              </div>

              {customFacilities.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {customFacilities.map((fac) => (
                    <span
                      key={fac}
                      className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1 rounded-xl bg-surface-container-low border border-border-hairline text-xs font-semibold text-on-surface"
                    >
                      <span>{fac}</span>
                      <button
                        type="button"
                        aria-label={`Hapus fasilitas ${fac}`}
                        onClick={() =>
                          setCustomFacilities((prev) => prev.filter((item) => item !== fac))
                        }
                        className="min-w-[44px] min-h-[44px] -my-1 -mr-1.5 rounded-xl text-charcoal-subtle hover:text-error flex items-center justify-center"
                      >
                        <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                          close
                        </span>
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </fieldset>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-6">
          <fieldset
            ref={mapSectionRef}
            className="bg-surface-card rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-border-hairline flex flex-col gap-4"
          >
            <legend className="sr-only">Alamat dan Koordinat Peta Lokasi</legend>
            <div className="pb-3 border-b border-border-hairline">
              <h2 className="text-base font-bold text-on-surface">Lokasi &amp; Interactive Map Picker</h2>
              <p className="text-xs text-charcoal-subtle mt-0.5">
                Sesuaikan alamat dan geser peta untuk mengoreksi titik koordinat lokasi.
              </p>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${formId}-address`} className="text-xs font-bold text-on-surface">
                Alamat Lengkap <span aria-hidden="true" className="text-error">*</span>
              </label>
              <textarea
                ref={addressRef}
                id={`${formId}-address`}
                name="address"
                rows={2}
                required
                minLength={5}
                maxLength={300}
                autoComplete="street-address"
                value={address}
                aria-invalid={fieldErrors.address ? 'true' : 'false'}
                aria-describedby={fieldErrors.address ? `${formId}-addr-err` : undefined}
                onChange={(e) => {
                  setAddress(e.target.value);
                  clearFieldError('address');
                }}
                onBlur={() => handleFieldBlur('address')}
                placeholder="Nama jalan, nomor bangunan, kecamatan"
                className={`pnongki-field w-full rounded-xl px-3.5 py-2.5 text-sm sm:text-xs font-semibold bg-surface-card text-on-surface border focus:outline-none focus:border-on-surface ${
                  fieldErrors.address ? 'border-error bg-red-50' : 'border-border-hairline'
                }`}
              />
              {fieldErrors.address && (
                <p
                  id={`${formId}-addr-err`}
                  className="text-xs text-error font-semibold flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">error</span>
                  <span>{fieldErrors.address}</span>
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${formId}-city`} className="text-xs font-bold text-on-surface">
                Kota / Kawasan <span aria-hidden="true" className="text-error">*</span>
              </label>
              <input
                ref={cityRef}
                id={`${formId}-city`}
                name="city"
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={city}
                aria-invalid={fieldErrors.city ? 'true' : 'false'}
                aria-describedby={fieldErrors.city ? `${formId}-city-err` : undefined}
                onChange={(e) => {
                  setCity(e.target.value);
                  clearFieldError('city');
                }}
                onBlur={() => handleFieldBlur('city')}
                placeholder="Contoh: Dago, Bandung"
                className={`pnongki-field min-h-[44px] w-full rounded-xl px-3.5 py-2.5 text-sm sm:text-xs font-semibold bg-surface-card text-on-surface border focus:outline-none focus:border-on-surface ${
                  fieldErrors.city ? 'border-error bg-red-50' : 'border-border-hairline'
                }`}
              />
              {fieldErrors.city && (
                <p
                  id={`${formId}-city-err`}
                  className="text-xs text-error font-semibold flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">error</span>
                  <span>{fieldErrors.city}</span>
                </p>
              )}
            </div>

            <InteractiveMapPicker
              latitude={latitude}
              longitude={longitude}
              categoryKey={categories[0] || 'nongkrong'}
              hasError={Boolean(fieldErrors.coordinates)}
              errorMessage={fieldErrors.coordinates || ''}
              onToast={showToast}
              onChange={({ latitude: nextLat, longitude: nextLng }) => {
                setLatitude(nextLat);
                setLongitude(nextLng);
                clearFieldError('coordinates');
              }}
            />

            <div className="grid grid-cols-2 gap-2.5 pt-1 text-xs">
              <div className="p-2.5 rounded-xl bg-surface-container-low border border-border-hairline">
                <span className="text-[11px] font-semibold text-charcoal-subtle block">Latitude</span>
                <span className="font-bold text-on-surface tabular-nums">
                  {latitude || '-'}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-surface-container-low border border-border-hairline">
                <span className="text-[11px] font-semibold text-charcoal-subtle block">Longitude</span>
                <span className="font-bold text-on-surface tabular-nums">
                  {longitude || '-'}
                </span>
              </div>
            </div>
          </fieldset>

          <fieldset className="bg-surface-card rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-border-hairline flex flex-col gap-4">
            <legend className="sr-only">Kontak dan Tautan Reservasi</legend>
            <div className="pb-3 border-b border-border-hairline">
              <h2 className="text-base font-bold text-on-surface">Kontak &amp; Reservasi Eksternal</h2>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${formId}-phone`} className="text-xs font-bold text-on-surface">
                Nomor WhatsApp / Telepon
              </label>
              <input
                id={`${formId}-phone`}
                name="contactPhone"
                type="tel"
                autoComplete="tel"
                maxLength={40}
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="Contoh: 0812-3456-7890"
                className="min-h-[44px] w-full rounded-xl px-3.5 py-2.5 text-sm sm:text-xs font-semibold bg-surface-card text-on-surface border border-border-hairline focus:outline-none focus:border-on-surface"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${formId}-instagram`} className="text-xs font-bold text-on-surface">
                Akun Instagram
              </label>
              <input
                id={`${formId}-instagram`}
                name="instagram"
                type="text"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={80}
                value={instagram}
                onChange={(e) => setInstagram(e.target.value)}
                placeholder="Contoh: @koffieco.dago"
                className="min-h-[44px] w-full rounded-xl px-3.5 py-2.5 text-sm sm:text-xs font-semibold bg-surface-card text-on-surface border border-border-hairline focus:outline-none focus:border-on-surface"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${formId}-booking`} className="text-xs font-bold text-on-surface">
                Tautan Reservasi Eksternal (WhatsApp / Web)
              </label>
              <span id={`${formId}-booking-hint`} className="text-[11px] text-charcoal-subtle">
                Opsional. Contoh: https://wa.me/6281234567890
              </span>
              <input
                ref={bookingUrlRef}
                id={`${formId}-booking`}
                name="bookingUrl"
                type="url"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                value={bookingUrl}
                aria-invalid={fieldErrors.bookingUrl ? 'true' : 'false'}
                aria-describedby={
                  fieldErrors.bookingUrl
                    ? `${formId}-booking-hint ${formId}-booking-err`
                    : `${formId}-booking-hint`
                }
                onChange={(e) => {
                  setBookingUrl(e.target.value);
                  clearFieldError('bookingUrl');
                }}
                onBlur={() => handleFieldBlur('bookingUrl')}
                placeholder="https://..."
                className={`min-h-[44px] w-full rounded-xl px-3.5 py-2.5 text-sm sm:text-xs font-semibold bg-surface-card text-on-surface border focus:outline-none focus:border-on-surface ${
                  fieldErrors.bookingUrl ? 'border-error bg-red-50' : 'border-border-hairline'
                }`}
              />
              {fieldErrors.bookingUrl && (
                <p
                  id={`${formId}-booking-err`}
                  className="text-xs text-error font-semibold flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">error</span>
                  <span>{fieldErrors.bookingUrl}</span>
                </p>
              )}
            </div>
          </fieldset>

          <fieldset className="bg-surface-card rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-border-hairline flex flex-col gap-4">
            <legend className="sr-only">Galeri Foto Area Cloudflare R2</legend>
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-border-hairline">
              <div>
                <h2 className="text-base font-bold text-on-surface">Galeri Foto Area</h2>
                <p className="text-xs text-charcoal-subtle mt-0.5">
                  Unggah foto ke Cloudflare R2 (JPG, PNG, WEBP maks. 2 MB).
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-primary-container text-on-primary-fixed text-xs font-bold tabular-nums shrink-0">
                {galleryPhotos.length} Foto
              </span>
            </div>

            <label
              htmlFor={fileUploadId}
              className={`min-h-[112px] p-4 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center text-center gap-1.5 transition-colors ${
                isUploadingPhoto
                  ? 'border-on-surface bg-surface-container-low cursor-wait opacity-80'
                  : 'border-border-hairline hover:border-on-surface bg-surface-container-low cursor-pointer'
              }`}
            >
              <input
                id={fileUploadId}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={isUploadingPhoto}
                onChange={handleGalleryUpload}
                className="sr-only"
              />
              <span className="material-symbols-outlined text-[24px] text-on-surface" aria-hidden="true">
                {isUploadingPhoto ? 'progress_activity' : 'cloud_upload'}
              </span>
              <span className="text-xs font-bold text-on-surface">
                {isUploadingPhoto ? 'Mengunggah ke Cloudflare R2...' : 'Pilih Foto Area Baru'}
              </span>
            </label>

            {photoUploadError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-semibold flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">error</span>
                <span>{photoUploadError}</span>
              </div>
            )}

            {galleryPhotos.length === 0 ? (
              <p className="p-4 rounded-xl border border-dashed border-border-hairline bg-surface-container-low text-xs text-charcoal-subtle text-center">
                Belum ada foto area tersimpan. Unggah foto pertama untuk memperbarui galeri.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {galleryPhotos.map((photo) => {
                  const src = photo.previewUrl || photo.url;
                  const broken = !src || failedPhotoIds.has(photo.id);
                  return (
                    <div
                      key={photo.id}
                      className={`rounded-2xl overflow-hidden border bg-surface-container-low flex flex-col ${
                        photo.isCover ? 'border-2 border-on-surface' : 'border-border-hairline'
                      }`}
                    >
                      <div className="relative aspect-[16/10] w-full bg-surface-container flex items-center justify-center overflow-hidden">
                        {broken ? (
                          <span className="material-symbols-outlined text-[24px] text-charcoal-subtle" aria-hidden="true">
                            image
                          </span>
                        ) : (
                          <img
                            src={src}
                            alt={photo.name}
                            width={320}
                            height={200}
                            loading="lazy"
                            onError={() =>
                              setFailedPhotoIds((prev) => new Set([...prev, photo.id]))
                            }
                            className="w-full h-full object-cover"
                          />
                        )}
                      </div>
                      <div className="p-2 flex items-center justify-between gap-1.5 bg-surface-card border-t border-border-hairline">
                        {photo.isCover ? (
                          <span className="px-2 py-1 rounded-md bg-primary-container text-on-primary-fixed text-[11px] font-bold">
                            Sampul
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleSetCover(photo.id)}
                            className="min-h-[44px] px-2 text-[11px] font-bold text-on-surface hover:underline"
                          >
                            Jadikan Sampul
                          </button>
                        )}
                        <button
                          type="button"
                          aria-label={`Hapus ${photo.name}`}
                          onClick={() => handleDeleteGalleryPhoto(photo.id)}
                          className="min-w-[44px] min-h-[44px] rounded-lg text-charcoal-subtle hover:text-error hover:bg-red-50 flex items-center justify-center"
                        >
                          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                            delete
                          </span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </fieldset>
        </div>
      </div>

      <div className="bg-surface-card rounded-2xl p-4 sm:p-5 border border-border-hairline flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <p className="text-xs text-charcoal-subtle">
          Perubahan akan langsung tersimpan di basis data dan tampil di halaman detail publik.
        </p>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <button
            type="button"
            disabled={isSaving || isUploadingPhoto}
            onClick={resetToCurrentPlace}
            className="min-h-[44px] px-4 py-2.5 rounded-xl border border-border-hairline bg-surface-card hover:border-on-surface text-xs font-bold text-on-surface transition-colors disabled:opacity-50"
          >
            Reset Perubahan
          </button>
          <button
            type="submit"
            disabled={isSaving || isUploadingPhoto}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-inverse-surface hover:bg-black text-inverse-on-surface text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[17px]" aria-hidden="true">save</span>
            <span>{isSaving ? 'Menyimpan Profil...' : 'Simpan Profil Bisnis'}</span>
          </button>
        </div>
      </div>
    </form>
  );
}
