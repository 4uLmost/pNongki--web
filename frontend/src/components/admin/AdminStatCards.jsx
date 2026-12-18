import React from 'react';

export default function AdminStatCards({
  activeTab,
  setActiveTab,
  tempatFilter,
  setTempatFilter,
  partnerFilter,
  setPartnerFilter,
  pendingTempatCount,
  pendingPartnerCount,
  activePartnerCount,
  totalUsersCount,
  totalAdminCount,
  isSuperAdmin,
  onLoadAdminUsers,
}) {
  return (
    <div
      className={`grid gap-3 sm:gap-4 my-6 ${
        isSuperAdmin ? 'grid-cols-2 lg:grid-cols-5' : 'grid-cols-2 lg:grid-cols-4'
      }`}
    >
      <button
        type="button"
        onClick={() => {
          setActiveTab('approval-tempat');
          setTempatFilter('pending');
        }}
        className={`min-h-11 p-4 sm:p-5 rounded-2xl border transition-colors text-left flex flex-col justify-between focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
          activeTab === 'approval-tempat' && tempatFilter === 'pending'
            ? 'bg-amber-50 border-amber-400'
            : 'bg-surface-card border-border-hairline hover:bg-surface-container-low'
        }`}
      >
        <div className="flex items-center justify-between gap-2 w-full mb-2">
          <span className="text-[11px] font-bold text-charcoal-subtle uppercase tracking-wider">
            Pending Tempat
          </span>
          <span className="w-7 h-7 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              pending_actions
            </span>
          </span>
        </div>
        <div className="text-2xl sm:text-3xl font-extrabold text-on-surface tabular-nums">
          {pendingTempatCount}
        </div>
        <p className="text-[11px] text-charcoal-subtle mt-1 font-medium">
          Menunggu verifikasi admin
        </p>
      </button>

      <button
        type="button"
        onClick={() => {
          setActiveTab('approval-partner');
          setPartnerFilter('pending');
        }}
        className={`min-h-11 p-4 sm:p-5 rounded-2xl border transition-colors text-left flex flex-col justify-between focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
          activeTab === 'approval-partner' && partnerFilter === 'pending'
            ? 'bg-primary-container/50 border-primary/50'
            : 'bg-surface-card border-border-hairline hover:bg-surface-container-low'
        }`}
      >
        <div className="flex items-center justify-between gap-2 w-full mb-2">
          <span className="text-[11px] font-bold text-charcoal-subtle uppercase tracking-wider">
            Pending Mitra
          </span>
          <span className="w-7 h-7 rounded-lg bg-primary-container text-on-primary-fixed flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              handshake
            </span>
          </span>
        </div>
        <div className="text-2xl sm:text-3xl font-extrabold text-on-surface tabular-nums">
          {pendingPartnerCount}
        </div>
        <p className="text-[11px] text-charcoal-subtle mt-1 font-medium">
          Pengajuan kemitraan baru
        </p>
      </button>

      <button
        type="button"
        onClick={() => {
          setActiveTab('approval-partner');
          setPartnerFilter('active');
        }}
        className={`min-h-11 p-4 sm:p-5 rounded-2xl border transition-colors text-left flex flex-col justify-between focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
          activeTab === 'approval-partner' && partnerFilter === 'active'
            ? 'bg-emerald-50 border-emerald-400'
            : 'bg-surface-card border-border-hairline hover:bg-surface-container-low'
        }`}
      >
        <div className="flex items-center justify-between gap-2 w-full mb-2">
          <span className="text-[11px] font-bold text-charcoal-subtle uppercase tracking-wider">
            Mitra Resmi
          </span>
          <span className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              verified
            </span>
          </span>
        </div>
        <div className="text-2xl sm:text-3xl font-extrabold text-on-surface tabular-nums">
          {activePartnerCount}
        </div>
        <p className="text-[11px] text-charcoal-subtle mt-1 font-medium">
          Tempat berlabel Official Partner
        </p>
      </button>

      <button
        type="button"
        onClick={() => setActiveTab('manajemen-user')}
        className={`min-h-11 p-4 sm:p-5 rounded-2xl border transition-colors text-left flex flex-col justify-between focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
          activeTab === 'manajemen-user'
            ? 'bg-surface-container border-on-surface/30'
            : 'bg-surface-card border-border-hairline hover:bg-surface-container-low'
        }`}
      >
        <div className="flex items-center justify-between gap-2 w-full mb-2">
          <span className="text-[11px] font-bold text-charcoal-subtle uppercase tracking-wider">
            Total Pengguna
          </span>
          <span className="w-7 h-7 rounded-lg bg-surface-container text-primary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              group
            </span>
          </span>
        </div>
        <div className="text-2xl sm:text-3xl font-extrabold text-on-surface tabular-nums">
          {totalUsersCount}
        </div>
        <p className="text-[11px] text-charcoal-subtle mt-1 font-medium">
          Akun terdaftar di pNongki!
        </p>
      </button>

      {isSuperAdmin && (
        <button
          type="button"
          onClick={() => {
            setActiveTab('kelola-admin');
            onLoadAdminUsers?.();
          }}
          className={`min-h-11 p-4 sm:p-5 rounded-2xl border transition-colors text-left flex flex-col justify-between focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
            activeTab === 'kelola-admin'
              ? 'bg-inverse-surface text-inverse-on-surface border-inverse-surface'
              : 'bg-surface-card border-border-hairline hover:bg-surface-container-low'
          }`}
        >
          <div className="flex items-center justify-between gap-2 w-full mb-2">
            <span
              className={`text-[11px] font-bold uppercase tracking-wider ${
                activeTab === 'kelola-admin' ? 'text-primary-container' : 'text-charcoal-subtle'
              }`}
            >
              Tim Admin
            </span>
            <span
              className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                activeTab === 'kelola-admin'
                  ? 'bg-white/15 text-primary-container'
                  : 'bg-inverse-surface text-primary-container'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                shield_person
              </span>
            </span>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold tabular-nums">
            {totalAdminCount}
          </div>
          <p
            className={`text-[11px] mt-1 font-medium ${
              activeTab === 'kelola-admin' ? 'text-inverse-on-surface/80' : 'text-charcoal-subtle'
            }`}
          >
            Admin &amp; Super Admin aktif
          </p>
        </button>
      )}
    </div>
  );
}
