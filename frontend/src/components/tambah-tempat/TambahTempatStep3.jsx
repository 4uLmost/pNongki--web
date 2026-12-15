import React, { useId, useState } from 'react';

export default function TambahTempatStep3({
  photoCategory,
  setPhotoCategory,
  uploadedPhotos,
  handlePhotoUpload,
  handleSetCoverPhoto,
  handleDeletePhoto,
  isUploadingPhoto = false,
  photoUploadError = '',
  fieldErrors,
}) {
  const fileInputId = useId();
  const [failedPreviewIds, setFailedPreviewIds] = useState(() => new Set());

  const markPreviewFailed = (photoId) => {
    setFailedPreviewIds((prev) => {
      if (prev.has(photoId)) return prev;
      const next = new Set(prev);
      next.add(photoId);
      return next;
    });
  };

  return (
    <div className="bg-white rounded-3xl p-6 md:p-8 border border-[#E8E8E4] shadow-[0_4px_24px_rgba(0,0,0,0.03)] flex flex-col gap-6">
      <div className="flex items-center justify-between pb-3 border-b border-[#E8E8E4]">
        <div>
          <h2 className="text-lg font-bold text-[#242424]">Foto Tempat &amp; Suasana</h2>
          <p className="text-xs text-[#6E6E6B]">
            Unggah minimal 1 foto sudut ruangan ke Cloudflare R2 untuk diverifikasi
          </p>
        </div>
        <span className="text-[11px] font-bold text-[#181e00] bg-[#d4e684] px-3 py-1 rounded-full uppercase tracking-wider shrink-0">
          Langkah 3 dari 4
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
        <div className="md:col-span-4 flex flex-col gap-2">
          <span className="text-xs font-bold text-[#242424]">Kategori Foto Aktif</span>
          <div className="flex flex-col gap-1.5">
            {[
              { id: 'indoor', label: 'Area Indoor / Meja Nugas', icon: 'table_restaurant' },
              { id: 'outdoor', label: 'Area Outdoor / Teras', icon: 'deck' },
              { id: 'facility', label: 'Fasilitas & Penunjang', icon: 'room_preferences' },
            ].map((pc) => (
              <button
                key={pc.id}
                type="button"
                aria-pressed={photoCategory === pc.id}
                onClick={() => setPhotoCategory(pc.id)}
                className={`min-h-[44px] flex items-center gap-2.5 p-3 rounded-2xl text-left border cursor-pointer transition-all text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                  photoCategory === pc.id
                    ? 'bg-[#d4e684]/20 text-[#242424] border-[#242424] shadow-2xs font-bold'
                    : 'bg-[#F8F8F6] border-[#E8E8E4] text-[#6E6E6B] hover:border-[#242424]'
                }`}
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  {pc.icon}
                </span>
                <span>{pc.label}</span>
              </button>
            ))}
          </div>
        </div>

        <label
          htmlFor={fileInputId}
          className={`md:col-span-8 border-2 border-dashed rounded-3xl p-6 text-center relative bg-[#F8F8F6] flex flex-col items-center justify-center min-h-[190px] transition-colors ${
            isUploadingPhoto
              ? 'border-[#242424] cursor-wait opacity-80'
              : 'border-[#d4e684] hover:border-[#242424] cursor-pointer group'
          }`}
        >
          <input
            id={fileInputId}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={isUploadingPhoto}
            onChange={handlePhotoUpload}
            className="sr-only"
          />
          <div className="w-12 h-12 rounded-full bg-[#d4e684] text-[#181e00] flex items-center justify-center mb-2 shadow-xs group-hover:scale-105 transition-transform">
            {isUploadingPhoto ? (
              <span
                className="w-5 h-5 border-2 border-[#181e00] border-t-transparent rounded-full animate-spin"
                aria-hidden="true"
              ></span>
            ) : (
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                cloud_upload
              </span>
            )}
          </div>
          <p className="text-xs font-bold text-[#242424]">
            {isUploadingPhoto ? (
              'Mengunggah foto ke Cloudflare R2...'
            ) : (
              <>
                Pilih file gambar untuk kategori{' '}
                <span className="underline font-bold capitalize">{photoCategory}</span>
              </>
            )}
          </p>
          <p className="text-[11px] text-[#6E6E6B] mt-0.5">
            Mendukung JPG, JPEG, PNG, WEBP (Maksimal 2 MB per file)
          </p>
        </label>
      </div>

      {photoUploadError && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            error
          </span>
          <span>{photoUploadError}</span>
        </div>
      )}

      <div className="flex flex-col gap-3 pt-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[#242424]">
            Foto Terunggah <span className="text-red-500">*</span> (Minimal 1 Foto)
          </span>
          <span className="text-[11px] font-semibold bg-[#d4e684] text-[#181e00] px-2.5 py-0.5 rounded-full">
            {uploadedPhotos.length} Foto Siap
          </span>
        </div>

        {fieldErrors.photos && (
          <p className="text-xs text-red-600 font-semibold flex items-center gap-1 mt-0.5">
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
              error
            </span>
            {fieldErrors.photos}
          </p>
        )}

        {uploadedPhotos.length === 0 ? (
          <div className="p-8 border border-dashed border-[#E8E8E4] rounded-2xl bg-[#F8F8F6] text-center flex flex-col items-center justify-center">
            <span className="material-symbols-outlined text-[36px] text-[#A0A09C] mb-2" aria-hidden="true">
              add_photo_alternate
            </span>
            <p className="text-xs font-semibold text-[#6E6E6B]">Belum ada foto yang diunggah.</p>
            <p className="text-[11px] text-[#6E6E6B] mt-1">
              Pilih kategori lalu klik area unggah di atas untuk menambahkan foto tempat.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {uploadedPhotos.map((photo) => {
              const previewSrc = photo.previewUrl || photo.url;
              const isBroken = !previewSrc || failedPreviewIds.has(photo.id);
              return (
                <div
                  key={photo.id}
                  className={`relative rounded-2xl overflow-hidden border bg-[#F8F8F6] shadow-xs ${
                    photo.isCover ? 'border-2 border-[#242424] ring-2 ring-[#d4e684]' : 'border-[#E8E8E4]'
                  }`}
                >
                  <div className="aspect-[16/10] w-full overflow-hidden relative bg-[#EFEFE9] flex items-center justify-center">
                    {isBroken ? (
                      <div className="flex flex-col items-center justify-center gap-1 text-[#6E6E6B] px-3 text-center">
                        <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                          image
                        </span>
                        <span className="text-[11px] font-medium truncate max-w-full">
                          Foto tersimpan
                        </span>
                      </div>
                    ) : (
                      <img
                        alt={photo.name}
                        src={previewSrc}
                        loading="lazy"
                        onError={() => markPreviewFailed(photo.id)}
                        className="w-full h-full object-cover"
                      />
                    )}
                    <button
                      type="button"
                      aria-label={`Hapus Foto ${photo.name}`}
                      onClick={() => handleDeletePhoto(photo.id)}
                      className="absolute top-2 right-2 min-w-[36px] min-h-[36px] rounded-full bg-white/95 text-red-600 flex items-center justify-center shadow-xs hover:bg-red-600 hover:text-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        close
                      </span>
                    </button>
                  </div>

                  <div className="p-3 flex items-center justify-between gap-2 bg-white border-t border-[#E8E8E4] text-xs">
                    <span className="font-bold truncate max-w-[140px] text-[#242424]">
                      {photo.name}
                    </span>
                    {photo.isCover ? (
                      <span className="text-[10px] bg-[#d4e684] text-[#181e00] px-2 py-0.5 rounded-md font-bold shrink-0">
                        Sampul
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSetCoverPhoto(photo.id)}
                        className="text-[11px] text-[#6E6E6B] hover:text-[#242424] font-semibold cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      >
                        Set Sampul
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
