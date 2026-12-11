import React, { useEffect, useRef } from 'react';

export default function ExploreSideDrawer({
  id,
  isOpen,
  onClose,
  side = 'left',
  title,
  subtitle = '',
  headerAction = null,
  bodyClassName = 'p-5',
  children,
}) {
  const dialogRef = useRef(null);
  const sheetRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  const handleBackdropClick = (event) => {
    if (sheetRef.current && !sheetRef.current.contains(event.target)) {
      dialogRef.current?.close();
    }
  };

  const isRight = side === 'right';
  const widthClass = isRight
    ? 'w-[min(30rem,94dvw)] border-l'
    : 'w-[min(22rem,88dvw)] border-r';

  return (
    <dialog
      ref={dialogRef}
      id={id}
      aria-labelledby={`${id}-title`}
      onClose={onClose}
      onClick={handleBackdropClick}
      className="pnongki-side-drawer"
    >
      <div
        className={`w-full h-full flex ${isRight ? 'justify-end' : 'justify-start'}`}
      >
        <div
          ref={sheetRef}
          className={`${widthClass} h-[100svh] bg-surface-card border-border-hairline shadow-2xl flex flex-col text-on-surface`}
        >
          <div className="px-4 py-3.5 border-b border-border-hairline flex items-center justify-between gap-3 shrink-0 bg-surface-card">
            <div className="min-w-0">
              <h2
                id={`${id}-title`}
                className="font-extrabold text-sm text-on-surface truncate"
              >
                {title}
              </h2>
              {subtitle && (
                <p className="text-[11px] font-medium text-charcoal-subtle truncate mt-0.5">
                  {subtitle}
                </p>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {headerAction}
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                aria-label={`Tutup ${title}`}
                className="min-w-11 min-h-11 rounded-full flex items-center justify-center text-charcoal-subtle hover:text-on-surface hover:bg-surface-container transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
          </div>

          <div
            className={`flex-1 min-h-0 overflow-y-auto overscroll-contain custom-scrollbar ${bodyClassName}`}
          >
            {children}
          </div>
        </div>
      </div>
    </dialog>
  );
}
