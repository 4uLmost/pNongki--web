import React, { useEffect } from 'react';

export default function TambahTempatSuccessModal({
  isOpen,
  onClose,
  requestPartnership,
  name,
  submissionId,
  gamification = null,
  isAdmin,
  onNavigate,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const xpAwarded = Number(gamification?.xpAwarded ?? 50);
  const pointsAwarded = Number(gamification?.pointsAwarded ?? 50);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tambah-tempat-success-title"
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
    >
      <div className="bg-white rounded-3xl max-w-md w-full p-6 md:p-8 border border-[#E8E8E4] text-center space-y-5 shadow-2xl">
        <div className="w-16 h-16 rounded-full bg-[#d4e684] text-[#181e00] mx-auto flex items-center justify-center shadow-md">
          <span className="material-symbols-outlined text-[32px]" aria-hidden="true">
            verified
          </span>
        </div>

        <div className="space-y-1.5">
          <span className="px-3 py-1 rounded-full bg-[#d4e684] text-[#181e00] font-bold text-[11px] inline-flex items-center gap-1.5">
            Menunggu Approval Admin
          </span>
          <h3 id="tambah-tempat-success-title" className="text-xl font-extrabold text-[#242424]">
            {requestPartnership ? 'Pengajuan Tempat & Kemitraan Masuk!' : 'Pengajuan Masuk ke Admin!'}
          </h3>
          <p className="text-xs text-[#6E6E6B] leading-relaxed">
            {requestPartnership ? (
              <>
                Tempat <strong>{name}</strong> beserta berkas kemitraan resmi telah tersimpan dengan status pending dan masuk ke antrean kurasi Admin pNongki!.
              </>
            ) : (
              <>
                Tempat <strong>{name}</strong> telah tersimpan dengan status pending dan masuk ke dashboard kurasi Admin pNongki! untuk diverifikasi.
              </>
            )}
          </p>
        </div>

        <div className="p-3.5 bg-[#d4e684]/25 border border-[#d4e684] rounded-2xl flex items-center justify-center gap-2 text-xs font-bold text-[#181e00]">
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            stars
          </span>
          <span>
            Hadiah Kontribusi: +{xpAwarded} XP &amp; +{pointsAwarded} Poin Hadiah
          </span>
        </div>

        {submissionId && (
          <div className="p-3 bg-[#F8F8F6] rounded-2xl border border-[#E8E8E4] text-xs font-mono text-[#6E6E6B]">
            ID Antrean: <strong className="text-[#242424] font-bold">{submissionId}</strong>
          </div>
        )}

        <div className="flex flex-col gap-2 pt-2">
          {isAdmin ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                if (onNavigate) onNavigate('admin');
              }}
              className="min-h-[44px] w-full py-3 rounded-xl bg-[#242424] text-white hover:bg-black text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-sm"
            >
              <span className="material-symbols-outlined text-[16px] text-[#d4e684]" aria-hidden="true">
                dashboard
              </span>
              <span>Buka Dashboard Admin (Review Sekarang)</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onClose();
                if (onNavigate) onNavigate('profile', { tab: 'tempat-saya' });
              }}
              className="min-h-[44px] w-full py-3 rounded-xl bg-[#242424] text-white hover:bg-black text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-sm"
            >
              <span className="material-symbols-outlined text-[16px] text-[#d4e684]" aria-hidden="true">
                storefront
              </span>
              <span>Lihat Status di Tempat Saya</span>
            </button>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                if (onNavigate) onNavigate('beranda');
              }}
              className="min-h-[44px] py-2.5 rounded-xl bg-[#F8F8F6] hover:bg-[#E8E8E4] text-[#242424] text-xs font-bold transition-colors cursor-pointer"
            >
              Ke Beranda
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                if (onNavigate) onNavigate('explore');
              }}
              className="min-h-[44px] py-2.5 rounded-xl bg-white border border-[#E8E8E4] hover:border-[#242424] text-[#242424] text-xs font-bold transition-colors cursor-pointer"
            >
              Katalog Explore
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
