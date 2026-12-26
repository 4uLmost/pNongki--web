import React, { useEffect, useId, useRef, useState } from 'react';
import { api } from '../../lib/api';

const MODE_CONFIG = {
  'place-description': {
    defaultTitle: 'Buat Deskripsi dengan AI',
    defaultPlaceholder:
      'Contoh: Suasana tenang, banyak colokan, kopi susu enak, cocok buat nugas...',
    greetingEmpty:
      'Ceritakan poin utama atau suasana tempat ini. Aku akan menyusun draf deskripsi singkat yang rapi.',
    greetingWithText:
      'Aku sudah membaca deskripsi yang ada. Tulis bagian yang ingin dirapikan, dipersingkat, atau ditambahkan.',
    starterChips: [
      'Cocok buat nugas & banyak colokan',
      'Suasana santai & kopi enak',
      'Tempat luas buat nongkrong bareng',
    ],
    revisionChips: ['Buat lebih singkat', 'Buat lebih menarik', 'Tonjolkan suasana nugas'],
    requestFn: api.assistPlaceDescriptionWithAi,
  },
  review: {
    defaultTitle: 'Tulis Ulasan dengan AI',
    defaultPlaceholder:
      'Contoh: WiFi kencang, baristanya ramah, parkir agak sempit tapi kopi mantap...',
    greetingEmpty:
      'Tulis poin pengalamanmu (suasana, WiFi, menu, pelayanan). Aku bantu merangkainya jadi ulasan yang natural.',
    greetingWithText:
      'Aku sudah membaca ulasan yang kamu tulis. Sebutkan perubahan gaya bahasa atau detail yang ingin ditambahkan.',
    starterChips: [
      'WiFi kencang & cocok nugas lama',
      'Menu enak & harga terjangkau',
      'Suasana nyaman buat ngobrol',
    ],
    revisionChips: ['Buat lebih santai', 'Buat lebih ringkas', 'Perjelas kelebihan & catatan'],
    requestFn: api.assistReviewWithAi,
  },
  thread: {
    defaultTitle: 'Tulis Utas dengan AI',
    defaultPlaceholder:
      'Contoh: Minta rekomendasi kafe buka sampai malam yang adem di daerah Dago...',
    greetingEmpty:
      'Ceritakan topik atau cerita yang ingin dibagikan di feed. Aku bantu menyusun utas yang enak dibaca dan mengundang diskusi.',
    greetingWithText:
      'Aku sudah membaca draf utasmu. Tulis arahan revisi supaya bahasanya makin pas dengan gaya komunitas.',
    starterChips: [
      'Ajak diskusi spot nugas favorit',
      'Cerita pengalaman nongkrong seru',
      'Tanya rekomendasi kafe buka malam',
    ],
    revisionChips: ['Buat lebih santai & akrab', 'Tambahkan pertanyaan di akhir', 'Buat lebih ringkas'],
    requestFn: api.assistThreadWithAi,
  },
};

export function AiWriteTriggerButton({ onClick, label = 'Buat dengan AI', disabled = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="min-h-[36px] px-3 py-1.5 rounded-lg border border-primary/40 bg-primary-container/35 hover:bg-primary-container/70 text-on-primary-fixed text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary shrink-0"
    >
      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
        auto_awesome
      </span>
      <span>{label}</span>
    </button>
  );
}

export default function AiWritingAssistantBox({
  mode,
  title,
  placeholder,
  currentText = '',
  maxLength = 350,
  context = {},
  onApplyDraft,
  onClose,
}) {
  const config = MODE_CONFIG[mode] || MODE_CONFIG['place-description'];
  const headingId = useId();
  const inputId = useId();

  const [messages, setMessages] = useState([]);
  const [promptInput, setPromptInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const endRef = useRef(null);
  const inputRef = useRef(null);
  const abortRef = useRef(null);
  const msgCounterRef = useRef(0);

  const hasDraft = messages.some((msg) => msg.role === 'assistant' && msg.draft);
  const activeChips = hasDraft ? config.revisionChips : config.starterChips;

  useEffect(() => {
    inputRef.current?.focus();
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages.length, isLoading]);

  const resetTextareaHeight = () => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
  };

  const syncTextareaHeight = (el) => {
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  };

  const sendPrompt = async (rawText) => {
    const cleanPrompt = String(rawText ?? promptInput).trim();
    if (isLoading) return;

    if (cleanPrompt.length < 3) {
      setErrorMsg('Tuliskan minimal 3 karakter agar AI memahami arahanmu.');
      return;
    }

    const historyPayload = messages
      .slice(-8)
      .map((item) => ({
        role: item.role,
        content: item.role === 'assistant' && item.draft ? item.draft : item.text,
      }))
      .filter((item) => item.content && item.content.trim().length > 0);

    const userMsgId = `u-${++msgCounterRef.current}`;
    setMessages((prev) => [
      ...prev,
      { id: userMsgId, role: 'user', text: cleanPrompt },
    ]);
    setPromptInput('');
    resetTextareaHeight();
    setErrorMsg('');
    setIsLoading(true);

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const result = await config.requestFn({
        prompt: cleanPrompt,
        currentText: currentText || undefined,
        history: historyPayload,
        context,
        signal: controller.signal,
      });

      const assistantMsgId = `a-${++msgCounterRef.current}`;
      setMessages((prev) => [
        ...prev,
        {
          id: assistantMsgId,
          role: 'assistant',
          text: result.reply,
          draft: result.draft,
          source: result.meta?.source || 'fallback',
          fallbackReason: result.meta?.fallbackReason || '',
        },
      ]);
    } catch (err) {
      if (err?.name === 'AbortError') return;
      setErrorMsg(
        err?.message || 'Gagal menghubungi Asisten AI. Silakan coba lagi.',
      );
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendPrompt(promptInput);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onClose?.();
    }
  };

  const greetingText = currentText?.trim()
    ? config.greetingWithText
    : config.greetingEmpty;

  return (
    <div
      role="region"
      aria-labelledby={headingId}
      className="w-full rounded-2xl border border-outline-variant bg-surface-card overflow-hidden flex flex-col"
    >
      <div className="px-4 py-3 bg-surface-card border-b border-border-hairline flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h4
            id={headingId}
            className="text-xs sm:text-sm font-extrabold text-on-surface truncate"
          >
            {title || config.defaultTitle}
          </h4>
          <p className="text-[11px] text-charcoal-subtle">
            Maks. {maxLength} karakter • Bisa revisi berulang
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="min-h-[44px] px-3 py-1.5 rounded-xl border border-border-hairline bg-surface-card hover:bg-surface-container-low text-xs font-bold text-on-surface inline-flex items-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-surface shrink-0"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            arrow_back
          </span>
          <span>Kembali ke Form</span>
        </button>
      </div>

      <div className="p-4 space-y-3 max-h-[300px] overflow-y-auto bg-surface-container-low/45">
        <div className="flex justify-start">
          <div className="bg-surface-card border border-border-hairline rounded-2xl rounded-tl-sm px-3.5 py-2.5 text-xs text-on-surface leading-relaxed max-w-[92%]">
            {greetingText}
          </div>
        </div>

        {messages.map((msg) =>
          msg.role === 'user' ? (
            <div key={msg.id} className="flex justify-end">
              <div className="bg-inverse-surface text-inverse-on-surface rounded-2xl rounded-tr-sm px-3.5 py-2.5 text-xs leading-relaxed max-w-[85%] whitespace-pre-wrap">
                {msg.text}
              </div>
            </div>
          ) : (
            <div key={msg.id} className="flex justify-start">
              <div className="flex flex-col gap-2 max-w-[92%] w-full">
                {msg.text && (
                  <p className="text-xs text-on-surface leading-relaxed px-0.5">
                    {msg.text}
                  </p>
                )}
                {msg.draft && (
                  <div className="rounded-xl border border-border-hairline bg-surface-card p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-charcoal-subtle">
                      <span className="font-bold text-primary">
                        {msg.source === 'gemini' ? 'Draf AI' : 'Draf Cepat'}
                      </span>
                      <span className="tabular-nums">
                        {msg.draft.length}/{maxLength} karakter
                      </span>
                    </div>
                    <p className="text-xs text-on-surface leading-relaxed whitespace-pre-wrap">
                      {msg.draft}
                    </p>
                    {msg.fallbackReason && (
                      <p className="text-[11px] text-charcoal-subtle">
                        {msg.fallbackReason}
                      </p>
                    )}
                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onApplyDraft?.(msg.draft)}
                        className="min-h-[44px] px-3.5 py-2 rounded-xl bg-primary-container hover:bg-accent-hover text-on-primary-fixed text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-surface"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          check
                        </span>
                        <span>Pakai Teks Ini</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ),
        )}

        {isLoading && (
          <div
            className="flex items-center gap-2 text-xs text-charcoal-subtle"
            role="status"
            aria-live="polite"
          >
            <span
              className="material-symbols-outlined text-[16px] text-primary animate-spin shrink-0"
              aria-hidden="true"
            >
              progress_activity
            </span>
            <span>AI sedang menyusun draf...</span>
          </div>
        )}

        <div ref={endRef} />
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="px-4 py-2.5 bg-error/10 border-t border-error/25 text-error text-xs font-semibold flex items-center gap-1.5"
        >
          <span className="material-symbols-outlined text-[16px] shrink-0" aria-hidden="true">
            error
          </span>
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="px-3.5 pt-3 pb-2 bg-surface-card border-t border-border-hairline flex flex-wrap gap-1.5">
        {activeChips.map((chip) => (
          <button
            key={chip}
            type="button"
            disabled={isLoading}
            onClick={() => sendPrompt(chip)}
            className="min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-lg border border-border-hairline bg-surface-card hover:bg-surface-container-low text-[11px] font-medium text-on-surface transition-colors disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-surface"
          >
            {chip}
          </button>
        ))}
      </div>

      <div className="px-3.5 pb-3.5 pt-1 bg-surface-card">
        <div className="rounded-2xl border border-outline-variant bg-surface-card focus-within:border-on-surface focus-within:ring-1 focus-within:ring-on-surface transition-colors flex flex-col">
          <label htmlFor={inputId} className="sr-only">
            Instruksi untuk Asisten AI
          </label>
          <textarea
            ref={inputRef}
            id={inputId}
            rows={2}
            maxLength={400}
            value={promptInput}
            disabled={isLoading}
            onKeyDown={handleKeyDown}
            onChange={(e) => {
              setPromptInput(e.target.value);
              syncTextareaHeight(e.target);
              if (errorMsg) setErrorMsg('');
            }}
            placeholder={placeholder || config.defaultPlaceholder}
            className="w-full min-h-[52px] px-3.5 pt-3 pb-1 bg-transparent border-0 text-xs sm:text-sm text-on-surface placeholder:text-charcoal-subtle focus:outline-none focus:ring-0 overflow-hidden resize-none leading-relaxed disabled:opacity-60"
          />
          <div className="px-2.5 pb-2 pt-1 flex items-center justify-between gap-2">
            <span className="pl-1 text-[11px] text-charcoal-subtle tabular-nums">
              {promptInput.length}/400
            </span>
            <button
              type="button"
              onClick={() => sendPrompt(promptInput)}
              disabled={isLoading || promptInput.trim().length < 3}
              aria-label="Kirim instruksi ke AI"
              className="min-w-[44px] min-h-[44px] rounded-xl bg-inverse-surface hover:bg-black text-inverse-on-surface flex items-center justify-center transition-colors disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-surface shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                send
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
