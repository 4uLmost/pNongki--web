import React, { useEffect } from 'react';

export default function ReplyModal({
  replyModalPost,
  replyTargetComment,
  replyText,
  setReplyText,
  isSubmittingReply,
  replySubmitError,
  handleReplySubmit,
  onClose,
}) {
  useEffect(() => {
    if (!replyModalPost) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [replyModalPost, onClose]);

  if (!replyModalPost) return null;

  return (
    <div
      className="fixed inset-0 z-55 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="reply-modal-title"
    >
      <div
        className="bg-surface-card rounded-3xl max-w-xl w-full p-6 md:p-7 shadow-2xl border border-border-hairline relative max-h-[90vh] overflow-y-auto flex flex-col gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-border-hairline">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px] text-primary" aria-hidden="true">
              reply
            </span>
            <h3 id="reply-modal-title" className="font-bold text-base text-on-surface">
              {replyTargetComment ? 'Balas Komentar' : 'Kirim Balasan'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal balasan"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-charcoal-subtle hover:text-black rounded-full hover:bg-surface-container transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
          </button>
        </div>

        {replyTargetComment ? (
          <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-surface-container-low border border-border-hairline relative">
            <div className="w-9 h-9 rounded-xl bg-primary-container text-on-surface font-bold text-xs flex items-center justify-center shrink-0 shadow-2xs">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">reply</span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="font-bold text-xs text-on-surface">
                  {replyTargetComment.replyToAuthor}
                </span>
                <span className="text-[10px] text-charcoal-subtle bg-surface-card px-2 py-0.5 rounded-md border border-border-hairline">
                  Balasan Komentar
                </span>
              </div>
              <p className="text-xs text-on-surface-variant line-clamp-2 mt-0.5 leading-relaxed italic">
                "{replyTargetComment.snippet}"
              </p>
              <p className="text-[11px] text-charcoal-subtle mt-1">
                Membalas komentar dari{' '}
                <span className="text-primary font-bold">
                  @{replyTargetComment.replyToAuthor}
                </span>
              </p>
            </div>
          </div>
        ) : (
          <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-surface-container-low border border-border-hairline relative">
            <div
              className={`w-9 h-9 rounded-xl ${replyModalPost.author.avatarBg || 'bg-surface-container-high'} text-on-surface font-bold text-xs flex items-center justify-center shrink-0 shadow-2xs`}
            >
              {replyModalPost.author.initials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="font-bold text-xs text-on-surface">
                  {replyModalPost.author.name}
                </span>
                <span className="text-[11px] text-charcoal-subtle">
                  {replyModalPost.timeAgo}
                </span>
              </div>
              <p className="text-xs text-on-surface-variant line-clamp-2 mt-0.5 leading-relaxed">
                {replyModalPost.content}
              </p>
              <p className="text-[11px] text-charcoal-subtle mt-1">
                Membalas <span className="text-primary font-bold">@{replyModalPost.author.name}</span>
              </p>
            </div>
          </div>
        )}

        <form onSubmit={handleReplySubmit} className="space-y-4 text-xs">
          {replySubmitError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-error/10 border border-error/30 text-error font-semibold flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                error
              </span>
              <span>{replySubmitError}</span>
            </div>
          )}

          <div>
            <label htmlFor="reply-message-input" className="font-semibold block mb-1 text-on-surface">
              Isi Balasan <span className="text-error">*</span>
            </label>
            <textarea
              id="reply-message-input"
              autoFocus
              rows={4}
              required
              maxLength={1000}
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="Tuliskan tanggapan, info tambahan, atau tips nongkrong..."
              className="w-full p-3 rounded-xl bg-surface-container-low border border-border-hairline text-xs focus:outline-none focus:ring-2 focus:ring-primary resize-none leading-relaxed"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-border-hairline">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2.5 rounded-xl text-xs font-semibold text-charcoal-subtle hover:text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={!replyText.trim() || isSubmittingReply}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-inverse-surface text-inverse-on-surface hover:bg-black font-bold text-xs shadow-xs transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              {isSubmittingReply ? 'Mengirim...' : 'Kirim Balasan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
