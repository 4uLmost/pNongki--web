import React, { useState } from 'react';
import { getTotalCommentsCount } from './feedData';

function flattenReplies(replies = []) {
  const flat = [];
  for (const reply of replies) {
    flat.push(reply);
    if (Array.isArray(reply.replies) && reply.replies.length > 0) {
      flat.push(...flattenReplies(reply.replies));
    }
  }
  return flat;
}

export default function FeedDetailView({
  activeDetailPost,
  canDelete = false,
  isDeleting = false,
  onDeletePost,
  onTriggerAppModal,
  onNavigate,
  onBackToTimeline,
  onOpenReplyModal,
  onToggleLike,
  onSelectPlace,
  showToast,
  inlineReplyTarget,
  setInlineReplyTarget,
  inlineReplyText,
  setInlineReplyText,
  onSubmitInlineReply,
  isSubmittingInlineReply = false,
  currentUserInitials = 'PN',
}) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const [placeImageFailed, setPlaceImageFailed] = useState(false);

  if (!activeDetailPost) return null;

  const displayImage = activeDetailPost.previewUrl || activeDetailPost.imageUrl;
  const placeImage =
    activeDetailPost.taggedPlace?.imageUrl || activeDetailPost.taggedPlace?.coverImageUrl;
  const totalComments = getTotalCommentsCount(activeDetailPost);
  const isHangout = activeDetailPost.postType === 'hangout';

  return (
    <div className="max-w-[860px] w-full mx-auto px-4 md:px-8 py-6 md:py-10 flex flex-col gap-6 animate-in fade-in duration-200">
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
        <button
          type="button"
          onClick={onBackToTimeline}
          className="hover:text-on-surface transition-colors cursor-pointer"
        >
          Feed Komunitas
        </button>
        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">chevron_right</span>
        <span className="text-primary font-bold">Detail Postingan</span>
      </nav>

      <div className="sticky top-20 z-30 py-3 -my-2 bg-surface/90 backdrop-blur-md border-b border-border-hairline flex flex-wrap items-center justify-between gap-2 transition-all">
        <button
          type="button"
          onClick={onBackToTimeline}
          className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-surface-card hover:bg-surface-container border border-border-hairline text-xs font-bold text-on-surface transition-all cursor-pointer shadow-xs group"
        >
          <span className="material-symbols-outlined text-[18px] group-hover:-translate-x-1 transition-transform" aria-hidden="true">
            arrow_back
          </span>
          <span>Kembali ke Linimasa</span>
        </button>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-charcoal-subtle hidden sm:inline">
            {isHangout ? 'Ajakan Nongkrong' : 'Utas Diskusi'}
          </span>
          <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-surface-container text-on-surface">
            {totalComments} Balasan
          </span>

          {canDelete && onDeletePost && (
            confirmingDelete ? (
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => onDeletePost(activeDetailPost.id)}
                  className="min-h-[44px] px-3 py-2 rounded-xl bg-error text-white text-xs font-bold hover:opacity-90 disabled:opacity-50 cursor-pointer"
                >
                  {isDeleting ? 'Menghapus...' : 'Yakin Hapus?'}
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => setConfirmingDelete(false)}
                  className="min-h-[44px] px-2.5 py-2 rounded-xl border border-border-hairline text-xs font-semibold text-charcoal-subtle hover:bg-surface-container cursor-pointer"
                >
                  Batal
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                aria-label="Hapus postingan"
                className="min-h-[44px] px-3 py-2 rounded-xl border border-border-hairline hover:bg-error/10 hover:text-error hover:border-error/30 text-xs font-semibold text-charcoal-subtle inline-flex items-center gap-1 transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">delete</span>
                <span>Hapus</span>
              </button>
            )
          )}
        </div>
      </div>

      <article className="bg-surface-card rounded-3xl p-6 md:p-8 shadow-xs border border-border-hairline flex flex-col gap-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              className={`w-12 h-12 rounded-2xl ${activeDetailPost.author.avatarBg || 'bg-surface-container-high'} text-on-surface font-bold text-base flex items-center justify-center shrink-0 shadow-2xs`}
            >
              {activeDetailPost.author.initials}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-bold text-base md:text-lg text-on-surface">
                  {activeDetailPost.author.name}
                </h3>
                {activeDetailPost.author.badge && (
                  <span
                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md border flex items-center gap-1 ${activeDetailPost.author.badge.color}`}
                  >
                    <span className="material-symbols-outlined text-[12px]" aria-hidden="true">
                      {activeDetailPost.author.badge.icon}
                    </span>
                    <span>{activeDetailPost.author.badge.name}</span>
                  </span>
                )}
              </div>
              <p className="text-xs text-charcoal-subtle truncate">{activeDetailPost.author.campus}</p>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          {activeDetailPost.title && (
            <h1 className="text-xl md:text-2xl font-extrabold text-on-surface leading-snug">
              {activeDetailPost.title}
            </h1>
          )}
          <p className="text-base text-on-surface-variant leading-relaxed whitespace-pre-line break-words">
            {activeDetailPost.content}
          </p>
        </div>

        {displayImage && !imageFailed && (
          <div className="rounded-2xl overflow-hidden border border-border-hairline max-h-[500px] bg-surface-container-low">
            <img
              src={displayImage}
              alt="Lampiran postingan"
              width={720}
              height={420}
              loading="lazy"
              decoding="async"
              onError={() => setImageFailed(true)}
              className="w-full h-auto object-cover max-h-[500px]"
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

        {activeDetailPost.taggedPlace && (
          <button
            type="button"
            onClick={() => {
              if (onSelectPlace) {
                onSelectPlace(activeDetailPost.taggedPlace);
              } else if (onNavigate) {
                onNavigate('detail', { place: activeDetailPost.taggedPlace });
              }
            }}
            className="w-full text-left p-4 bg-surface-container-low rounded-2xl border border-border-hairline hover:bg-surface-container transition-all flex items-center justify-between gap-4 cursor-pointer group"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              {placeImage && !placeImageFailed ? (
                <img
                  src={placeImage}
                  alt={activeDetailPost.taggedPlace.name}
                  width={56}
                  height={56}
                  onError={() => setPlaceImageFailed(true)}
                  className="w-14 h-14 rounded-xl object-cover shrink-0 border border-border-hairline group-hover:scale-105 transition-transform"
                />
              ) : (
                <div className="w-14 h-14 rounded-xl bg-surface-container flex items-center justify-center shrink-0 border border-border-hairline">
                  <span className="material-symbols-outlined text-[24px] text-primary" aria-hidden="true">
                    location_on
                  </span>
                </div>
              )}
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                  {activeDetailPost.taggedPlace.category}
                </span>
                <h4 className="text-sm md:text-base font-bold text-on-surface truncate">
                  {activeDetailPost.taggedPlace.name}
                </h4>
                <p className="text-xs text-charcoal-subtle truncate">
                  {activeDetailPost.taggedPlace.address || activeDetailPost.taggedPlace.city}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 text-xs font-bold text-primary shrink-0">
              <span>Buka Kafe</span>
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">chevron_right</span>
            </div>
          </button>
        )}

        {isHangout && (
          <div className="p-4 rounded-2xl bg-surface-container-low border border-border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
                schedule
              </span>
              <span className="font-semibold text-on-surface">
                {activeDetailPost.hangoutTime || 'Jadwal menyusul'}
              </span>
            </div>
            <div className="flex items-center gap-3">
              {activeDetailPost.slotCapacity && (
                <span className="font-bold text-primary">
                  Kapasitas: {activeDetailPost.slotCapacity} Orang
                </span>
              )}
              {onTriggerAppModal && (
                <button
                  type="button"
                  onClick={(e) => onTriggerAppModal('contact', e)}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl bg-primary-container hover:bg-accent-hover text-on-primary-fixed font-bold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">smartphone</span>
                  <span>Hubungi Pengajak</span>
                </button>
              )}
            </div>
          </div>
        )}

        <div className="py-3 border-y border-border-hairline flex items-center justify-between text-xs text-charcoal-subtle">
          <span>{activeDetailPost.timeAgo} • pNongki Web</span>
          <div className="flex items-center gap-4">
            <span>
              <strong className="text-on-surface font-bold">
                {activeDetailPost.likesCount ?? activeDetailPost.likes ?? 0}
              </strong>{' '}
              Suka
            </span>
            <span>
              <strong className="text-on-surface font-bold">
                {totalComments}
              </strong>{' '}
              Balasan
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenReplyModal(activeDetailPost)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-inverse-surface text-inverse-on-surface hover:bg-black font-bold text-xs inline-flex items-center gap-1.5 transition-all shadow-xs cursor-pointer active:scale-95"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">reply</span>
              <span>Balas Postingan</span>
            </button>

            <button
              type="button"
              onClick={(e) => onToggleLike(activeDetailPost.id, e)}
              aria-pressed={Boolean(activeDetailPost.isLiked)}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                activeDetailPost.isLiked
                  ? 'bg-rose-50 text-rose-600 font-bold'
                  : 'hover:bg-surface-container text-charcoal-subtle hover:text-on-surface'
              }`}
            >
              <span
                className={`material-symbols-outlined text-[18px] ${
                  activeDetailPost.isLiked ? 'text-rose-600 fill-1' : ''
                }`}
                aria-hidden="true"
              >
                favorite
              </span>
              <span>{activeDetailPost.likesCount ?? activeDetailPost.likes ?? 0}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              if (navigator.clipboard) {
                navigator.clipboard.writeText(`${window.location.origin}/#feeds`);
              }
              showToast('Tautan postingan disalin!');
            }}
            aria-label="Salin tautan postingan"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-surface-container text-charcoal-subtle hover:text-on-surface transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">share</span>
          </button>
        </div>
      </article>

      <button
        type="button"
        onClick={() => onOpenReplyModal(activeDetailPost)}
        className="w-full text-left flex items-center gap-3 p-4 rounded-2xl bg-surface-card border border-border-hairline cursor-pointer hover:bg-surface-container transition-all group shadow-xs"
      >
        <div className="w-9 h-9 rounded-xl bg-primary-container text-on-surface font-bold text-xs flex items-center justify-center shrink-0">
          {currentUserInitials}
        </div>
        <span className="text-xs text-charcoal-subtle group-hover:text-on-surface transition-colors flex-1">
          Tulis balasan untuk utas ini...
        </span>
        <span className="px-4 py-2 rounded-xl bg-inverse-surface text-inverse-on-surface font-bold text-xs shadow-2xs group-hover:scale-105 transition-all">
          Balas
        </span>
      </button>

      <div className="flex flex-col gap-3">
        <h3 className="font-extrabold text-sm uppercase tracking-wider text-on-surface">
          Seluruh Balasan ({totalComments})
        </h3>

        {activeDetailPost.comments.length === 0 ? (
          <div className="p-10 text-center bg-surface-card rounded-3xl border border-border-hairline flex flex-col items-center gap-2">
            <span className="material-symbols-outlined text-[36px] text-charcoal-subtle" aria-hidden="true">
              forum
            </span>
            <p className="text-sm font-bold text-on-surface">Belum ada balasan</p>
            <p className="text-xs text-charcoal-subtle">
              Jadilah yang pertama menuliskan tanggapan untuk utas ini!
            </p>
            <button
              type="button"
              onClick={() => onOpenReplyModal(activeDetailPost)}
              className="mt-2 min-h-[44px] px-4 py-2 rounded-xl bg-primary-container text-on-primary-fixed font-bold text-xs cursor-pointer"
            >
              Tulis Balasan Sekarang
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {activeDetailPost.comments.map((c) => {
              const isReplyingToThisComment =
                inlineReplyTarget &&
                inlineReplyTarget.commentId === c.id &&
                inlineReplyTarget.replyId === null;
              const nestedReplies = flattenReplies(c.replies || []);

              return (
                <div
                  key={c.id}
                  className="p-5 rounded-3xl bg-surface-card border border-border-hairline text-xs flex flex-col gap-3 shadow-2xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-xl bg-surface-container-high text-on-surface font-bold text-xs flex items-center justify-center shrink-0">
                        {(c.author || 'PN').slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-sm text-on-surface truncate">
                            {c.author}
                          </span>
                          {c.badge && (
                            <span
                              className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded border ${c.badge.color}`}
                            >
                              {c.badge.name}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <span className="text-[11px] text-charcoal-subtle shrink-0">{c.time}</span>
                  </div>

                  <p className="text-xs md:text-sm text-on-surface-variant leading-relaxed whitespace-pre-line break-words pl-10">
                    {c.text || c.message}
                  </p>

                  <div className="flex items-center gap-2 pt-1 border-t border-border-hairline/60 pl-10">
                    <button
                      type="button"
                      onClick={() => {
                        if (isReplyingToThisComment) {
                          setInlineReplyTarget(null);
                        } else {
                          setInlineReplyTarget({
                            commentId: c.id,
                            parentId: c.id,
                            replyToAuthor: c.author,
                            replyId: null,
                          });
                          setInlineReplyText('');
                        }
                      }}
                      className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-bold text-charcoal-subtle hover:text-primary transition-colors cursor-pointer py-1 px-2.5 rounded-lg hover:bg-surface-container-low"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">reply</span>
                      <span>Balas</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenReplyModal(activeDetailPost, null, c, c.author)}
                      className="min-h-[44px] inline-flex items-center gap-1 text-[11px] text-charcoal-subtle hover:text-on-surface transition-colors cursor-pointer py-1 px-2.5 rounded-lg hover:bg-surface-container-low"
                    >
                      <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                        open_in_new
                      </span>
                      <span className="hidden sm:inline">Buka Modal Balasan</span>
                    </button>
                  </div>

                  {isReplyingToThisComment && (
                    <div className="ml-4 sm:ml-10 p-3 rounded-2xl bg-surface-container-low border border-primary/30 flex flex-col gap-2 animate-in fade-in duration-150">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-charcoal-subtle">
                          Membalas <strong className="text-primary font-bold">@{c.author}</strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setInlineReplyTarget(null);
                            setInlineReplyText('');
                          }}
                          className="text-charcoal-subtle hover:text-black font-semibold cursor-pointer px-2 py-1"
                        >
                          Batal
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          autoFocus
                          aria-label={`Balas komentar ${c.author}`}
                          value={inlineReplyText}
                          onChange={(e) => setInlineReplyText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault();
                              onSubmitInlineReply(c.id, c.author);
                            }
                          }}
                          placeholder={`Tulis balasan untuk @${c.author}...`}
                          className="flex-1 min-h-[44px] px-3 py-2 text-xs rounded-xl bg-surface-card border border-border-hairline focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                        <button
                          type="button"
                          disabled={!inlineReplyText.trim() || isSubmittingInlineReply}
                          onClick={() => onSubmitInlineReply(c.id, c.author)}
                          className="min-h-[44px] px-4 py-2 rounded-xl bg-inverse-surface text-inverse-on-surface hover:bg-black font-bold text-xs disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer shadow-xs"
                        >
                          {isSubmittingInlineReply ? 'Mengirim...' : 'Kirim'}
                        </button>
                      </div>
                    </div>
                  )}

                  {nestedReplies.length > 0 && (
                    <div className="ml-3 sm:ml-8 pl-3.5 sm:pl-5 border-l-2 border-border-hairline space-y-3 mt-1 pt-1">
                      {nestedReplies.map((r) => {
                        const isReplyingToThisReply =
                          inlineReplyTarget &&
                          inlineReplyTarget.commentId === c.id &&
                          inlineReplyTarget.replyId === r.id;

                        return (
                          <div
                            key={r.id}
                            className="p-3.5 sm:p-4 rounded-2xl bg-surface-container-low/75 border border-border-hairline text-xs flex flex-col gap-2.5 transition-all"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <div className="w-7 h-7 rounded-lg bg-surface-container-highest text-on-surface font-bold text-[10px] flex items-center justify-center shrink-0">
                                  {(r.author || 'PN').slice(0, 2).toUpperCase()}
                                </div>
                                <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                                  <span className="font-bold text-xs text-on-surface truncate">
                                    {r.author}
                                  </span>
                                  {r.badge && (
                                    <span
                                      className={`text-[8px] font-extrabold px-1.5 py-0.5 rounded border ${r.badge.color}`}
                                    >
                                      {r.badge.name}
                                    </span>
                                  )}
                                  {r.replyToAuthor && (
                                    <span className="text-[10px] text-charcoal-subtle inline-flex items-center gap-1 bg-surface-card px-2 py-0.5 rounded-md border border-border-hairline">
                                      <span>membalas</span>
                                      <strong className="text-primary font-bold">
                                        @{r.replyToAuthor}
                                      </strong>
                                    </span>
                                  )}
                                </div>
                              </div>
                              <span className="text-[10px] text-charcoal-subtle shrink-0">
                                {r.time}
                              </span>
                            </div>

                            <p className="text-xs text-on-surface-variant leading-relaxed whitespace-pre-line break-words pl-9">
                              {r.text || r.message}
                            </p>

                            <div className="flex items-center gap-2 pt-1 border-t border-border-hairline/40 pl-9">
                              <button
                                type="button"
                                onClick={() => {
                                  if (isReplyingToThisReply) {
                                    setInlineReplyTarget(null);
                                  } else {
                                    setInlineReplyTarget({
                                      commentId: c.id,
                                      parentId: r.id,
                                      replyToAuthor: r.author,
                                      replyId: r.id,
                                    });
                                    setInlineReplyText('');
                                  }
                                }}
                                className="min-h-[40px] inline-flex items-center gap-1.5 text-[11px] font-bold text-charcoal-subtle hover:text-primary transition-colors cursor-pointer py-0.5 px-2 rounded-lg hover:bg-surface-card"
                              >
                                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                                  reply
                                </span>
                                <span>Balas</span>
                              </button>
                            </div>

                            {isReplyingToThisReply && (
                              <div className="ml-4 sm:ml-9 p-3 rounded-2xl bg-surface-card border border-primary/30 flex flex-col gap-2 animate-in fade-in duration-150 shadow-xs">
                                <div className="flex items-center justify-between text-[11px]">
                                  <span className="text-charcoal-subtle">
                                    Membalas balasan dari{' '}
                                    <strong className="text-primary font-bold">
                                      @{r.author}
                                    </strong>
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setInlineReplyTarget(null);
                                      setInlineReplyText('');
                                    }}
                                    className="text-charcoal-subtle hover:text-black font-semibold cursor-pointer px-2 py-1"
                                  >
                                    Batal
                                  </button>
                                </div>
                                <div className="flex items-center gap-2">
                                  <input
                                    type="text"
                                    autoFocus
                                    aria-label={`Balas komentar ${r.author}`}
                                    value={inlineReplyText}
                                    onChange={(e) => setInlineReplyText(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter' && !e.shiftKey) {
                                        e.preventDefault();
                                        onSubmitInlineReply(r.id, r.author);
                                      }
                                    }}
                                    placeholder={`Tulis balasan untuk @${r.author}...`}
                                    className="flex-1 min-h-[44px] px-3 py-2 text-xs rounded-xl bg-surface-container-low border border-border-hairline focus:outline-none focus:ring-2 focus:ring-primary"
                                  />
                                  <button
                                    type="button"
                                    disabled={!inlineReplyText.trim() || isSubmittingInlineReply}
                                    onClick={() => onSubmitInlineReply(r.id, r.author)}
                                    className="min-h-[44px] px-4 py-2 rounded-xl bg-inverse-surface text-inverse-on-surface hover:bg-black font-bold text-xs disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer shadow-xs"
                                  >
                                    {isSubmittingInlineReply ? 'Mengirim...' : 'Kirim'}
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
