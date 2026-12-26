import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import AdminActionDialog from '../components/admin/AdminActionDialog';
import AdminBadgeTab from '../components/admin/AdminBadgeTab';
import AdminBannerTab from '../components/admin/AdminBannerTab';
import AdminKelolaTab from '../components/admin/AdminKelolaTab';
import AdminKontenTab from '../components/admin/AdminKontenTab';
import AdminPartnershipTab from '../components/admin/AdminPartnershipTab';
import AdminRewardTab from '../components/admin/AdminRewardTab';
import AdminStatCards from '../components/admin/AdminStatCards';
import AdminTempatTab from '../components/admin/AdminTempatTab';
import AdminUsersTab from '../components/admin/AdminUsersTab';
import { useAuth } from '../context/useAuth';
import { api } from '../lib/api';

export default function AdminDashboardPage({
  onNavigate,
  onOpenAudit,
  initialTab = null,
  returnToast = '',
  onConsumeReturnState,
  isDesktopSidebarOpen = true,
  onCloseDesktopSidebar,
  isMobileMenuOpen = false,
  onCloseMobileMenu,
}) {
  const { user: authUser } = useAuth();
  const user =
    authUser ||
    (() => {
      try {
        const saved = localStorage.getItem('pnongki_auth_user');
        if (saved) return JSON.parse(saved);
      } catch {
        // Abaikan kegagalan parsing storage
      }
      return null;
    })();

  const cleanEmail = (user?.email || '').toLowerCase().trim();
  const cleanRole = String(user?.role || '').toLowerCase().trim();
  const isSuperAdmin = cleanRole === 'super_admin' || cleanEmail === 'superadmin@admin.pnongki';
  const isAdmin =
    isSuperAdmin || cleanRole === 'admin' || cleanEmail.includes('@admin.pnongki');

  const [activeTab, setActiveTab] = useState(() => initialTab || 'approval-tempat');
  const [places, setPlaces] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toastMessage, setToastMessage] = useState(() => returnToast || null);
  const [actionLoadingId, setActionLoadingId] = useState(null);

  const [tempatFilter, setTempatFilter] = useState('pending');
  const [tempatSearch, setTempatSearch] = useState('');

  const [partnerFilter, setPartnerFilter] = useState('pending');
  const [partnerSearch, setPartnerSearch] = useState('');

  const [managedUsers, setManagedUsers] = useState([]);
  const [usersSummary, setUsersSummary] = useState({
    total: 0,
    activeCount: 0,
    suspendedCount: 0,
    roleCounts: { USER: 0, OWNER: 0, ADMIN: 0, SUPER_ADMIN: 0 },
  });
  const [isUsersLoading, setIsUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState(null);
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('ALL');
  const [userStatusFilter, setUserStatusFilter] = useState('all');

  const [adminUsers, setAdminUsers] = useState([]);
  const [isAdminUsersLoading, setIsAdminUsersLoading] = useState(false);
  const [adminUsersError, setAdminUsersError] = useState(null);
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [isCreatingAdmin, setIsCreatingAdmin] = useState(false);
  const [deletingAdminId, setDeletingAdminId] = useState(null);

  const [actionDialog, setActionDialog] = useState(null);
  const [isDialogBusy, setIsDialogBusy] = useState(false);

  const [adminPosts, setAdminPosts] = useState([]);
  const [adminPostsTotal, setAdminPostsTotal] = useState(0);
  const [isPostsLoading, setIsPostsLoading] = useState(false);
  const [postsError, setPostsError] = useState(null);
  const [adminReviews, setAdminReviews] = useState([]);
  const [isReviewsLoading, setIsReviewsLoading] = useState(false);
  const [reviewsError, setReviewsError] = useState(null);
  const [contentSearch, setContentSearch] = useState('');

  const [adminRewards, setAdminRewards] = useState([]);
  const [isRewardsLoading, setIsRewardsLoading] = useState(false);
  const [rewardsError, setRewardsError] = useState(null);
  const [adminClaims, setAdminClaims] = useState([]);
  const [isClaimsLoading, setIsClaimsLoading] = useState(false);
  const [claimsError, setClaimsError] = useState(null);
  const [claimFilter, setClaimFilter] = useState('MENUNGGU_PENGAMBILAN');
  const [claimSearch, setClaimSearch] = useState('');

  const [adminBadges, setAdminBadges] = useState([]);
  const [isBadgesLoading, setIsBadgesLoading] = useState(false);
  const [badgesError, setBadgesError] = useState(null);

  const [adminPromotions, setAdminPromotions] = useState([]);
  const [isPromotionsLoading, setIsPromotionsLoading] = useState(false);
  const [promotionsError, setPromotionsError] = useState(null);
  const [bannerStatusFilter, setBannerStatusFilter] = useState('ALL');
  const [bannerSearch, setBannerSearch] = useState('');

  const toastTimerRef = useRef(null);
  const tabRefs = useRef({});
  const tabBaseId = useId();

  const showToast = useCallback((msg) => {
    setToastMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 4500);
  }, []);

  useEffect(() => {
    if (!initialTab && !returnToast) return undefined;
    if (returnToast) {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => {
        setToastMessage(null);
      }, 4500);
    }
    onConsumeReturnState?.();
    return undefined;
  }, [initialTab, returnToast, onConsumeReturnState]);

  useEffect(() => () => clearTimeout(toastTimerRef.current), []);

  useEffect(() => {
    if (!isMobileMenuOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        onCloseMobileMenu?.();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isMobileMenuOpen, onCloseMobileMenu]);

  const loadAdminData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await api.getAdminPlaces();
      setPlaces(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Gagal memuat daftar tempat. Silakan coba lagi.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loadManagedUsers = useCallback(async () => {
    if (!isAdmin) return;
    setIsUsersLoading(true);
    setUsersError(null);
    try {
      const result = await api.getManagedUsers({
        search: userSearch,
        role: userRoleFilter,
        status: userStatusFilter,
      });
      setManagedUsers(result.users);
      setUsersSummary(result.summary);
    } catch (err) {
      setUsersError(err.message || 'Gagal memuat daftar pengguna.');
    } finally {
      setIsUsersLoading(false);
    }
  }, [isAdmin, userSearch, userRoleFilter, userStatusFilter]);

  const loadAdminUsers = useCallback(async () => {
    if (!isSuperAdmin) return;
    setIsAdminUsersLoading(true);
    setAdminUsersError(null);
    try {
      const data = await api.getAdminUsers();
      setAdminUsers(Array.isArray(data) ? data : []);
    } catch (err) {
      setAdminUsersError(err.message || 'Gagal memuat daftar akun admin. Silakan coba lagi.');
    } finally {
      setIsAdminUsersLoading(false);
    }
  }, [isSuperAdmin]);

  const loadContentModeration = useCallback(async () => {
    if (!isAdmin) return;
    setIsPostsLoading(true);
    setIsReviewsLoading(true);
    setPostsError(null);
    setReviewsError(null);
    try {
      const [postsRes, reviewsRes] = await Promise.all([
        api.getPosts({ page: 1, limit: 30, search: contentSearch }).catch((err) => {
          setPostsError(err.message || 'Gagal memuat postingan Feeds.');
          return null;
        }),
        api.getAdminReviews({ search: contentSearch }).catch((err) => {
          setReviewsError(err.message || 'Gagal memuat ulasan tempat.');
          return null;
        }),
      ]);
      if (postsRes) {
        setAdminPosts(Array.isArray(postsRes.data) ? postsRes.data : []);
        setAdminPostsTotal(Number(postsRes.meta?.total ?? postsRes.data?.length ?? 0));
      }
      if (reviewsRes) {
        setAdminReviews(Array.isArray(reviewsRes) ? reviewsRes : []);
      }
    } finally {
      setIsPostsLoading(false);
      setIsReviewsLoading(false);
    }
  }, [isAdmin, contentSearch]);

  const loadAdminRewards = useCallback(async () => {
    if (!isAdmin) return;
    setIsRewardsLoading(true);
    setRewardsError(null);
    try {
      const data = await api.getAdminRewards();
      setAdminRewards(Array.isArray(data) ? data : []);
    } catch (err) {
      setRewardsError(err.message || 'Gagal memuat katalog reward.');
    } finally {
      setIsRewardsLoading(false);
    }
  }, [isAdmin]);

  const loadAdminClaims = useCallback(async () => {
    if (!isAdmin) return;
    setIsClaimsLoading(true);
    setClaimsError(null);
    try {
      const data = await api.getAdminRewardClaims({
        status: 'ALL',
        search: claimSearch,
      });
      setAdminClaims(Array.isArray(data) ? data : []);
    } catch (err) {
      setClaimsError(err.message || 'Gagal memuat antrean klaim reward.');
    } finally {
      setIsClaimsLoading(false);
    }
  }, [isAdmin, claimSearch]);

  const loadAdminBadges = useCallback(async () => {
    if (!isAdmin) return;
    setIsBadgesLoading(true);
    setBadgesError(null);
    try {
      const data = await api.getBadges();
      setAdminBadges(Array.isArray(data) ? data : []);
    } catch (err) {
      setBadgesError(err.message || 'Gagal memuat daftar Badge XP.');
    } finally {
      setIsBadgesLoading(false);
    }
  }, [isAdmin]);

  const loadAdminPromotions = useCallback(async () => {
    if (!isAdmin) return;
    setIsPromotionsLoading(true);
    setPromotionsError(null);
    try {
      const data = await api.getAdminPromotions({
        status: 'ALL',
        search: bannerSearch,
      });
      setAdminPromotions(Array.isArray(data) ? data : []);
    } catch (err) {
      setPromotionsError(err.message || 'Gagal memuat daftar banner promosi.');
    } finally {
      setIsPromotionsLoading(false);
    }
  }, [isAdmin, bannerSearch]);

  useEffect(() => {
    if (!isAdmin) return;
    loadAdminData();
    loadAdminRewards();
    loadAdminBadges();
    if (isSuperAdmin) {
      loadAdminUsers();
    }
  }, [isAdmin, isSuperAdmin, loadAdminData, loadAdminRewards, loadAdminBadges, loadAdminUsers]);

  useEffect(() => {
    if (!isAdmin) return undefined;
    const timer = setTimeout(() => {
      loadManagedUsers();
    }, userSearch ? 220 : 0);
    return () => clearTimeout(timer);
  }, [isAdmin, userSearch, loadManagedUsers]);

  useEffect(() => {
    if (!isAdmin) return undefined;
    const timer = setTimeout(() => {
      loadContentModeration();
    }, contentSearch ? 220 : 0);
    return () => clearTimeout(timer);
  }, [isAdmin, contentSearch, loadContentModeration]);

  useEffect(() => {
    if (!isAdmin) return undefined;
    const timer = setTimeout(() => {
      loadAdminClaims();
    }, claimSearch ? 220 : 0);
    return () => clearTimeout(timer);
  }, [isAdmin, claimSearch, loadAdminClaims]);

  useEffect(() => {
    if (!isAdmin) return undefined;
    const timer = setTimeout(() => {
      loadAdminPromotions();
    }, bannerSearch ? 220 : 0);
    return () => clearTimeout(timer);
  }, [isAdmin, bannerSearch, loadAdminPromotions]);

  const handleUpdatePlaceStatus = async (placeId, newStatus, notes = '') => {
    setActionLoadingId(placeId);
    try {
      const updated = await api.updatePlaceStatus(placeId, newStatus, notes);
      setPlaces((prev) =>
        prev.map((p) => (p.id === placeId ? { ...p, ...updated, status: newStatus } : p)),
      );
      showToast(
        newStatus === 'approved'
          ? `Tempat "${updated.name}" berhasil disetujui & tayang di direktori.`
          : `Tempat "${updated.name}" telah ditolak.`,
      );
    } catch (err) {
      showToast(`Gagal: ${err.message || 'Terjadi kesalahan sistem'}`);
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleUpdatePartnership = async (
    placeId,
    newPartnershipStatus,
    isPartner,
    notes = '',
  ) => {
    setActionLoadingId(placeId);
    try {
      const updated = await api.updatePartnershipStatus(
        placeId,
        newPartnershipStatus,
        isPartner,
        notes,
      );
      setPlaces((prev) =>
        prev.map((p) =>
          p.id === placeId
            ? {
                ...p,
                ...updated,
                partnership_status: newPartnershipStatus,
                is_partner: Boolean(isPartner),
              }
            : p,
        ),
      );
      if (isPartner) {
        loadManagedUsers();
      }
      showToast(
        isPartner
          ? `Kemitraan "${updated.name}" diterima. Pemohon dinaikkan menjadi Owner Resmi.`
          : newPartnershipStatus === 'rejected'
          ? `Pengajuan kemitraan "${updated.name}" ditolak.`
          : `Status kemitraan "${updated.name}" telah dinonaktifkan.`,
      );
    } catch (err) {
      showToast(`Gagal: ${err.message || 'Terjadi kesalahan sistem'}`);
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleRequestModeratePlace = (place, targetStatus) => {
    const isReject = targetStatus === 'rejected';
    setActionDialog({
      type: 'moderate-place',
      placeId: place.id,
      targetStatus,
      title: isReject
        ? `Tolak "${place.name}"?`
        : `Setujui "${place.name}"?`,
      description: isReject
        ? 'Tempat ini tidak akan tampil di katalog publik dan pengaju akan menerima notifikasi penolakan.'
        : 'Tempat akan langsung tampil di katalog publik pNongki! dan pengaju menerima notifikasi.',
      showNoteInput: true,
      requireNote: false,
      noteLabel: isReject
        ? 'Catatan Penolakan (Disarankan untuk pengaju)'
        : 'Catatan Persetujuan (Opsional)',
      notePlaceholder: isReject
        ? 'Misal: Koordinat pin peta belum sesuai alamat jalan...'
        : 'Misal: Lokasi dan informasi tempat telah terverifikasi.',
      confirmLabel: isReject ? 'Tolak Tempat' : 'Setujui Tempat',
      tone: isReject ? 'danger' : 'success',
    });
  };

  const handleRequestModeratePartnership = (place, nextStatus, isPartner) => {
    const isApprove = isPartner || nextStatus === 'approved';
    const isReject = nextStatus === 'rejected';
    setActionDialog({
      type: 'moderate-partnership',
      placeId: place.id,
      nextStatus,
      isPartner,
      title: isApprove
        ? `Setujui Kemitraan "${place.name}"?`
        : isReject
        ? `Tolak Kemitraan "${place.name}"?`
        : `Cabut Status Mitra "${place.name}"?`,
      description: isApprove
        ? 'Persetujuan ini secara atomik mengaktifkan status Mitra Resmi, menautkan owner tempat, menaikkan peran pemohon ke Owner, dan mengirim notifikasi.'
        : isReject
        ? 'Pengajuan kemitraan akan ditolak dan pemohon akan menerima notifikasi.'
        : 'Status Mitra Resmi tempat akan dicabut dan peran pemilik disinkronkan ulang.',
      showNoteInput: true,
      requireNote: false,
      noteLabel: 'Catatan Moderasi Kemitraan (Opsional)',
      notePlaceholder: isApprove
        ? 'Misal: Dokumen usaha lengkap dan lokasi valid.'
        : 'Misal: Dokumen legal belum dapat diverifikasi.',
      confirmLabel: isApprove
        ? 'Terima Kemitraan'
        : isReject
        ? 'Tolak Kemitraan'
        : 'Cabut Status Mitra',
      tone: isApprove ? 'success' : 'danger',
    });
  };

  const handleRequestDeletePartnership = (place) => {
    setActionDialog({
      type: 'delete-partnership',
      placeId: place.id,
      title: `Hapus Kemitraan "${place.name}"?`,
      description:
        'Riwayat klaim bisnis tempat ini akan dihapus dan peran pemilik disinkronkan ulang ke User jika tidak memiliki tempat mitra aktif lainnya.',
      showNoteInput: false,
      confirmLabel: 'Hapus Kemitraan',
      tone: 'danger',
    });
  };

  const handleRequestDeleteAdmin = (targetAdmin) => {
    const roleCode = String(targetAdmin.roleCode || targetAdmin.role || '').toUpperCase();
    if (roleCode === 'SUPER_ADMIN' || targetAdmin.email === 'superadmin@admin.pnongki') {
      showToast('Akun Super Admin utama tidak dapat dihapus.');
      return;
    }
    setActionDialog({
      type: 'delete-admin',
      adminId: targetAdmin.id,
      adminEmail: targetAdmin.email,
      title: `Cabut Akses Admin "${targetAdmin.fullName || targetAdmin.email}"?`,
      description:
        'Akun administrator ini akan dihapus permanen dan tidak lagi memiliki akses ke Dashboard Admin.',
      showNoteInput: false,
      confirmLabel: 'Cabut & Hapus Admin',
      tone: 'danger',
    });
  };

  const handleRequestRoleChange = (targetUser, nextRole) => {
    setActionDialog({
      type: 'user-role',
      userId: targetUser.id,
      nextRole,
      title: `Ubah Peran "${targetUser.fullName || targetUser.email}"?`,
      description: `Peran akun ini akan diubah menjadi ${nextRole}. Pengguna juga menerima notifikasi pembaruan peran.`,
      showNoteInput: false,
      confirmLabel: `Jadikan ${nextRole}`,
      tone: 'primary',
    });
  };

  const handleRequestStatusToggle = (targetUser) => {
    const nextActive = !targetUser.isActive;
    setActionDialog({
      type: 'user-status',
      userId: targetUser.id,
      nextActive,
      title: nextActive
        ? `Aktifkan Akun "${targetUser.fullName || targetUser.email}"?`
        : `Tangguhkan Akun "${targetUser.fullName || targetUser.email}"?`,
      description: nextActive
        ? 'Pengguna akan dapat masuk kembali ke platform pNongki!.'
        : 'Pengguna tidak dapat login dan refresh token aktifnya akan dicabut segera.',
      showNoteInput: !nextActive,
      requireNote: false,
      noteLabel: 'Alasan Penangguhan (Opsional)',
      notePlaceholder: 'Misal: Pelanggaran berulang terhadap panduan komunitas...',
      confirmLabel: nextActive ? 'Aktifkan Akun' : 'Tangguhkan Akun',
      tone: nextActive ? 'success' : 'danger',
    });
  };

  const handleRequestDeletePost = (post) => {
    setActionDialog({
      type: 'delete-post',
      postId: post.id,
      title: 'Hapus Postingan Feeds?',
      description: `Postingan oleh ${post.author?.name || 'pengguna'} beserta komentarnya akan dihapus permanen karena melanggar pedoman komunitas.`,
      showNoteInput: false,
      confirmLabel: 'Hapus Postingan',
      tone: 'danger',
    });
  };

  const handleRequestDeleteReview = (review) => {
    setActionDialog({
      type: 'delete-review',
      reviewId: review.id,
      title: `Hapus Ulasan di "${review.placeName}"?`,
      description: `Ulasan oleh ${review.author || 'pengulas'} akan dihapus permanen dan rating tempat akan dihitung ulang.`,
      showNoteInput: false,
      confirmLabel: 'Hapus Ulasan',
      tone: 'danger',
    });
  };

  const handleRequestDeleteReward = (reward) => {
    setActionDialog({
      type: 'delete-reward',
      rewardId: reward.id,
      title: `Hapus Reward "${reward.title}"?`,
      description: 'Item reward akan dihapus permanen dari katalog penukaran poin.',
      showNoteInput: false,
      confirmLabel: 'Hapus Reward',
      tone: 'danger',
    });
  };

  const handleRequestDeleteBadge = (badge) => {
    setActionDialog({
      type: 'delete-badge',
      badgeId: badge.id,
      title: `Hapus Badge XP "${badge.name}"?`,
      description: 'Tingkatan badge akan dihapus dan pengguna terkait akan disinkronkan ke tingkatan XP terdekat.',
      showNoteInput: false,
      confirmLabel: 'Hapus Badge',
      tone: 'danger',
    });
  };

  const handleRequestModerateBanner = (promo, targetStatus) => {
    const isApprove = targetStatus === 'APPROVED';
    setActionDialog({
      type: 'moderate-banner',
      promoId: promo.id,
      targetStatus,
      title: isApprove
        ? `Setujui Banner "${promo.title}"?`
        : `Tolak Banner "${promo.title}"?`,
      description: isApprove
        ? 'Banner promosi akan aktif sesuai rentang tanggalnya dan pengaju akan menerima notifikasi.'
        : 'Pengajuan banner akan ditolak dan pengaju akan menerima notifikasi beserta catatan Anda.',
      showNoteInput: true,
      requireNote: false,
      noteLabel: isApprove ? 'Catatan Persetujuan (Opsional)' : 'Alasan Penolakan (Disarankan)',
      notePlaceholder: isApprove
        ? 'Misal: Desain banner sesuai standar visual pNongki!'
        : 'Misal: Resolusi gambar banner kurang tajam atau teks terpotong.',
      confirmLabel: isApprove ? 'Setujui & Tayangkan' : 'Tolak Banner',
      tone: isApprove ? 'success' : 'danger',
    });
  };

  const handleRequestDeleteBanner = (promo) => {
    setActionDialog({
      type: 'delete-banner',
      promoId: promo.id,
      title: `Hapus Banner "${promo.title}"?`,
      description: 'Banner promosi ini akan dihapus permanen dan tidak lagi tampil di Beranda.',
      showNoteInput: false,
      confirmLabel: 'Hapus Banner',
      tone: 'danger',
    });
  };

  const handleConfirmActionDialog = async (noteText) => {
    if (!actionDialog) return;
    setIsDialogBusy(true);
    try {
      if (actionDialog.type === 'moderate-place') {
        await handleUpdatePlaceStatus(
          actionDialog.placeId,
          actionDialog.targetStatus,
          noteText,
        );
      } else if (actionDialog.type === 'moderate-partnership') {
        await handleUpdatePartnership(
          actionDialog.placeId,
          actionDialog.nextStatus,
          actionDialog.isPartner,
          noteText,
        );
      } else if (actionDialog.type === 'delete-partnership') {
        setActionLoadingId(actionDialog.placeId);
        await api.deletePartnership(actionDialog.placeId);
        setPlaces((prev) =>
          prev.map((p) =>
            p.id === actionDialog.placeId
              ? { ...p, partnership_status: 'none', is_partner: false, owner_id: null }
              : p,
          ),
        );
        loadManagedUsers();
        showToast('Kemitraan tempat berhasil dihapus dan peran pemilik disinkronkan.');
        setActionLoadingId(null);
      } else if (actionDialog.type === 'delete-admin') {
        setDeletingAdminId(actionDialog.adminId);
        await api.deleteAdminUser(actionDialog.adminId);
        setAdminUsers((prev) => prev.filter((a) => a.id !== actionDialog.adminId));
        loadManagedUsers();
        showToast(`Akun admin "${actionDialog.adminEmail}" berhasil dihapus.`);
        setDeletingAdminId(null);
      } else if (actionDialog.type === 'user-role') {
        setActionLoadingId(actionDialog.userId);
        const res = await api.updateManagedUserRole(
          actionDialog.userId,
          actionDialog.nextRole,
        );
        if (res?.user) {
          setManagedUsers((prev) =>
            prev.map((u) => (u.id === actionDialog.userId ? res.user : u)),
          );
        }
        await loadManagedUsers();
        if (isSuperAdmin) loadAdminUsers();
        showToast(`Peran akun berhasil diperbarui menjadi ${actionDialog.nextRole}.`);
        setActionLoadingId(null);
      } else if (actionDialog.type === 'user-status') {
        setActionLoadingId(actionDialog.userId);
        const res = await api.updateManagedUserStatus(
          actionDialog.userId,
          actionDialog.nextActive,
          noteText,
        );
        if (res?.user) {
          setManagedUsers((prev) =>
            prev.map((u) => (u.id === actionDialog.userId ? res.user : u)),
          );
        }
        await loadManagedUsers();
        showToast(
          actionDialog.nextActive
            ? 'Akun pengguna berhasil diaktifkan kembali.'
            : 'Akun pengguna telah ditangguhkan.',
        );
        setActionLoadingId(null);
      } else if (actionDialog.type === 'delete-post') {
        setActionLoadingId(actionDialog.postId);
        await api.deletePost(actionDialog.postId);
        setAdminPosts((prev) => prev.filter((p) => p.id !== actionDialog.postId));
        setAdminPostsTotal((prev) => Math.max(0, prev - 1));
        showToast('Postingan Feeds berhasil dihapus dari komunitas.');
      } else if (actionDialog.type === 'delete-review') {
        setActionLoadingId(actionDialog.reviewId);
        await api.deleteAdminReview(actionDialog.reviewId);
        setAdminReviews((prev) => prev.filter((r) => r.id !== actionDialog.reviewId));
        showToast('Ulasan tempat berhasil dihapus dan rating diperbarui.');
      } else if (actionDialog.type === 'delete-reward') {
        setActionLoadingId(actionDialog.rewardId);
        await api.deleteAdminReward(actionDialog.rewardId);
        setAdminRewards((prev) => prev.filter((r) => r.id !== actionDialog.rewardId));
        showToast('Item reward berhasil dihapus dari katalog.');
      } else if (actionDialog.type === 'delete-badge') {
        setActionLoadingId(actionDialog.badgeId);
        await api.deleteAdminBadge(actionDialog.badgeId);
        await loadAdminBadges();
        await loadManagedUsers();
        showToast('Tingkatan Badge XP berhasil dihapus dan pengguna disinkronkan.');
      } else if (actionDialog.type === 'moderate-banner') {
        setActionLoadingId(actionDialog.promoId);
        const updated = await api.updateAdminPromotion(actionDialog.promoId, {
          status: actionDialog.targetStatus,
          ...(noteText ? { adminNotes: noteText } : {}),
        });
        setAdminPromotions((prev) =>
          prev.map((item) => (item.id === actionDialog.promoId ? updated : item)),
        );
        showToast(
          actionDialog.targetStatus === 'APPROVED'
            ? `Banner "${updated.title}" disetujui.`
            : `Banner "${updated.title}" telah ditolak.`,
        );
      } else if (actionDialog.type === 'delete-banner') {
        setActionLoadingId(actionDialog.promoId);
        await api.deleteAdminPromotion(actionDialog.promoId);
        setAdminPromotions((prev) => prev.filter((p) => p.id !== actionDialog.promoId));
        showToast('Banner promosi berhasil dihapus.');
      }
      setActionDialog(null);
    } catch (err) {
      showToast(`Gagal: ${err.message || 'Terjadi kesalahan sistem'}`);
    } finally {
      setActionLoadingId(null);
      setDeletingAdminId(null);
      setIsDialogBusy(false);
    }
  };

  const handleCreateReward = async (payload) => {
    const created = await api.createAdminReward(payload);
    setAdminRewards((prev) => [created, ...prev]);
    showToast(`Reward "${created.title}" berhasil ditambahkan ke katalog.`);
  };

  const handleUpdateReward = async (rewardId, payload) => {
    setActionLoadingId(rewardId);
    try {
      const updated = await api.updateAdminReward(rewardId, payload);
      setAdminRewards((prev) => prev.map((r) => (r.id === rewardId ? updated : r)));
      showToast(`Reward "${updated.title}" berhasil diperbarui.`);
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleCompleteClaim = async (claimId, claimCode) => {
    setActionLoadingId(claimId);
    try {
      const updated = await api.completeAdminRewardClaim(claimId, {
        claimCode,
        status: 'COMPLETED',
      });
      await loadAdminClaims();
      showToast(`Klaim ${updated.claimCode} selesai divalidasi (COMPLETED).`);
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleCreateBadge = async (payload) => {
    await api.createAdminBadge(payload);
    await loadAdminBadges();
    await loadManagedUsers();
    showToast(`Badge XP "${payload.name}" berhasil dibuat & disinkronkan.`);
  };

  const handleUpdateBadge = async (badgeId, payload) => {
    setActionLoadingId(badgeId);
    try {
      await api.updateAdminBadge(badgeId, payload);
      await loadAdminBadges();
      await loadManagedUsers();
      showToast('Badge XP berhasil diperbarui & profil pengguna disinkronkan.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleCreateBanner = async (payload) => {
    const created = await api.createAdminPromotion(payload);
    setAdminPromotions((prev) => [created, ...prev]);
    showToast(`Banner "${created.title}" berhasil disimpan.`);
  };

  const handleUpdateBanner = async (promoId, payload) => {
    setActionLoadingId(promoId);
    try {
      const updated = await api.updateAdminPromotion(promoId, payload);
      setAdminPromotions((prev) =>
        prev.map((item) => (item.id === promoId ? updated : item)),
      );
      showToast(`Banner "${updated.title}" berhasil diperbarui.`);
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleCreateAdminSubmit = async (e) => {
    e.preventDefault();
    if (!newAdminName.trim() || !newAdminEmail.trim() || !newAdminPassword.trim()) {
      showToast('Harap lengkapi semua data admin baru.');
      return;
    }

    let normalizedEmail = newAdminEmail.trim().toLowerCase();
    if (!normalizedEmail.includes('@')) {
      normalizedEmail = `${normalizedEmail}@admin.pnongki`;
    }
    if (!normalizedEmail.endsWith('@admin.pnongki')) {
      showToast('Email admin harus berakhiran domain @admin.pnongki.');
      return;
    }
    if (newAdminPassword.length < 8) {
      showToast('Kata sandi admin minimal 8 karakter.');
      return;
    }

    setIsCreatingAdmin(true);
    try {
      const createdAdmin = await api.createAdminUser({
        name: newAdminName.trim(),
        email: normalizedEmail,
        password: newAdminPassword,
      });

      setAdminUsers((prev) => [createdAdmin, ...prev]);
      setNewAdminName('');
      setNewAdminEmail('');
      setNewAdminPassword('');
      loadManagedUsers();
      showToast(`Akun admin "${createdAdmin.email}" berhasil dibuat dan aktif.`);
    } catch (err) {
      showToast(`Gagal: ${err.message || 'Terjadi kesalahan saat membuat admin'}`);
    } finally {
      setIsCreatingAdmin(false);
    }
  };

  const tempatPlaces = places.filter(
    (p) => !p.partnership_status || p.partnership_status === 'none',
  );
  const partnerPlaces = places.filter(
    (p) => (p.partnership_status && p.partnership_status !== 'none') || p.is_partner,
  );

  const pendingTempatCount = tempatPlaces.filter((p) => p.status === 'pending').length;
  const pendingPartnerCount = partnerPlaces.filter(
    (p) => p.partnership_status === 'pending',
  ).length;
  const activePartnerCount = partnerPlaces.filter((p) => p.is_partner).length;
  const totalAdminCount = adminUsers.length;
  const filteredAdminClaims = adminClaims.filter((c) => {
    if (claimFilter && claimFilter !== 'ALL' && c.statusCode !== claimFilter) return false;
    return true;
  });
  const filteredAdminPromotions = adminPromotions.filter((p) => {
    if (bannerStatusFilter === 'FALLBACK') return Boolean(p.isFallback);
    if (bannerStatusFilter && bannerStatusFilter !== 'ALL' && p.status !== bannerStatusFilter) {
      return false;
    }
    return true;
  });
  const pendingClaimsCount = adminClaims.filter(
    (c) => c.statusCode === 'MENUNGGU_PENGAMBILAN',
  ).length;
  const pendingBannerCount = adminPromotions.filter(
    (p) => p.status === 'PENDING',
  ).length;

  const filteredTempatPlaces = tempatPlaces.filter((p) => {
    if (tempatFilter === 'pending' && p.status !== 'pending') return false;
    if (tempatFilter === 'approved' && p.status !== 'approved') return false;
    if (tempatFilter === 'rejected' && p.status !== 'rejected') return false;
    if (tempatSearch.trim()) {
      const q = tempatSearch.toLowerCase().trim();
      return (
        (p.name || '').toLowerCase().includes(q) ||
        (p.address || '').toLowerCase().includes(q) ||
        (p.city || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredPartnerPlaces = partnerPlaces.filter((p) => {
    if (partnerFilter === 'pending' && p.partnership_status !== 'pending') return false;
    if (partnerFilter === 'active' && !p.is_partner) return false;
    if (partnerFilter === 'rejected' && p.partnership_status !== 'rejected') return false;
    if (partnerSearch.trim()) {
      const q = partnerSearch.toLowerCase().trim();
      return (
        (p.name || '').toLowerCase().includes(q) ||
        (p.address || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const adminTabs = [
    {
      id: 'approval-tempat',
      label: 'Approval Tempat',
      icon: 'add_location',
      badge: pendingTempatCount > 0 ? pendingTempatCount : null,
      badgeTone: 'bg-amber-700 text-white',
    },
    {
      id: 'approval-partner',
      label: 'Approval Partnership',
      icon: 'handshake',
      badge: pendingPartnerCount > 0 ? pendingPartnerCount : null,
      badgeTone: 'bg-primary text-white',
    },
    {
      id: 'moderasi-konten',
      label: 'Moderasi Konten',
      icon: 'policy',
      badge: null,
      badgeTone: 'bg-surface-container text-on-surface border border-border-hairline',
    },
    {
      id: 'katalog-reward',
      label: 'Reward & Klaim',
      icon: 'redeem',
      badge: pendingClaimsCount > 0 ? pendingClaimsCount : null,
      badgeTone: 'bg-amber-700 text-white',
    },
    {
      id: 'badge-xp',
      label: 'Badge XP',
      icon: 'military_tech',
      badge: adminBadges.length > 0 ? adminBadges.length : null,
      badgeTone: 'bg-surface-container text-on-surface border border-border-hairline',
    },
    {
      id: 'banner-promosi',
      label: 'Banner Promosi',
      icon: 'campaign',
      badge: pendingBannerCount > 0 ? pendingBannerCount : null,
      badgeTone: 'bg-amber-700 text-white',
    },
    {
      id: 'manajemen-user',
      label: 'Manajemen User',
      icon: 'group',
      badge: usersSummary.total > 0 ? usersSummary.total : null,
      badgeTone: 'bg-surface-container text-on-surface border border-border-hairline',
    },
    ...(isSuperAdmin
      ? [
          {
            id: 'kelola-admin',
            label: 'Tim Admin',
            icon: 'shield_person',
            badge: 'Super Admin',
            badgeTone: 'bg-inverse-surface text-primary-container',
          },
        ]
      : []),
  ];

  const handleTabKeyDown = (e, index) => {
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
      return;
    }
    e.preventDefault();
    let nextIndex = index;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      nextIndex = (index + 1) % adminTabs.length;
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      nextIndex = (index - 1 + adminTabs.length) % adminTabs.length;
    } else if (e.key === 'Home') {
      nextIndex = 0;
    } else if (e.key === 'End') {
      nextIndex = adminTabs.length - 1;
    }

    const nextTab = adminTabs[nextIndex];
    if (nextTab) {
      setActiveTab(nextTab.id);
      if (nextTab.id === 'kelola-admin') loadAdminUsers();
      tabRefs.current[nextTab.id]?.focus();
    }
  };

  const handleSelectTab = (tabId) => {
    setActiveTab(tabId);
    if (tabId === 'kelola-admin') loadAdminUsers();
    onCloseMobileMenu?.();
  };

  const renderSidebarButtons = (isDrawer = false) =>
    adminTabs.map((tab, index) => {
      const isSelected = activeTab === tab.id;
      return (
        <button
          key={tab.id}
          ref={!isDrawer ? (el) => { tabRefs.current[tab.id] = el; } : undefined}
          id={!isDrawer ? `${tabBaseId}-tab-${tab.id}` : undefined}
          role={isDrawer ? undefined : 'tab'}
          type="button"
          aria-selected={isDrawer ? undefined : isSelected}
          aria-current={isDrawer && isSelected ? 'page' : undefined}
          aria-controls={isDrawer ? undefined : `${tabBaseId}-panel-${tab.id}`}
          tabIndex={!isDrawer ? (isSelected ? 0 : -1) : undefined}
          onClick={() => handleSelectTab(tab.id)}
          onKeyDown={!isDrawer ? (e) => handleTabKeyDown(e, index) : undefined}
          className={`w-full min-h-[46px] px-3.5 py-2.5 rounded-xl text-xs text-left flex items-center justify-between gap-2.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
            isSelected
              ? 'bg-inverse-surface text-inverse-on-surface font-bold shadow-xs'
              : 'text-charcoal-subtle hover:text-on-surface hover:bg-surface-container font-semibold'
          }`}
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
              {tab.icon}
            </span>
            <span className="truncate">{tab.label}</span>
          </span>
          {tab.badge !== null && tab.badge !== undefined && (
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums shrink-0 ${
                isSelected ? 'bg-primary-container text-on-primary-fixed' : tab.badgeTone
              }`}
            >
              {tab.badge}
            </span>
          )}
        </button>
      );
    });

  if (!isAdmin) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center px-4 bg-surface py-16">
        <div className="max-w-md w-full bg-surface-card border border-border-hairline rounded-3xl p-8 text-center shadow-sm">
          <div className="w-16 h-16 rounded-2xl bg-error/10 text-error flex items-center justify-center mx-auto mb-4">
            <span className="material-symbols-outlined text-[36px]" aria-hidden="true">
              gpp_maybe
            </span>
          </div>
          <h1 className="text-xl font-extrabold text-on-surface mb-2">
            Akses Dibatasi Administrator
          </h1>
          <p className="text-sm text-charcoal-subtle mb-6 leading-relaxed">
            Dashboard Admin hanya dapat diakses oleh akun administrator resmi pNongki! berdomain{' '}
            <code className="px-1.5 py-0.5 rounded bg-surface-container text-primary font-mono text-xs">
              @admin.pnongki
            </code>
            .
          </p>
          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="min-h-11 w-full py-2.5 rounded-xl bg-primary-container text-on-primary-fixed font-bold text-xs hover:bg-accent-hover transition-colors"
            >
              Masuk dengan Akun Admin
            </button>
            <button
              type="button"
              onClick={() => onNavigate('beranda')}
              className="min-h-11 w-full py-2.5 rounded-xl border border-border-hairline text-on-surface font-semibold text-xs hover:bg-surface-container transition-colors"
            >
              Kembali ke Beranda
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface text-on-surface flex-1 flex flex-col antialiased selection:bg-primary-container selection:text-on-primary-fixed">
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-4 sm:right-6 z-50 bg-inverse-surface text-inverse-on-surface px-5 py-3 rounded-2xl shadow-xl flex items-center gap-3 border border-white/10 max-w-md"
        >
          <span className="material-symbols-outlined text-primary-container text-[20px] shrink-0" aria-hidden="true">
            info
          </span>
          <span className="text-xs font-semibold leading-snug">{toastMessage}</span>
        </div>
      )}

      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Navigasi Dashboard Admin"
        >
          <button
            type="button"
            aria-label="Tutup menu Dashboard Admin"
            onClick={() => onCloseMobileMenu?.()}
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
          />
          <aside className="relative z-10 w-72 max-w-[82vw] h-full bg-surface-card border-r border-border-hairline shadow-2xl flex flex-col overscroll-contain">
            <div className="px-4 py-3.5 border-b border-border-hairline flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[11px] font-bold uppercase tracking-wider text-charcoal-subtle block">
                  {isSuperAdmin ? 'Super Administrator' : 'Panel Administrator'}
                </span>
                <span className="text-xs font-extrabold text-on-surface truncate block mt-0.5">
                  {user?.email || 'admin@admin.pnongki'}
                </span>
              </div>
              <button
                type="button"
                aria-label="Tutup panel menu"
                onClick={() => onCloseMobileMenu?.()}
                className="min-w-11 min-h-11 rounded-xl hover:bg-surface-container text-on-surface flex items-center justify-center shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <nav aria-label="Menu navigasi Dashboard Admin" className="p-3 flex-1 overflow-y-auto flex flex-col gap-1">
              {renderSidebarButtons(true)}
            </nav>
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col lg:flex-row items-stretch">
        {isDesktopSidebarOpen && (
          <aside
            aria-label="Navigasi Dashboard Admin"
            className="hidden lg:flex lg:flex-col w-[264px] shrink-0 bg-surface-card border-r border-border-hairline"
          >
            <div className="sticky top-20 h-[calc(100vh-5rem)] flex flex-col">
              <div className="px-4 py-4 border-b border-border-hairline flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-charcoal-subtle block">
                    Menu Kurasi
                  </span>
                  <span className="text-xs font-extrabold text-on-surface truncate block mt-0.5">
                    {isSuperAdmin ? 'Super Administrator' : 'Administrator'}
                  </span>
                </div>
                {onCloseDesktopSidebar && (
                  <button
                    type="button"
                    onClick={onCloseDesktopSidebar}
                    aria-label="Tutup panel samping"
                    title="Tutup panel samping"
                    className="min-w-11 min-h-11 rounded-xl hover:bg-surface-container text-charcoal-subtle hover:text-on-surface flex items-center justify-center shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                      left_panel_close
                    </span>
                  </button>
                )}
              </div>
              <div
                role="tablist"
                aria-orientation="vertical"
                aria-label="Menu navigasi Dashboard Admin"
                className="p-3 flex-1 overflow-y-auto flex flex-col gap-1"
              >
                {renderSidebarButtons(false)}
              </div>
            </div>
          </aside>
        )}

        <div className="flex-1 min-w-0 py-6 sm:py-8 md:py-10">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-2">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-border-hairline">
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
                  Dashboard {isSuperAdmin ? 'Super Administrator' : 'Administrator'}
                </h1>
                <p className="text-xs sm:text-sm text-charcoal-subtle mt-1 max-w-2xl">
                  {isSuperAdmin
                    ? 'Pusat moderasi pengajuan tempat, klaim kemitraan bisnis, manajemen akun pengguna, dan pengelolaan tim administrator.'
                    : 'Pusat moderasi pengajuan tempat, verifikasi klaim kemitraan bisnis, dan pengelolaan status pengguna pNongki!.'}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 sm:gap-2.5 w-full md:w-auto shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    loadAdminData();
                    loadManagedUsers();
                    loadContentModeration();
                    loadAdminRewards();
                    loadAdminClaims();
                    loadAdminBadges();
                    loadAdminPromotions();
                    if (isSuperAdmin) loadAdminUsers();
                  }}
                  disabled={isLoading || isUsersLoading || isAdminUsersLoading}
                  className="min-h-11 inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-4 py-2 rounded-xl border border-border-hairline bg-surface-card hover:bg-surface-container text-[11px] sm:text-xs font-bold text-on-surface transition-colors disabled:opacity-50 whitespace-nowrap"
                >
                  <span
                    className={`material-symbols-outlined text-[16px] text-charcoal-subtle shrink-0 ${
                      isLoading || isUsersLoading || isAdminUsersLoading ? 'animate-spin' : ''
                    }`}
                    aria-hidden="true"
                  >
                    refresh
                  </span>
                  <span>Segarkan Data</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('tambah-tempat')}
                  className="min-h-11 inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-4 py-2 rounded-xl bg-inverse-surface hover:bg-black text-inverse-on-surface text-[11px] sm:text-xs font-bold transition-colors shadow-xs whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-[16px] shrink-0" aria-hidden="true">
                    add_location_alt
                  </span>
                  <span>Tambah Tempat Baru</span>
                </button>
              </div>
            </div>

            <AdminStatCards
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              tempatFilter={tempatFilter}
              setTempatFilter={setTempatFilter}
              partnerFilter={partnerFilter}
              setPartnerFilter={setPartnerFilter}
              pendingTempatCount={pendingTempatCount}
              pendingPartnerCount={pendingPartnerCount}
              activePartnerCount={activePartnerCount}
              totalUsersCount={usersSummary.total}
              totalAdminCount={totalAdminCount}
              isSuperAdmin={isSuperAdmin}
              onLoadAdminUsers={loadAdminUsers}
            />

            <div
              role="tabpanel"
              id={`${tabBaseId}-panel-${activeTab}`}
              aria-labelledby={`${tabBaseId}-tab-${activeTab}`}
              tabIndex={0}
              className="focus:outline-none"
            >
              {activeTab === 'approval-tempat' && (
                <AdminTempatTab
                  places={tempatPlaces}
                  filteredTempatPlaces={filteredTempatPlaces}
                  tempatFilter={tempatFilter}
                  setTempatFilter={setTempatFilter}
                  tempatSearch={tempatSearch}
                  setTempatSearch={setTempatSearch}
                  pendingTempatCount={pendingTempatCount}
                  isLoading={isLoading}
                  error={error}
                  onRetry={loadAdminData}
                  actionLoadingId={actionLoadingId}
                  onRequestModeratePlace={handleRequestModeratePlace}
                  onPreviewPlace={(place) =>
                    onOpenAudit?.(place, 'place', 'approval-tempat')
                  }
                />
              )}

              {activeTab === 'approval-partner' && (
                <AdminPartnershipTab
                  places={partnerPlaces}
                  filteredPartnerPlaces={filteredPartnerPlaces}
                  partnerFilter={partnerFilter}
                  setPartnerFilter={setPartnerFilter}
                  partnerSearch={partnerSearch}
                  setPartnerSearch={setPartnerSearch}
                  pendingPartnerCount={pendingPartnerCount}
                  activePartnerCount={activePartnerCount}
                  isLoading={isLoading}
                  error={error}
                  onRetry={loadAdminData}
                  actionLoadingId={actionLoadingId}
                  onRequestModeratePartnership={handleRequestModeratePartnership}
                  onRequestDeletePartnership={handleRequestDeletePartnership}
                  onPreviewPlace={(place) =>
                    onOpenAudit?.(place, 'partnership', 'approval-partner')
                  }
                />
              )}

              {activeTab === 'moderasi-konten' && (
                <AdminKontenTab
                  posts={adminPosts}
                  postsTotal={adminPostsTotal}
                  isPostsLoading={isPostsLoading}
                  postsError={postsError}
                  onRetryPosts={loadContentModeration}
                  reviews={adminReviews}
                  isReviewsLoading={isReviewsLoading}
                  reviewsError={reviewsError}
                  onRetryReviews={loadContentModeration}
                  search={contentSearch}
                  setSearch={setContentSearch}
                  actionLoadingId={actionLoadingId}
                  onRequestDeletePost={handleRequestDeletePost}
                  onRequestDeleteReview={handleRequestDeleteReview}
                />
              )}

              {activeTab === 'katalog-reward' && (
                <AdminRewardTab
                  rewards={adminRewards}
                  isRewardsLoading={isRewardsLoading}
                  rewardsError={rewardsError}
                  onRetryRewards={loadAdminRewards}
                  claims={filteredAdminClaims}
                  pendingClaimsCount={pendingClaimsCount}
                  isClaimsLoading={isClaimsLoading}
                  claimsError={claimsError}
                  onRetryClaims={loadAdminClaims}
                  claimFilter={claimFilter}
                  setClaimFilter={setClaimFilter}
                  claimSearch={claimSearch}
                  setClaimSearch={setClaimSearch}
                  onCreateReward={handleCreateReward}
                  onUpdateReward={handleUpdateReward}
                  onDeleteReward={handleRequestDeleteReward}
                  onCompleteClaim={handleCompleteClaim}
                  actionLoadingId={actionLoadingId}
                  showToast={showToast}
                />
              )}

              {activeTab === 'badge-xp' && (
                <AdminBadgeTab
                  badges={adminBadges}
                  isLoading={isBadgesLoading}
                  error={badgesError}
                  onRetry={loadAdminBadges}
                  onCreateBadge={handleCreateBadge}
                  onUpdateBadge={handleUpdateBadge}
                  onDeleteBadge={handleRequestDeleteBadge}
                  actionLoadingId={actionLoadingId}
                />
              )}

              {activeTab === 'banner-promosi' && (
                <AdminBannerTab
                  promotions={adminPromotions}
                  filteredPromotions={filteredAdminPromotions}
                  places={places}
                  isLoading={isPromotionsLoading}
                  error={promotionsError}
                  onRetry={loadAdminPromotions}
                  statusFilter={bannerStatusFilter}
                  setStatusFilter={setBannerStatusFilter}
                  search={bannerSearch}
                  setSearch={setBannerSearch}
                  onCreateBanner={handleCreateBanner}
                  onUpdateBanner={handleUpdateBanner}
                  onModerateBanner={handleRequestModerateBanner}
                  onDeleteBanner={handleRequestDeleteBanner}
                  actionLoadingId={actionLoadingId}
                  showToast={showToast}
                />
              )}

              {activeTab === 'manajemen-user' && (
                <AdminUsersTab
                  users={managedUsers}
                  summary={usersSummary}
                  search={userSearch}
                  setSearch={setUserSearch}
                  roleFilter={userRoleFilter}
                  setRoleFilter={setUserRoleFilter}
                  statusFilter={userStatusFilter}
                  setStatusFilter={setUserStatusFilter}
                  isLoading={isUsersLoading}
                  error={usersError}
                  onRetry={loadManagedUsers}
                  currentUserId={user?.id}
                  isSuperAdmin={isSuperAdmin}
                  actionLoadingId={actionLoadingId}
                  onRequestRoleChange={handleRequestRoleChange}
                  onRequestStatusToggle={handleRequestStatusToggle}
                />
              )}

              {activeTab === 'kelola-admin' && isSuperAdmin && (
                <AdminKelolaTab
                  adminUsers={adminUsers}
                  isAdminUsersLoading={isAdminUsersLoading}
                  adminUsersError={adminUsersError}
                  onLoadAdminUsers={loadAdminUsers}
                  newAdminName={newAdminName}
                  setNewAdminName={setNewAdminName}
                  newAdminEmail={newAdminEmail}
                  setNewAdminEmail={setNewAdminEmail}
                  newAdminPassword={newAdminPassword}
                  setNewAdminPassword={setNewAdminPassword}
                  isCreatingAdmin={isCreatingAdmin}
                  handleCreateAdminSubmit={handleCreateAdminSubmit}
                  deletingAdminId={deletingAdminId}
                  onRequestDeleteAdmin={handleRequestDeleteAdmin}
                />
              )}
            </div>
          </div>
        </div>
      </div>

      <AdminActionDialog
        dialogState={actionDialog}
        onClose={() => !isDialogBusy && setActionDialog(null)}
        onConfirm={handleConfirmActionDialog}
        isBusy={isDialogBusy}
      />
    </div>
  );
}
