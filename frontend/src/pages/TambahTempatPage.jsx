import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../context/useAuth';
import { api, validateImageFile } from '../lib/api';
import { parsePickerCoordinates } from '../components/map/mapPins';
import {
  DEFAULT_CITIES,
  DAYS_OF_WEEK,
  getDistrictsByCity,
  FACILITY_OPTIONS,
  STEP_TITLES,
  validateCustomPriceRange,
  resolvePriceRangeLabel,
  hydrateCategoriesForForm,
  hydrateOpeningHoursForForm,
  hydrateFacilitiesForForm,
  hydrateCityAndDistrictForForm,
  hydratePriceRangeForForm,
  hydrateUploadedPhotosForForm,
  hydrateMenuRecommendationsForForm,
  hydrateMenuBookPhotosForForm,
  isValidHttpUrlForForm,
} from '../components/tambah-tempat/tambahTempatData';
import TambahTempatStep1 from '../components/tambah-tempat/TambahTempatStep1';
import TambahTempatStep2 from '../components/tambah-tempat/TambahTempatStep2';
import TambahTempatStep3 from '../components/tambah-tempat/TambahTempatStep3';
import TambahTempatStep4 from '../components/tambah-tempat/TambahTempatStep4';
import TambahTempatSuccessModal from '../components/tambah-tempat/TambahTempatSuccessModal';

export default function TambahTempatPage({
  onNavigate,
  onAddPlace,
  mode = 'normal',
  editingPlace = null,
  editReturnContext = null,
  onEditSuccess = null,
  onCancelEdit = null,
  onDirtyChange = null,
}) {
  const { user, updateUserData } = useAuth();
  const cleanEmail = (user?.email || '').toLowerCase();
  const isAdmin =
    user?.role === 'admin' ||
    user?.role === 'super_admin' ||
    cleanEmail.includes('@admin.pnongki');

  const isEditMode = mode === 'edit' && Boolean(editingPlace?.id);
  const isMissingEditTarget = mode === 'edit' && !editingPlace?.id;
  const isApprovedPartner =
    isEditMode &&
    Boolean(editingPlace?.is_partner) &&
    String(editingPlace?.partnership_status || '').toLowerCase() === 'approved';
  const existingPartnershipStatus = isEditMode
    ? String(editingPlace?.partnership_status || 'none').toLowerCase()
    : 'none';
  const isOwnerOrAdminEditing = isEditMode && (isAdmin || isApprovedPartner);

  const initialLocation = isEditMode
    ? hydrateCityAndDistrictForForm(editingPlace)
    : { city: '', district: '' };
  const initialPrice = isEditMode
    ? hydratePriceRangeForForm(editingPlace)
    : { priceRange: '20-40', customPriceMin: '', customPriceMax: '' };
  const initialHours = isEditMode
    ? hydrateOpeningHoursForForm(editingPlace)
    : null;
  const initialFacilities = isEditMode
    ? hydrateFacilitiesForForm(editingPlace)
    : { facilities: [], customFacilities: [] };

  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 4;

  const nameInputRef = useRef(null);
  const categorySectionRef = useRef(null);
  const citySectionRef = useRef(null);
  const districtSectionRef = useRef(null);
  const priceSectionRef = useRef(null);
  const addressInputRef = useRef(null);
  const mapSectionRef = useRef(null);
  const objectUrlsRef = useRef(new Set());

  const [fieldErrors, setFieldErrors] = useState({});

  const [name, setName] = useState(() => (isEditMode ? editingPlace?.name || '' : ''));
  const [categories, setCategories] = useState(() =>
    isEditMode ? hydrateCategoriesForForm(editingPlace) : [],
  );
  const [priceRange, setPriceRange] = useState(initialPrice.priceRange);
  const [customPriceMin, setCustomPriceMin] = useState(initialPrice.customPriceMin);
  const [customPriceMax, setCustomPriceMax] = useState(initialPrice.customPriceMax);
  const [city, setCity] = useState(initialLocation.city);
  const [district, setDistrict] = useState(initialLocation.district);
  const [address, setAddress] = useState(() =>
    isEditMode ? editingPlace?.address || '' : '',
  );
  const [description, setDescription] = useState(() =>
    isEditMode ? editingPlace?.description || '' : '',
  );
  const [latitude, setLatitude] = useState(() =>
    isEditMode &&
    editingPlace?.latitude !== undefined &&
    editingPlace?.latitude !== null &&
    Number.isFinite(Number(editingPlace.latitude))
      ? String(editingPlace.latitude)
      : '',
  );
  const [longitude, setLongitude] = useState(() =>
    isEditMode &&
    editingPlace?.longitude !== undefined &&
    editingPlace?.longitude !== null &&
    Number.isFinite(Number(editingPlace.longitude))
      ? String(editingPlace.longitude)
      : '',
  );

  const [is24Hours, setIs24Hours] = useState(() => initialHours?.is24Hours ?? false);
  const [hoursMode, setHoursMode] = useState(() => initialHours?.hoursMode ?? 'everyday');
  const [weekdayOpen, setWeekdayOpen] = useState(() => initialHours?.weekdayOpen ?? '');
  const [weekdayClose, setWeekdayClose] = useState(() => initialHours?.weekdayClose ?? '');
  const [weekendOpen, setWeekendOpen] = useState(() => initialHours?.weekendOpen ?? '');
  const [weekendClose, setWeekendClose] = useState(() => initialHours?.weekendClose ?? '');
  const [dailyHours, setDailyHours] = useState(
    () =>
      initialHours?.dailyHours ||
      DAYS_OF_WEEK.reduce((acc, day) => {
        acc[day.id] = { isOpen: true, open: '08:00', close: '22:00' };
        return acc;
      }, {}),
  );
  const [facilities, setFacilities] = useState(initialFacilities.facilities);
  const [customFacilityInput, setCustomFacilityInput] = useState('');
  const [customFacilities, setCustomFacilities] = useState(
    initialFacilities.customFacilities,
  );

  const [photoCategory, setPhotoCategory] = useState('indoor');
  const [uploadedPhotos, setUploadedPhotos] = useState(() =>
    isEditMode ? hydrateUploadedPhotosForForm(editingPlace) : [],
  );
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [photoUploadError, setPhotoUploadError] = useState('');

  const [menuRecommendations, setMenuRecommendations] = useState(() =>
    isEditMode ? hydrateMenuRecommendationsForForm(editingPlace) : [],
  );
  const [uploadingMenuItemId, setUploadingMenuItemId] = useState(null);
  const [uploadedMenuBookPhotos, setUploadedMenuBookPhotos] = useState(() =>
    isEditMode ? hydrateMenuBookPhotosForForm(editingPlace) : [],
  );
  const [isUploadingMenuBook, setIsUploadingMenuBook] = useState(false);
  const [menuUploadError, setMenuUploadError] = useState('');

  const [contactPhone, setContactPhone] = useState(() =>
    isEditMode ? editingPlace?.contact_phone || '' : '',
  );
  const [instagram, setInstagram] = useState(() =>
    isEditMode ? editingPlace?.instagram || '' : '',
  );
  const [bookingUrl, setBookingUrl] = useState(() =>
    isEditMode ? editingPlace?.booking_url || '' : '',
  );
  const [requestPartnership, setRequestPartnership] = useState(
    () => mode === 'partnership',
  );
  const [picName, setPicName] = useState(() => user?.name || user?.full_name || '');
  const [picRole, setPicRole] = useState('');
  const [picEmail, setPicEmail] = useState(() => user?.email || '');
  const [legalDocNumber, setLegalDocNumber] = useState('');
  const [proofUrl, setProofUrl] = useState('');
  const [partnershipServices, setPartnershipServices] = useState([]);
  const [partnershipNotes, setPartnershipNotes] = useState('');
  const [agreementChecked, setAgreementChecked] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [successModalOpen, setSuccessModalOpen] = useState(false);
  const [submissionId, setSubmissionId] = useState('');
  const [submissionGamification, setSubmissionGamification] = useState(null);
  const [toastMessage, setToastMessage] = useState('');

  const isAnyUploadPending =
    isUploadingPhoto || Boolean(uploadingMenuItemId) || isUploadingMenuBook;

  const initialSnapshotRef = useRef(null);
  const currentFormSnapshot = useMemo(
    () =>
      JSON.stringify({
        name,
        categories: [...categories].sort(),
        priceRange,
        customPriceMin,
        customPriceMax,
        city,
        district,
        address,
        description,
        latitude,
        longitude,
        is24Hours,
        hoursMode,
        weekdayOpen,
        weekdayClose,
        weekendOpen,
        weekendClose,
        dailyHours,
        facilities: [...facilities].sort(),
        customFacilityInput,
        customFacilities,
        uploadedPhotos: uploadedPhotos.map((p) => ({
          url: p.url || '',
          category: p.category || '',
          isCover: Boolean(p.isCover),
        })),
        menuRecommendations: menuRecommendations.map((m) => ({
          name: m.name || '',
          price: m.price || '',
          priceRaw: m.priceRaw || '',
          category: m.category || '',
          image: m.image || '',
        })),
        uploadedMenuBookPhotos: uploadedMenuBookPhotos.map((p) => p.url || ''),
        contactPhone,
        instagram,
        bookingUrl,
        requestPartnership,
        picName,
        picRole,
        picEmail,
        legalDocNumber,
        proofUrl,
        partnershipServices: [...partnershipServices].sort(),
        partnershipNotes,
        agreementChecked,
      }),
    [
      name,
      categories,
      priceRange,
      customPriceMin,
      customPriceMax,
      city,
      district,
      address,
      description,
      latitude,
      longitude,
      is24Hours,
      hoursMode,
      weekdayOpen,
      weekdayClose,
      weekendOpen,
      weekendClose,
      dailyHours,
      facilities,
      customFacilityInput,
      customFacilities,
      uploadedPhotos,
      menuRecommendations,
      uploadedMenuBookPhotos,
      contactPhone,
      instagram,
      bookingUrl,
      requestPartnership,
      picName,
      picRole,
      picEmail,
      legalDocNumber,
      proofUrl,
      partnershipServices,
      partnershipNotes,
      agreementChecked,
    ],
  );

  useEffect(() => {
    if (initialSnapshotRef.current === null) {
      initialSnapshotRef.current = currentFormSnapshot;
    }

    const dirty =
      !isMissingEditTarget &&
      !successModalOpen &&
      (isAnyUploadPending || currentFormSnapshot !== initialSnapshotRef.current);

    onDirtyChange?.(dirty);

    if (!dirty) return undefined;

    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [
    currentFormSnapshot,
    isAnyUploadPending,
    isMissingEditTarget,
    successModalOpen,
    onDirtyChange,
  ]);

  useEffect(() => {
    return () => {
      onDirtyChange?.(false);
    };
  }, [onDirtyChange]);

  useEffect(() => {
    const trackedUrls = objectUrlsRef.current;
    return () => {
      for (const url of trackedUrls) {
        URL.revokeObjectURL(url);
      }
      trackedUrls.clear();
    };
  }, []);

  useEffect(() => {
    if (mode === 'partnership') {
      setRequestPartnership(true);
    }
  }, [mode]);

  const trackObjectUrl = (file) => {
    const objectUrl = URL.createObjectURL(file);
    objectUrlsRef.current.add(objectUrl);
    return objectUrl;
  };

  const releaseObjectUrl = (url) => {
    if (!url) return;
    if (objectUrlsRef.current.has(url)) {
      URL.revokeObjectURL(url);
      objectUrlsRef.current.delete(url);
    }
  };

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3000);
  };

  const effectiveCityOptions = useMemo(() => {
    if (!city) return DEFAULT_CITIES;
    const exists = DEFAULT_CITIES.some(
      (c) => c.name.toLowerCase() === city.toLowerCase(),
    );
    return exists ? DEFAULT_CITIES : [...DEFAULT_CITIES, { id: 'custom-city', name: city }];
  }, [city]);

  const effectiveDistrictOptions = useMemo(() => {
    if (!city) return [];
    const base = getDistrictsByCity(city);
    if (!district) return base;
    const exists = base.some(
      (d) => d.name.toLowerCase() === district.toLowerCase(),
    );
    return exists ? base : [...base, { id: 'custom-district', name: district }];
  }, [city, district]);

  const togglePartnershipService = (serviceId) => {
    setPartnershipServices((prev) =>
      prev.includes(serviceId)
        ? prev.filter((id) => id !== serviceId)
        : [...prev, serviceId],
    );
    if (fieldErrors.services) {
      setFieldErrors((prev) => ({ ...prev, services: null }));
    }
  };

  const handleToggleCategory = (catVal) => {
    setCategories((prev) =>
      prev.includes(catVal) ? prev.filter((c) => c !== catVal) : [...prev, catVal],
    );
    if (fieldErrors.categories) {
      setFieldErrors((prev) => ({ ...prev, categories: null }));
    }
  };

  const toggleFacility = (facilityId) => {
    setFacilities((prev) =>
      prev.includes(facilityId)
        ? prev.filter((id) => id !== facilityId)
        : [...prev, facilityId],
    );
    if (fieldErrors.facilities) {
      setFieldErrors((prev) => ({ ...prev, facilities: null }));
    }
  };

  const handleAddCustomFacility = () => {
    const trimmed = customFacilityInput.trim();
    if (trimmed && !customFacilities.includes(trimmed)) {
      setCustomFacilities([...customFacilities, trimmed]);
      setCustomFacilityInput('');
      showToast(`Fasilitas "${trimmed}" ditambahkan.`);
    }
  };

  const handleChangeDailyHour = (dayId, field, value) => {
    setDailyHours((prev) => ({
      ...prev,
      [dayId]: {
        ...(prev[dayId] || { isOpen: true, open: '08:00', close: '22:00' }),
        [field]: value,
      },
    }));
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
    showToast(`Jam diatur ke ${open} - ${close}`);
  };

  const handlePhotoUpload = async (e) => {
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
        throw new Error('Gagal mengunggah foto. Silakan coba lagi.');
      }
      const previewUrl = trackObjectUrl(file);
      const badgeText =
        photoCategory === 'indoor'
          ? 'Area Indoor'
          : photoCategory === 'outdoor'
            ? 'Area Outdoor'
            : 'Fasilitas';

      setUploadedPhotos((prev) => [
        ...prev,
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: file.name,
          category: photoCategory,
          badge: badgeText,
          isCover: prev.length === 0,
          url: uploadedUrl,
          previewUrl,
        },
      ]);
      if (fieldErrors.photos) {
        setFieldErrors((prev) => ({ ...prev, photos: null }));
      }
      showToast('Foto berhasil diunggah.');
    } catch (err) {
      const msg = err?.message || 'Gagal mengunggah foto. Silakan coba lagi.';
      setPhotoUploadError(msg);
      showToast(msg);
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleSetCoverPhoto = (photoId) => {
    setUploadedPhotos((prev) =>
      prev.map((p) => ({
        ...p,
        isCover: p.id === photoId,
      })),
    );
    showToast('Foto sampul utama diperbarui.');
  };

  const handleDeletePhoto = (photoId) => {
    setUploadedPhotos((prev) => {
      const target = prev.find((p) => p.id === photoId);
      if (target?.previewUrl) {
        releaseObjectUrl(target.previewUrl);
      }
      const filtered = prev.filter((p) => p.id !== photoId);
      if (filtered.length > 0 && !filtered.some((p) => p.isCover)) {
        filtered[0] = { ...filtered[0], isCover: true };
      }
      return filtered;
    });
    showToast('Foto berhasil dihapus.');
  };

  const handleAddMenuRecommendation = () => {
    setMenuRecommendations((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: '',
        price: '',
        priceRaw: '',
        category: 'kopi',
        image: '',
        previewUrl: '',
      },
    ]);
  };

  const handleRemoveMenuRecommendation = (id) => {
    setMenuRecommendations((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target?.previewUrl) {
        releaseObjectUrl(target.previewUrl);
      }
      return prev.filter((item) => item.id !== id);
    });
  };

  const handleUpdateMenuRecommendation = (id, field, value, rawValue) => {
    setMenuRecommendations((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const updated = { ...item, [field]: value };
        if (field === 'price' && rawValue !== undefined) {
          updated.priceRaw = rawValue;
        }
        return updated;
      }),
    );
  };

  const handleMenuPhotoUpload = async (itemId, e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setMenuUploadError('');
    try {
      validateImageFile(file);
    } catch (err) {
      const msg = err?.message || 'Berkas gambar menu tidak valid.';
      setMenuUploadError(msg);
      showToast(msg);
      return;
    }

    setUploadingMenuItemId(itemId);
    try {
      const res = await api.uploadImage(file, { folder: 'menus' });
      const uploadedUrl = res?.url;
      if (!uploadedUrl) {
        throw new Error('Gagal mengunggah foto menu. Silakan coba lagi.');
      }
      const previewUrl = trackObjectUrl(file);
      setMenuRecommendations((prev) =>
        prev.map((item) => {
          if (item.id !== itemId) return item;
          if (item.previewUrl) {
            releaseObjectUrl(item.previewUrl);
          }
          return { ...item, image: uploadedUrl, previewUrl };
        }),
      );
      showToast('Foto menu berhasil diunggah.');
    } catch (err) {
      const msg = err?.message || 'Gagal mengunggah foto menu. Silakan coba lagi.';
      setMenuUploadError(msg);
      showToast(msg);
    } finally {
      setUploadingMenuItemId(null);
    }
  };

  const handleRemoveMenuPhoto = (itemId) => {
    setMenuRecommendations((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        if (item.previewUrl) {
          releaseObjectUrl(item.previewUrl);
        }
        return { ...item, image: '', previewUrl: '' };
      }),
    );
  };

  const handleMenuBookPhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setMenuUploadError('');
    try {
      validateImageFile(file);
    } catch (err) {
      const msg = err?.message || 'Berkas foto buku menu tidak valid.';
      setMenuUploadError(msg);
      showToast(msg);
      return;
    }

    setIsUploadingMenuBook(true);
    try {
      const res = await api.uploadImage(file, { folder: 'menus' });
      const uploadedUrl = res?.url;
      if (!uploadedUrl) {
        throw new Error('Gagal mengunggah foto buku menu. Silakan coba lagi.');
      }
      const previewUrl = trackObjectUrl(file);
      setUploadedMenuBookPhotos((prev) => [
        ...prev,
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: file.name,
          url: uploadedUrl,
          previewUrl,
        },
      ]);
      showToast('Foto buku menu berhasil diunggah.');
    } catch (err) {
      const msg =
        err?.message || 'Gagal mengunggah foto buku menu. Silakan coba lagi.';
      setMenuUploadError(msg);
      showToast(msg);
    } finally {
      setIsUploadingMenuBook(false);
    }
  };

  const handleDeleteMenuBookPhoto = (photoId) => {
    setUploadedMenuBookPhotos((prev) => {
      const target = prev.find((p) => p.id === photoId);
      if (target?.previewUrl) {
        releaseObjectUrl(target.previewUrl);
      }
      return prev.filter((p) => p.id !== photoId);
    });
    showToast('Foto buku menu dihapus.');
  };

  const validateStep1 = () => {
    const errors = {};
    if (!name || name.trim().length < 3) {
      errors.name = 'Wajib diisi (minimal 3 karakter)';
    }
    if (!categories || categories.length === 0) {
      errors.categories = 'Wajib diisi (pilih minimal 1 kategori)';
    }
    if (!city || city.trim() === '') {
      errors.city = 'Wajib diisi (pilih kota / wilayah)';
    }
    if (!district || district.trim() === '') {
      errors.district = 'Wajib diisi (pilih kawasan / kecamatan)';
    }
    if (priceRange === 'custom') {
      const customPriceError = validateCustomPriceRange(customPriceMin, customPriceMax);
      if (customPriceError) {
        errors.priceRange = customPriceError;
      }
    }
    if (!address || address.trim().length < 8) {
      errors.address = 'Wajib diisi (minimal 8 karakter alamat lengkap)';
    }
    if (!parsePickerCoordinates(latitude, longitude)) {
      errors.coordinates =
        'Wajib diisi: klik Pilih di Peta atau klik Gunakan Lokasi Saya.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setTimeout(() => {
        if (errors.name && nameInputRef.current) {
          nameInputRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
          nameInputRef.current.focus();
        } else if (errors.categories && categorySectionRef.current) {
          categorySectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else if (errors.city && citySectionRef.current) {
          citySectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else if (errors.district && districtSectionRef.current) {
          districtSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else if (errors.priceRange && priceSectionRef.current) {
          priceSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else if (errors.address && addressInputRef.current) {
          addressInputRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
          addressInputRef.current.focus();
        } else if (errors.coordinates && mapSectionRef.current) {
          mapSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 40);
      showToast('Ada kolom wajib yang belum diisi.');
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    const errors = {};
    if (!is24Hours) {
      if (hoursMode === 'custom-days') {
        const hasAnyValidDay = DAYS_OF_WEEK.some((day) => {
          const entry = dailyHours[day.id];
          return entry?.isOpen && entry.open && entry.close;
        });
        if (!hasAnyValidDay) {
          errors.hours = 'Wajib diisi: aktifkan dan tentukan minimal satu jadwal hari buka.';
        }
      } else if (!weekdayOpen || !weekdayClose) {
        errors.hours = 'Wajib diisi: tentukan jam buka dan tutup tempat.';
      } else if (
        hoursMode === 'weekday-weekend' &&
        (!weekendOpen || !weekendClose)
      ) {
        errors.hours = 'Wajib diisi: tentukan jam buka dan tutup akhir pekan.';
      }
    }
    if (
      (!facilities || facilities.length === 0) &&
      (!customFacilities || customFacilities.length === 0)
    ) {
      errors.facilities = 'Wajib diisi: pilih minimal satu fasilitas tersedia.';
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      showToast('Lengkapi jam dan fasilitas terlebih dahulu.');
      return false;
    }
    return true;
  };

  const validateStep3 = () => {
    if (!uploadedPhotos || uploadedPhotos.length < 1) {
      setFieldErrors({ photos: 'Wajib diisi: unggah minimal 1 foto tempat.' });
      showToast('Unggah minimal 1 foto tempat untuk verifikasi.');
      return false;
    }
    return true;
  };

  const handleNextStep = () => {
    if (isAnyUploadPending) {
      showToast('Tunggu proses unggah gambar selesai terlebih dahulu.');
      return;
    }

    if (currentStep === 1 && !validateStep1()) return;
    if (currentStep === 2 && !validateStep2()) return;
    if (currentStep === 3 && !validateStep3()) return;

    setFieldErrors({});
    if (currentStep < totalSteps) {
      setCurrentStep((prev) => prev + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handlePrevStep = () => {
    setFieldErrors({});
    if (currentStep > 1) {
      setCurrentStep((prev) => prev - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSubmitToAdmin = async (e) => {
    e.preventDefault();
    if (isAnyUploadPending) {
      showToast('Tunggu proses unggah gambar selesai terlebih dahulu.');
      return;
    }

    if (isEditMode) {
      if (!validateStep1()) {
        setCurrentStep(1);
        return;
      }
      if (!validateStep2()) {
        setCurrentStep(2);
        return;
      }
      if (!validateStep3()) {
        setCurrentStep(3);
        return;
      }
    }

    if (priceRange === 'custom') {
      const customPriceError = validateCustomPriceRange(customPriceMin, customPriceMax);
      if (customPriceError) {
        setCurrentStep(1);
        setFieldErrors({ priceRange: customPriceError });
        showToast('Lengkapi rentang harga custom terlebih dahulu.');
        return;
      }
    }

    const parsedCoords = parsePickerCoordinates(latitude, longitude);
    if (!parsedCoords) {
      setCurrentStep(1);
      setFieldErrors({
        coordinates: 'Wajib diisi: pilih titik lokasi pada peta atau gunakan GPS.',
      });
      showToast('Titik lokasi pada peta wajib dipilih.');
      return;
    }

    if (isEditMode && isApprovedPartner && bookingUrl.trim() && !isValidHttpUrlForForm(bookingUrl.trim())) {
      setFieldErrors({
        bookingUrl: 'Format tautan harus diawali http:// atau https://.',
      });
      showToast('Periksa format tautan reservasi Anda.');
      return;
    }

    if (!agreementChecked) {
      setFieldErrors({ agreement: 'Wajib dicentang sebelum menyimpan.' });
      showToast('Setujui pernyataan keakuratan data terlebih dahulu.');
      return;
    }

    const canSubmitNewPartnership =
      !(isEditMode && (isApprovedPartner || existingPartnershipStatus === 'pending')) &&
      requestPartnership;

    if (canSubmitNewPartnership) {
      const partnerErrs = {};
      if (!picName || !picName.trim()) {
        partnerErrs.picName = 'Nama lengkap penanggung jawab wajib diisi.';
      }
      if (!contactPhone || contactPhone.trim().length < 8) {
        partnerErrs.contactPhone = 'Nomor WhatsApp aktif wajib diisi (minimal 8 digit).';
      }
      if (!picEmail || !picEmail.includes('@')) {
        partnerErrs.picEmail = 'Alamat email bisnis aktif wajib diisi.';
      }
      if (!partnershipServices || partnershipServices.length === 0) {
        partnerErrs.services = 'Pilih minimal satu layanan kemitraan yang diajukan.';
      }
      if (Object.keys(partnerErrs).length > 0) {
        setFieldErrors(partnerErrs);
        showToast('Lengkapi data berkas kemitraan terlebih dahulu.');
        return;
      }
    }

    setIsSubmitting(true);
    setSubmitError('');

    try {
      const coverPhoto = uploadedPhotos.find((p) => p.isCover) || uploadedPhotos[0];
      const uniqueCategories =
        Array.isArray(categories) && categories.length > 0
          ? Array.from(new Set(categories))
          : ['nongkrong'];
      const primaryCat = uniqueCategories[0] || 'nongkrong';
      const resolvedPriceRange = resolvePriceRangeLabel(
        priceRange,
        customPriceMin,
        customPriceMax,
      );

      const facilityLabels = facilities.map((f) => {
        const found = FACILITY_OPTIONS.find((opt) => opt.id === f);
        return found ? found.label : f;
      });
      const allFacilities = [...facilityLabels, ...customFacilities];

      const isCustomDays = hoursMode === 'custom-days' && !is24Hours;
      const customDaysPayload = isCustomDays
        ? DAYS_OF_WEEK.reduce((acc, day) => {
            const entry = dailyHours[day.id];
            acc[day.id] =
              entry?.isOpen && entry.open && entry.close
                ? `${entry.open} - ${entry.close}`
                : 'Tutup';
            return acc;
          }, {})
        : undefined;
      const firstOpenCustomDay = isCustomDays
        ? DAYS_OF_WEEK.map((d) => dailyHours[d.id]).find(
            (entry) => entry?.isOpen && entry.open && entry.close,
          )
        : null;

      const fullHoursStr = is24Hours
        ? 'Buka 24 Jam'
        : isCustomDays
          ? firstOpenCustomDay
            ? `Buka ${firstOpenCustomDay.open} - ${firstOpenCustomDay.close}`
            : 'Sesuai jadwal harian'
          : weekdayOpen && weekdayClose
            ? `Buka ${weekdayOpen} - ${weekdayClose}`
            : 'Sesuai info pengelola';

      const venuePhotos = uploadedPhotos.map((p) => p.url).filter(Boolean);

      const formattedMenus = menuRecommendations
        .filter((m) => m.name && m.name.trim() !== '')
        .map((m) => {
          const priceStr =
            m.price ||
            (m.priceRaw ? `Rp ${Number(m.priceRaw).toLocaleString('id-ID')}` : '');
          return {
            id: String(m.id),
            name: m.name.trim(),
            price: priceStr || 'Rp 20.000',
            category: m.category || 'kopi',
            image: m.image || '',
            desc: `Menu andalan di ${name.trim()}`,
          };
        });

      const menuImages = uploadedMenuBookPhotos.map((p) => p.url).filter(Boolean);

      const placePayload = {
        name: name.trim(),
        category: primaryCat,
        categories: uniqueCategories,
        address: address.trim(),
        city:
          district && city && district.toLowerCase() !== city.toLowerCase()
            ? `${district}, ${city}`
            : city || district || 'Bandung',
        latitude: parsedCoords.latitude,
        longitude: parsedCoords.longitude,
        coverImageUrl: coverPhoto?.url || venuePhotos[0] || undefined,
        priceRange: resolvedPriceRange,
        openStatus: fullHoursStr,
        description: description.trim(),
        facilities: allFacilities,
        openingHours: {
          is24Hours,
          mode: is24Hours ? '24-hours' : hoursMode,
          weekday: isCustomDays
            ? customDaysPayload?.senin && customDaysPayload.senin !== 'Tutup'
              ? customDaysPayload.senin
              : firstOpenCustomDay
                ? `${firstOpenCustomDay.open} - ${firstOpenCustomDay.close}`
                : null
            : weekdayOpen && weekdayClose
              ? `${weekdayOpen} - ${weekdayClose}`
              : null,
          weekend: isCustomDays
            ? customDaysPayload?.sabtu && customDaysPayload.sabtu !== 'Tutup'
              ? customDaysPayload.sabtu
              : null
            : weekendOpen && weekendClose
              ? `${weekendOpen} - ${weekendClose}`
              : null,
          ...(customDaysPayload ? { days: customDaysPayload } : {}),
        },
        recommendedMenu: formattedMenus[0]?.name || '',
        menus: formattedMenus,
        menuImages,
        venuePhotos,
        contactPhone: contactPhone.trim() || undefined,
        instagram: instagram.trim() || undefined,
        ...(isEditMode && isApprovedPartner ? { bookingUrl: bookingUrl.trim() } : {}),
        requestPartnership: canSubmitNewPartnership,
        ...(canSubmitNewPartnership
          ? {
              picName: picName.trim(),
              picRole: picRole || undefined,
              picEmail: picEmail.trim(),
              legalDoc: legalDocNumber.trim() || undefined,
              proofUrl: proofUrl.trim() || undefined,
              partnershipServices: partnershipServices.join(', '),
              partnershipNotes: partnershipNotes.trim() || undefined,
            }
          : {}),
      };

      if (isEditMode) {
        const updated = await api.updatePlace(editingPlace.id, {
          ...placePayload,
          contactPhone: contactPhone.trim(),
          instagram: instagram.trim(),
        });
        const successToast = isOwnerOrAdminEditing
          ? `Perubahan profil "${updated?.name || name.trim()}" berhasil disimpan.`
          : `Perubahan "${updated?.name || name.trim()}" disimpan dan menunggu review ulang Admin.`;
        onDirtyChange?.(false);
        onEditSuccess?.({
          updatedPlace: updated,
          returnContext: editReturnContext,
          toastMessage: successToast,
        });
        return;
      }

      const created = await api.createPlace(placePayload);

      if (created?.gamification && typeof updateUserData === 'function') {
        updateUserData({
          xpPoints: created.gamification.xpPoints,
          xp_points: created.gamification.xpPoints,
          pointsBalance: created.gamification.pointsBalance,
          points_balance: created.gamification.pointsBalance,
          ...(created.gamification.badgeId
            ? { badgeId: created.gamification.badgeId }
            : {}),
          ...(created.gamification.badge
            ? { badge: created.gamification.badge }
            : {}),
        });
      }

      if (onAddPlace) {
        onAddPlace(created);
      }

      const prefix = requestPartnership ? 'PTR' : 'ADM';
      setSubmissionId(
        created?.id
          ? `${prefix}-${String(created.id).slice(0, 6).toUpperCase()}`
          : `${prefix}-${Math.floor(100000 + Math.random() * 900000)}`,
      );
      setSubmissionGamification(created?.gamification || null);
      setSuccessModalOpen(true);
    } catch (err) {
      console.error('Error pengajuan tempat ke admin:', err);
      setSubmitError(
        err.message || 'Gagal mengirim data tempat. Silakan coba lagi.',
      );
      showToast('Pengajuan gagal terkirim. Silakan coba kembali.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isMissingEditTarget) {
    return (
      <div className="w-full bg-[#F8F8F6] min-h-screen text-[#242424] antialiased flex flex-col">
        <div className="max-w-[720px] w-full mx-auto px-4 py-16 text-center flex flex-col items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#d4e684]/40 text-[#181e00] flex items-center justify-center">
            <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
              edit_off
            </span>
          </div>
          <h1 className="text-xl font-extrabold text-[#242424]">
            Data Tempat untuk Diedit Tidak Tersedia
          </h1>
          <p className="text-xs text-[#6E6E6B] max-w-md leading-relaxed">
            Pilih tempat yang ingin Anda perbarui terlebih dahulu dari halaman Tempat Saya atau Portal Owner.
          </p>
          <button
            type="button"
            onClick={() =>
              onCancelEdit
                ? onCancelEdit(editReturnContext)
                : onNavigate?.('profile', { tab: 'tempat-saya' })
            }
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#242424] text-white text-xs font-bold hover:bg-black transition-colors cursor-pointer"
          >
            Kembali ke Tempat Saya
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full bg-[#F8F8F6] min-h-screen text-[#242424] antialiased flex flex-col overflow-x-clip selection:bg-[#d4e684] selection:text-[#181e00]">
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-50 bg-[#242424] text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 animate-in fade-in duration-150 border border-white/10 text-xs font-semibold max-w-[calc(100vw-3rem)]"
        >
          <span className="material-symbols-outlined text-[18px] text-[#d4e684]" aria-hidden="true">
            info
          </span>
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="max-w-[1120px] w-full mx-auto px-4 md:px-8 py-6 md:py-10 flex flex-col gap-6">
        {!isEditMode && (
          <nav aria-label="Breadcrumb" className="flex items-center flex-wrap gap-1.5 text-xs text-[#6E6E6B]">
            <button
              type="button"
              onClick={() => onNavigate && onNavigate('beranda')}
              className="hover:text-[#242424] transition-colors cursor-pointer"
            >
              Beranda
            </button>
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
              chevron_right
            </span>
            {requestPartnership ? (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate && onNavigate('partnership')}
                  className="hover:text-[#242424] transition-colors cursor-pointer"
                >
                  Kemitraan
                </button>
                <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                  chevron_right
                </span>
                <span className="text-[#242424] font-semibold">Tambah Tempat &amp; Kemitraan</span>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate && onNavigate('explore')}
                  className="hover:text-[#242424] transition-colors cursor-pointer"
                >
                  Katalog
                </button>
                <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                  chevron_right
                </span>
                <span className="text-[#242424] font-semibold">Tambah Tempat</span>
              </>
            )}
          </nav>
        )}

        <div className="pb-3 border-b border-[#E8E8E4]">
          {isEditMode ? (
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#181e00] bg-[#d4e684] px-2.5 py-0.5 rounded-full inline-flex items-center gap-1">
                <span className="material-symbols-outlined text-[12px]" aria-hidden="true">
                  {isApprovedPartner ? 'verified' : 'edit_note'}
                </span>
                <span>
                  {isApprovedPartner
                    ? 'Edit Profil Mitra Resmi'
                    : isAdmin
                      ? 'Edit Data Tempat (Admin)'
                      : 'Edit Data Tempat Kontribusi'}
                </span>
              </span>
            </div>
          ) : (
            requestPartnership && (
              <div className="flex items-center gap-2 mb-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#181e00] bg-[#d4e684] px-2.5 py-0.5 rounded-full inline-flex items-center gap-1">
                  <span className="material-symbols-outlined text-[12px]" aria-hidden="true">
                    verified
                  </span>
                  <span>Pendaftaran &amp; Kemitraan Resmi</span>
                </span>
              </div>
            )
          )}
          <h1 className="text-2xl md:text-3xl font-extrabold text-[#242424] tracking-tight">
            {isEditMode
              ? `Edit Tempat: ${editingPlace?.name || name || 'Tempat'}`
              : requestPartnership
                ? 'Tambah Tempat & Pengajuan Kemitraan'
                : 'Tambah Rekomendasi Tempat'}
          </h1>
          {isEditMode && !isOwnerOrAdminEditing && (
            <div className="mt-3 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
              <span className="material-symbols-outlined text-amber-700 text-[18px] shrink-0 mt-0.5" aria-hidden="true">
                admin_panel_settings
              </span>
              <span className="leading-relaxed">
                <strong>Catatan Moderasi:</strong> Setelah perubahan disimpan, status tempat akan menjadi{' '}
                <strong>Menunggu Review</strong> dan ditinjau ulang oleh Admin pNongki! sebelum tampil di katalog publik.
              </span>
            </div>
          )}
        </div>

        <nav aria-label="Tahapan formulir" className="w-full py-1">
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
                      onClick={() => {
                        if (isEditMode) {
                          setFieldErrors({});
                          setCurrentStep(s.step);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                          return;
                        }
                        if (s.step < currentStep) {
                          setCurrentStep(s.step);
                        } else if (s.step > currentStep) {
                          handleNextStep();
                        }
                      }}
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

        {submitError && (
          <div
            role="alert"
            className="p-4 rounded-2xl bg-red-50 border border-red-300 text-red-800 flex items-center gap-3 text-xs font-medium"
          >
            <span className="material-symbols-outlined text-[20px] text-red-600" aria-hidden="true">
              error
            </span>
            <span>{submitError}</span>
          </div>
        )}

        <form onSubmit={handleSubmitToAdmin} className="flex flex-col gap-6">
          {currentStep === 1 && (
            <TambahTempatStep1
              name={name}
              setName={setName}
              nameInputRef={nameInputRef}
              categories={categories}
              handleToggleCategory={handleToggleCategory}
              categorySectionRef={categorySectionRef}
              city={city}
              setCity={setCity}
              cityOptions={effectiveCityOptions}
              citySectionRef={citySectionRef}
              district={district}
              setDistrict={setDistrict}
              districtOptions={effectiveDistrictOptions}
              districtSectionRef={districtSectionRef}
              priceRange={priceRange}
              setPriceRange={setPriceRange}
              customPriceMin={customPriceMin}
              setCustomPriceMin={setCustomPriceMin}
              customPriceMax={customPriceMax}
              setCustomPriceMax={setCustomPriceMax}
              priceSectionRef={priceSectionRef}
              address={address}
              setAddress={setAddress}
              addressInputRef={addressInputRef}
              description={description}
              setDescription={setDescription}
              latitude={latitude}
              setLatitude={setLatitude}
              longitude={longitude}
              setLongitude={setLongitude}
              mapSectionRef={mapSectionRef}
              fieldErrors={fieldErrors}
              setFieldErrors={setFieldErrors}
              showToast={showToast}
            />
          )}

          {currentStep === 2 && (
            <TambahTempatStep2
              is24Hours={is24Hours}
              setIs24Hours={setIs24Hours}
              hoursMode={hoursMode}
              setHoursMode={setHoursMode}
              weekdayOpen={weekdayOpen}
              setWeekdayOpen={setWeekdayOpen}
              weekdayClose={weekdayClose}
              setWeekdayClose={setWeekdayClose}
              weekendOpen={weekendOpen}
              setWeekendOpen={setWeekendOpen}
              weekendClose={weekendClose}
              setWeekendClose={setWeekendClose}
              dailyHours={dailyHours}
              onChangeDailyHour={handleChangeDailyHour}
              applyHourPreset={applyHourPreset}
              facilities={facilities}
              toggleFacility={toggleFacility}
              customFacilityInput={customFacilityInput}
              setCustomFacilityInput={setCustomFacilityInput}
              handleAddCustomFacility={handleAddCustomFacility}
              customFacilities={customFacilities}
              setCustomFacilities={setCustomFacilities}
              fieldErrors={fieldErrors}
              showToast={showToast}
            />
          )}

          {currentStep === 3 && (
            <TambahTempatStep3
              photoCategory={photoCategory}
              setPhotoCategory={setPhotoCategory}
              uploadedPhotos={uploadedPhotos}
              handlePhotoUpload={handlePhotoUpload}
              handleSetCoverPhoto={handleSetCoverPhoto}
              handleDeletePhoto={handleDeletePhoto}
              isUploadingPhoto={isUploadingPhoto}
              photoUploadError={photoUploadError}
              fieldErrors={fieldErrors}
            />
          )}

          {currentStep === 4 && (
            <TambahTempatStep4
              menuRecommendations={menuRecommendations}
              handleAddMenuRecommendation={handleAddMenuRecommendation}
              handleRemoveMenuRecommendation={handleRemoveMenuRecommendation}
              handleUpdateMenuRecommendation={handleUpdateMenuRecommendation}
              handleMenuPhotoUpload={handleMenuPhotoUpload}
              handleRemoveMenuPhoto={handleRemoveMenuPhoto}
              uploadingMenuItemId={uploadingMenuItemId}
              uploadedMenuBookPhotos={uploadedMenuBookPhotos}
              handleMenuBookPhotoUpload={handleMenuBookPhotoUpload}
              handleDeleteMenuBookPhoto={handleDeleteMenuBookPhoto}
              isUploadingMenuBook={isUploadingMenuBook}
              menuUploadError={menuUploadError}
              contactPhone={contactPhone}
              setContactPhone={setContactPhone}
              instagram={instagram}
              setInstagram={setInstagram}
              requestPartnership={requestPartnership}
              setRequestPartnership={setRequestPartnership}
              onNavigate={onNavigate}
              partnershipServices={partnershipServices}
              togglePartnershipService={togglePartnershipService}
              picName={picName}
              setPicName={setPicName}
              picRole={picRole}
              setPicRole={setPicRole}
              picEmail={picEmail}
              setPicEmail={setPicEmail}
              legalDocNumber={legalDocNumber}
              setLegalDocNumber={setLegalDocNumber}
              proofUrl={proofUrl}
              setProofUrl={setProofUrl}
              partnershipNotes={partnershipNotes}
              setPartnershipNotes={setPartnershipNotes}
              agreementChecked={agreementChecked}
              setAgreementChecked={setAgreementChecked}
              fieldErrors={fieldErrors}
              setFieldErrors={setFieldErrors}
              isEditMode={isEditMode}
              isApprovedPartner={isApprovedPartner}
              existingPartnershipStatus={existingPartnershipStatus}
              isOwnerOrAdminEditing={isOwnerOrAdminEditing}
              bookingUrl={bookingUrl}
              setBookingUrl={setBookingUrl}
            />
          )}

          <div className="p-4 rounded-2xl bg-white border border-[#E8E8E4] flex flex-wrap items-center justify-between gap-3 shadow-xs">
            <div>
              {currentStep > 1 ? (
                <button
                  type="button"
                  onClick={handlePrevStep}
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
                  onClick={() => {
                    if (isEditMode) {
                      if (onCancelEdit) {
                        onCancelEdit(editReturnContext);
                      } else if (onNavigate) {
                        onNavigate(editReturnContext?.returnPage || 'profile', {
                          tab: editReturnContext?.returnTab || 'tempat-saya',
                        });
                      }
                      return;
                    }
                    if (onNavigate) onNavigate('explore');
                  }}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl text-xs font-bold text-[#6E6E6B] hover:text-[#242424] transition-colors cursor-pointer"
                >
                  Batal
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              {currentStep < totalSteps ? (
                <button
                  type="button"
                  onClick={handleNextStep}
                  disabled={isAnyUploadPending}
                  className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#242424] text-white hover:bg-black text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50 active:scale-98 shadow-sm"
                >
                  <span>Lanjut Tahap {currentStep + 1}</span>
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    arrow_forward
                  </span>
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={isSubmitting || isAnyUploadPending}
                  className="min-h-[44px] px-6 sm:px-7 py-3 rounded-xl bg-[#242424] text-white hover:bg-black text-xs font-bold transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50 shadow-sm active:scale-98"
                >
                  {isSubmitting ? (
                    <>
                      <span
                        className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"
                        aria-hidden="true"
                      ></span>
                      <span>
                        {isEditMode ? 'Menyimpan Perubahan...' : 'Mengirimkan ke Admin...'}
                      </span>
                    </>
                  ) : (
                    <>
                      <span>{isEditMode ? 'Simpan Perubahan' : 'Kirim'}</span>
                      <span
                        className="material-symbols-outlined text-[16px] text-[#d4e684]"
                        aria-hidden="true"
                      >
                        {isEditMode ? 'save' : 'send'}
                      </span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </form>
      </div>

      <TambahTempatSuccessModal
        isOpen={successModalOpen}
        onClose={() => setSuccessModalOpen(false)}
        requestPartnership={requestPartnership}
        name={name}
        submissionId={submissionId}
        gamification={submissionGamification}
        isAdmin={isAdmin}
        onNavigate={onNavigate}
      />
    </div>
  );
}
