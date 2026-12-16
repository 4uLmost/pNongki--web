import React, { useState, useRef, useMemo, useEffect, useCallback } from 'react';
import { api, validateImageFile } from '../lib/api';
import { useAuth } from '../context/useAuth';
import FeedLeftSidebar, {
  FeedNavBody,
  getFeedTabLabel,
} from '../components/feed/FeedLeftSidebar';
import FeedRightSidebar from '../components/feed/FeedRightSidebar';
import FeedSearchModal from '../components/feed/FeedSearchModal';
import FeedPostCard from '../components/feed/FeedPostCard';
import FeedDetailView from '../components/feed/FeedDetailView';
import ReplyModal from '../components/feed/ReplyModal';
import CreateThreadModal from '../components/feed/CreateThreadModal';
import WebAcquisitionModal from '../components/feed/WebAcquisitionModal';

const FEEDS_PAGE_LIMIT = 10;

function insertCommentIntoTree(comments, parentId, newComment) {
  const list = Array.isArray(comments) ? comments : [];
  if (!parentId) {
    return [...list, newComment];
  }

  let inserted = false;
  const next = list.map((comment) => {
    if (comment.id === parentId) {
      inserted = true;
      return {
        ...comment,
        replies: [...(comment.replies || []), newComment],
      };
    }
    if (Array.isArray(comment.replies) && comment.replies.length > 0) {
      const updatedReplies = insertCommentIntoTree(
        comment.replies,
        parentId,
        newComment,
      );
      if (updatedReplies !== comment.replies) {
        inserted = true;
        return {
          ...comment,
          replies: updatedReplies,
        };
      }
    }
    return comment;
  });

  return inserted ? next : list;
}

export default function FeedPage({
  places = [],
  onNavigate,
  onSelectPlace,
  currentUser: propCurrentUser,
}) {
  const auth = useAuth() || {};
  const currentUser = propCurrentUser || auth.user || null;

  const currentUserId = currentUser?.id || null;
  const currentUserName = currentUser?.name || currentUser?.fullName || currentUser?.full_name || 'Kamu';
  const currentUserCampus = currentUser?.campus || 'Mahasiswa pNongki!';
  const normalizedRole = String(currentUser?.roleCode || currentUser?.role || '').toUpperCase();
  const isAdminUser = normalizedRole === 'ADMIN' || normalizedRole === 'SUPER_ADMIN';
  const currentUserRole =
    normalizedRole === 'OWNER'
      ? 'Owner Kafe'
      : isAdminUser
        ? 'Admin'
        : 'Mahasiswa';
  const currentUserInitials = (currentUserName || 'PN')
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(1);
  const [feedMeta, setFeedMeta] = useState({
    page: 1,
    limit: FEEDS_PAGE_LIMIT,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [feedError, setFeedError] = useState(null);
  const [selectedFeedType, setSelectedFeedType] = useState('all');
  const [selectedFeedTab, setSelectedFeedTab] = useState('all');
  const [feedSearchQuery, setFeedSearchQuery] = useState('');
  const [toastMessage, setToastMessage] = useState('');

  const allPlaces = useMemo(() => {
    return Array.isArray(places) ? places : [];
  }, [places]);

  const popularPlacesList = useMemo(() => {
    return [...allPlaces]
      .sort((a, b) => {
        const ratingDiff = (Number(b.rating) || 0) - (Number(a.rating) || 0);
        if (ratingDiff !== 0) return ratingDiff;
        return (
          (Number(b.reviewCount || b.review_count) || 0) -
          (Number(a.reviewCount || a.review_count) || 0)
        );
      })
      .slice(0, 3);
  }, [allPlaces]);

  const partnerPlacesList = useMemo(() => {
    const partners = allPlaces.filter((p) => Boolean(p.is_partner || p.isPartner));
    return (partners.length > 0 ? partners : allPlaces).slice(0, 3);
  }, [allPlaces]);

  const rightCardsRef = useRef(null);
  const objectUrlsRef = useRef(new Set());

  const trackObjectUrl = (file) => {
    const url = URL.createObjectURL(file);
    objectUrlsRef.current.add(url);
    return url;
  };

  const releaseObjectUrl = (url) => {
    if (!url) return;
    if (objectUrlsRef.current.has(url)) {
      URL.revokeObjectURL(url);
      objectUrlsRef.current.delete(url);
    }
  };

  useEffect(() => {
    const urls = objectUrlsRef.current;
    return () => {
      for (const url of urls) {
        URL.revokeObjectURL(url);
      }
      urls.clear();
    };
  }, []);

  useEffect(() => {
    let lastScrollY = typeof window !== 'undefined' ? window.scrollY : 0;

    const handleScroll = () => {
      const cards = rightCardsRef.current;
      if (!cards) return;

      if (window.innerWidth < 1024) {
        cards.style.position = '';
        cards.style.top = '';
        return;
      }

      const viewportHeight = window.innerHeight;
      const cardsHeight = cards.offsetHeight;
      const topOffset = 138;
      const bottomMargin = 24;

      if (cardsHeight + topOffset + bottomMargin <= viewportHeight) {
        cards.style.position = 'sticky';
        cards.style.top = `${topOffset}px`;
        return;
      }

      const scrollY = window.scrollY;
      const deltaY = scrollY - lastScrollY;
      lastScrollY = scrollY;

      if (scrollY <= 80) {
        cards.style.position = 'sticky';
        cards.style.top = `${topOffset}px`;
        return;
      }

      const maxTop = topOffset;
      const minTop = viewportHeight - cardsHeight - bottomMargin;

      const computedStyle = window.getComputedStyle(cards);
      const currentTopVal = parseFloat(computedStyle.top) || topOffset;

      const newTop =
        deltaY > 0
          ? Math.max(minTop, Math.min(maxTop, currentTopVal - deltaY))
          : Math.min(maxTop, Math.max(minTop, currentTopVal - deltaY));

      cards.style.position = 'sticky';
      cards.style.top = `${newTop}px`;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });
    handleScroll();

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, [popularPlacesList, partnerPlacesList, posts]);

  const [selectedPostId, setSelectedPostId] = useState(null);
  const lastScrollPosition = useRef(0);
  const lastClickedPostId = useRef(null);

  const [showThreadModal, setShowThreadModal] = useState(false);
  const [newThreadContent, setNewThreadContent] = useState('');
  const [newThreadPlaceId, setNewThreadPlaceId] = useState('');
  const [placeSearchQuery, setPlaceSearchQuery] = useState('');
  const [isPlaceSearchOpen, setIsPlaceSearchOpen] = useState(false);
  const [uploadedImagePreview, setUploadedImagePreview] = useState('');
  const [uploadedImageUrl, setUploadedImageUrl] = useState('');
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [imageUploadError, setImageUploadError] = useState('');
  const [isSubmittingThread, setIsSubmittingThread] = useState(false);
  const [threadSubmitError, setThreadSubmitError] = useState('');
  const [isThreadDragOver, setIsThreadDragOver] = useState(false);
  const threadFileInputRef = useRef(null);

  const [replyModalPost, setReplyModalPost] = useState(null);
  const [replyTargetComment, setReplyTargetComment] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [isSubmittingReply, setIsSubmittingReply] = useState(false);
  const [replySubmitError, setReplySubmitError] = useState('');

  const [inlineReplyTarget, setInlineReplyTarget] = useState(null);
  const [inlineReplyText, setInlineReplyText] = useState('');
  const [isSubmittingInlineReply, setIsSubmittingInlineReply] = useState(false);

  const [deletingPostId, setDeletingPostId] = useState(null);
  const [isMobileFeedNavOpen, setIsMobileFeedNavOpen] = useState(false);
  const mobileNavDropdownRef = useRef(null);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [isFeedTabsVisible, setIsFeedTabsVisible] = useState(true);
  const [isFabMenuOpen, setIsFabMenuOpen] = useState(false);
  const fabContainerRef = useRef(null);

  const [showAppAcquisitionModal, setShowAppAcquisitionModal] = useState(false);
  const [acquisitionReason, setAcquisitionReason] = useState('invite');

  useEffect(() => {
    if (selectedPostId !== null) return undefined;
    let lastY = typeof window !== 'undefined' ? window.scrollY : 0;

    const handleScrollDirection = () => {
      const currentY = window.scrollY;
      if (currentY <= 36) {
        setIsFeedTabsVisible(true);
        lastY = currentY;
        return;
      }
      const delta = currentY - lastY;
      if (Math.abs(delta) < 10) return;
      setIsFeedTabsVisible(delta < 0);
      lastY = currentY;
    };

    window.addEventListener('scroll', handleScrollDirection, { passive: true });
    return () => window.removeEventListener('scroll', handleScrollDirection);
  }, [selectedPostId]);

  useEffect(() => {
    if (!isMobileFeedNavOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsMobileFeedNavOpen(false);
      }
    };
    const handlePointerDown = (e) => {
      if (
        mobileNavDropdownRef.current &&
        !mobileNavDropdownRef.current.contains(e.target)
      ) {
        setIsMobileFeedNavOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [isMobileFeedNavOpen]);

  useEffect(() => {
    if (!isFabMenuOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsFabMenuOpen(false);
      }
    };
    const handlePointerDown = (e) => {
      if (fabContainerRef.current && !fabContainerRef.current.contains(e.target)) {
        setIsFabMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [isFabMenuOpen]);

  const showToast = useCallback((msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage('');
    }, 3000);
  }, []);

  const loadPosts = useCallback(async () => {
    setIsLoading(true);
    setFeedError(null);
    try {
      const result = await api.getPosts({
        page,
        limit: FEEDS_PAGE_LIMIT,
        postType: selectedFeedType === 'all' ? undefined : selectedFeedType,
        search: feedSearchQuery.trim() || undefined,
      });
      setPosts(Array.isArray(result?.data) ? result.data : []);
      setFeedMeta(
        result?.meta || {
          page,
          limit: FEEDS_PAGE_LIMIT,
          total: 0,
          totalPages: 1,
          hasNextPage: false,
          hasPrevPage: false,
        },
      );
    } catch (err) {
      setPosts([]);
      setFeedError(
        err?.message ||
          'Gagal memuat linimasa Feeds dari server database. Pastikan jaringan internet aktif.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [page, selectedFeedType, feedSearchQuery]);

  useEffect(() => {
    loadPosts();
  }, [loadPosts, currentUserId]);

  const handleUploadFeedImage = async (file) => {
    setImageUploadError('');
    try {
      validateImageFile(file);
    } catch (err) {
      setImageUploadError(err?.message || 'Berkas gambar tidak valid.');
      return;
    }

    setIsUploadingImage(true);
    try {
      const uploaded = await api.uploadImage(file, { folder: 'feeds' });
      if (!uploaded?.url) {
        throw new Error('URL foto dari Cloudflare R2 tidak tersedia.');
      }
      if (uploadedImagePreview) {
        releaseObjectUrl(uploadedImagePreview);
      }
      const previewUrl = trackObjectUrl(file);
      setUploadedImagePreview(previewUrl);
      setUploadedImageUrl(uploaded.url);
      showToast('Foto berhasil diunggah ke Cloudflare R2.');
    } catch (err) {
      setImageUploadError(
        err?.message || 'Gagal mengunggah foto ke Cloudflare R2.',
      );
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleClearUploadedImage = () => {
    if (uploadedImagePreview) {
      releaseObjectUrl(uploadedImagePreview);
    }
    setUploadedImagePreview('');
    setUploadedImageUrl('');
    setImageUploadError('');
    if (threadFileInputRef.current) {
      threadFileInputRef.current.value = '';
    }
  };

  const handleCloseThreadModal = () => {
    setShowThreadModal(false);
    setIsPlaceSearchOpen(false);
    setThreadSubmitError('');
  };

  const isPostMine = useCallback(
    (post) => {
      if (!post) return false;
      if (post.author?.isMe) return true;
      if (
        currentUserId &&
        (post.userId === currentUserId || post.author?.id === currentUserId)
      ) {
        return true;
      }
      return false;
    },
    [currentUserId],
  );

  const canDeletePost = (post) => Boolean(post) && (isAdminUser || isPostMine(post));

  const myThreadsCount = useMemo(() => {
    return posts.filter((p) => {
      const isMine = isPostMine(p);
      const isThread =
        p.postType === 'thread' || (!p.isHangout && p.postType !== 'hangout');
      return isMine && isThread;
    }).length;
  }, [posts, isPostMine]);

  const likedPostsCount = useMemo(() => {
    return posts.filter((p) => Boolean(p.isLiked)).length;
  }, [posts]);

  const hasMyReply = useCallback(
    (post) => {
      if (!post || !Array.isArray(post.comments)) return false;
      const containsMine = (commentsList) =>
        commentsList.some((c) => {
          const direct =
            (currentUserId && c.userId === currentUserId) ||
            (currentUserName &&
              c.author &&
              c.author.toLowerCase() === currentUserName.toLowerCase());
          if (direct) return true;
          if (Array.isArray(c.replies) && c.replies.length > 0) {
            return containsMine(c.replies);
          }
          return false;
        });
      return containsMine(post.comments);
    },
    [currentUserId, currentUserName],
  );

  const myRepliesCount = useMemo(() => {
    return posts.filter(hasMyReply).length;
  }, [posts, hasMyReply]);

  const filteredPosts = posts.filter((post) => {
    if (feedSearchQuery.trim()) {
      const q = feedSearchQuery.toLowerCase().trim();
      const contentMatch = post.content && post.content.toLowerCase().includes(q);
      const titleMatch = post.title && post.title.toLowerCase().includes(q);
      const authorMatch =
        post.author?.name && post.author.name.toLowerCase().includes(q);
      const placeMatch =
        post.taggedPlace?.name && post.taggedPlace.name.toLowerCase().includes(q);
      if (!contentMatch && !titleMatch && !authorMatch && !placeMatch) {
        return false;
      }
    }

    if (selectedFeedTab === 'my_threads') {
      const isMine = isPostMine(post);
      const isThread =
        post.postType === 'thread' || (!post.isHangout && post.postType !== 'hangout');
      if (!isMine || !isThread) return false;
    }
    if (selectedFeedTab === 'liked' && !post.isLiked) return false;
    if (selectedFeedTab === 'my_replies' && !hasMyReply(post)) {
      return false;
    }

    return true;
  });

  const activeDetailPost = posts.find((p) => p.id === selectedPostId) || null;

  const filteredPlacesForThread = useMemo(() => {
    if (!placeSearchQuery.trim()) return allPlaces.slice(0, 8);
    const q = placeSearchQuery.toLowerCase();
    return allPlaces.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.location && p.location.toLowerCase().includes(q)) ||
        (p.address && p.address.toLowerCase().includes(q)),
    );
  }, [placeSearchQuery, allPlaces]);

  const selectedThreadPlaceObj =
    allPlaces.find((p) => p.id === newThreadPlaceId) || null;

  const handleToggleLike = async (postId, e) => {
    if (e) e.stopPropagation();
    const target = posts.find((p) => p.id === postId);
    if (!target) return;

    const prevLiked = Boolean(target.isLiked);
    const prevLikes = Number(target.likesCount ?? target.likes ?? 0);
    const optimisticLiked = !prevLiked;
    const optimisticLikes = optimisticLiked ? prevLikes + 1 : Math.max(0, prevLikes - 1);

    setPosts((prevPosts) =>
      prevPosts.map((post) =>
        post.id === postId
          ? {
              ...post,
              isLiked: optimisticLiked,
              liked: optimisticLiked,
              likes: optimisticLikes,
              likesCount: optimisticLikes,
            }
          : post,
      ),
    );

    try {
      const res = await api.toggleLikePost(postId);
      setPosts((prevPosts) =>
        prevPosts.map((post) =>
          post.id === postId
            ? {
                ...post,
                isLiked: Boolean(res?.isLiked ?? res?.liked),
                liked: Boolean(res?.liked ?? res?.isLiked),
                likes: Number(res?.likesCount ?? res?.likes ?? optimisticLikes),
                likesCount: Number(res?.likesCount ?? res?.likes ?? optimisticLikes),
              }
            : post,
        ),
      );
    } catch (err) {
      setPosts((prevPosts) =>
        prevPosts.map((post) =>
          post.id === postId
            ? {
                ...post,
                isLiked: prevLiked,
                liked: prevLiked,
                likes: prevLikes,
                likesCount: prevLikes,
              }
            : post,
        ),
      );
      showToast(err?.message || 'Gagal memperbarui status suka.');
    }
  };

  const handleOpenPostDetail = (postId) => {
    lastScrollPosition.current = window.scrollY;
    lastClickedPostId.current = postId;
    setSelectedPostId(postId);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleBackToTimeline = () => {
    const savedY = lastScrollPosition.current;
    const prevPostId = lastClickedPostId.current;
    setSelectedPostId(null);
    setTimeout(() => {
      if (savedY > 0) {
        window.scrollTo({ top: savedY, behavior: 'instant' });
      } else if (prevPostId) {
        const el = document.getElementById(`post-${prevPostId}`);
        if (el) el.scrollIntoView({ behavior: 'instant', block: 'center' });
      }
    }, 10);
  };

  const handleOpenReplyModal = (
    post,
    e,
    targetComment = null,
    replyToAuthor = null,
  ) => {
    if (e && e.stopPropagation) e.stopPropagation();
    setReplyModalPost(post);
    setReplySubmitError('');
    if (targetComment) {
      setReplyTargetComment({
        commentId: targetComment.id,
        replyToAuthor: replyToAuthor || targetComment.author,
        snippet: targetComment.text || targetComment.message,
      });
    } else {
      setReplyTargetComment(null);
    }
    setReplyText('');
  };

  const handleReplySubmit = async (e) => {
    e.preventDefault();
    if (!replyText.trim() || !replyModalPost || isSubmittingReply) return;

    setIsSubmittingReply(true);
    setReplySubmitError('');

    const targetPostId = replyModalPost.id;
    const parentId = replyTargetComment ? replyTargetComment.commentId : undefined;
    const replyAuthor = replyTargetComment?.replyToAuthor;

    try {
      const created = await api.addPostComment(targetPostId, {
        message: replyText.trim(),
        parentId,
      });

      setPosts((prevPosts) =>
        prevPosts.map((post) => {
          if (post.id !== targetPostId) return post;
          return {
            ...post,
            commentsCount:
              typeof created?.commentsCount === 'number'
                ? created.commentsCount
                : (Number(post.commentsCount) || 0) + 1,
            comments: insertCommentIntoTree(post.comments, parentId || null, created),
          };
        }),
      );

      setReplyModalPost(null);
      setReplyTargetComment(null);
      setReplyText('');
      showToast(
        replyAuthor
          ? `Balasan untuk @${replyAuthor} berhasil dikirim!`
          : 'Balasan berhasil dikirim!',
      );
    } catch (err) {
      setReplySubmitError(err?.message || 'Gagal mengirim balasan.');
    } finally {
      setIsSubmittingReply(false);
    }
  };

  const handleSubmitInlineReply = async (parentCommentId, replyToAuthor) => {
    if (!inlineReplyText.trim() || !activeDetailPost || isSubmittingInlineReply) return;

    setIsSubmittingInlineReply(true);
    try {
      const created = await api.addPostComment(activeDetailPost.id, {
        message: inlineReplyText.trim(),
        parentId: parentCommentId,
      });

      setPosts((prevPosts) =>
        prevPosts.map((post) => {
          if (post.id !== activeDetailPost.id) return post;
          return {
            ...post,
            commentsCount:
              typeof created?.commentsCount === 'number'
                ? created.commentsCount
                : (Number(post.commentsCount) || 0) + 1,
            comments: insertCommentIntoTree(
              post.comments,
              parentCommentId,
              created,
            ),
          };
        }),
      );

      setInlineReplyTarget(null);
      setInlineReplyText('');
      showToast(`Balasan untuk @${replyToAuthor} berhasil dikirim!`);
    } catch (err) {
      showToast(err?.message || 'Gagal mengirim balasan.');
    } finally {
      setIsSubmittingInlineReply(false);
    }
  };

  const handleCreateThreadSubmit = async (e) => {
    e.preventDefault();
    if (!newThreadContent.trim() || isUploadingImage || isSubmittingThread) return;

    setIsSubmittingThread(true);
    setThreadSubmitError('');

    try {
      const created = await api.createPost({
        content: newThreadContent.trim(),
        postType: 'THREAD',
        placeId: newThreadPlaceId || undefined,
        imageUrl: uploadedImageUrl || undefined,
      });

      const localPost = uploadedImagePreview
        ? { ...created, previewUrl: uploadedImagePreview }
        : created;

      if (created?.gamification && auth.updateUserData) {
        auth.updateUserData({
          xpPoints: created.gamification.xpPoints,
          xp: created.gamification.xpPoints,
          pointsBalance: created.gamification.pointsBalance,
          points: created.gamification.pointsBalance,
          badgeId: created.gamification.badgeId,
          badge: created.gamification.badge,
        });
      }

      if (selectedFeedType === 'hangout') {
        setSelectedFeedType('all');
      }
      if (page !== 1) {
        setPage(1);
      } else {
        setPosts((prev) => [localPost, ...prev]);
        setFeedMeta((prev) => ({
          ...prev,
          total: (Number(prev.total) || 0) + 1,
        }));
      }

      setShowThreadModal(false);
      setIsPlaceSearchOpen(false);
      setNewThreadContent('');
      setNewThreadPlaceId('');
      setPlaceSearchQuery('');
      setUploadedImagePreview('');
      setUploadedImageUrl('');
      setImageUploadError('');
      if (threadFileInputRef.current) threadFileInputRef.current.value = '';
      showToast('+10 XP & +10 Poin Hadiah didapatkan! Utas diskusi berhasil diterbitkan.');
    } catch (err) {
      setThreadSubmitError(err?.message || 'Gagal menerbitkan utas diskusi.');
    } finally {
      setIsSubmittingThread(false);
    }
  };

  const handleDeletePost = async (postId) => {
    if (!postId || deletingPostId) return;
    setDeletingPostId(postId);
    try {
      await api.deletePost(postId);
      const removed = posts.find((p) => p.id === postId);
      if (removed?.previewUrl) {
        releaseObjectUrl(removed.previewUrl);
      }
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      setFeedMeta((prev) => ({
        ...prev,
        total: Math.max(0, (Number(prev.total) || 1) - 1),
      }));
      if (selectedPostId === postId) {
        setSelectedPostId(null);
      }
      showToast('Postingan berhasil dihapus.');
    } catch (err) {
      showToast(err?.message || 'Gagal menghapus postingan.');
    } finally {
      setDeletingPostId(null);
    }
  };

  const handleTriggerAppModal = (reason = 'invite', e) => {
    if (e) e.stopPropagation();
    setAcquisitionReason(reason);
    setShowAppAcquisitionModal(true);
  };

  const handleToggleHangoutClosed = (postId, e) => {
    if (e) e.stopPropagation();
    setPosts((prevPosts) =>
      prevPosts.map((post) => {
        if (post.id === postId) {
          const nextClosed = !post.isClosed;
          showToast(
            nextClosed
              ? 'Ajakan ditandai PENUH. Pendaftaran ditutup!'
              : 'Ajakan dibuka kembali untuk teman baru!',
          );
          return { ...post, isClosed: nextClosed };
        }
        return post;
      }),
    );
  };

  const handleSelectFeedTypeFilter = (type) => {
    setSelectedFeedType(type);
    setPage(1);
  };

  const handleSelectFeedTab = (tab) => {
    setSelectedFeedTab(tab);
    if (tab === 'all' || tab === 'my_threads') {
      handleSelectFeedTypeFilter('all');
    }
  };

  const handleSearchSubmit = (nextQuery) => {
    setFeedSearchQuery(String(nextQuery || '').trim());
    setPage(1);
  };

  const handleClearSearch = () => {
    setFeedSearchQuery('');
    setPage(1);
  };

  const handleSelectPostFromSearch = (post) => {
    if (!post?.id) return;
    setPosts((prev) => (prev.some((p) => p.id === post.id) ? prev : [post, ...prev]));
    handleOpenPostDetail(post.id);
  };

  return (
    <div className="w-full bg-surface min-h-screen text-on-surface antialiased flex flex-col selection:bg-primary-container selection:text-on-primary-fixed relative">
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-8 left-6 md:left-8 z-50 bg-inverse-surface text-inverse-on-surface px-5 py-3 rounded-2xl shadow-xl flex items-center gap-3 animate-in fade-in slide-in-from-bottom-3 duration-200 border border-border-hairline"
        >
          <span className="material-symbols-outlined text-primary-container text-[20px]" aria-hidden="true">
            check_circle
          </span>
          <span className="text-sm font-semibold">{toastMessage}</span>
        </div>
      )}

      {selectedPostId !== null && activeDetailPost ? (
        <FeedDetailView
          activeDetailPost={activeDetailPost}
          canDelete={canDeletePost(activeDetailPost)}
          isDeleting={deletingPostId === activeDetailPost.id}
          onDeletePost={handleDeletePost}
          onTriggerAppModal={handleTriggerAppModal}
          onNavigate={onNavigate}
          onBackToTimeline={handleBackToTimeline}
          onOpenReplyModal={handleOpenReplyModal}
          onToggleLike={handleToggleLike}
          onSelectPlace={onSelectPlace}
          showToast={showToast}
          inlineReplyTarget={inlineReplyTarget}
          setInlineReplyTarget={setInlineReplyTarget}
          inlineReplyText={inlineReplyText}
          setInlineReplyText={setInlineReplyText}
          onSubmitInlineReply={handleSubmitInlineReply}
          isSubmittingInlineReply={isSubmittingInlineReply}
          currentUserInitials={currentUserInitials}
        />
      ) : (
        <div className="max-w-[1280px] w-full mx-auto px-4 md:px-8 pt-1 pb-6 md:pt-3 md:pb-10 flex flex-col gap-3 lg:gap-4">
          <nav
            aria-label="Breadcrumb"
            className="hidden lg:flex items-center gap-1.5 text-xs text-charcoal-subtle font-medium"
          >
            <button
              type="button"
              onClick={() => onNavigate && onNavigate('beranda')}
              className="hover:text-on-surface transition-colors cursor-pointer"
            >
              Beranda
            </button>
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">chevron_right</span>
            <span className="text-on-surface font-semibold">Komunitas</span>
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">chevron_right</span>
            <span className="text-primary font-bold">Feeds &amp; Ajak Nongkrong</span>
          </nav>

          <div className="w-full flex flex-col lg:flex-row gap-4 lg:gap-6 items-start">
            <FeedLeftSidebar
              onOpenThreadModal={() => setShowThreadModal(true)}
              onTriggerAppModal={handleTriggerAppModal}
              selectedFeedTab={selectedFeedTab}
              onSelectFeedTab={handleSelectFeedTab}
              totalPostsCount={feedMeta.total || posts.length}
              myThreadsCount={myThreadsCount}
              likedPostsCount={likedPostsCount}
              myRepliesCount={myRepliesCount}
              currentUserName={currentUserName}
              currentUserRole={currentUserRole}
              currentUserCampus={currentUserCampus}
              currentUserInitials={currentUserInitials}
            />

            <div className="flex-1 min-w-0 w-full flex flex-col">
              <div className="sticky top-16 lg:top-20 z-30">
                <div className="lg:hidden relative z-30 bg-surface/95 backdrop-blur-md -mx-4 px-4 pt-1 pb-2 flex items-center gap-2 border-b border-border-hairline/60">
                  <div className="relative shrink-0" ref={mobileNavDropdownRef}>
                    <button
                      type="button"
                      onClick={() => setIsMobileFeedNavOpen((prev) => !prev)}
                      aria-expanded={isMobileFeedNavOpen}
                      aria-haspopup="menu"
                      aria-controls="mobile-feed-nav-menu"
                      aria-label="Buka navigasi feed"
                      className={`min-h-[44px] max-w-[165px] px-3.5 rounded-2xl border shadow-xs inline-flex items-center gap-1.5 text-xs font-bold transition-colors cursor-pointer ${
                        isMobileFeedNavOpen
                          ? 'bg-inverse-surface text-inverse-on-surface border-inverse-surface'
                          : 'bg-surface-card border-border-hairline text-on-surface hover:bg-surface-container'
                      }`}
                    >
                      <span className="truncate">{getFeedTabLabel(selectedFeedTab)}</span>
                      <span
                        className={`material-symbols-outlined text-[16px] shrink-0 opacity-75 transition-transform duration-150 ${
                          isMobileFeedNavOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      >
                        expand_more
                      </span>
                    </button>

                    {isMobileFeedNavOpen && (
                      <div
                        id="mobile-feed-nav-menu"
                        role="menu"
                        aria-label="Navigasi Feed"
                        className="absolute left-0 top-full mt-2 w-60 max-w-[calc(100dvw-2rem)] bg-surface-card rounded-2xl shadow-xl border border-border-hairline p-3 z-50 flex flex-col gap-2 animate-in fade-in slide-in-from-top-2 duration-150"
                      >
                        <FeedNavBody
                          isMenu
                          showUserCard={false}
                          selectedFeedTab={selectedFeedTab}
                          onSelectFeedTab={(tab) => {
                            handleSelectFeedTab(tab);
                            setIsMobileFeedNavOpen(false);
                          }}
                          totalPostsCount={feedMeta.total || posts.length}
                          myThreadsCount={myThreadsCount}
                          likedPostsCount={likedPostsCount}
                          myRepliesCount={myRepliesCount}
                          currentUserName={currentUserName}
                          currentUserRole={currentUserRole}
                          currentUserCampus={currentUserCampus}
                          currentUserInitials={currentUserInitials}
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0 min-h-[44px] px-3 rounded-2xl bg-surface-card border border-border-hairline shadow-xs flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setIsSearchModalOpen(true)}
                      aria-label="Cari di Feeds"
                      className="flex-1 min-w-0 min-h-[36px] flex items-center gap-2 text-left text-xs cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[18px] text-charcoal-subtle shrink-0" aria-hidden="true">
                        search
                      </span>
                      <span
                        className={`truncate ${
                          feedSearchQuery ? 'text-on-surface font-semibold' : 'text-charcoal-subtle font-medium'
                        }`}
                      >
                        {feedSearchQuery || 'Cari utas, spot...'}
                      </span>
                    </button>
                    {feedSearchQuery && (
                      <button
                        type="button"
                        onClick={handleClearSearch}
                        aria-label="Hapus kata kunci pencarian"
                        className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-full text-charcoal-subtle hover:text-on-surface cursor-pointer shrink-0"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">cancel</span>
                      </button>
                    )}
                  </div>
                </div>

                <div
                  className={`absolute -left-4 -right-4 md:left-0 md:right-0 top-full z-20 overflow-hidden ${
                    isFeedTabsVisible ? 'pointer-events-auto' : 'pointer-events-none'
                  }`}
                >
                  <div
                    data-testid="feed-type-tabs-bar"
                    aria-hidden={!isFeedTabsVisible}
                    className={`bg-surface/95 backdrop-blur-md px-4 md:px-0 sm:pt-1 pb-2 transition-transform duration-200 ease-out motion-reduce:transition-none ${
                      isFeedTabsVisible ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0'
                    }`}
                  >
                    <div className="w-full sm:bg-surface-card sm:rounded-2xl sm:p-1.5 sm:shadow-xs sm:border sm:border-border-hairline border-b border-border-hairline">
                      <div
                        role="tablist"
                        aria-label="Filter tipe linimasa Feeds"
                        className="grid grid-cols-3 sm:gap-1.5 w-full sm:bg-surface-container-low sm:p-1 sm:rounded-xl"
                      >
                        <button
                          type="button"
                          role="tab"
                          aria-selected={selectedFeedType === 'all'}
                          tabIndex={isFeedTabsVisible ? 0 : -1}
                          onClick={() => handleSelectFeedTypeFilter('all')}
                          className={`w-full min-h-[44px] py-2 sm:py-2.5 px-1.5 sm:px-3 sm:rounded-lg text-[11px] sm:text-xs font-bold transition-all cursor-pointer flex items-center justify-center border-b-2 sm:border-b-0 -mb-px sm:mb-0 ${
                            selectedFeedType === 'all'
                              ? 'border-primary text-on-surface font-extrabold sm:bg-surface-card sm:shadow-xs'
                              : 'border-transparent text-charcoal-subtle hover:text-on-surface sm:hover:bg-surface-card/50'
                          }`}
                        >
                          <span className="truncate">Semua Linimasa</span>
                        </button>
                        <button
                          type="button"
                          role="tab"
                          aria-selected={selectedFeedType === 'thread'}
                          tabIndex={isFeedTabsVisible ? 0 : -1}
                          onClick={() => handleSelectFeedTypeFilter('thread')}
                          className={`w-full min-h-[44px] py-2 sm:py-2.5 px-1.5 sm:px-3 sm:rounded-lg text-[11px] sm:text-xs font-bold transition-all cursor-pointer flex items-center justify-center border-b-2 sm:border-b-0 -mb-px sm:mb-0 ${
                            selectedFeedType === 'thread'
                              ? 'border-primary text-on-surface font-extrabold sm:bg-surface-card sm:shadow-xs'
                              : 'border-transparent text-charcoal-subtle hover:text-on-surface sm:hover:bg-surface-card/50'
                          }`}
                        >
                          <span className="truncate">Utas &amp; Review</span>
                        </button>
                        <button
                          type="button"
                          role="tab"
                          aria-selected={selectedFeedType === 'hangout'}
                          tabIndex={isFeedTabsVisible ? 0 : -1}
                          onClick={() => handleSelectFeedTypeFilter('hangout')}
                          className={`w-full min-h-[44px] py-2 sm:py-2.5 px-1.5 sm:px-3 sm:rounded-lg text-[11px] sm:text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 border-b-2 sm:border-b-0 -mb-px sm:mb-0 ${
                            selectedFeedType === 'hangout'
                              ? 'border-primary text-on-surface font-extrabold sm:bg-surface-card sm:shadow-xs'
                              : 'border-transparent text-charcoal-subtle hover:text-on-surface sm:hover:bg-surface-card/50'
                          }`}
                        >
                          <span className="truncate">Ajak Nongkrong</span>
                          <span className="hidden sm:inline-block text-[9px] font-bold px-1.5 py-0.5 rounded bg-primary-container text-on-primary-fixed uppercase tracking-wider shrink-0">
                            Mobile
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-[54px] sm:pt-[72px] flex flex-col gap-5">
                {isLoading ? (
                  <div className="flex flex-col gap-4">
                    {[1, 2, 3].map((n) => (
                      <div
                        key={n}
                        className="p-5 md:p-6 rounded-3xl bg-surface-card border border-border-hairline animate-pulse flex flex-col gap-4 shadow-xs"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-2xl bg-surface-container" />
                          <div className="flex-1 space-y-2">
                            <div className="h-4 bg-surface-container rounded-md w-1/4" />
                            <div className="h-3 bg-surface-container rounded-md w-1/3" />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <div className="h-4 bg-surface-container rounded-md w-11/12" />
                          <div className="h-4 bg-surface-container rounded-md w-4/5" />
                          <div className="h-4 bg-surface-container rounded-md w-3/5" />
                        </div>
                        <div className="h-10 bg-surface-container rounded-2xl w-full mt-1" />
                        <div className="flex items-center gap-4 pt-2 border-t border-border-hairline">
                          <div className="h-5 bg-surface-container rounded-md w-16" />
                          <div className="h-5 bg-surface-container rounded-md w-16" />
                          <div className="h-5 bg-surface-container rounded-md w-16" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : feedError ? (
                  <div className="p-12 text-center bg-surface-card rounded-3xl border border-dashed border-error/40 flex flex-col items-center gap-3 shadow-xs">
                    <div className="w-14 h-14 rounded-2xl bg-error/10 text-error flex items-center justify-center mb-1">
                      <span className="material-symbols-outlined text-[32px]" aria-hidden="true">wifi_off</span>
                    </div>
                    <h3 className="font-bold text-base text-on-surface">Oops! Terjadi Kesalahan</h3>
                    <p className="text-xs text-charcoal-subtle max-w-sm leading-relaxed">
                      {feedError}
                    </p>
                    <button
                      type="button"
                      onClick={loadPosts}
                      className="mt-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-primary-container text-on-primary-fixed hover:bg-accent-hover font-bold text-xs inline-flex items-center gap-1.5 transition-all cursor-pointer shadow-xs active:scale-95"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">refresh</span>
                      <span>Coba Lagi</span>
                    </button>
                  </div>
                ) : filteredPosts.length === 0 ? (
                  <div className="p-12 text-center bg-surface-card rounded-3xl border border-border-hairline flex flex-col items-center gap-3">
                    <span className="material-symbols-outlined text-[48px] text-charcoal-subtle" aria-hidden="true">
                      {selectedFeedTab === 'my_threads' ? 'edit_note' : 'post_add'}
                    </span>
                    <h3 className="font-bold text-base text-on-surface">
                      {selectedFeedTab === 'my_threads'
                        ? 'Belum ada utas yang kamu buat'
                        : 'Belum ada postingan untuk filter ini'}
                    </h3>
                    <p className="text-xs text-charcoal-subtle max-w-sm">
                      {selectedFeedTab === 'my_threads'
                        ? 'Mulai berbagi ulasan spot nongkrong, info colokan & Wi-Fi, atau tanya rekomendasi kafe ke teman mahasiswa!'
                        : 'Jadilah yang pertama menuliskan utas diskusi atau ulasan spot kafe favoritmu!'}
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowThreadModal(true)}
                      className="mt-2 min-h-[44px] px-4 py-2 rounded-xl bg-primary-container hover:bg-accent-hover text-on-primary-fixed font-bold text-xs transition-colors cursor-pointer shadow-xs"
                    >
                      Tulis Utas Sekarang (+10 XP)
                    </button>
                  </div>
                ) : (
                  <>
                    {filteredPosts.map((post) => (
                      <FeedPostCard
                        key={post.id}
                        post={post}
                        canDelete={canDeletePost(post)}
                        isDeleting={deletingPostId === post.id}
                        onDeletePost={handleDeletePost}
                        onOpenPostDetail={handleOpenPostDetail}
                        onOpenReplyModal={handleOpenReplyModal}
                        onToggleLike={handleToggleLike}
                        onToggleHangoutClosed={handleToggleHangoutClosed}
                        onTriggerAppModal={handleTriggerAppModal}
                        onSelectPlace={onSelectPlace}
                        onNavigate={onNavigate}
                      />
                    ))}

                    {feedMeta.totalPages > 1 && (
                      <nav
                        aria-label="Navigasi halaman Feeds"
                        className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-surface-card border border-border-hairline shadow-xs"
                      >
                        <button
                          type="button"
                          disabled={!feedMeta.hasPrevPage || isLoading}
                          onClick={() => {
                            setPage((prev) => Math.max(1, prev - 1));
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="min-h-[44px] px-4 py-2 rounded-xl border border-border-hairline bg-surface-container-low hover:bg-surface-container text-xs font-bold text-on-surface disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">chevron_left</span>
                          <span>Sebelumnya</span>
                        </button>

                        <span className="text-xs font-semibold text-charcoal-subtle">
                          Halaman <strong className="text-on-surface">{feedMeta.page}</strong> dari{' '}
                          <strong className="text-on-surface">{feedMeta.totalPages}</strong> ({feedMeta.total} postingan)
                        </span>

                        <button
                          type="button"
                          disabled={!feedMeta.hasNextPage || isLoading}
                          onClick={() => {
                            setPage((prev) => prev + 1);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="min-h-[44px] px-4 py-2 rounded-xl border border-border-hairline bg-surface-container-low hover:bg-surface-container text-xs font-bold text-on-surface disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <span>Berikutnya</span>
                          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">chevron_right</span>
                        </button>
                      </nav>
                    )}
                  </>
                )}
              </div>
            </div>

            <FeedRightSidebar
              feedSearchQuery={feedSearchQuery}
              onOpenSearch={() => setIsSearchModalOpen(true)}
              onClearSearch={handleClearSearch}
              popularPlacesList={popularPlacesList}
              partnerPlacesList={partnerPlacesList}
              onSelectPlace={onSelectPlace}
              onNavigate={onNavigate}
              rightCardsRef={rightCardsRef}
            />
          </div>
        </div>
      )}

      <ReplyModal
        replyModalPost={replyModalPost}
        replyTargetComment={replyTargetComment}
        replyText={replyText}
        setReplyText={setReplyText}
        isSubmittingReply={isSubmittingReply}
        replySubmitError={replySubmitError}
        handleReplySubmit={handleReplySubmit}
        onClose={() => {
          setReplyModalPost(null);
          setReplyTargetComment(null);
          setReplySubmitError('');
        }}
      />

      <CreateThreadModal
        isOpen={showThreadModal}
        onClose={handleCloseThreadModal}
        newThreadContent={newThreadContent}
        setNewThreadContent={setNewThreadContent}
        setNewThreadPlaceId={setNewThreadPlaceId}
        placeSearchQuery={placeSearchQuery}
        setPlaceSearchQuery={setPlaceSearchQuery}
        isPlaceSearchOpen={isPlaceSearchOpen}
        setIsPlaceSearchOpen={setIsPlaceSearchOpen}
        selectedThreadPlaceObj={selectedThreadPlaceObj}
        filteredPlacesForThread={filteredPlacesForThread}
        threadFileInputRef={threadFileInputRef}
        uploadedImagePreview={uploadedImagePreview}
        uploadedImageUrl={uploadedImageUrl}
        isUploadingImage={isUploadingImage}
        imageUploadError={imageUploadError}
        isSubmittingThread={isSubmittingThread}
        threadSubmitError={threadSubmitError}
        isThreadDragOver={isThreadDragOver}
        setIsThreadDragOver={setIsThreadDragOver}
        onUploadFeedImage={handleUploadFeedImage}
        onClearUploadedImage={handleClearUploadedImage}
        handleCreateThreadSubmit={handleCreateThreadSubmit}
      />

      {selectedPostId === null && (
        <div
          ref={fabContainerRef}
          className="lg:hidden fixed right-4 bottom-24 z-40 flex flex-col items-end gap-2.5"
        >
          {isFabMenuOpen && (
            <div
              id="feed-fab-menu"
              role="menu"
              aria-label="Pilih jenis postingan"
              className="flex flex-col items-end gap-2 animate-in fade-in slide-in-from-bottom-2 duration-150"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setIsFabMenuOpen(false);
                  setShowThreadModal(true);
                }}
                className="min-h-[44px] px-4 py-2.5 rounded-2xl bg-inverse-surface hover:bg-black text-inverse-on-surface font-bold text-xs shadow-lg border border-border-hairline inline-flex items-center gap-2 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px] text-primary-container" aria-hidden="true">
                  edit_note
                </span>
                <span>Buat Utasan</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary-container text-on-primary-fixed font-extrabold">
                  +10 XP
                </span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={(e) => {
                  setIsFabMenuOpen(false);
                  handleTriggerAppModal('invite', e);
                }}
                className="min-h-[44px] px-4 py-2.5 rounded-2xl bg-surface-card hover:bg-surface-container text-on-surface font-bold text-xs shadow-lg border border-border-hairline inline-flex items-center gap-2 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
                  smartphone
                </span>
                <span>Buat Ajakan</span>
                <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-primary-container text-on-primary-fixed font-extrabold">
                  App
                </span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setIsFabMenuOpen((prev) => !prev)}
            aria-expanded={isFabMenuOpen}
            aria-haspopup="menu"
            aria-controls="feed-fab-menu"
            aria-label={isFabMenuOpen ? 'Tutup menu buat postingan' : 'Buat utasan atau ajakan nongkrong'}
            className="w-14 h-14 rounded-full bg-inverse-surface hover:bg-black text-inverse-on-surface shadow-xl border border-border-hairline flex items-center justify-center transition-all cursor-pointer active:scale-95"
          >
            <span
              className={`material-symbols-outlined text-[28px] transition-transform duration-200 ${
                isFabMenuOpen ? 'rotate-45' : ''
              }`}
              aria-hidden="true"
            >
              add
            </span>
          </button>
        </div>
      )}

      <FeedSearchModal
        isOpen={isSearchModalOpen}
        initialQuery={feedSearchQuery}
        posts={posts}
        allPlaces={allPlaces}
        popularPlacesList={popularPlacesList}
        partnerPlacesList={partnerPlacesList}
        onSubmitQuery={handleSearchSubmit}
        onSelectPost={handleSelectPostFromSearch}
        onSelectPlace={onSelectPlace}
        onNavigate={onNavigate}
        onClose={() => setIsSearchModalOpen(false)}
      />

      <WebAcquisitionModal
        isOpen={showAppAcquisitionModal}
        onClose={() => setShowAppAcquisitionModal(false)}
        acquisitionReason={acquisitionReason}
        onDownloadApk={() => {
          showToast('Memulai unduh pNongki-app-v2.0.apk...');
          setShowAppAcquisitionModal(false);
        }}
      />
    </div>
  );
}
