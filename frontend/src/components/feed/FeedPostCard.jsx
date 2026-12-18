import React, { useState } from 'react';
import { getTotalCommentsCount } from './feedData';

export default function FeedPostCard({
  post,
  canDelete = false,
  isDeleting = false,
  onDeletePost,
  onOpenPostDetail,
  onOpenReplyModal,
  onToggleLike,
  onToggleHangoutClosed,
  onTriggerAppModal,
  onSelectPlace,
  onNavigate,
}) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const [placeImageFailed, setPlaceImageFailed] = useState(false);

  const isHangout = post.postType === 'hangout';
  const isFull =
    isHangout &&
    (post.isClosed ||
      (post.joinedUsers && post.joinedUsers.length >= (post.slotCapacity || 0)));

  const displayImage = post.previewUrl || post.imageUrl;
  const placeImage = post.taggedPlace?.imageUrl || post.taggedPlace?.coverImageUrl;

  return (
    <article
      id={`post-${post.id}`}
      onClick={() => onOpenPostDetail(post.id)}
      className="bg-surface-card rounded-3xl p-5 sm:p-6 md:p-7 shadow-xs border border-border-hairline flex flex-col gap-4 transition-all hover:border-outline-variant hover:shadow-md cursor-pointer group"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-11 h-11 rounded-2xl ${post.author.avatarBg || 'bg-surface-container-high'} text-on-surface font-bold text-sm flex items-center justify-center shrink-0 shadow-2xs`}
          >
            {post.author.initials}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm md:text-base font-bold text-on-surface group-hover:text-primary transition-colors truncate">
                {post.author.name}
              </h3>
              {post.author.isMe && (
                <span className="text-[10px] font-bold text-primary bg-primary-container/60 px-2 py-0.5 rounded-full">
                  Kamu
                </span>
              )}

              {post.author.badge && (
                <span
                  className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md border flex items-center gap-1 ${post.author.badge.color}`}
                >
                  <span className="material-symbols-outlined text-[12px]" aria-hidden="true">
                    {post.author.badge.icon}
                  </span>
                  <span>{post.author.badge.name}</span>
                </span>
              )}
            </div>
            <p className="text-xs text-charcoal-subtle truncate">
              {post.author.campus} • {post.timeAgo}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isHangout ? (
            <span
              className={`text-[11px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1 ${
                isFull
                  ? 'bg-neutral-200 text-neutral-700'
                  : 'bg-status-open/15 text-status-open'
              }`}
            >
              <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                {isFull ? 'lock' : 'group'}
              </span>
              <span>{isFull ? 'Slot Penuh' : 'Ajakan Terbuka'}</span>
            </span>
          ) : (
            <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-surface-container text-charcoal-subtle flex items-center gap-1">
              <span className="material-symbols-outlined text-[13px]" aria-hidden="true">chat</span>
              <span>Utas Diskusi</span>
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        {post.title && (
          <h2 className="text-lg md:text-xl font-bold text-on-surface leading-snug">
            {post.title}
          </h2>
        )}
        <p className="text-sm text-on-surface-variant leading-relaxed whitespace-pre-line break-words">
          {post.content}
        </p>
      </div>

      {displayImage && !imageFailed && (
        <div className="rounded-2xl overflow-hidden border border-border-hairline max-h-96 bg-surface-container-low">
          <img
            src={displayImage}
            alt="Foto postingan"
            width={640}
            height={384}
            onError={() => setImageFailed(true)}
            className="w-full h-auto object-cover max-h-96 hover:scale-102 transition-transform duration-300"
            loading="lazy"
          />
        </div>
      )}

      {displayImage && imageFailed && (
        <div className="rounded-2xl border border-dashed border-border-hairline bg-surface-container-low p-4 flex items-center gap-2.5 text-xs text-charcoal-subtle">
          <span className="material-symbols-outlined text-[20px] text-primary shrink-0" aria-hidden="true">
            image
          </span>
          <span>Foto tersimpan di Cloudflare R2, namun pratinjau tidak dapat dimuat pada jaringan ini.</span>
        </div>
      )}

      {post.taggedPlace && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (onSelectPlace) {
              onSelectPlace(post.taggedPlace);
            } else if (onNavigate) {
              onNavigate('detail', { place: post.taggedPlace });
            }
          }}
          className="w-full text-left p-3 bg-surface-container-low rounded-2xl border border-border-hairline hover:bg-surface-container transition-all flex items-center justify-between gap-3 cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            {placeImage && !placeImageFailed ? (
              <img
                src={placeImage}
                alt={post.taggedPlace.name}
                width={48}
                height={48}
                loading="lazy"
                decoding="async"
                onError={() => setPlaceImageFailed(true)}
                className="w-12 h-12 rounded-xl object-cover shrink-0 border border-border-hairline"
              />
            ) : (
              <div className="w-12 h-12 rounded-xl bg-surface-container flex items-center justify-center shrink-0 border border-border-hairline">
                <span className="material-symbols-outlined text-[22px] text-primary" aria-hidden="true">
                  location_on
                </span>
              </div>
            )}
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                  {post.taggedPlace.category}
                </span>
                <span className="text-[10px] text-charcoal-subtle" aria-hidden="true">•</span>
                <span className="text-[10px] font-semibold text-charcoal-subtle">
                  Rating {Number(post.taggedPlace.rating || 0).toFixed(1)}
                </span>
              </div>
              <h4 className="text-sm font-bold text-on-surface truncate">
                {post.taggedPlace.name}
              </h4>
              <p className="text-xs text-charcoal-subtle truncate">
                {post.taggedPlace.address || post.taggedPlace.city}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 text-xs font-semibold text-primary shrink-0">
            <span className="hidden sm:inline">Lihat Kafe</span>
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              chevron_right
            </span>
          </div>
        </button>
      )}

      {isHangout && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-surface-container-low border border-border-hairline text-xs">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
              schedule
            </span>
            <span className="font-semibold text-on-surface">
              {post.hangoutTime || 'Jadwal menyusul'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="font-bold text-on-surface">
              {isFull ? (
                <span className="text-charcoal-subtle">Slot Penuh</span>
              ) : post.slotCapacity ? (
                <span>
                  Tersedia <strong className="text-primary">{post.slotCapacity} Slot</strong>
                </span>
              ) : (
                <span className="text-primary">Ajakan Terbuka</span>
              )}
            </span>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border-hairline">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => onOpenReplyModal(post, e)}
            className="min-h-[44px] px-3 py-2 rounded-xl hover:bg-surface-container text-charcoal-subtle hover:text-on-surface text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">chat_bubble</span>
            <span>Balas</span>
          </button>

          <button
            type="button"
            onClick={(e) => onToggleLike(post.id, e)}
            aria-pressed={Boolean(post.isLiked)}
            className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
              post.isLiked
                ? 'bg-rose-50 text-rose-600 font-bold'
                : 'hover:bg-surface-container text-charcoal-subtle hover:text-on-surface'
            }`}
          >
            <span
              className={`material-symbols-outlined text-[18px] transition-transform active:scale-125 ${
                post.isLiked ? 'text-rose-600 fill-1' : ''
              }`}
              aria-hidden="true"
            >
              favorite
            </span>
            <span>{post.likesCount ?? post.likes ?? 0} Suka</span>
          </button>

          {isHangout && onTriggerAppModal && (
            <button
              type="button"
              onClick={(e) => onTriggerAppModal('contact', e)}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-primary-container hover:bg-accent-hover text-on-primary-fixed text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">smartphone</span>
              <span>Hubungi Pengajak</span>
            </button>
          )}

          {isHangout && post.author.isMe && onToggleHangoutClosed && (
            <button
              type="button"
              onClick={(e) => onToggleHangoutClosed(post.id, e)}
              className="min-h-[44px] px-3 py-2 rounded-xl border border-border-hairline hover:bg-surface-container text-xs font-semibold text-charcoal-subtle hover:text-on-surface transition-colors cursor-pointer"
            >
              {post.isClosed ? 'Buka Slot' : 'Tandai Penuh'}
            </button>
          )}

          {canDelete && onDeletePost && (
            confirmingDelete ? (
              <div
                className="inline-flex items-center gap-1.5"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeletePost(post.id);
                  }}
                  className="min-h-[44px] px-3 py-2 rounded-xl bg-error text-white text-xs font-bold hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer"
                >
                  {isDeleting ? 'Menghapus...' : 'Yakin Hapus?'}
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={(e) => {
                    e.stopPropagation();
                    setConfirmingDelete(false);
                  }}
                  className="min-h-[44px] px-2.5 py-2 rounded-xl border border-border-hairline text-xs font-semibold text-charcoal-subtle hover:bg-surface-container cursor-pointer"
                >
                  Batal
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setConfirmingDelete(true);
                }}
                aria-label="Hapus postingan"
                className="min-h-[44px] px-3 py-2 rounded-xl hover:bg-error/10 text-charcoal-subtle hover:text-error text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[17px]" aria-hidden="true">delete</span>
                <span>Hapus</span>
              </button>
            )
          )}
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenPostDetail(post.id);
          }}
          className="min-h-[44px] px-2 py-2 text-xs font-semibold text-charcoal-subtle group-hover:text-primary transition-colors inline-flex items-center gap-1 cursor-pointer"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">forum</span>
          <span>{getTotalCommentsCount(post)} Balasan</span>
          <span className="material-symbols-outlined text-[14px]" aria-hidden="true">chevron_right</span>
        </button>
      </div>
    </article>
  );
}
