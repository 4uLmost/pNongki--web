import React, { useEffect, useId, useRef, useState } from 'react';

const ICON_OPTIONS = [
  { value: 'eco', label: 'Daun (Pemula)' },
  { value: 'laptop_chromebook', label: 'Laptop (Nugas)' },
  { value: 'local_cafe', label: 'Kopi' },
  { value: 'military_tech', label: 'Medali' },
  { value: 'workspace_premium', label: 'Lencana Premium' },
  { value: 'diamond', label: 'Berlian VIP' },
  { value: 'star', label: 'Bintang' },
  { value: 'verified', label: 'Terverifikasi' },
  { value: 'bolt', label: 'Aktif Kilat' },
];

const EMPTY_BADGE_FORM = {
  name: '',
  tierName: '',
  minXp: '0',
  maxXp: '999',
  icon: 'military_tech',
  badgeColor: '#56650F',
  description: '',
  perksText: '',
};

export default function AdminBadgeTab({
  badges = [],
  isLoading = false,
  error = null,
  onRetry,
  onCreateBadge,
  onUpdateBadge,
  onDeleteBadge,
  actionLoadingId = null,
}) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingBadge, setEditingBadge] = useState(null);
  const [formState, setFormState] = useState(EMPTY_BADGE_FORM);
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const dialogRef = useRef(null);
  const nameId = useId();
  const tierId = useId();
  const minId = useId();
  const maxId = useId();
  const iconId = useId();
  const colorId = useId();
  const descId = useId();
  const perksId = useId();

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (isFormOpen) {
      if (!dlg.open) dlg.showModal();
    } else if (dlg.open) {
      dlg.close();
    }
  }, [isFormOpen]);

  const openCreate = () => {
    setEditingBadge(null);
    setFormState(EMPTY_BADGE_FORM);
    setFormError('');
    setIsFormOpen(true);
  };

  const openEdit = (badge) => {
    setEditingBadge(badge);
    setFormState({
      name: badge.name || '',
      tierName: badge.tierName || '',
      minXp: String(badge.minXp ?? 0),
      maxXp: String(badge.maxXp ?? 999999),
      icon: badge.icon || 'military_tech',
      badgeColor: badge.badgeColor || '#56650F',
      description: badge.description || '',
      perksText: Array.isArray(badge.perks) ? badge.perks.join('\n') : '',
    });
    setFormError('');
    setIsFormOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const minXp = Number(formState.minXp);
    const maxXp = Number(formState.maxXp);

    if (formState.name.trim().length < 2) {
      setFormError('Nama badge minimal 2 karakter.');
      return;
    }
    if (formState.tierName.trim().length < 2) {
      setFormError('Nama tingkatan kartu minimal 2 karakter.');
      return;
    }
    if (!Number.isInteger(minXp) || minXp < 0) {
      setFormError('Minimal XP harus bilangan bulat 0 atau lebih.');
      return;
    }
    if (!Number.isInteger(maxXp) || maxXp < minXp) {
      setFormError('Maksimal XP tidak boleh lebih kecil dari Minimal XP.');
      return;
    }
    if (!/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(formState.badgeColor.trim())) {
      setFormError('Warna badge harus berupa kode hex valid (misal #56650F).');
      return;
    }

    const perks = formState.perksText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    setIsSaving(true);
    setFormError('');
    try {
      const payload = {
        name: formState.name.trim(),
        tierName: formState.tierName.trim(),
        minXp,
        maxXp,
        icon: formState.icon.trim(),
        badgeColor: formState.badgeColor.trim(),
        description: formState.description.trim() || null,
        perks,
      };
      if (editingBadge) {
        await onUpdateBadge(editingBadge.id, payload);
      } else {
        await onCreateBadge(payload);
      }
      setIsFormOpen(false);
    } catch (err) {
      setFormError(err.message || 'Gagal menyimpan data Badge XP.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-surface-card border border-border-hairline rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm sm:text-base font-extrabold text-on-surface">
            Tingkatan Badge XP Komunitas
          </h2>
          <p className="text-xs text-charcoal-subtle mt-0.5">
            Setiap perubahan rentang XP otomatis menyinkronkan lencana pada profil pengguna.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="min-h-11 px-4 py-2 rounded-xl bg-primary-container hover:bg-accent-hover text-on-primary-fixed text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-xs transition-colors shrink-0"
        >
          <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
            add
          </span>
          <span>Tambah Badge XP</span>
        </button>
      </div>

      {isLoading ? (
        <div className="py-16 text-center bg-surface-card border border-border-hairline rounded-2xl" aria-busy="true">
          <span className="material-symbols-outlined text-[32px] text-primary animate-spin" aria-hidden="true">
            progress_activity
          </span>
          <p className="text-xs font-semibold text-charcoal-subtle mt-2">
            Memuat tingkatan Badge XP...
          </p>
        </div>
      ) : error ? (
        <div role="alert" className="py-12 text-center bg-surface-card border border-dashed border-error/40 rounded-3xl p-8 space-y-2">
          <h2 className="text-base font-bold text-on-surface">Gagal Memuat Data Badge XP</h2>
          <p className="text-xs text-charcoal-subtle">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="min-h-11 px-5 py-2 rounded-xl bg-primary-container text-on-primary-fixed text-xs font-bold"
          >
            Coba Lagi
          </button>
        </div>
      ) : badges.length === 0 ? (
        <div className="py-14 text-center bg-surface-card border border-dashed border-border-hairline rounded-3xl p-8 space-y-1">
          <h2 className="text-base font-bold text-on-surface">Belum Ada Tingkatan Badge</h2>
          <p className="text-xs text-charcoal-subtle">
            Tambahkan tingkatan Badge XP agar pengguna memiliki progres reputasi.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {badges.map((badge) => {
            const isBusy = actionLoadingId === badge.id;
            return (
              <div
                key={badge.id}
                className="bg-surface-card border border-border-hairline rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-[0_1px_3px_rgba(0,0,0,0.02)]"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-11 h-11 rounded-2xl border border-border-hairline flex items-center justify-center shrink-0 bg-surface-container-low"
                        style={{ borderColor: badge.badgeColor || '#56650F' }}
                      >
                        <span
                          className="material-symbols-outlined text-[22px]"
                          style={{ color: badge.badgeColor || '#56650F' }}
                          aria-hidden="true"
                        >
                          {badge.icon || 'military_tech'}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-base font-extrabold text-on-surface truncate">
                          {badge.name}
                        </h3>
                        <p className="text-xs font-semibold text-charcoal-subtle truncate">
                          {badge.tierName}
                        </p>
                      </div>
                    </div>

                    <span className="px-2.5 py-1 rounded-lg bg-surface-container text-on-surface border border-border-hairline text-xs font-extrabold tabular-nums shrink-0">
                      {badge.minXp} - {badge.maxXp >= 999999 ? 'Tak Terbatas' : `${badge.maxXp} XP`}
                    </span>
                  </div>

                  {badge.description && (
                    <p className="text-xs text-charcoal-subtle leading-relaxed">
                      {badge.description}
                    </p>
                  )}

                  {Array.isArray(badge.perks) && badge.perks.length > 0 && (
                    <ul className="space-y-1 text-xs text-on-surface bg-surface-container-low rounded-xl p-3 border border-border-hairline">
                      {badge.perks.map((perk, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <span className="material-symbols-outlined text-[15px] text-primary shrink-0 mt-0.5" aria-hidden="true">
                            check_circle
                          </span>
                          <span>{perk}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="pt-3 border-t border-border-hairline flex items-center justify-end gap-2">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => openEdit(badge)}
                    className="min-h-11 px-3.5 py-2 rounded-xl border border-border-hairline hover:bg-surface-container text-xs font-bold text-on-surface inline-flex items-center gap-1 transition-colors disabled:opacity-50"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      edit
                    </span>
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onDeleteBadge(badge)}
                    className="min-h-11 px-3.5 py-2 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-bold inline-flex items-center gap-1 transition-colors disabled:opacity-50"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      delete
                    </span>
                    <span>Hapus</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <dialog
        ref={dialogRef}
        closedby="any"
        aria-labelledby="badge-form-dialog-title"
        onCancel={(e) => {
          e.preventDefault();
          if (!isSaving) setIsFormOpen(false);
        }}
        onClick={(e) => {
          if (e.target === dialogRef.current && !isSaving) {
            setIsFormOpen(false);
          }
        }}
        className="w-[calc(100vw-2rem)] max-w-xl m-auto p-0 rounded-3xl bg-surface-card text-on-surface border border-border-hairline shadow-2xl backdrop:bg-black/50"
      >
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-border-hairline">
            <h2 id="badge-form-dialog-title" className="text-base font-extrabold text-on-surface">
              {editingBadge ? 'Edit Tingkatan Badge XP' : 'Tambah Tingkatan Badge XP'}
            </h2>
            <button
              type="button"
              onClick={() => !isSaving && setIsFormOpen(false)}
              aria-label="Tutup form badge"
              className="min-w-11 min-h-11 rounded-xl hover:bg-surface-container flex items-center justify-center text-charcoal-subtle"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>

          {formError && (
            <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor={nameId} className="block text-xs font-bold text-on-surface mb-1">
                Nama Badge
              </label>
              <input
                id={nameId}
                type="text"
                required
                minLength={2}
                value={formState.name}
                onChange={(e) => setFormState((p) => ({ ...p, name: e.target.value }))}
                placeholder="Misal: Sepuh Kopi"
                className="w-full min-h-11 px-3.5 py-2 rounded-xl bg-surface border border-border-hairline text-xs sm:text-sm"
              />
            </div>

            <div>
              <label htmlFor={tierId} className="block text-xs font-bold text-on-surface mb-1">
                Nama Tier Kartu
              </label>
              <input
                id={tierId}
                type="text"
                required
                minLength={2}
                value={formState.tierName}
                onChange={(e) => setFormState((p) => ({ ...p, tierName: e.target.value }))}
                placeholder="Misal: Gold Titanium Card"
                className="w-full min-h-11 px-3.5 py-2 rounded-xl bg-surface border border-border-hairline text-xs sm:text-sm"
              />
            </div>

            <div>
              <label htmlFor={minId} className="block text-xs font-bold text-on-surface mb-1">
                Minimal XP
              </label>
              <input
                id={minId}
                type="number"
                required
                min={0}
                value={formState.minXp}
                onChange={(e) => setFormState((p) => ({ ...p, minXp: e.target.value }))}
                className="w-full min-h-11 px-3.5 py-2 rounded-xl bg-surface border border-border-hairline text-xs sm:text-sm tabular-nums"
              />
            </div>

            <div>
              <label htmlFor={maxId} className="block text-xs font-bold text-on-surface mb-1">
                Maksimal XP
              </label>
              <input
                id={maxId}
                type="number"
                required
                min={0}
                value={formState.maxXp}
                onChange={(e) => setFormState((p) => ({ ...p, maxXp: e.target.value }))}
                className="w-full min-h-11 px-3.5 py-2 rounded-xl bg-surface border border-border-hairline text-xs sm:text-sm tabular-nums"
              />
            </div>

            <div>
              <label htmlFor={iconId} className="block text-xs font-bold text-on-surface mb-1">
                Ikon Badge
              </label>
              <select
                id={iconId}
                value={formState.icon}
                onChange={(e) => setFormState((p) => ({ ...p, icon: e.target.value }))}
                className="w-full min-h-11 px-3.5 py-2 rounded-xl bg-surface border border-border-hairline text-xs sm:text-sm font-semibold"
              >
                {ICON_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label} ({opt.value})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor={colorId} className="block text-xs font-bold text-on-surface mb-1">
                Warna Aksen Badge (Hex)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label="Pilih warna badge"
                  value={/^#[0-9a-fA-F]{6}$/.test(formState.badgeColor) ? formState.badgeColor : '#56650F'}
                  onChange={(e) => setFormState((p) => ({ ...p, badgeColor: e.target.value }))}
                  className="w-11 h-11 rounded-xl border border-border-hairline bg-surface p-1 cursor-pointer shrink-0"
                />
                <input
                  id={colorId}
                  type="text"
                  required
                  value={formState.badgeColor}
                  onChange={(e) => setFormState((p) => ({ ...p, badgeColor: e.target.value }))}
                  className="w-full min-h-11 px-3 py-2 rounded-xl bg-surface border border-border-hairline text-xs sm:text-sm font-mono uppercase"
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor={descId} className="block text-xs font-bold text-on-surface mb-1">
                Deskripsi Tingkatan
              </label>
              <textarea
                id={descId}
                rows={2}
                maxLength={400}
                value={formState.description}
                onChange={(e) => setFormState((p) => ({ ...p, description: e.target.value }))}
                className="w-full px-3.5 py-2 rounded-xl bg-surface border border-border-hairline text-xs sm:text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor={perksId} className="block text-xs font-bold text-on-surface mb-1">
                Keuntungan / Perks (1 baris per poin)
              </label>
              <textarea
                id={perksId}
                rows={3}
                value={formState.perksText}
                onChange={(e) => setFormState((p) => ({ ...p, perksText: e.target.value }))}
                placeholder={'Lencana eksklusif di profil & Feeds\nAkses penukaran merchandise edisi terbatas'}
                className="w-full px-3.5 py-2 rounded-xl bg-surface border border-border-hairline text-xs sm:text-sm"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-border-hairline flex justify-end gap-2">
            <button
              type="button"
              disabled={isSaving}
              onClick={() => setIsFormOpen(false)}
              className="min-h-11 px-4 py-2 rounded-xl border border-border-hairline bg-surface hover:bg-surface-container text-xs font-bold text-on-surface"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="min-h-11 px-5 py-2 rounded-xl bg-inverse-surface hover:bg-black text-inverse-on-surface text-xs font-bold disabled:opacity-50"
            >
              {isSaving ? 'Menyimpan...' : editingBadge ? 'Simpan Perubahan' : 'Simpan Badge XP'}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
