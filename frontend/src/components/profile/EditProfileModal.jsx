import React, { useEffect, useRef, useState } from 'react';
import { api } from '../../lib/api';

export default function EditProfileModal({
  isOpen,
  name,
  setName,
  campus,
  setCampus,
  phone,
  setPhone,
  avatarUrl,
  onAvatarChange,
  userInitials = 'P',
  isSaving = false,
  onSubmit,
  onClose,
}) {
  const fileInputRef = useRef(null);
  const previewObjectUrlRef = useRef(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState(null);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [imgLoadFailed, setImgLoadFailed] = useState(false);

  const revokePreview = () => {
    if (previewObjectUrlRef.current) {
      URL.revokeObjectURL(previewObjectUrlRef.current);
      previewObjectUrlRef.current = null;
    }
  };

  useEffect(() => {
    if (!isOpen) {
      setUploadError('');
      setImgLoadFailed(false);
      revokePreview();
      setLocalPreviewUrl(null);
    }
  }, [isOpen]);

  useEffect(() => () => revokePreview(), []);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isSaving && !isUploadingAvatar) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSaving, isUploadingAvatar, onClose]);

  if (!isOpen) return null;

  const displayedAvatar = !imgLoadFailed ? (localPreviewUrl || avatarUrl) : null;

  const handleAvatarFileSelect = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadError('');
    setImgLoadFailed(false);

    revokePreview();
    const objectUrl = URL.createObjectURL(file);
    previewObjectUrlRef.current = objectUrl;
    setLocalPreviewUrl(objectUrl);

    setIsUploadingAvatar(true);
    try {
      const uploaded = await api.uploadImage(file, { folder: 'avatars' });
      onAvatarChange?.(uploaded.url, objectUrl);
    } catch (err) {
      revokePreview();
      setLocalPreviewUrl(null);
      setUploadError(err?.message || 'Gagal mengunggah foto profil.');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleRemoveAvatar = () => {
    revokePreview();
    setLocalPreviewUrl(null);
    setImgLoadFailed(false);
    setUploadError('');
    onAvatarChange?.(null, null);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-profile-modal-title"
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in"
      onClick={() => !isSaving && !isUploadingAvatar && onClose()}
    >
      <div
        className="bg-surface-card rounded-3xl max-w-md w-full p-6 md:p-7 shadow-2xl border border-border-hairline relative max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          aria-label="Tutup pengaturan profil"
          disabled={isSaving || isUploadingAvatar}
          onClick={onClose}
          className="absolute top-4 right-4 min-w-11 min-h-11 text-charcoal-subtle hover:text-black rounded-full hover:bg-surface-container flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
        </button>

        <h3 id="edit-profile-modal-title" className="text-lg font-bold text-on-surface mb-1 pr-10">
          Perbarui Profil Akun
        </h3>
        <p className="text-xs text-charcoal-subtle mb-5">
          Perbarui foto profil, nama, kampus, dan kontak Anda di pNongki!.
        </p>

        <form onSubmit={onSubmit} className="space-y-4 text-xs">
          <div className="flex items-center gap-4 p-3.5 rounded-2xl bg-surface-container-low border border-border-hairline">
            <div className="relative w-16 h-16 rounded-2xl bg-primary-container text-on-surface font-extrabold text-lg flex items-center justify-center overflow-hidden shrink-0 border border-border-hairline">
              {displayedAvatar ? (
                <img
                  src={displayedAvatar}
                  alt="Preview foto profil"
                  className="w-full h-full object-cover"
                  onError={() => setImgLoadFailed(true)}
                />
              ) : (
                <span>{userInitials}</span>
              )}
              {isUploadingAvatar && (
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center text-white">
                  <span className="material-symbols-outlined text-[20px] animate-spin">
                    progress_activity
                  </span>
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0 space-y-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarFileSelect}
                className="sr-only"
                aria-label="Pilih berkas foto profil"
              />
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isUploadingAvatar || isSaving}
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-11 px-3.5 rounded-xl bg-surface-card hover:bg-surface-container border border-border-hairline text-xs font-bold text-on-surface inline-flex items-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    photo_camera
                  </span>
                  <span>{isUploadingAvatar ? 'Mengunggah...' : 'Ganti Foto'}</span>
                </button>
                {(avatarUrl || localPreviewUrl) && (
                  <button
                    type="button"
                    disabled={isUploadingAvatar || isSaving}
                    onClick={handleRemoveAvatar}
                    className="min-h-11 px-3 rounded-xl text-xs font-semibold text-error hover:bg-error/10 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-error disabled:opacity-50"
                  >
                    Hapus
                  </button>
                )}
              </div>
              <p className="text-[11px] text-charcoal-subtle">
                JPG, PNG, atau WEBP maksimal 2 MB.
              </p>
              {uploadError && (
                <p role="alert" className="text-[11px] font-semibold text-error">
                  {uploadError}
                </p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="profile-edit-name" className="font-semibold block mb-1 text-on-surface">
              Nama Lengkap
            </label>
            <input
              id="profile-edit-name"
              type="text"
              required
              minLength={2}
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-11 px-3 rounded-xl bg-surface-container-low border border-border-hairline text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-on-surface"
            />
          </div>

          <div>
            <label htmlFor="profile-edit-campus" className="font-semibold block mb-1 text-on-surface">
              Asal Kampus / Instansi
            </label>
            <input
              id="profile-edit-campus"
              type="text"
              minLength={2}
              maxLength={120}
              value={campus}
              onChange={(e) => setCampus(e.target.value)}
              placeholder="Contoh: Institut Teknologi Bandung"
              className="w-full min-h-11 px-3 rounded-xl bg-surface-container-low border border-border-hairline text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-on-surface"
            />
          </div>

          <div>
            <label htmlFor="profile-edit-phone" className="font-semibold block mb-1 text-on-surface">
              Nomor Telepon / WhatsApp (Opsional)
            </label>
            <input
              id="profile-edit-phone"
              type="tel"
              maxLength={30}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0812xxxxxxxx"
              className="w-full min-h-11 px-3 rounded-xl bg-surface-container-low border border-border-hairline text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-on-surface"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={isSaving || isUploadingAvatar}
              onClick={onClose}
              className="min-h-11 px-4 rounded-xl text-xs font-semibold text-charcoal-subtle hover:text-on-surface cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSaving || isUploadingAvatar}
              className="min-h-11 px-5 rounded-xl bg-inverse-surface hover:bg-black text-inverse-on-surface font-bold text-xs shadow-xs cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50"
            >
              {isSaving ? 'Menyimpan...' : 'Simpan Perubahan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
