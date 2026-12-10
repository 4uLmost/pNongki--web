import React from 'react';

export default function AuthAlerts({
  requiredNotice,
  errorMessage,
  successMessage,
}) {
  return (
    <>
      {requiredNotice && !successMessage && (
        <div
          role="status"
          aria-live="polite"
          className="mb-5 p-3.5 rounded-2xl bg-primary-container/45 border border-primary/40 text-on-surface flex items-start gap-2.5 text-xs"
        >
          <span
            className="material-symbols-outlined text-[20px] text-primary shrink-0 mt-0.5"
            aria-hidden="true"
          >
            lock
          </span>
          <div>
            <p className="font-extrabold text-on-surface">Akses Membutuhkan Akun</p>
            <p className="font-medium text-on-surface-variant mt-0.5 leading-relaxed">
              {requiredNotice}
            </p>
          </div>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="mb-5 p-3.5 rounded-2xl bg-error/10 border border-error/30 text-error flex items-start gap-2.5 text-xs"
        >
          <span
            className="material-symbols-outlined text-[18px] shrink-0 mt-0.5"
            aria-hidden="true"
          >
            error
          </span>
          <span className="font-semibold leading-relaxed">{errorMessage}</span>
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          aria-live="polite"
          className="mb-5 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-400 text-emerald-950 flex items-start gap-2.5 text-xs"
        >
          <span
            className="material-symbols-outlined text-[18px] text-emerald-700 shrink-0 mt-0.5"
            aria-hidden="true"
          >
            check_circle
          </span>
          <span className="font-semibold leading-relaxed">{successMessage}</span>
        </div>
      )}
    </>
  );
}
