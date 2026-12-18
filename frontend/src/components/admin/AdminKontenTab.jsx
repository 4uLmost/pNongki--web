import React, { useId, useState } from 'react';

function formatDateTimeId(isoString) {
  if (!isoString) return '-';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(isoString));
  } catch {
    return '-';
  }
}

export default function AdminKontenTab({
  posts = [],
  postsTotal = 0,
  isPostsLoading = false,
  postsError = null,
  onRetryPosts,
  reviews = [],
  isReviewsLoading = false,
  reviewsError = null,
  onRetryReviews,
  search = '',
  setSearch,
  actionLoadingId = null,
  onRequestDeletePost,
  onRequestDeleteReview,
}) {
  const [contentType, setContentType] = useState('feeds');
  const searchInputId = useId();

  const isLoading = contentType === 'feeds' ? isPostsLoading : isReviewsLoading;
  const activeError = contentType === 'feeds' ? postsError : reviewsError;
  const onRetry = contentType === 'feeds' ? onRetryPosts : onRetryReviews;

  return (
    <div className="space-y-5">
      <search className="bg-surface-card border border-border-hairline rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={contentType === 'feeds'}
            onClick={() => setContentType('feeds')}
            className={`min-h-11 px-4 py-2 rounded-full text-xs font-bold transition-colors inline-flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
              contentType === 'feeds'
                ? 'bg-inverse-surface text-inverse-on-surface'
                : 'bg-surface hover:bg-surface-container text-charcoal-subtle border border-border-hairline'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              forum
            </span>
            <span>Postingan Feeds</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums ${
                contentType === 'feeds'
                  ? 'bg-white/20 text-white'
                  : 'bg-surface-container text-on-surface'
              }`}
            >
              {postsTotal || posts.length}
            </span>
          </button>

          <button
            type="button"
            aria-pressed={contentType === 'reviews'}
            onClick={() => setContentType('reviews')}
            className={`min-h-11 px-4 py-2 rounded-full text-xs font-bold transition-colors inline-flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
              contentType === 'reviews'
                ? 'bg-inverse-surface text-inverse-on-surface'
                : 'bg-surface hover:bg-surface-container text-charcoal-subtle border border-border-hairline'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              rate_review
            </span>
            <span>Ulasan Tempat</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums ${
                contentType === 'reviews'
                  ? 'bg-white/20 text-white'
                  : 'bg-surface-container text-on-surface'
              }`}
            >
              {reviews.length}
            </span>
          </button>
        </div>

        <div>
          <label htmlFor={searchInputId} className="sr-only">
            Cari kata kunci pada Feeds atau Ulasan Tempat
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
              placeholder={
                contentType === 'feeds'
                  ? 'Cari isi postingan, nama penulis, atau tempat...'
                  : 'Cari isi ulasan, nama pengulas, atau nama kafe...'
              }
              className="w-full min-h-11 pl-10 pr-3.5 py-2 rounded-xl bg-surface border border-border-hairline text-xs sm:text-sm text-on-surface placeholder:text-charcoal-subtle focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </div>
        </div>
      </search>

      {isLoading ? (
        <div className="py-16 text-center bg-surface-card border border-border-hairline rounded-2xl" aria-busy="true">
          <span className="material-symbols-outlined text-[32px] text-primary animate-spin" aria-hidden="true">
            progress_activity
          </span>
          <p className="text-xs font-semibold text-charcoal-subtle mt-2">
            Memuat konten komunitas...
          </p>
        </div>
      ) : activeError ? (
        <div
          role="alert"
          className="py-12 text-center bg-surface-card border border-dashed border-error/40 rounded-3xl p-8 flex flex-col items-center gap-3"
        >
          <div className="w-12 h-12 rounded-2xl bg-error/10 text-error flex items-center justify-center">
            <span className="material-symbols-outlined text-[24px]" aria-hidden="true">wifi_off</span>
          </div>
          <h2 className="text-base font-bold text-on-surface">Gagal Memuat Data Konten</h2>
          <p className="text-xs text-charcoal-subtle max-w-md">{activeError}</p>
          <button
            type="button"
            onClick={onRetry}
            className="min-h-11 mt-1 px-5 py-2 rounded-xl bg-primary-container text-on-primary-fixed hover:bg-accent-hover font-bold text-xs inline-flex items-center gap-1.5 transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">refresh</span>
            <span>Coba Lagi</span>
          </button>
        </div>
      ) : contentType === 'feeds' ? (
        posts.length === 0 ? (
          <div className="py-14 text-center bg-surface-card border border-dashed border-border-hairline rounded-3xl p-8">
            <h2 className="text-base font-bold text-on-surface mb-1">
              Tidak Ada Postingan Feeds
            </h2>
            <p className="text-xs text-charcoal-subtle max-w-sm mx-auto">
              {search.trim()
                ? 'Tidak ditemukan postingan Feeds yang cocok dengan kata kunci pencarian.'
                : 'Belum ada postingan komunitas untuk dimoderasi.'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {posts.map((post) => {
              const isBusy = actionLoadingId === post.id;
              return (
                <article
                  key={post.id}
                  className="bg-surface-card border border-border-hairline rounded-2xl p-4 sm:p-5 flex flex-col gap-3 shadow-[0_1px_3px_rgba(0,0,0,0.02)]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs sm:text-sm font-extrabold text-on-surface">
                          {post.author?.name || 'Pengguna'}
                        </span>
                        <span className="text-[11px] text-charcoal-subtle">
                          {post.author?.campus || 'Komunitas'}
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-surface-container text-on-surface border border-border-hairline">
                          {post.isHangout ? 'Ajak Nongkrong' : 'Utas Diskusi'}
                        </span>
                      </div>
                      <p className="text-[11px] text-charcoal-subtle mt-0.5">
                        {post.timeAgo || formatDateTimeId(post.createdAt)}
                        {post.cafeTag ? ` · Spot: ${post.cafeTag}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 text-[11px] font-semibold text-charcoal-subtle tabular-nums">
                      <span>{post.likesCount ?? post.likes ?? 0} Suka</span>
                      <span>{post.commentsCount ?? 0} Komentar</span>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3 items-start">
                    {(post.imageUrl || post.image) && (
                      <img
                        src={post.imageUrl || post.image}
                        alt="Lampiran postingan Feeds"
                        width={96}
                        height={96}
                        loading="lazy"
                        decoding="async"
                        className="w-24 h-24 rounded-xl object-cover shrink-0 border border-border-hairline bg-surface-container"
                      />
                    )}
                    <p className="text-xs sm:text-sm text-on-surface leading-relaxed whitespace-pre-line flex-1">
                      {post.content}
                    </p>
                  </div>

                  <div className="pt-2.5 border-t border-border-hairline flex justify-end">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onRequestDeletePost(post)}
                      className="min-h-11 px-3.5 py-2 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-bold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        delete
                      </span>
                      <span>Hapus Postingan</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : reviews.length === 0 ? (
        <div className="py-14 text-center bg-surface-card border border-dashed border-border-hairline rounded-3xl p-8">
          <h2 className="text-base font-bold text-on-surface mb-1">
            Tidak Ada Ulasan Tempat
          </h2>
          <p className="text-xs text-charcoal-subtle max-w-sm mx-auto">
            {search.trim()
              ? 'Tidak ditemukan ulasan yang cocok dengan kata kunci pencarian.'
              : 'Belum ada ulasan tempat untuk dimoderasi.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {reviews.map((review) => {
            const isBusy = actionLoadingId === review.id;
            return (
              <article
                key={review.id}
                className="bg-surface-card border border-border-hairline rounded-2xl p-4 sm:p-5 flex flex-col gap-3 shadow-[0_1px_3px_rgba(0,0,0,0.02)]"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs sm:text-sm font-extrabold text-on-surface">
                        {review.author || 'Pengulas'}
                      </span>
                      <span className="text-[11px] text-charcoal-subtle">
                        {review.userEmail}
                      </span>
                    </div>
                    <p className="text-[11px] text-primary font-bold mt-0.5">
                      {review.placeName} · {formatDateTimeId(review.createdAt)}
                    </p>
                  </div>

                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-900 border border-amber-200 text-xs font-extrabold tabular-nums">
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                      star
                    </span>
                    <span>{Number(review.score || 0).toFixed(1)} / 5</span>
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-on-surface leading-relaxed">
                  {review.reviewText}
                </p>

                {review.ownerReply && (
                  <div className="p-3 rounded-xl bg-surface-container-low border border-border-hairline text-xs text-charcoal-subtle">
                    <strong className="text-on-surface">Balasan Owner:</strong>{' '}
                    {review.ownerReply}
                  </div>
                )}

                <div className="pt-2.5 border-t border-border-hairline flex justify-end">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onRequestDeleteReview(review)}
                    className="min-h-11 px-3.5 py-2 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-bold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      delete
                    </span>
                    <span>Hapus Ulasan</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
