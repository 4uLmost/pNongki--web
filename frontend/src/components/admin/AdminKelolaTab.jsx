import React, { useId } from 'react';

export default function AdminKelolaTab({
  adminUsers,
  isAdminUsersLoading,
  adminUsersError,
  onLoadAdminUsers,
  newAdminName,
  setNewAdminName,
  newAdminEmail,
  setNewAdminEmail,
  newAdminPassword,
  setNewAdminPassword,
  isCreatingAdmin,
  handleCreateAdminSubmit,
  deletingAdminId,
  onRequestDeleteAdmin,
}) {
  const nameId = useId();
  const emailId = useId();
  const passwordId = useId();
  const passwordHintId = useId();

  return (
    <div className="space-y-6">
      <div className="p-4 sm:p-5 rounded-2xl bg-inverse-surface text-inverse-on-surface border border-inverse-surface flex items-start gap-3">
        <span className="material-symbols-outlined text-primary-container text-[24px] shrink-0 mt-0.5" aria-hidden="true">
          admin_panel_settings
        </span>
        <div>
          <h2 className="text-sm font-extrabold">
            Otoritas Super Administrator: Pengelolaan Tim Admin
          </h2>
          <p className="text-xs text-inverse-on-surface/80 mt-0.5 leading-relaxed">
            Hanya akun Super Admin yang dapat melihat daftar administrator, menambahkan akun admin
            baru berdomain <strong className="text-primary-container">@admin.pnongki</strong>, atau
            mencabut akses administrator yang sudah terdaftar.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-surface-card border border-border-hairline rounded-3xl p-6 shadow-xs">
          <div className="mb-4 pb-3 border-b border-border-hairline">
            <h2 className="text-sm font-extrabold text-on-surface">Daftarkan Admin Baru</h2>
            <p className="text-[11px] text-charcoal-subtle mt-0.5">
              Akun langsung aktif untuk membantu moderasi katalog &amp; kemitraan
            </p>
          </div>

          <form onSubmit={handleCreateAdminSubmit} className="space-y-4">
            <div>
              <label htmlFor={nameId} className="block text-xs font-bold text-on-surface mb-1">
                Nama Lengkap Admin <span className="text-error" aria-hidden="true">*</span>
              </label>
              <input
                id={nameId}
                type="text"
                required
                minLength={2}
                maxLength={100}
                autoComplete="name"
                placeholder="Contoh: Budi Santoso"
                value={newAdminName}
                onChange={(e) => setNewAdminName(e.target.value)}
                className="pnongki-field w-full min-h-11 px-3.5 py-2.5 rounded-xl bg-surface border border-border-hairline text-xs sm:text-sm text-on-surface placeholder:text-charcoal-subtle focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </div>

            <div>
              <label htmlFor={emailId} className="block text-xs font-bold text-on-surface mb-1">
                Email Akun (@admin.pnongki) <span className="text-error" aria-hidden="true">*</span>
              </label>
              <div className="relative">
                <input
                  id={emailId}
                  type="text"
                  required
                  autoComplete="off"
                  autocapitalize="none"
                  spellCheck={false}
                  placeholder="nama.admin"
                  value={newAdminEmail}
                  onChange={(e) => setNewAdminEmail(e.target.value)}
                  className="pnongki-field w-full min-h-11 px-3.5 py-2.5 rounded-xl bg-surface border border-border-hairline text-xs sm:text-sm text-on-surface placeholder:text-charcoal-subtle focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                />
                {!newAdminEmail.includes('@') && newAdminEmail.length > 0 && (
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-charcoal-subtle pointer-events-none">
                    @admin.pnongki
                  </span>
                )}
              </div>
              <span className="text-[11px] text-charcoal-subtle mt-1 block">
                Wajib berakhiran domain <strong>@admin.pnongki</strong>
              </span>
            </div>

            <div>
              <label htmlFor={passwordId} className="block text-xs font-bold text-on-surface mb-1">
                Kata Sandi Awal <span className="text-error" aria-hidden="true">*</span>
              </label>
              <input
                id={passwordId}
                type="password"
                required
                minLength={8}
                maxLength={128}
                autoComplete="new-password"
                aria-describedby={passwordHintId}
                placeholder="Minimal 8 karakter"
                value={newAdminPassword}
                onChange={(e) => setNewAdminPassword(e.target.value)}
                className="pnongki-field w-full min-h-11 px-3.5 py-2.5 rounded-xl bg-surface border border-border-hairline text-xs sm:text-sm text-on-surface placeholder:text-charcoal-subtle focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              />
              <span id={passwordHintId} className="text-[11px] text-charcoal-subtle mt-1 block">
                Minimal 8 karakter untuk keamanan kredensial tim kurator.
              </span>
            </div>

            <button
              type="submit"
              disabled={isCreatingAdmin}
              className="w-full min-h-11 py-2.5 px-4 rounded-xl bg-primary-container hover:bg-accent-hover text-on-primary-fixed font-extrabold text-xs shadow-xs transition-colors disabled:opacity-50 flex items-center justify-center gap-2 mt-2"
            >
              {isCreatingAdmin ? (
                <span className="material-symbols-outlined text-[16px] animate-spin" aria-hidden="true">
                  progress_activity
                </span>
              ) : (
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  person_add
                </span>
              )}
              <span>{isCreatingAdmin ? 'Menyimpan Akun Admin...' : 'Buat Akun Admin'}</span>
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 bg-surface-card border border-border-hairline rounded-3xl p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-border-hairline">
            <div>
              <h2 className="text-sm font-extrabold text-on-surface">Daftar Tim Administrator</h2>
              <p className="text-[11px] text-charcoal-subtle tabular-nums">
                Total {adminUsers.length} akun admin terdaftar di sistem
              </p>
            </div>
            <button
              type="button"
              onClick={onLoadAdminUsers}
              disabled={isAdminUsersLoading}
              aria-label="Segarkan daftar admin"
              className="min-w-11 min-h-11 rounded-xl border border-border-hairline hover:bg-surface-container text-charcoal-subtle hover:text-on-surface transition-colors flex items-center justify-center"
            >
              <span
                className={`material-symbols-outlined text-[18px] ${
                  isAdminUsersLoading ? 'animate-spin' : ''
                }`}
                aria-hidden="true"
              >
                refresh
              </span>
            </button>
          </div>

          {isAdminUsersLoading ? (
            <div className="py-12 text-center" aria-busy="true">
              <span className="material-symbols-outlined text-[28px] text-primary animate-spin" aria-hidden="true">
                progress_activity
              </span>
              <p className="text-xs font-semibold text-charcoal-subtle mt-2">
                Memuat daftar admin...
              </p>
            </div>
          ) : adminUsersError ? (
            <div role="alert" className="py-8 text-center flex flex-col items-center gap-2">
              <div className="w-10 h-10 rounded-xl bg-error/10 text-error flex items-center justify-center">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">wifi_off</span>
              </div>
              <p className="text-xs text-charcoal-subtle">{adminUsersError}</p>
              <button
                type="button"
                onClick={onLoadAdminUsers}
                className="min-h-11 px-4 py-2 rounded-xl bg-primary-container text-on-primary-fixed hover:bg-accent-hover font-bold text-xs inline-flex items-center gap-1.5 transition-colors"
              >
                <span className="material-symbols-outlined text-[14px]" aria-hidden="true">refresh</span>
                <span>Coba Lagi</span>
              </button>
            </div>
          ) : adminUsers.length === 0 ? (
            <div className="py-8 text-center text-xs text-charcoal-subtle">
              Belum ada data admin lain.
            </div>
          ) : (
            <div className="divide-y divide-border-hairline">
              {adminUsers.map((admin) => {
                const roleCode = String(admin.roleCode || admin.role || 'ADMIN').toUpperCase();
                const isTargetSuper = roleCode === 'SUPER_ADMIN';
                const isCurrentDeleting = deletingAdminId === admin.id;
                const displayName = admin.fullName || admin.full_name || 'Admin pNongki';

                return (
                  <div
                    key={admin.id}
                    className="py-3.5 flex items-center justify-between gap-3 first:pt-0 last:pb-0"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 ${
                          isTargetSuper
                            ? 'bg-inverse-surface text-primary-container'
                            : 'bg-primary-container text-on-primary-fixed'
                        }`}
                      >
                        {(displayName || admin.email || 'A')
                          .slice(0, 2)
                          .toUpperCase()}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="text-xs font-extrabold text-on-surface truncate">
                            {displayName}
                          </h3>
                          {isTargetSuper ? (
                            <span className="px-2 py-0.5 rounded text-[9px] font-extrabold bg-inverse-surface text-primary-container uppercase tracking-wider shrink-0">
                              Super Admin
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded text-[9px] font-extrabold bg-primary-container text-on-primary-fixed uppercase tracking-wider shrink-0">
                              Admin
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-charcoal-subtle truncate mt-0.5">
                          {admin.email}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 flex items-center gap-2">
                      {isTargetSuper ? (
                        <span className="text-[11px] text-charcoal-subtle font-medium">
                          Akun Utama
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={isCurrentDeleting}
                          onClick={() => onRequestDeleteAdmin(admin)}
                          className="min-h-11 px-3 py-1.5 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-bold transition-colors disabled:opacity-50 flex items-center gap-1"
                        >
                          <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                            person_remove
                          </span>
                          <span>Cabut Akses</span>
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
    </div>
  );
}
