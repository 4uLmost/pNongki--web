import React, { useEffect, useState } from 'react';
import AiWritingAssistantBox, { AiWriteTriggerButton } from '../ai/AiWritingAssistantBox';

export default function CreateThreadModal({
  isOpen,
  onClose,
  newThreadContent,
  setNewThreadContent,
  threadFileInputRef,
  uploadedImagePreview,
  uploadedImageUrl,
  isUploadingImage,
  imageUploadError,
  isSubmittingThread,
  threadSubmitError,
  isThreadDragOver,
  setIsThreadDragOver,
  onUploadFeedImage,
  onClearUploadedImage,
  handleCreateThreadSubmit,
}) {
  const [isAiThreadOpen, setIsAiThreadOpen] = useState(false);

  const handleCloseModal = () => {
    setIsAiThreadOpen(false);
    onClose?.();
  };

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (isAiThreadOpen) {
          setIsAiThreadOpen(false);
          return;
        }
        setIsAiThreadOpen(false);
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isAiThreadOpen, onClose]);

  if (!isOpen) return null;

  const hasPreviewOrUrl = Boolean(uploadedImagePreview || uploadedImageUrl);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in"
      onClick={handleCloseModal}
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-thread-title"
    >
      <div
        className="bg-surface-card rounded-3xl max-w-lg w-full p-6 md:p-7 shadow-2xl border border-border-hairline relative max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={handleCloseModal}
          aria-label="Tutup modal buat utas"
          className="absolute top-3 right-3 min-w-[44px] min-h-[44px] flex items-center justify-center text-charcoal-subtle hover:text-black rounded-full hover:bg-surface-container transition-colors cursor-pointer"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
        </button>

        <div className="flex items-center gap-3 mb-4 pr-10">
          <div className="w-10 h-10 rounded-2xl bg-primary-container text-on-surface flex items-center justify-center font-bold shrink-0">
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">edit_note</span>
          </div>
          <div>
            <h3 id="create-thread-title" className="text-lg font-bold text-on-surface">
              Tulis Utas Diskusi &amp; Review Spot
            </h3>
            <p className="text-xs text-charcoal-subtle">
              Bagikan pengalamanmu &amp; dapatkan{' '}
              <strong className="text-primary">+10 XP &amp; +10 Poin Hadiah</strong>
            </p>
          </div>
        </div>

        <form onSubmit={handleCreateThreadSubmit} className="space-y-4 text-xs">
          {threadSubmitError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-error/10 border border-error/30 text-error font-semibold flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                error
              </span>
              <span>{threadSubmitError}</span>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
              <label htmlFor="thread-content-input" className="font-semibold text-on-surface">
                Cerita / Ulasan Spot <span className="text-error">*</span>
              </label>
              {!isAiThreadOpen && (
                <AiWriteTriggerButton
                  label="Buat dengan AI"
                  onClick={() => setIsAiThreadOpen(true)}
                />
              )}
            </div>

            {isAiThreadOpen ? (
              <AiWritingAssistantBox
                mode="thread"
                title="Tulis Utas dengan AI"
                currentText={newThreadContent}
                maxLength={2000}
                onApplyDraft={(draft) => {
                  setNewThreadContent(draft);
                  setIsAiThreadOpen(false);
                }}
                onClose={() => setIsAiThreadOpen(false)}
              />
            ) : (
              <>
                <textarea
                  id="thread-content-input"
                  rows={4}
                  required
                  maxLength={2000}
                  value={newThreadContent}
                  onChange={(e) => setNewThreadContent(e.target.value)}
                  placeholder="Ceritakan suasana tempat, kenyamanan kursi, colokan, kecepatan WiFi, atau menu rekomendasi..."
                  className="w-full p-3 rounded-xl bg-surface-container-low border border-border-hairline text-xs focus:outline-none focus:ring-2 focus:ring-primary resize-none leading-relaxed"
                />
                <div className="flex justify-end mt-1">
                  <span className="text-[10px] text-charcoal-subtle tabular-nums">
                    {newThreadContent.length}/2000 karakter
                  </span>
                </div>
              </>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="thread-photo-input" className="font-semibold text-on-surface">
                Lampiran Foto <span className="text-charcoal-subtle font-normal">(Opsional)</span>
              </label>
              <span className="text-[10px] text-charcoal-subtle">
                Maks. <strong>2 MB</strong> (JPG, PNG, WebP)
              </span>
            </div>

            <input
              id="thread-photo-input"
              type="file"
              ref={threadFileInputRef}
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) {
                  onUploadFeedImage(file);
                }
              }}
              className="hidden"
            />

            {imageUploadError && (
              <div
                role="alert"
                className="mb-2 p-2.5 rounded-xl bg-error/10 border border-error/30 text-error text-[11px] font-semibold flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-[16px] shrink-0" aria-hidden="true">
                  warning
                </span>
                <span>{imageUploadError}</span>
              </div>
            )}

            {isUploadingImage ? (
              <div className="p-5 rounded-2xl border-2 border-dashed border-primary/50 bg-surface-container-low flex flex-col items-center justify-center gap-2 text-center">
                <span className="material-symbols-outlined text-[28px] text-primary animate-spin" aria-hidden="true">
                  progress_activity
                </span>
                <p className="font-semibold text-xs text-on-surface">
                  Mengunggah foto ke Cloudflare R2...
                </p>
              </div>
            ) : hasPreviewOrUrl ? (
              <div className="relative rounded-2xl overflow-hidden border border-border-hairline max-h-48 group bg-surface-container-low">
                <img
                  src={uploadedImagePreview || uploadedImageUrl}
                  alt="Preview lampiran utas"
                  width={480}
                  height={192}
                  className="w-full h-48 object-cover"
                />
                <button
                  type="button"
                  onClick={onClearUploadedImage}
                  aria-label="Hapus foto lampiran"
                  className="absolute top-2 right-2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-full bg-black/75 text-white hover:bg-black transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsThreadDragOver(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  setIsThreadDragOver(false);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsThreadDragOver(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) {
                    onUploadFeedImage(file);
                  }
                }}
                onClick={() => threadFileInputRef.current?.click()}
                className={`w-full min-h-[112px] p-5 rounded-2xl border-2 border-dashed transition-all cursor-pointer flex flex-col items-center justify-center gap-1.5 text-center ${
                  isThreadDragOver
                    ? 'border-primary bg-primary-container/20 scale-[1.01]'
                    : 'border-border-hairline bg-surface-container-low hover:bg-surface-container hover:border-primary/50'
                }`}
              >
                <span className="material-symbols-outlined text-[32px] text-primary" aria-hidden="true">
                  cloud_upload
                </span>
                <p className="font-semibold text-xs text-on-surface">
                  Tarik &amp; lepas file foto ke sini, atau{' '}
                  <span className="text-primary underline">klik untuk memilih</span>
                </p>
                <p className="text-[10px] text-charcoal-subtle">
                  Disimpan di Cloudflare R2 • Maks. <strong>2 MB</strong> (JPG, PNG, WebP)
                </p>
              </button>
            )}
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={isUploadingImage || isSubmittingThread || !newThreadContent.trim()}
              className="w-full min-h-[44px] py-3 rounded-xl bg-inverse-surface text-inverse-on-surface hover:bg-black font-bold text-sm shadow-xs transition-all cursor-pointer active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <span>{isSubmittingThread ? 'Menerbitkan Utas...' : 'Terbitkan Utas'}</span>
              {!isSubmittingThread && (
                <span className="text-xs bg-primary-container text-on-primary-fixed px-2 py-0.5 rounded-md">
                  +10 XP
                </span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
