import React, { useEffect, useRef } from 'react';

const VIEW_MODES = [
  { id: 'list', label: 'List', icon: 'view_agenda' },
  { id: 'split', label: 'Split', icon: 'vertical_split' },
  { id: 'map', label: 'Peta Penuh', icon: 'map' },
];

export default function ExploreViewModeToolbar({
  viewMode,
  onViewModeChange,
  totalItems = 0,
  isLoading = false,
  radiusKm = null,
}) {
  const toolbarRef = useRef(null);

  useEffect(() => {
    const toolbar = toolbarRef.current;
    if (!toolbar || typeof HTMLElement === 'undefined') return;
    if ('focusGroup' in HTMLElement.prototype) return;

    const buttons = Array.from(toolbar.querySelectorAll('button[type="button"]'));
    if (buttons.length === 0) return;

    buttons.forEach((btn) => {
      btn.tabIndex = btn.getAttribute('aria-pressed') === 'true' ? 0 : -1;
    });

    const handleFocusIn = ({ target }) => {
      if (buttons.includes(target)) {
        buttons.forEach((btn) => {
          btn.tabIndex = btn === target ? 0 : -1;
        });
      }
    };

    const handleKeyDown = (event) => {
      const currentIdx = buttons.indexOf(document.activeElement);
      if (currentIdx === -1) return;

      const isRtl = getComputedStyle(toolbar).direction === 'rtl';
      let nextIdx = -1;

      if (event.key === 'ArrowRight') {
        nextIdx = (currentIdx + (isRtl ? -1 : 1) + buttons.length) % buttons.length;
      } else if (event.key === 'ArrowLeft') {
        nextIdx = (currentIdx + (isRtl ? 1 : -1) + buttons.length) % buttons.length;
      } else if (event.key === 'Home') {
        nextIdx = 0;
      } else if (event.key === 'End') {
        nextIdx = buttons.length - 1;
      }

      if (nextIdx !== -1) {
        event.preventDefault();
        buttons.forEach((btn, idx) => {
          btn.tabIndex = idx === nextIdx ? 0 : -1;
        });
        buttons[nextIdx].focus();
      }
    };

    toolbar.addEventListener('focusin', handleFocusIn);
    toolbar.addEventListener('keydown', handleKeyDown);
    return () => {
      toolbar.removeEventListener('focusin', handleFocusIn);
      toolbar.removeEventListener('keydown', handleKeyDown);
    };
  }, [viewMode]);

  const activeModeLabel =
    VIEW_MODES.find((item) => item.id === viewMode)?.label || 'List';

  return (
    <div className="bg-surface-card border border-border-hairline rounded-2xl px-4 py-2.5 shadow-xs flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2 text-xs text-on-surface">
        <span className="font-extrabold">
          {isLoading ? 'Memuat daftar spot...' : `${totalItems} spot ditemukan`}
        </span>
        {typeof radiusKm === 'number' && radiusKm < 25 && (
          <span className="px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-fixed text-[11px] font-bold">
            Dalam radius {radiusKm} km
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        <div
          ref={toolbarRef}
          role="toolbar"
          aria-label="Mode tampilan Explore"
          aria-controls="explore-results-region"
          {...{ focusgroup: 'toolbar wrap' }}
          className="inline-flex items-center gap-1 p-1 rounded-xl bg-surface border border-border-hairline"
        >
          {VIEW_MODES.map((opt) => {
            const isActive = viewMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => onViewModeChange(opt.id)}
                className="pnongki-toolbar-btn px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors text-on-surface-variant hover:bg-surface-container [&[aria-pressed='true']]:bg-inverse-surface [&[aria-pressed='true']]:text-inverse-on-surface [&[aria-pressed='true']]:shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  {opt.icon}
                </span>
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>

        <p role="status" className="sr-only">
          Mode tampilan {activeModeLabel}, {totalItems} spot tersedia.
        </p>
      </div>
    </div>
  );
}
