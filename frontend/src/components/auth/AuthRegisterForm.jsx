import React from 'react';

export default function AuthRegisterForm({
  fullName,
  setFullName,
  regEmail,
  setRegEmail,
  campus,
  setCampus,
  phoneNumber,
  setPhoneNumber,
  regPassword,
  setRegPassword,
  confirmPassword,
  setConfirmPassword,
  showPassword,
  setShowPassword,
  showConfirmPassword,
  setShowConfirmPassword,
  agreeTerms,
  setAgreeTerms,
  isLoading,
  handleRegisterSubmit,
}) {
  return (
    <form onSubmit={handleRegisterSubmit} aria-labelledby="auth-form-heading" className="space-y-3.5">
      <div>
        <label htmlFor="register-fullname" className="block text-xs font-bold text-on-surface mb-1">
          Nama Lengkap <span className="text-error" aria-hidden="true">*</span>
        </label>
        <input
          id="register-fullname"
          name="fullName"
          type="text"
          autoComplete="name"
          enterKeyHint="next"
          required
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Nama lengkap Anda"
          className="w-full min-h-12 px-4 py-2.5 rounded-xl bg-surface-container-low border border-outline/60 text-base sm:text-sm text-on-surface placeholder:text-charcoal-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-surface transition-colors"
        />
      </div>

      <div>
        <label htmlFor="register-email" className="block text-xs font-bold text-on-surface mb-1">
          Alamat Email <span className="text-error" aria-hidden="true">*</span>
        </label>
        <input
          id="register-email"
          name="email"
          type="email"
          autoComplete="username"
          spellCheck={false}
          autoCapitalize="none"
          enterKeyHint="next"
          required
          value={regEmail}
          onChange={(e) => setRegEmail(e.target.value)}
          placeholder="email@kampus.ac.id"
          className="w-full min-h-12 px-4 py-2.5 rounded-xl bg-surface-container-low border border-outline/60 text-base sm:text-sm text-on-surface placeholder:text-charcoal-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-surface transition-colors"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="register-campus" className="block text-xs font-bold text-on-surface mb-1">
            Kampus / Instansi
          </label>
          <input
            id="register-campus"
            name="campus"
            type="text"
            autoComplete="organization"
            enterKeyHint="next"
            value={campus}
            onChange={(e) => setCampus(e.target.value)}
            placeholder="Nama kampus Anda"
            className="w-full min-h-12 px-4 py-2.5 rounded-xl bg-surface-container-low border border-outline/60 text-base sm:text-sm text-on-surface placeholder:text-charcoal-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-surface transition-colors"
          />
        </div>

        <div>
          <label htmlFor="register-phone" className="block text-xs font-bold text-on-surface mb-1">
            Nomor Telepon
          </label>
          <input
            id="register-phone"
            name="phoneNumber"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            enterKeyHint="next"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            placeholder="08xx-xxxx-xxxx"
            className="w-full min-h-12 px-4 py-2.5 rounded-xl bg-surface-container-low border border-outline/60 text-base sm:text-sm text-on-surface placeholder:text-charcoal-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-surface transition-colors"
          />
        </div>
      </div>

      <div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="register-password" className="block text-xs font-bold text-on-surface mb-1">
              Kata Sandi <span className="text-error" aria-hidden="true">*</span>
            </label>
            <div className="relative">
              <input
                id="register-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                enterKeyHint="next"
                required
                minLength={8}
                aria-describedby="register-password-hint"
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                placeholder="Min. 8 karakter"
                className="w-full min-h-12 pl-3.5 pr-12 py-2.5 rounded-xl bg-surface-container-low border border-outline/60 text-base sm:text-sm text-on-surface placeholder:text-charcoal-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-surface transition-colors"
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

          <div>
            <label
              htmlFor="register-confirm-password"
              className="block text-xs font-bold text-on-surface mb-1"
            >
              Konfirmasi Kata Sandi <span className="text-error" aria-hidden="true">*</span>
            </label>
            <div className="relative">
              <input
                id="register-confirm-password"
                name="confirmPassword"
                type={showConfirmPassword ? 'text' : 'password'}
                autoComplete="new-password"
                enterKeyHint="done"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Ulangi kata sandi"
                className="w-full min-h-12 pl-3.5 pr-12 py-2.5 rounded-xl bg-surface-container-low border border-outline/60 text-base sm:text-sm text-on-surface placeholder:text-charcoal-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-surface transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-pressed={showConfirmPassword}
                aria-label={
                  showConfirmPassword
                    ? 'Sembunyikan konfirmasi kata sandi'
                    : 'Tampilkan konfirmasi kata sandi'
                }
                className="absolute right-1 top-1/2 -translate-y-1/2 min-h-11 min-w-11 flex items-center justify-center rounded-lg text-on-surface-variant hover:text-on-surface focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-on-surface"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  {showConfirmPassword ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
          </div>
        </div>
        <p id="register-password-hint" className="text-xs text-charcoal-subtle mt-1.5">
          Kata sandi minimal 8 karakter.
        </p>
      </div>

      <div className="flex items-start gap-2.5 pt-1">
        <input
          id="register-terms"
          name="agreeTerms"
          type="checkbox"
          checked={agreeTerms}
          onChange={(e) => setAgreeTerms(e.target.checked)}
          className="w-4 h-4 mt-1 rounded accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-surface"
        />
        <label htmlFor="register-terms" className="text-xs text-on-surface-variant leading-relaxed select-none">
          Saya menyetujui Pedoman Komunitas pNongki! untuk berpartisipasi di direktori tempat dan Feeds.
        </label>
      </div>

      <button
        type="submit"
        disabled={isLoading}
        className="w-full min-h-12 py-3 px-6 rounded-xl bg-inverse-surface text-inverse-on-surface hover:bg-black font-bold text-sm shadow-sm transition-colors flex items-center justify-center active:scale-[0.99] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-surface mt-2"
      >
        {isLoading ? 'Mendaftarkan akun...' : 'Buat Akun Mahasiswa'}
      </button>
    </form>
  );
}
