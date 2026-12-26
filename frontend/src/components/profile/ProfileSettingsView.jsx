import React, { useEffect, useRef, useState } from 'react';
import { api } from '../../lib/api';

export default function ProfileSettingsView({
  email = '',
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
  onCancel,
  onResetPassword,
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

  useEffect(() => () => revokePreview(), []);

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
    <section
      aria-labelledby="profile-settings-title"
      className="max-w-2xl w-full mx-auto bg-surface-card rounded-3xl p-5 sm:p-8 border border-border-hairline shadow-xs"
    >
      <div className="pb-4 mb-5 border-b border-border-hairline">
        <h1
          id="profile-settings-title"
          className="text-lg sm:text-xl font-extrabold text-on-surface tracking-tight"
        >
          Pengaturan Profil Akun
        </h1>
        <p className="text-xs text-charcoal-subtle mt-1">
          Perbarui foto profil, nama, asal kampus, dan kontak Anda di pNongki!.
        </p>
      </div>

      <form onSubmit={onSubmit} className="space-y-4 text-xs">
        <div className="flex items-center gap-4 p-4 rounded-2xl bg-surface-container-low border border-border-hairline">
          <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-primary-container text-on-surface font-extrabold text-xl flex items-center justify-center overflow-hidden shrink-0 border border-border-hairline">
            {displayedAvatar ? (
              <img
                src={displayedAvatar}
                alt="Preview foto profil"
                loading="lazy"
                decoding="async"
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

        {email && (
          <div>
            <label htmlFor="profile-settings-email" className="font-semibold block mb-1 text-on-surface">
              Email Akun
            </label>
            <input
              id="profile-settings-email"
              type="email"
              readOnly
              value={email}
              className="w-full min-h-11 px-3 rounded-xl bg-surface-container border border-border-hairline text-xs font-medium text-charcoal-subtle cursor-not-allowed"
            />
          </div>
        )}

        <div>
          <label htmlFor="profile-settings-name" className="font-semibold block mb-1 text-on-surface">
            Nama Lengkap
          </label>
          <input
            id="profile-settings-name"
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
          <label htmlFor="profile-settings-campus" className="font-semibold block mb-1 text-on-surface">
            Asal Kampus / Instansi
          </label>
          <input
            id="profile-settings-campus"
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
          <label htmlFor="profile-settings-phone" className="font-semibold block mb-1 text-on-surface">
            Nomor Telepon / WhatsApp (Opsional)
          </label>
          <input
            id="profile-settings-phone"
            type="tel"
            maxLength={30}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="0812xxxxxxxx"
            className="w-full min-h-11 px-3 rounded-xl bg-surface-container-low border border-border-hairline text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-on-surface"
          />
        </div>

        {onResetPassword && (
          <div className="p-4 rounded-2xl bg-surface-container-low border border-border-hairline flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-bold text-on-surface">Keamanan Akun</p>
              <p className="text-[11px] text-charcoal-subtle mt-0.5 leading-relaxed">
                Ganti kata sandi akun Anda melalui halaman Reset Password.
              </p>
            </div>
            <button
              type="button"
              disabled={isSaving || isUploadingAvatar}
              onClick={onResetPassword}
              className="min-h-11 px-4 rounded-xl bg-surface-card hover:bg-surface-container border border-border-hairline text-xs font-bold text-on-surface inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                lock_reset
              </span>
              <span>Reset Password</span>
            </button>
          </div>
        )}

        <div className="pt-3 border-t border-border-hairline flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={isSaving || isUploadingAvatar}
            onClick={onCancel}
            className="min-h-11 px-4 rounded-xl text-xs font-semibold text-charcoal-subtle hover:text-on-surface hover:bg-surface-container cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50"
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
    </section>
  );
}
