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
  onForgotPassword,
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
            placeholder="nama@gmail.com"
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
          onClick={() => onForgotPassword?.(loginEmail)}
          className="min-h-11 px-1 text-xs sm:text-sm font-semibold text-primary hover:underline cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-surface"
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
    </form>
  );
}
