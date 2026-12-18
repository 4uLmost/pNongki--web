import React, { useEffect, useId, useRef, useState } from 'react';
import { api, validateImageFile } from '../../lib/api';

const EMPTY_REWARD_FORM = {
  title: '',
  rewardType: 'MERCHANDISE',
  pointCost: '200',
  stock: '10',
  merchant: 'Official Merchandise pNongki!',
  voucherCode: '',
  imageUrl: '',
  description: '',
  isActive: true,
};

function formatDateId(iso) {
  if (!iso) return '-';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return '-';
  }
}

export default function AdminRewardTab({
  rewards = [],
  isRewardsLoading = false,
  rewardsError = null,
  onRetryRewards,
  claims = [],
  pendingClaimsCount: propPendingClaimsCount,
  isClaimsLoading = false,
  claimsError = null,
  onRetryClaims,
  claimFilter = 'MENUNGGU_PENGAMBILAN',
  setClaimFilter,
  claimSearch = '',
  setClaimSearch,
  onCreateReward,
  onUpdateReward,
  onDeleteReward,
  onCompleteClaim,
  actionLoadingId = null,
  showToast,
}) {
  const [subTab, setSubTab] = useState('catalog');
  const [editingReward, setEditingReward] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formState, setFormState] = useState(EMPTY_REWARD_FORM);
  const [formError, setFormError] = useState('');
  const [isUploadingImg, setIsUploadingImg] = useState(false);
  const [isSavingForm, setIsSavingForm] = useState(false);

  const [verifyingClaim, setVerifyingClaim] = useState(null);
  const [verifyCodeInput, setVerifyCodeInput] = useState('');
  const [verifyError, setVerifyError] = useState('');
  const [isVerifyingBusy, setIsVerifyingBusy] = useState(false);

  const rewardDialogRef = useRef(null);
  const verifyDialogRef = useRef(null);
  const fileInputRef = useRef(null);

  const searchId = useId();
  const titleId = useId();
  const typeId = useId();
  const costId = useId();
  const stockId = useId();
  const merchantId = useId();
  const voucherId = useId();
  const descId = useId();
  const activeId = useId();
  const verifyInputId = useId();

  useEffect(() => {
    const dlg = rewardDialogRef.current;
    if (!dlg) return;
    if (isFormOpen) {
      if (!dlg.open) dlg.showModal();
    } else if (dlg.open) {
      dlg.close();
    }
  }, [isFormOpen]);

  useEffect(() => {
    const dlg = verifyDialogRef.current;
    if (!dlg) return;
    if (verifyingClaim) {
      if (!dlg.open) dlg.showModal();
    } else if (dlg.open) {
      dlg.close();
    }
  }, [verifyingClaim]);

  const openCreateDialog = () => {
    setEditingReward(null);
    setFormState(EMPTY_REWARD_FORM);
    setFormError('');
    setIsFormOpen(true);
  };

  const openEditDialog = (reward) => {
    setEditingReward(reward);
    setFormState({
      title: reward.title || '',
      rewardType: reward.rewardType || 'VOUCHER',
      pointCost: String(reward.pointCost ?? 100),
      stock: String(reward.stock ?? 0),
      merchant: reward.merchant || '',
      voucherCode: reward.voucherCode || '',
      imageUrl: reward.imageUrl || '',
      description: reward.description || '',
      isActive: Boolean(reward.isActive),
    });
    setFormError('');
    setIsFormOpen(true);
  };

  const handleUploadRewardImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validation = validateImageFile(file);
    if (!validation.valid) {
      setFormError(validation.error);
      e.target.value = '';
      return;
    }

    setIsUploadingImg(true);
    setFormError('');
    try {
      const uploaded = await api.uploadImage(file, 'rewards');
      setFormState((prev) => ({ ...prev, imageUrl: uploaded.url }));
      showToast?.('Foto reward berhasil diunggah ke Cloudflare R2.');
    } catch (err) {
      setFormError(err.message || 'Gagal mengunggah gambar reward ke Cloudflare R2.');
    } finally {
      setIsUploadingImg(false);
      e.target.value = '';
    }
  };

  const handleSubmitReward = async (e) => {
    e.preventDefault();
    const cleanTitle = formState.title.trim();
    const cleanMerchant = formState.merchant.trim();
    const cleanImage = formState.imageUrl.trim();
    const costNum = Number(formState.pointCost);
    const stockNum = Number(formState.stock);

    if (cleanTitle.length < 3) {
      setFormError('Judul reward minimal 3 karakter.');
      return;
    }
    if (cleanMerchant.length < 2) {
      setFormError('Nama merchant minimal 2 karakter.');
      return;
    }
    if (!/^https?:\/\//i.test(cleanImage)) {
      setFormError('Unggah gambar reward ke Cloudflare R2 terlebih dahulu.');
      return;
    }
    if (!Number.isInteger(costNum) || costNum < 1) {
      setFormError('Biaya poin minimal 1.');
      return;
    }
    if (!Number.isInteger(stockNum) || stockNum < 0) {
      setFormError('Stok tidak boleh kurang dari 0.');
      return;
    }

    setIsSavingForm(true);
    setFormError('');
    try {
      const payload = {
        title: cleanTitle,
        rewardType: formState.rewardType,
        pointCost: costNum,
        stock: stockNum,
        merchant: cleanMerchant,
        voucherCode: formState.voucherCode.trim() || null,
        imageUrl: cleanImage,
        description: formState.description.trim() || null,
        isActive: Boolean(formState.isActive),
      };
      if (editingReward) {
        await onUpdateReward(editingReward.id, payload);
      } else {
        await onCreateReward(payload);
      }
      setIsFormOpen(false);
    } catch (err) {
      setFormError(err.message || 'Gagal menyimpan data reward.');
    } finally {
      setIsSavingForm(false);
    }
  };

  const handleOpenVerifyModal = (claim) => {
    setVerifyingClaim(claim);
    setVerifyCodeInput('');
    setVerifyError('');
  };

  const handleConfirmVerifyClaim = async (e) => {
    e.preventDefault();
    if (!verifyingClaim) return;
    const cleanCode = verifyCodeInput.trim().toUpperCase();
    if (!cleanCode) {
      setVerifyError('Masukkan kode klaim unik dari tiket pengguna.');
      return;
    }

    setIsVerifyingBusy(true);
    setVerifyError('');
    try {
      await onCompleteClaim(verifyingClaim.id, cleanCode);
      setVerifyingClaim(null);
    } catch (err) {
      setVerifyError(err.message || 'Kode klaim tidak cocok atau gagal memvalidasi tiket.');
    } finally {
      setIsVerifyingBusy(false);
    }
  };

  const pendingClaimsCount =
    propPendingClaimsCount !== undefined
      ? propPendingClaimsCount
      : claims.filter((c) => c.statusCode === 'MENUNGGU_PENGAMBILAN').length;

  return (
    <div className="space-y-5">
      <div className="bg-surface-card border border-border-hairline rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={subTab === 'catalog'}
            onClick={() => setSubTab('catalog')}
            className={`min-h-11 px-4 py-2 rounded-full text-xs font-bold transition-colors inline-flex items-center gap-2 ${
              subTab === 'catalog'
                ? 'bg-inverse-surface text-inverse-on-surface'
                : 'bg-surface hover:bg-surface-container text-charcoal-subtle border border-border-hairline'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              redeem
            </span>
            <span>Katalog Reward</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums ${
                subTab === 'catalog'
                  ? 'bg-white/20 text-white'
                  : 'bg-surface-container text-on-surface'
              }`}
            >
              {rewards.length}
            </span>
          </button>

          <button
            type="button"
            aria-pressed={subTab === 'claims'}
            onClick={() => setSubTab('claims')}
            className={`min-h-11 px-4 py-2 rounded-full text-xs font-bold transition-colors inline-flex items-center gap-2 ${
              subTab === 'claims'
                ? 'bg-inverse-surface text-inverse-on-surface'
                : 'bg-surface hover:bg-surface-container text-charcoal-subtle border border-border-hairline'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              qr_code_scanner
            </span>
            <span>Antrean Klaim Merchandise</span>
            {pendingClaimsCount > 0 && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums ${
                  subTab === 'claims'
                    ? 'bg-primary-container text-on-primary-fixed'
                    : 'bg-amber-700 text-white'
                }`}
              >
                {pendingClaimsCount}
              </span>
            )}
          </button>
        </div>

        {subTab === 'catalog' && (
          <button
            type="button"
            onClick={openCreateDialog}
            className="min-h-11 px-4 py-2 rounded-xl bg-primary-container hover:bg-accent-hover text-on-primary-fixed text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-xs transition-colors"
          >
            <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
              add
            </span>
            <span>Tambah Reward</span>
          </button>
        )}
      </div>

      {subTab === 'catalog' ? (
        isRewardsLoading ? (
          <div className="py-16 text-center bg-surface-card border border-border-hairline rounded-2xl" aria-busy="true">
            <span className="material-symbols-outlined text-[32px] text-primary animate-spin" aria-hidden="true">
              progress_activity
            </span>
            <p className="text-xs font-semibold text-charcoal-subtle mt-2">
              Memuat katalog reward...
            </p>
          </div>
        ) : rewardsError ? (
          <div role="alert" className="py-12 text-center bg-surface-card border border-dashed border-error/40 rounded-3xl p-8 flex flex-col items-center gap-3">
            <h2 className="text-base font-bold text-on-surface">Gagal Memuat Katalog Reward</h2>
            <p className="text-xs text-charcoal-subtle">{rewardsError}</p>
            <button
              type="button"
              onClick={onRetryRewards}
              className="min-h-11 px-5 py-2 rounded-xl bg-primary-container text-on-primary-fixed text-xs font-bold"
            >
              Coba Lagi
            </button>
          </div>
        ) : rewards.length === 0 ? (
          <div className="py-14 text-center bg-surface-card border border-dashed border-border-hairline rounded-3xl p-8 space-y-2">
            <h2 className="text-base font-bold text-on-surface">Belum Ada Item Reward</h2>
            <p className="text-xs text-charcoal-subtle">
              Tambahkan voucer kafe atau merchandise resmi untuk penukaran poin mahasiswa.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {rewards.map((reward) => {
              const isBusy = actionLoadingId === reward.id;
              return (
                <div
                  key={reward.id}
                  className="bg-surface-card border border-border-hairline rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4 shadow-[0_1px_3px_rgba(0,0,0,0.02)]"
                >
                  <div className="flex items-start gap-4">
                    <img
                      src={reward.imageUrl}
                      alt={reward.title}
                      width={88}
                      height={88}
                      loading="lazy"
                      decoding="async"
                      className="w-20 h-20 sm:w-22 sm:h-22 rounded-xl object-cover shrink-0 border border-border-hairline bg-surface-container"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        <span className="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase bg-surface-container text-on-surface border border-border-hairline">
                          {reward.rewardType === 'MERCHANDISE' ? 'Merchandise' : 'Voucer'}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                            reward.isActive
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-surface-container text-charcoal-subtle border-border-hairline'
                          }`}
                        >
                          {reward.isActive ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </div>
                      <h3 className="text-sm sm:text-base font-extrabold text-on-surface leading-snug">
                        {reward.title}
                      </h3>
                      <p className="text-xs text-charcoal-subtle mt-0.5 truncate">
                        {reward.merchant}
                      </p>
                      <div className="flex flex-wrap items-center gap-3 mt-2 text-xs font-bold tabular-nums">
                        <span className="text-primary">{reward.pointCost} Poin</span>
                        <span className="text-on-surface">Stok: {reward.stock}</span>
                        {reward.voucherCode && (
                          <span className="font-mono text-[11px] bg-surface-container px-2 py-0.5 rounded">
                            {reward.voucherCode}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-border-hairline flex flex-wrap items-center justify-end gap-2">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        onUpdateReward(reward.id, { isActive: !reward.isActive })
                      }
                      className="min-h-11 px-3 py-2 rounded-xl border border-border-hairline hover:bg-surface-container text-xs font-bold text-on-surface transition-colors disabled:opacity-50"
                    >
                      {reward.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => openEditDialog(reward)}
                      className="min-h-11 px-3 py-2 rounded-xl border border-border-hairline hover:bg-surface-container text-xs font-bold text-on-surface inline-flex items-center gap-1 transition-colors disabled:opacity-50"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        edit
                      </span>
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onDeleteReward(reward)}
                      className="min-h-11 px-3 py-2 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-bold inline-flex items-center gap-1 transition-colors disabled:opacity-50"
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
        )
      ) : (
        <div className="space-y-4">
          <search className="bg-surface-card border border-border-hairline rounded-2xl p-4 sm:p-5 space-y-3">
            <div>
              <label htmlFor={searchId} className="block text-xs font-bold text-on-surface mb-1.5">
                Cari Kode Klaim atau Pemilik Tiket
              </label>
              <div className="relative">
                <span
                  className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-charcoal-subtle pointer-events-none"
                  aria-hidden="true"
                >
                  search
                </span>
                <input
                  id={searchId}
                  type="search"
                  value={claimSearch}
                  onChange={(e) => setClaimSearch(e.target.value)}
                  placeholder="Contoh: MCH-A1B2C3D4, nama mahasiswa, atau nama hadiah..."
                  className="w-full min-h-11 pl-10 pr-3.5 py-2 rounded-xl bg-surface border border-border-hairline text-xs sm:text-sm text-on-surface placeholder:text-charcoal-subtle focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-border-hairline">
              {[
                { key: 'MENUNGGU_PENGAMBILAN', label: 'Menunggu Pengambilan' },
                { key: 'COMPLETED', label: 'Selesai (COMPLETED)' },
                { key: 'EXPIRED', label: 'Kedaluwarsa' },
                { key: 'ALL', label: 'Semua Status' },
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  aria-pressed={claimFilter === item.key}
                  onClick={() => setClaimFilter(item.key)}
                  className={`min-h-11 px-3.5 py-2 rounded-full text-xs font-bold transition-colors ${
                    claimFilter === item.key
                      ? 'bg-inverse-surface text-inverse-on-surface'
                      : 'bg-surface hover:bg-surface-container text-charcoal-subtle border border-border-hairline'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </search>

          {isClaimsLoading ? (
            <div className="py-16 text-center bg-surface-card border border-border-hairline rounded-2xl" aria-busy="true">
              <span className="material-symbols-outlined text-[32px] text-primary animate-spin" aria-hidden="true">
                progress_activity
              </span>
              <p className="text-xs font-semibold text-charcoal-subtle mt-2">
                Memuat antrean tiket klaim...
              </p>
            </div>
          ) : claimsError ? (
            <div role="alert" className="py-12 text-center bg-surface-card border border-dashed border-error/40 rounded-3xl p-8 space-y-2">
              <h2 className="text-base font-bold text-on-surface">Gagal Memuat Tiket Klaim</h2>
              <p className="text-xs text-charcoal-subtle">{claimsError}</p>
              <button
                type="button"
                onClick={onRetryClaims}
                className="min-h-11 px-5 py-2 rounded-xl bg-primary-container text-on-primary-fixed text-xs font-bold"
              >
                Coba Lagi
              </button>
            </div>
          ) : claims.length === 0 ? (
            <div className="py-14 text-center bg-surface-card border border-dashed border-border-hairline rounded-3xl p-8 space-y-1">
              <h2 className="text-base font-bold text-on-surface">Tidak Ada Tiket Klaim</h2>
              <p className="text-xs text-charcoal-subtle">
                Belum ada tiket penukaran hadiah yang sesuai filter atau pencarian.
              </p>
            </div>
          ) : (
            <div className="owner-table-wrapper bg-surface-card border border-border-hairline rounded-2xl shadow-[0_1px_3px_rgba(0,0,0,0.02)]">
              <table className="w-full border-collapse text-left">
                <caption className="sr-only">Daftar antrean klaim reward dan merchandise</caption>
                <thead className="bg-surface-container-low border-b border-border-hairline">
                  <tr>
                    <th scope="col" className="px-4 py-3.5 text-[11px] font-extrabold uppercase tracking-wider text-charcoal-subtle">
                      Kode Klaim
                    </th>
                    <th scope="col" className="px-4 py-3.5 text-[11px] font-extrabold uppercase tracking-wider text-charcoal-subtle">
                      Hadiah
                    </th>
                    <th scope="col" className="px-4 py-3.5 text-[11px] font-extrabold uppercase tracking-wider text-charcoal-subtle">
                      Penukar
                    </th>
                    <th scope="col" className="px-4 py-3.5 text-[11px] font-extrabold uppercase tracking-wider text-charcoal-subtle">
                      Status
                    </th>
                    <th scope="col" className="px-4 py-3.5 text-[11px] font-extrabold uppercase tracking-wider text-charcoal-subtle">
                      Validasi
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-hairline">
                  {claims.map((claim) => {
                    const isPending = claim.statusCode === 'MENUNGGU_PENGAMBILAN';
                    const isBusy = actionLoadingId === claim.id;
                    return (
                      <tr key={claim.id} className="hover:bg-surface-container-low/60">
                        <td data-label="Kode Klaim" className="px-4 py-3.5 align-middle">
                          <span className="font-mono text-xs font-extrabold px-2.5 py-1 rounded-lg bg-surface-container text-on-surface border border-border-hairline">
                            {claim.claimCode}
                          </span>
                          <p className="text-[10px] text-charcoal-subtle mt-1">
                            {formatDateId(claim.createdAt)}
                          </p>
                        </td>
                        <td data-label="Hadiah" className="px-4 py-3.5 align-middle">
                          <p className="text-xs font-extrabold text-on-surface">{claim.title}</p>
                          <p className="text-[11px] text-charcoal-subtle">
                            {claim.rewardType === 'MERCHANDISE' ? 'Merchandise' : 'Voucer'} · {claim.pointCost} Poin
                          </p>
                        </td>
                        <td data-label="Penukar" className="px-4 py-3.5 align-middle">
                          <p className="text-xs font-bold text-on-surface">{claim.userName}</p>
                          <p className="text-[11px] text-charcoal-subtle">{claim.userEmail}</p>
                        </td>
                        <td data-label="Status" className="px-4 py-3.5 align-middle">
                          <span
                            className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                              claim.statusCode === 'COMPLETED'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : claim.statusCode === 'EXPIRED'
                                ? 'bg-surface-container text-charcoal-subtle border-border-hairline'
                                : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                          >
                            {claim.statusCode === 'COMPLETED'
                              ? 'COMPLETED'
                              : claim.statusCode === 'EXPIRED'
                              ? 'EXPIRED'
                              : 'Menunggu Ambil'}
                          </span>
                        </td>
                        <td data-label="Validasi" className="px-4 py-3.5 align-middle">
                          {isPending ? (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleOpenVerifyModal(claim)}
                              className="min-h-11 px-3.5 py-2 rounded-xl bg-primary-container hover:bg-accent-hover text-on-primary-fixed text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
                            >
                              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                                verified
                              </span>
                              <span>Cocokkan &amp; Selesaikan</span>
                            </button>
                          ) : (
                            <span className="text-xs text-charcoal-subtle font-semibold">
                              Tervalidasi
                            </span>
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
      )}

      <dialog
        ref={rewardDialogRef}
        closedby="any"
        aria-labelledby="reward-form-dialog-title"
        onCancel={(e) => {
          e.preventDefault();
          if (!isSavingForm) setIsFormOpen(false);
        }}
        onClick={(e) => {
          if (e.target === rewardDialogRef.current && !isSavingForm) {
            setIsFormOpen(false);
          }
        }}
        className="w-[calc(100vw-2rem)] max-w-xl m-auto p-0 rounded-3xl bg-surface-card text-on-surface border border-border-hairline shadow-2xl backdrop:bg-black/50"
      >
        <form onSubmit={handleSubmitReward} className="p-6 space-y-4">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-border-hairline">
            <h2 id="reward-form-dialog-title" className="text-base font-extrabold text-on-surface">
              {editingReward ? 'Edit Item Reward' : 'Tambah Item Reward Baru'}
            </h2>
            <button
              type="button"
              onClick={() => !isSavingForm && setIsFormOpen(false)}
              aria-label="Tutup form reward"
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
            <div className="sm:col-span-2">
              <label htmlFor={titleId} className="block text-xs font-bold text-on-surface mb-1">
                Judul Reward
              </label>
              <input
                id={titleId}
                type="text"
                required
                minLength={3}
                maxLength={140}
                value={formState.title}
                onChange={(e) => setFormState((p) => ({ ...p, title: e.target.value }))}
                placeholder="Misal: Tumbler Stainless pNongki!"
                className="w-full min-h-11 px-3.5 py-2 rounded-xl bg-surface border border-border-hairline text-xs sm:text-sm"
              />
            </div>

            <div>
              <label htmlFor={typeId} className="block text-xs font-bold text-on-surface mb-1">
                Tipe Hadiah
              </label>
              <select
                id={typeId}
                value={formState.rewardType}
                onChange={(e) => setFormState((p) => ({ ...p, rewardType: e.target.value }))}
                className="w-full min-h-11 px-3.5 py-2 rounded-xl bg-surface border border-border-hairline text-xs sm:text-sm font-semibold"
              >
                <option value="MERCHANDISE">Merchandise Fisik</option>
                <option value="VOUCHER">Voucer Kafe Digital</option>
              </select>
            </div>

            <div>
              <label htmlFor={merchantId} className="block text-xs font-bold text-on-surface mb-1">
                Merchant / Penyelenggara
              </label>
              <input
                id={merchantId}
                type="text"
                required
                minLength={2}
                value={formState.merchant}
                onChange={(e) => setFormState((p) => ({ ...p, merchant: e.target.value }))}
                className="w-full min-h-11 px-3.5 py-2 rounded-xl bg-surface border border-border-hairline text-xs sm:text-sm"
              />
            </div>

            <div>
              <label htmlFor={costId} className="block text-xs font-bold text-on-surface mb-1">
                Biaya Poin
              </label>
              <input
                id={costId}
                type="number"
                required
                min={1}
                value={formState.pointCost}
                onChange={(e) => setFormState((p) => ({ ...p, pointCost: e.target.value }))}
                className="w-full min-h-11 px-3.5 py-2 rounded-xl bg-surface border border-border-hairline text-xs sm:text-sm tabular-nums"
              />
            </div>

            <div>
              <label htmlFor={stockId} className="block text-xs font-bold text-on-surface mb-1">
                Stok Tersedia
              </label>
              <input
                id={stockId}
                type="number"
                required
                min={0}
                value={formState.stock}
                onChange={(e) => setFormState((p) => ({ ...p, stock: e.target.value }))}
                className="w-full min-h-11 px-3.5 py-2 rounded-xl bg-surface border border-border-hairline text-xs sm:text-sm tabular-nums"
              />
            </div>

            {formState.rewardType === 'VOUCHER' && (
              <div className="sm:col-span-2">
                <label htmlFor={voucherId} className="block text-xs font-bold text-on-surface mb-1">
                  Kode Voucer Digital (Opsional)
                </label>
                <input
                  id={voucherId}
                  type="text"
                  maxLength={64}
                  value={formState.voucherCode}
                  onChange={(e) => setFormState((p) => ({ ...p, voucherCode: e.target.value }))}
                  placeholder="Contoh: KOFFIE50PNONGKI"
                  className="w-full min-h-11 px-3.5 py-2 rounded-xl bg-surface border border-border-hairline text-xs sm:text-sm font-mono"
                />
              </div>
            )}

            <div className="sm:col-span-2 space-y-2">
              <span className="block text-xs font-bold text-on-surface">
                Gambar Reward (Cloudflare R2)
              </span>
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                {formState.imageUrl && (
                  <img
                    src={formState.imageUrl}
                    alt="Pratinjau gambar reward"
                    width={72}
                    height={72}
                    className="w-18 h-18 rounded-xl object-cover border border-border-hairline shrink-0"
                  />
                )}
                <div className="flex flex-col gap-2 w-full">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleUploadRewardImage}
                    className="sr-only"
                  />
                  <button
                    type="button"
                    disabled={isUploadingImg}
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-11 px-4 py-2 rounded-xl border border-border-hairline bg-surface hover:bg-surface-container text-xs font-bold text-on-surface inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                  >
                    <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                      cloud_upload
                    </span>
                    <span>{isUploadingImg ? 'Mengunggah ke R2...' : 'Unggah Foto ke Cloudflare R2'}</span>
                  </button>
                  <input
                    type="url"
                    aria-label="URL Gambar Reward"
                    placeholder="Atau tempel URL CDN https://..."
                    value={formState.imageUrl}
                    onChange={(e) => setFormState((p) => ({ ...p, imageUrl: e.target.value }))}
                    className="w-full min-h-11 px-3.5 py-2 rounded-xl bg-surface border border-border-hairline text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor={descId} className="block text-xs font-bold text-on-surface mb-1">
                Deskripsi Singkat
              </label>
              <textarea
                id={descId}
                rows={2}
                maxLength={600}
                value={formState.description}
                onChange={(e) => setFormState((p) => ({ ...p, description: e.target.value }))}
                className="w-full px-3.5 py-2 rounded-xl bg-surface border border-border-hairline text-xs sm:text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor={activeId} className="inline-flex items-center gap-2.5 min-h-11 cursor-pointer">
                <input
                  id={activeId}
                  type="checkbox"
                  checked={formState.isActive}
                  onChange={(e) => setFormState((p) => ({ ...p, isActive: e.target.checked }))}
                  className="w-4 h-4 accent-primary"
                />
                <span className="text-xs font-bold text-on-surface">
                  Tampilkan reward di katalog penukaran publik
                </span>
              </label>
            </div>
          </div>

          <div className="pt-3 border-t border-border-hairline flex justify-end gap-2">
            <button
              type="button"
              disabled={isSavingForm}
              onClick={() => setIsFormOpen(false)}
              className="min-h-11 px-4 py-2 rounded-xl border border-border-hairline bg-surface hover:bg-surface-container text-xs font-bold text-on-surface"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSavingForm || isUploadingImg}
              className="min-h-11 px-5 py-2 rounded-xl bg-inverse-surface hover:bg-black text-inverse-on-surface text-xs font-bold disabled:opacity-50"
            >
              {isSavingForm ? 'Menyimpan...' : editingReward ? 'Simpan Perubahan' : 'Simpan Reward'}
            </button>
          </div>
        </form>
      </dialog>

      <dialog
        ref={verifyDialogRef}
        closedby="any"
        aria-labelledby="verify-claim-dialog-title"
        onCancel={(e) => {
          e.preventDefault();
          if (!isVerifyingBusy) setVerifyingClaim(null);
        }}
        onClick={(e) => {
          if (e.target === verifyDialogRef.current && !isVerifyingBusy) {
            setVerifyingClaim(null);
          }
        }}
        className="w-[calc(100vw-2rem)] max-w-md m-auto p-0 rounded-3xl bg-surface-card text-on-surface border border-border-hairline shadow-2xl backdrop:bg-black/50"
      >
        {verifyingClaim && (
          <form onSubmit={handleConfirmVerifyClaim} className="p-6 space-y-4">
            <h2 id="verify-claim-dialog-title" className="text-base font-extrabold text-on-surface">
              Validasi Pengambilan Merchandise
            </h2>
            <p className="text-xs text-charcoal-subtle leading-relaxed">
              Cocokkan kode klaim unik dari tiket <strong>{verifyingClaim.userName}</strong> untuk hadiah{' '}
              <strong>{verifyingClaim.title}</strong> ({verifyingClaim.claimCode}) sebelum menandai{' '}
              <strong>COMPLETED</strong>.
            </p>

            {verifyError && (
              <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
                {verifyError}
              </div>
            )}

            <div>
              <label htmlFor={verifyInputId} className="block text-xs font-bold text-on-surface mb-1">
                Masukkan Kode Klaim Unik
              </label>
              <input
                id={verifyInputId}
                type="text"
                required
                value={verifyCodeInput}
                onChange={(e) => setVerifyCodeInput(e.target.value.toUpperCase())}
                placeholder={verifyingClaim.claimCode}
                className="w-full min-h-11 px-3.5 py-2 rounded-xl bg-surface border border-border-hairline text-xs sm:text-sm font-mono uppercase"
              />
            </div>

            <div className="pt-2 border-t border-border-hairline flex justify-end gap-2">
              <button
                type="button"
                disabled={isVerifyingBusy}
                onClick={() => setVerifyingClaim(null)}
                className="min-h-11 px-4 py-2 rounded-xl border border-border-hairline bg-surface hover:bg-surface-container text-xs font-bold text-on-surface"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isVerifyingBusy}
                className="min-h-11 px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold disabled:opacity-50"
              >
                {isVerifyingBusy ? 'Memvalidasi...' : 'Konfirmasi COMPLETED'}
              </button>
            </div>
          </form>
        )}
      </dialog>
    </div>
  );
}
