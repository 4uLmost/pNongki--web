import React from 'react';

const SOP_CHECKLIST = [
  'Pastikan koordinat titik lokasi di peta akurat sesuai pintu masuk utama tempat.',
  'Perbarui jam operasional secara berkala saat hari libur nasional atau perubahan jadwal operasional.',
  'Unggah foto area tempat dan buku menu terbaru minimal 600px agar mudah dibaca calon pengunjung.',
  'Konfirmasi atau tandai selesai reservasi meja yang masuk sebelum kedatangan tamu.',
];

export default function OwnerSupportTab() {
  return (
    <div className="bg-surface-card rounded-2xl sm:rounded-3xl p-5 sm:p-6 md:p-8 border border-border-hairline flex flex-col gap-6">
      <div>
        <h2 className="font-bold text-lg text-on-surface">Bantuan &amp; Tim Kurasi pNongki!</h2>
        <p className="text-xs sm:text-sm text-charcoal-subtle mt-1 leading-relaxed max-w-2xl">
          Hubungi kurator bisnis untuk perubahan kepemilikan resmi, validasi dokumen NIB/NPWP, atau penjadwalan banner promosi kampus.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs items-start">
        <div className="p-5 rounded-2xl bg-surface-container-low border border-border-hairline flex flex-col gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary-container text-on-primary-fixed flex items-center justify-center">
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">support_agent</span>
          </div>
          <h3 className="font-bold text-sm text-on-surface">WhatsApp Kurator Bisnis</h3>
          <p className="text-charcoal-subtle leading-relaxed">
            Layanan kurator beroperasi setiap hari kerja (Senin sampai Jumat, 09:00 hingga 18:00 WIB).
          </p>
          <a
            href="https://wa.me/6281234567890?text=Halo%20Admin%20pNongki%2C%20saya%20owner%20mitra%20resmi"
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] mt-1 px-4 py-2.5 rounded-xl bg-inverse-surface hover:bg-black text-inverse-on-surface font-bold inline-flex items-center gap-2 self-start transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">chat</span>
            <span>Hubungi via WhatsApp</span>
          </a>
        </div>

        <div className="p-5 rounded-2xl bg-surface-container-low border border-border-hairline flex flex-col gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-xl bg-surface-card border border-border-hairline text-on-surface flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">policy</span>
            </span>
            <h3 className="font-bold text-sm text-on-surface">
              Standar Operasional Mitra Resmi
            </h3>
          </div>
          <ul className="pt-3 border-t border-border-hairline space-y-2.5 text-xs text-on-surface leading-relaxed">
            {SOP_CHECKLIST.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="material-symbols-outlined text-[16px] text-primary shrink-0 mt-0.5" aria-hidden="true">
                  check_circle
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
