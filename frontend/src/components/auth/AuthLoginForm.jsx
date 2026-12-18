import React from 'react';

export default function AuthLoginForm({
  loginEmail,
  setLoginEmail,
  loginPassword,
  setLoginPassword,
  showPassword,
  setShowPassword,
  rememberMe,
  setRememberMe,
  isLoading,
  handleLoginSubmit,
}) {
  return (
    <form onSubmit={handleLoginSubmit} aria-labelledby="auth-form-heading" className="space-y-4">
      <div>
        <label htmlFor="login-email" className="block text-xs font-bold text-on-surface mb-1.5">
          Alamat Email <span className="text-error" aria-hidden="true">*</span>
        </label>
        <div className="relative">
          <span
            className="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          >
            mail
          </span>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="username"
            spellCheck={false}
            autoCapitalize="none"
            enterKeyHint="next"
            required
            value={loginEmail}
            onChange={(e) => setLoginEmail(e.target.value)}
            placeholder="email@kampus.ac.id"
            className="w-full min-h-12 pl-10 pr-4 py-2.5 rounded-xl bg-surface-container-low border border-outline/60 text-base sm:text-sm text-on-surface placeholder:text-charcoal-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-surface transition-colors"
          />
        </div>
      </div>

      <div>
        <label htmlFor="login-password" className="block text-xs font-bold text-on-surface mb-1.5">
          Kata Sandi <span className="text-error" aria-hidden="true">*</span>
        </label>
        <div className="relative">
          <span
            className="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          >
            lock
          </span>
          <input
            id="login-password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            enterKeyHint="done"
            required
            value={loginPassword}
            onChange={(e) => setLoginPassword(e.target.value)}
            placeholder="Masukkan kata sandi"
            className="w-full min-h-12 pl-10 pr-12 py-2.5 rounded-xl bg-surface-container-low border border-outline/60 text-base sm:text-sm text-on-surface placeholder:text-charcoal-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-surface transition-colors"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-pressed={showPassword}
            aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
            className="absolute right-1 top-1/2 -translate-y-1/2 min-h-11 min-w-11 flex items-center justify-center rounded-lg text-on-surface-variant hover:text-on-surface focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-on-surface"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {showPassword ? 'visibility_off' : 'visibility'}
            </span>
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 pt-1">
        <div className="flex items-center">
          <input
            id="login-remember"
            name="rememberMe"
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            className="w-4 h-4 rounded accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-surface"
          />
          <label
            htmlFor="login-remember"
            className="pl-2.5 min-h-11 inline-flex items-center text-xs sm:text-sm text-on-surface-variant select-none"
          >
            Ingat saya di perangkat ini
          </label>
        </div>

        <button
          type="button"
          className="min-h-11 px-1 text-xs sm:text-sm font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-surface"
        >
          Lupa password?
        </button>
      </div>

      <button
        type="submit"
        disabled={isLoading}
        className="w-full min-h-12 py-3 px-6 rounded-xl bg-inverse-surface text-inverse-on-surface hover:bg-black font-bold text-sm shadow-sm transition-colors flex items-center justify-center active:scale-[0.99] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-surface mt-2"
      >
        {isLoading ? 'Memproses...' : 'Masuk ke Akun'}
      </button>

      <div className="relative flex items-center py-1" aria-hidden="true">
        <div className="grow border-t border-border-hairline" />
        <span className="shrink-0 px-3 text-xs font-medium text-charcoal-subtle">
          atau
        </span>
        <div className="grow border-t border-border-hairline" />
      </div>

      <button
        type="button"
        disabled={isLoading}
        className="w-full min-h-12 py-3 px-6 rounded-xl bg-surface-card hover:bg-surface-container-low text-on-surface border border-outline/60 font-bold text-sm shadow-xs transition-colors flex items-center justify-center gap-2.5 active:scale-[0.99] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-surface"
      >
        <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
          />
          <path
            fill="#FBBC05"
            d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
          />
        </svg>
        <span>Masuk dengan Google</span>
      </button>
    </form>
  );
}
