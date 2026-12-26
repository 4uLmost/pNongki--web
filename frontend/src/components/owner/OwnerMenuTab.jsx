import React, { useEffect, useId, useRef, useState } from 'react';
import { api, validateImageFile } from '../../lib/api';

const MENU_CATEGORY_OPTIONS = [
  { value: 'kopi', label: 'Kopi & Minuman' },
  { value: 'makanan', label: 'Makanan Utama' },
  { value: 'pastry', label: 'Pastry & Cemilan' },
  { value: 'lainnya', label: 'Lainnya' },
];

const CATEGORY_LABELS = Object.fromEntries(
  MENU_CATEGORY_OPTIONS.map((item) => [item.value, item.label]),
);

function hydrateMenuItems(place) {
  const raw = Array.isArray(place?.menus) ? place.menus : [];
  return raw.map((item, idx) => ({
    id: String(item.id || `menu-${idx + 1}`),
    name: String(item.name || '').trim(),
    category: CATEGORY_LABELS[item.category] ? item.category : 'kopi',
    price: String(item.price || '').trim(),
    desc: String(item.desc || '').trim(),
    image: String(item.image || '').trim(),
    isRecommended: Boolean(item.isRecommended || item.tag === 'Rekomendasi'),
  }));
}

function hydrateMenuBooks(place) {
  const raw = Array.isArray(place?.menu_images) ? place.menu_images : [];
  return raw
    .map((entry, idx) => {
      const url = String(
        typeof entry === 'object' ? entry?.url || entry?.image || '' : entry || '',
      ).trim();
      return url
        ? {
            id: `book-${idx}-${url.slice(-8)}`,
            url,
            name: `Lembar Menu #${idx + 1}`,
          }
        : null;
    })
    .filter(Boolean);
}

const EMPTY_FORM = {
  name: '',
  category: 'kopi',
  priceDigits: '',
  desc: '',
  image: '',
  isRecommended: false,
};

export default function OwnerMenuTab({ currentPlace, onPlaceSaved, showToast }) {
  const [menuItems, setMenuItems] = useState(() => hydrateMenuItems(currentPlace));
  const [menuBooks, setMenuBooks] = useState(() => hydrateMenuBooks(currentPlace));
  const [editingId, setEditingId] = useState(null);
  const [formState, setFormState] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [actionError, setActionError] = useState('');
  const [isPersisting, setIsPersisting] = useState(false);
  const [isUploadingItemImg, setIsUploadingItemImg] = useState(false);
  const [isUploadingBookImg, setIsUploadingBookImg] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [failedImageIds, setFailedImageIds] = useState(() => new Set());

  const formId = useId();
  const nameInputRef = useRef(null);
  const itemFileId = useId();
  const bookFileId = useId();
  const deleteDialogRef = useRef(null);

  useEffect(() => {
    const dialog = deleteDialogRef.current;
    if (!dialog) return;
    if (deleteTarget) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [deleteTarget]);

  const persistMenuState = async ({
    nextItems,
    nextBooks,
    successMessage,
    onSuccess,
  }) => {
    setIsPersisting(true);
    setActionError('');
    try {
      const updated = await api.updatePlace(currentPlace.id, {
        menus: nextItems,
        menuImages: nextBooks.map((book) => book.url),
      });
      setMenuItems(hydrateMenuItems(updated));
      setMenuBooks(hydrateMenuBooks(updated));
      onPlaceSaved?.(updated);
      onSuccess?.();
      showToast(successMessage);
    } catch (err) {
      const msg = err?.message || 'Gagal menyimpan pembaruan menu.';
      setActionError(msg);
      showToast(msg);
    } finally {
      setIsPersisting(false);
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setFormState(EMPTY_FORM);
    setFormError('');
  };

  const handleStartEdit = (item) => {
    setEditingId(item.id);
    setFormState({
      name: item.name,
      category: item.category || 'kopi',
      priceDigits: String(item.price || '').replace(/\D/g, ''),
      desc: item.desc || '',
      image: item.image || '',
      isRecommended: Boolean(item.isRecommended),
    });
    setFormError('');
    setActionError('');
    nameInputRef.current?.focus();
  };

  const handleUploadItemImage = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setActionError('');
    try {
      validateImageFile(file);
    } catch (err) {
      const msg = err?.message || 'Berkas foto menu tidak valid.';
      setActionError(msg);
      showToast(msg);
      return;
    }

    setIsUploadingItemImg(true);
    try {
      const res = await api.uploadImage(file, { folder: 'menus' });
      if (!res?.url) {
        throw new Error('URL foto menu dari Cloudflare R2 tidak tersedia.');
      }
      setFormState((prev) => ({ ...prev, image: res.url }));
      showToast('Foto menu diunggah ke Cloudflare R2.');
    } catch (err) {
      const msg = err?.message || 'Gagal mengunggah foto menu.';
      setActionError(msg);
      showToast(msg);
    } finally {
      setIsUploadingItemImg(false);
    }
  };

  const handleSubmitForm = async (e) => {
    e.preventDefault();
    if (isUploadingItemImg || isPersisting) return;

    const cleanName = formState.name.trim();
    if (!cleanName) {
      setFormError('Nama menu wajib diisi.');
      nameInputRef.current?.focus();
      return;
    }

    const formattedPrice = formState.priceDigits
      ? `Rp ${Number(formState.priceDigits).toLocaleString('id-ID')}`
      : 'Rp 0';

    const itemPayload = {
      id: editingId || `menu-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      category: formState.category || 'kopi',
      price: formattedPrice,
      desc: formState.desc.trim(),
      image: formState.image.trim(),
      isRecommended: Boolean(formState.isRecommended),
    };

    const nextItems = editingId
      ? menuItems.map((item) => (item.id === editingId ? itemPayload : item))
      : [itemPayload, ...menuItems];

    await persistMenuState({
      nextItems,
      nextBooks: menuBooks,
      successMessage: editingId
        ? 'Perubahan item menu tersimpan ke database.'
        : 'Item menu baru ditambahkan ke daftar menu.',
      onSuccess: resetForm,
    });
  };

  const handleToggleRecommendation = async (targetItem) => {
    if (isPersisting) return;
    const nextItems = menuItems.map((item) =>
      item.id === targetItem.id
        ? { ...item, isRecommended: !item.isRecommended }
        : item,
    );
    await persistMenuState({
      nextItems,
      nextBooks: menuBooks,
      successMessage: !targetItem.isRecommended
        ? `"${targetItem.name}" ditandai sebagai menu rekomendasi.`
        : `Tanda rekomendasi pada "${targetItem.name}" dilepas.`,
    });
  };

  const handleConfirmDeleteItem = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    const nextItems = menuItems.filter((item) => item.id !== target.id);
    await persistMenuState({
      nextItems,
      nextBooks: menuBooks,
      successMessage: `Menu "${target.name}" telah dihapus.`,
      onSuccess: () => {
        if (editingId === target.id) {
          resetForm();
        }
      },
    });
  };

  const handleUploadBookPhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setActionError('');
    try {
      validateImageFile(file);
    } catch (err) {
      const msg = err?.message || 'Berkas buku menu tidak valid.';
      setActionError(msg);
      showToast(msg);
      return;
    }

    setIsUploadingBookImg(true);
    try {
      const res = await api.uploadImage(file, { folder: 'menus' });
      if (!res?.url) {
        throw new Error('URL foto buku menu dari Cloudflare R2 tidak tersedia.');
      }
      const nextBooks = [
        ...menuBooks,
        {
          id: `book-${Date.now()}`,
          url: res.url,
          name: file.name,
        },
      ];
      await persistMenuState({
        nextItems: menuItems,
        nextBooks,
        successMessage: 'Foto buku menu berhasil diunggah dan disimpan.',
      });
    } catch (err) {
      const msg = err?.message || 'Gagal mengunggah foto buku menu.';
      setActionError(msg);
      showToast(msg);
    } finally {
      setIsUploadingBookImg(false);
    }
  };

  const handleDeleteBookPhoto = async (bookId) => {
    if (isPersisting) return;
    const nextBooks = menuBooks.filter((book) => book.id !== bookId);
    await persistMenuState({
      nextItems: menuItems,
      nextBooks,
      successMessage: 'Foto buku menu berhasil dihapus.',
    });
  };

  return (
    <div className="flex flex-col gap-6">
      {actionError && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs font-semibold flex items-start gap-2"
        >
          <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5" aria-hidden="true">
            error
          </span>
          <span>{actionError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          id={formId}
          noValidate
          onSubmit={handleSubmitForm}
          aria-label={editingId ? 'Ubah item menu' : 'Tambah item menu baru'}
          className="lg:col-span-5 bg-surface-card rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-border-hairline flex flex-col gap-4"
        >
          <div className="pb-3 border-b border-border-hairline flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-on-surface">
                {editingId ? 'Ubah Item Menu' : 'Tambah Menu Baru'}
              </h2>
              <p className="text-xs text-charcoal-subtle mt-0.5">
                Unggah foto menu via Cloudflare R2 dan tandai menu andalan Anda.
              </p>
            </div>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="min-h-[44px] px-3.5 rounded-lg border border-border-hairline text-xs font-bold text-on-surface hover:border-on-surface"
              >
                Batal
              </button>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${formId}-name`} className="text-xs font-bold text-on-surface">
              Nama Menu <span aria-hidden="true" className="text-error">*</span>
            </label>
            <input
              ref={nameInputRef}
              id={`${formId}-name`}
              type="text"
              required
              maxLength={100}
              value={formState.name}
              aria-invalid={formError ? 'true' : 'false'}
              aria-describedby={formError ? `${formId}-err` : undefined}
              onChange={(e) => {
                setFormState((prev) => ({ ...prev, name: e.target.value }));
                if (formError) setFormError('');
              }}
              placeholder="Contoh: Es Kopi Susu Gula Aren"
              className={`min-h-[44px] w-full rounded-xl px-3.5 py-2.5 text-sm sm:text-xs font-semibold bg-surface-card text-on-surface border focus:outline-none focus:border-on-surface ${
                formError ? 'border-error bg-red-50' : 'border-border-hairline'
              }`}
            />
            {formError && (
              <p id={`${formId}-err`} className="text-xs text-error font-semibold flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px]" aria-hidden="true">error</span>
                <span>{formError}</span>
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${formId}-cat`} className="text-xs font-bold text-on-surface">
                Kategori Menu
              </label>
              <select
                id={`${formId}-cat`}
                value={formState.category}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, category: e.target.value }))
                }
                className="min-h-[44px] w-full rounded-xl px-3 py-2 text-xs font-semibold bg-surface-card text-on-surface border border-border-hairline focus:outline-none focus:border-on-surface"
              >
                {MENU_CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${formId}-price`} className="text-xs font-bold text-on-surface">
                Harga (Rp)
              </label>
              <div className="relative flex items-center">
                <span className="absolute left-3 text-xs font-bold text-charcoal-subtle pointer-events-none">
                  Rp
                </span>
                <input
                  id={`${formId}-price`}
                  type="text"
                  inputMode="numeric"
                  value={formState.priceDigits}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      priceDigits: e.target.value.replace(/\D/g, ''),
                    }))
                  }
                  placeholder="22000"
                  className="min-h-[44px] w-full rounded-xl pl-9 pr-3 py-2 text-sm sm:text-xs font-semibold bg-surface-card text-on-surface border border-border-hairline focus:outline-none focus:border-on-surface tabular-nums"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${formId}-desc`} className="text-xs font-bold text-on-surface">
              Catatan Singkat Menu (Opsional)
            </label>
            <input
              id={`${formId}-desc`}
              type="text"
              maxLength={300}
              value={formState.desc}
              onChange={(e) =>
                setFormState((prev) => ({ ...prev, desc: e.target.value }))
              }
              placeholder="Contoh: Espresso blend Arabika dengan susu oat"
              className="min-h-[44px] w-full rounded-xl px-3.5 py-2 text-sm sm:text-xs bg-surface-card text-on-surface border border-border-hairline focus:outline-none focus:border-on-surface"
            />
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-xs font-bold text-on-surface">Foto Item Menu (Opsional)</span>
            <div className="flex items-center gap-3">
              {formState.image ? (
                <div className="w-16 h-16 rounded-xl overflow-hidden border border-border-hairline bg-surface-container shrink-0">
                  <img
                    src={formState.image}
                    alt={formState.name || 'Preview menu'}
                    width={64}
                    height={64}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="w-16 h-16 rounded-xl border border-dashed border-border-hairline bg-surface-container-low flex items-center justify-center text-charcoal-subtle shrink-0">
                  <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                    local_cafe
                  </span>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <label
                  htmlFor={itemFileId}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl border border-border-hairline bg-surface-container-low hover:border-on-surface text-xs font-bold text-on-surface inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <input
                    id={itemFileId}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={isUploadingItemImg}
                    onChange={handleUploadItemImage}
                    className="sr-only"
                  />
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    {isUploadingItemImg ? 'progress_activity' : 'add_a_photo'}
                  </span>
                  <span>{isUploadingItemImg ? 'Mengunggah...' : 'Unggah Foto'}</span>
                </label>

                {formState.image && (
                  <button
                    type="button"
                    onClick={() => setFormState((prev) => ({ ...prev, image: '' }))}
                    className="min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold text-error hover:bg-red-50"
                  >
                    Hapus Foto
                  </button>
                )}
              </div>
            </div>
          </div>

          <label className="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-border-hairline flex items-center gap-2.5 cursor-pointer text-xs font-bold text-on-surface">
            <input
              type="checkbox"
              checked={formState.isRecommended}
              onChange={(e) =>
                setFormState((prev) => ({ ...prev, isRecommended: e.target.checked }))
              }
              className="w-4 h-4 accent-[#242424] cursor-pointer"
            />
            <span>Tandai sebagai Menu Rekomendasi</span>
          </label>

          <button
            type="submit"
            disabled={isPersisting || isUploadingItemImg}
            className="min-h-[44px] w-full py-2.5 px-4 rounded-xl bg-inverse-surface hover:bg-black text-inverse-on-surface text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {editingId ? 'save' : 'add'}
            </span>
            <span>
              {isPersisting
                ? 'Menyimpan...'
                : editingId
                  ? 'Simpan Perubahan Menu'
                  : 'Tambahkan ke Daftar Menu'}
            </span>
          </button>
        </form>

        <div className="lg:col-span-7 flex flex-col gap-6">
          <section className="bg-surface-card rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-border-hairline flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-border-hairline">
              <div>
                <h2 className="text-base font-bold text-on-surface">Daftar Menu Aktif</h2>
                <p className="text-xs text-charcoal-subtle mt-0.5">
                  Item menu di bawah tampil pada tab Menu halaman detail tempat.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-primary-container text-on-primary-fixed text-xs font-bold tabular-nums shrink-0">
                {menuItems.length} Item
              </span>
            </div>

            {menuItems.length === 0 ? (
              <div className="py-10 px-6 rounded-2xl border border-dashed border-border-hairline bg-surface-container-low text-center flex flex-col items-center gap-2">
                <span className="material-symbols-outlined text-[32px] text-charcoal-subtle" aria-hidden="true">
                  restaurant_menu
                </span>
                <p className="text-xs font-bold text-on-surface">
                  Belum ada item menu yang ditambahkan.
                </p>
                <p className="text-[11px] text-charcoal-subtle max-w-sm">
                  Gunakan formulir di sebelah untuk menambah menu makanan, minuman, atau pastry.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-border-hairline">
                {menuItems.map((item) => {
                  const isBroken = !item.image || failedImageIds.has(item.id);
                  return (
                    <li
                      key={item.id}
                      className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-start sm:items-center gap-3 min-w-0">
                        <div className="w-14 h-14 rounded-xl overflow-hidden border border-border-hairline bg-surface-container-low flex items-center justify-center shrink-0">
                          {isBroken ? (
                            <span className="material-symbols-outlined text-[22px] text-charcoal-subtle" aria-hidden="true">
                              {item.category === 'makanan'
                                ? 'lunch_dining'
                                : item.category === 'pastry'
                                  ? 'bakery_dining'
                                  : 'local_cafe'}
                            </span>
                          ) : (
                            <img
                              src={item.image}
                              alt={item.name}
                              width={56}
                              height={56}
                              loading="lazy"
                              onError={() =>
                                setFailedImageIds((prev) => new Set([...prev, item.id]))
                              }
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-bold text-on-surface break-words">
                              {item.name}
                            </span>
                            {item.isRecommended && (
                              <span className="px-2 py-0.5 rounded-md bg-primary-container text-on-primary-fixed text-[10px] font-bold">
                                Rekomendasi
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-xs text-charcoal-subtle mt-0.5 flex-wrap">
                            <span className="font-bold text-on-surface tabular-nums">
                              {item.price}
                            </span>
                            <span aria-hidden="true">/</span>
                            <span>{CATEGORY_LABELS[item.category] || 'Lainnya'}</span>
                          </div>
                          {item.desc && (
                            <p className="text-[11px] text-charcoal-subtle mt-1 line-clamp-1">
                              {item.desc}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={isPersisting}
                          aria-pressed={item.isRecommended}
                          aria-label={
                            item.isRecommended
                              ? `Hapus rekomendasi ${item.name}`
                              : `Tandai rekomendasi ${item.name}`
                          }
                          onClick={() => handleToggleRecommendation(item)}
                          className={`min-h-[44px] px-2.5 py-1.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 transition-colors disabled:opacity-50 ${
                            item.isRecommended
                              ? 'bg-primary-container border-on-surface text-on-primary-fixed'
                              : 'bg-surface-card border-border-hairline text-charcoal-subtle hover:text-on-surface hover:border-on-surface'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                            star
                          </span>
                          <span>Rekomendasi</span>
                        </button>

                        <button
                          type="button"
                          disabled={isPersisting}
                          aria-label={`Edit menu ${item.name}`}
                          onClick={() => handleStartEdit(item)}
                          className="min-h-[44px] px-3.5 py-1.5 rounded-xl border border-border-hairline bg-surface-card hover:border-on-surface text-xs font-bold text-on-surface disabled:opacity-50"
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          disabled={isPersisting}
                          aria-label={`Hapus menu ${item.name}`}
                          onClick={() => setDeleteTarget(item)}
                          className="min-w-[44px] min-h-[44px] rounded-xl border border-border-hairline bg-surface-card hover:bg-red-50 hover:border-red-300 text-charcoal-subtle hover:text-error flex items-center justify-center disabled:opacity-50"
                        >
                          <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                            delete
                          </span>
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="bg-surface-card rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-border-hairline flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-border-hairline">
              <div>
                <h2 className="text-base font-bold text-on-surface">Foto Lembar Buku Menu (R2)</h2>
                <p className="text-xs text-charcoal-subtle mt-0.5">
                  Unggah foto buku menu fisik agar pengunjung dapat memperbesar daftar lengkap.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-surface-container-low border border-border-hairline text-xs font-bold tabular-nums shrink-0">
                {menuBooks.length} Lembar
              </span>
            </div>

            <label
              htmlFor={bookFileId}
              className={`min-h-[96px] p-4 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center text-center gap-1.5 transition-colors ${
                isUploadingBookImg
                  ? 'border-on-surface bg-surface-container-low cursor-wait opacity-80'
                  : 'border-border-hairline hover:border-on-surface bg-surface-container-low cursor-pointer'
              }`}
            >
              <input
                id={bookFileId}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={isUploadingBookImg || isPersisting}
                onChange={handleUploadBookPhoto}
                className="sr-only"
              />
              <span className="material-symbols-outlined text-[22px] text-on-surface" aria-hidden="true">
                {isUploadingBookImg ? 'progress_activity' : 'menu_book'}
              </span>
              <span className="text-xs font-bold text-on-surface">
                {isUploadingBookImg
                  ? 'Mengunggah buku menu ke Cloudflare R2...'
                  : 'Unggah Foto Lembar Buku Menu'}
              </span>
            </label>

            {menuBooks.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {menuBooks.map((book) => (
                  <div
                    key={book.id}
                    className="rounded-xl overflow-hidden border border-border-hairline bg-surface-container-low flex flex-col"
                  >
                    <div className="aspect-[16/10] w-full bg-surface-container overflow-hidden">
                      <img
                        src={book.url}
                        alt={book.name}
                        width={320}
                        height={200}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-2 flex items-center justify-between gap-2 bg-surface-card border-t border-border-hairline">
                      <span className="text-[11px] font-semibold text-on-surface truncate">
                        {book.name}
                      </span>
                      <button
                        type="button"
                        disabled={isPersisting}
                        aria-label={`Hapus ${book.name}`}
                        onClick={() => handleDeleteBookPhoto(book.id)}
                        className="min-w-[44px] min-h-[44px] rounded-lg text-charcoal-subtle hover:text-error hover:bg-red-50 flex items-center justify-center shrink-0"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          delete
                        </span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      <dialog
        ref={deleteDialogRef}
        closedby="any"
        aria-labelledby="delete-menu-title"
        onClick={(e) => {
          if (e.target === deleteDialogRef.current) {
            setDeleteTarget(null);
          }
        }}
        onClose={() => setDeleteTarget(null)}
        className="pnongki-popup-dialog m-auto max-w-md w-[calc(100%-2rem)] p-0 overflow-hidden rounded-3xl"
      >
        <div className="bg-surface-card rounded-3xl p-6 border border-border-hairline shadow-2xl flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <h1 id="delete-menu-title" className="text-base font-extrabold text-on-surface">
              Hapus Item Menu?
            </h1>
            <button
              type="button"
              aria-label="Tutup dialog konfirmasi hapus menu"
              onClick={() => setDeleteTarget(null)}
              className="min-w-[44px] min-h-[44px] -mt-2 -mr-2 rounded-full text-charcoal-subtle hover:text-on-surface hover:bg-surface-container flex items-center justify-center"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
            </button>
          </div>
          <p className="text-xs text-charcoal-subtle leading-relaxed">
            Menu <strong className="text-on-surface">{deleteTarget?.name}</strong> akan dihapus permanen dari daftar menu tempat ini.
          </p>
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              autoFocus
              onClick={() => setDeleteTarget(null)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-border-hairline bg-surface-card hover:border-on-surface text-xs font-bold text-on-surface"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleConfirmDeleteItem}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-error text-white hover:brightness-95 text-xs font-bold"
            >
              Hapus Menu
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
