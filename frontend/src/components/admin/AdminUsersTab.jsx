import React, { useId, useState } from 'react';

const ROLE_LABELS = {
  ALL: 'Semua Peran',
  MAHASISWA: 'Mahasiswa',
  OWNER: 'Owner Mitra',
  ADMIN: 'Admin',
  SUPER_ADMIN: 'Super Admin',
};

const ROLE_BADGE_STYLES = {
  SUPER_ADMIN: 'bg-inverse-surface text-inverse-on-surface border border-inverse-surface',
  ADMIN: 'bg-primary text-white border border-primary',
  OWNER: 'bg-primary-container text-on-primary-fixed border border-primary/20',
  MAHASISWA: 'bg-surface-container text-on-surface border border-border-hairline',
};

export default function AdminUsersTab({
  users = [],
  summary = { total: 0, activeCount: 0, suspendedCount: 0, roleCounts: {} },
  search = '',
  setSearch,
  roleFilter = 'ALL',
  setRoleFilter,
  statusFilter = 'all',
  setStatusFilter,
  isLoading = false,
  error = null,
  onRetry,
  currentUserId,
  isSuperAdmin = false,
  actionLoadingId = null,
  onRequestRoleChange,
  onRequestStatusToggle,
}) {
  const searchInputId = useId();
  const statusSelectId = useId();
  const tableCaptionId = useId();
  const [draftRoles, setDraftRoles] = useState({});

  const roleTabs = [
    { key: 'ALL', label: 'Semua', count: summary.total ?? users.length },
    { key: 'MAHASISWA', label: 'Mahasiswa', count: summary.roleCounts?.MAHASISWA ?? 0 },
    { key: 'OWNER', label: 'Owner', count: summary.roleCounts?.OWNER ?? 0 },
    { key: 'ADMIN', label: 'Admin', count: summary.roleCounts?.ADMIN ?? 0 },
    { key: 'SUPER_ADMIN', label: 'Super Admin', count: summary.roleCounts?.SUPER_ADMIN ?? 0 },
  ];

  return (
    <div className="space-y-5">
      <search className="bg-surface-card border border-border-hairline rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="flex-1 min-w-0">
            <label htmlFor={searchInputId} className="block text-xs font-bold text-on-surface mb-1.5">
              Cari Pengguna
            </label>
            <div className="relative">
              <span
                className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-charcoal-subtle pointer-events-none"
                aria-hidden="true"
              >
                search
              </span>
              <input
                id={searchInputId}
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Nama lengkap, email, atau kampus..."
                className="w-full min-h-11 pl-10 pr-3.5 py-2 rounded-xl bg-surface border border-border-hairline text-xs sm:text-sm text-on-surface placeholder:text-charcoal-subtle focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </div>
          </div>

          <div className="w-full sm:w-52 shrink-0">
            <label htmlFor={statusSelectId} className="block text-xs font-bold text-on-surface mb-1.5">
              Status Akun
            </label>
            <select
              id={statusSelectId}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full min-h-11 px-3.5 py-2 rounded-xl bg-surface border border-border-hairline text-xs sm:text-sm font-semibold text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
            >
              <option value="all">Semua Status ({summary.total ?? 0})</option>
              <option value="active">Aktif ({summary.activeCount ?? 0})</option>
              <option value="suspended">Ditangguhkan ({summary.suspendedCount ?? 0})</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-border-hairline">
          <span className="text-[11px] font-bold uppercase tracking-wider text-charcoal-subtle mr-1">
            Filter Peran:
          </span>
          {roleTabs.map((item) => {
            const active = roleFilter === item.key;
            return (
              <button
                key={item.key}
                type="button"
                aria-pressed={active}
                onClick={() => setRoleFilter(item.key)}
                className={`min-h-11 px-3.5 py-2 rounded-full text-xs font-bold transition-colors inline-flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                  active
                    ? 'bg-inverse-surface text-inverse-on-surface'
                    : 'bg-surface hover:bg-surface-container text-charcoal-subtle border border-border-hairline'
                }`}
              >
                <span>{item.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums ${
                    active ? 'bg-white/20 text-white' : 'bg-surface-container text-on-surface'
                  }`}
                >
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>
      </search>

      {isLoading ? (
        <div className="py-16 text-center bg-surface-card border border-border-hairline rounded-2xl" aria-busy="true">
          <span className="material-symbols-outlined text-[32px] text-primary animate-spin" aria-hidden="true">
            progress_activity
          </span>
          <p className="text-xs font-semibold text-charcoal-subtle mt-2">
            Memuat daftar pengguna dari database pNongki!...
          </p>
        </div>
      ) : error ? (
        <div
          role="alert"
          className="py-12 text-center bg-surface-card border border-dashed border-error/40 rounded-3xl p-8 flex flex-col items-center gap-3"
        >
          <div className="w-12 h-12 rounded-2xl bg-error/10 text-error flex items-center justify-center">
            <span className="material-symbols-outlined text-[24px]" aria-hidden="true">wifi_off</span>
          </div>
          <h2 className="text-base font-bold text-on-surface">Gagal Memuat Daftar Pengguna</h2>
          <p className="text-xs text-charcoal-subtle max-w-md">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="min-h-11 mt-1 px-5 py-2 rounded-xl bg-primary-container text-on-primary-fixed hover:bg-accent-hover font-bold text-xs inline-flex items-center gap-1.5 transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">refresh</span>
            <span>Coba Lagi</span>
          </button>
        </div>
      ) : users.length === 0 ? (
        <div className="py-14 text-center bg-surface-card border border-dashed border-border-hairline rounded-3xl p-8">
          <div className="w-12 h-12 rounded-2xl bg-surface-container text-on-surface flex items-center justify-center mx-auto mb-3">
            <span className="material-symbols-outlined text-[24px]" aria-hidden="true">person_search</span>
          </div>
          <h2 className="text-base font-bold text-on-surface mb-1">Tidak Ada Pengguna yang Cocok</h2>
          <p className="text-xs text-charcoal-subtle max-w-sm mx-auto">
            Coba ubah kata kunci pencarian, filter peran, atau status akun.
          </p>
        </div>
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-labelledby={tableCaptionId}
          className="owner-table-wrapper bg-surface-card border border-border-hairline rounded-2xl shadow-[0_1px_3px_rgba(0,0,0,0.02)]"
        >
          <table className="w-full border-collapse text-left">
            <caption id={tableCaptionId} className="sr-only">
              Daftar akun pengguna pNongki!
            </caption>
            <thead className="bg-surface-container-low border-b border-border-hairline">
              <tr>
                <th scope="col" className="px-4 py-3.5 text-[11px] font-extrabold uppercase tracking-wider text-charcoal-subtle">
                  Pengguna
                </th>
                <th scope="col" className="px-4 py-3.5 text-[11px] font-extrabold uppercase tracking-wider text-charcoal-subtle">
                  Kampus / Instansi
                </th>
                <th scope="col" className="px-4 py-3.5 text-[11px] font-extrabold uppercase tracking-wider text-charcoal-subtle">
                  Peran Saat Ini
                </th>
                <th scope="col" className="px-4 py-3.5 text-[11px] font-extrabold uppercase tracking-wider text-charcoal-subtle">
                  Status Akun
                </th>
                <th scope="col" className="px-4 py-3.5 text-[11px] font-extrabold uppercase tracking-wider text-charcoal-subtle">
                  Ubah Peran &amp; Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-hairline">
              {users.map((u) => {
                const roleCode = String(u.roleCode || u.role || 'MAHASISWA').toUpperCase();
                const isSelf = String(u.id) === String(currentUserId);
                const isTargetSuper = roleCode === 'SUPER_ADMIN';
                const isTargetAdmin = roleCode === 'ADMIN';
                const isProtectedFromActor = isSelf || isTargetSuper || (isTargetAdmin && !isSuperAdmin);
                const selectedDraftRole = draftRoles[u.id] ?? roleCode;
                const isBusy = actionLoadingId === u.id;
                const assignableRoles = isSuperAdmin
                  ? ['MAHASISWA', 'OWNER', 'ADMIN']
                  : ['MAHASISWA', 'OWNER'];

                return (
                  <tr key={u.id} className="hover:bg-surface-container-low/60 transition-colors">
                    <td data-label="Pengguna" className="px-4 py-3.5 align-middle">
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-extrabold text-on-surface truncate">
                          {u.fullName || 'Pengguna'}
                        </p>
                        <p className="text-[11px] text-charcoal-subtle truncate">{u.email}</p>
                        <p className="text-[10px] font-semibold text-charcoal-subtle mt-0.5 tabular-nums">
                          {Number(u.xpPoints || 0)} XP · {Number(u.pointsBalance || 0)} Poin
                        </p>
                      </div>
                    </td>

                    <td data-label="Kampus / Instansi" className="px-4 py-3.5 align-middle text-xs text-on-surface">
                      {u.campus || '-'}
                    </td>

                    <td data-label="Peran" className="px-4 py-3.5 align-middle">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase tracking-wide ${
                          ROLE_BADGE_STYLES[roleCode] || ROLE_BADGE_STYLES.MAHASISWA
                        }`}
                      >
                        {ROLE_LABELS[roleCode] || roleCode}
                      </span>
                    </td>

                    <td data-label="Status Akun" className="px-4 py-3.5 align-middle">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                          u.isActive
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-rose-50 text-rose-800 border-rose-200'
                        }`}
                      >
                        {u.isActive ? 'Aktif' : 'Ditangguhkan'}
                      </span>
                    </td>

                    <td data-label="Ubah Peran & Status" className="px-4 py-3.5 align-middle">
                      {isProtectedFromActor ? (
                        <span className="text-xs text-charcoal-subtle font-medium">
                          {isSelf
                            ? 'Akun Anda'
                            : isTargetSuper
                            ? 'Akun Utama'
                            : 'Khusus Super Admin'}
                        </span>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2">
                          <label htmlFor={`role-select-${u.id}`} className="sr-only">
                            Pilih peran baru untuk {u.fullName || u.email}
                          </label>
                          <select
                            id={`role-select-${u.id}`}
                            value={selectedDraftRole}
                            disabled={isBusy}
                            onChange={(e) =>
                              setDraftRoles((prev) => ({ ...prev, [u.id]: e.target.value }))
                            }
                            className="min-h-11 px-2.5 py-2 rounded-xl bg-surface border border-border-hairline text-xs font-semibold text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                          >
                            {assignableRoles.map((optRole) => (
                              <option key={optRole} value={optRole}>
                                {ROLE_LABELS[optRole] || optRole}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            disabled={isBusy || selectedDraftRole === roleCode}
                            onClick={() => onRequestRoleChange(u, selectedDraftRole)}
                            className="min-h-11 px-3 py-2 rounded-xl border border-border-hairline bg-surface-card hover:bg-surface-container text-xs font-bold text-on-surface transition-colors disabled:opacity-45"
                          >
                            Simpan Peran
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => onRequestStatusToggle(u)}
                            className={`min-h-11 px-3 py-2 rounded-xl text-xs font-bold border transition-colors disabled:opacity-50 ${
                              u.isActive
                                ? 'border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800'
                                : 'border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {u.isActive ? 'Tangguhkan' : 'Aktifkan'}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
