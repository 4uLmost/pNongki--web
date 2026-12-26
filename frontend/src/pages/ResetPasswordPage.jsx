import React, { useState } from 'react';
import AuthAlerts from '../components/auth/AuthAlerts';
import { useAuth } from '../context/useAuth';
import { api } from '../lib/api';

export default function ResetPasswordPage({
  initialEmail = '',
  returnTo = 'login',
  onNavigate,
  onResetSuccess,
}) {
  const { user, logout } = useAuth();
  const [emailInput, setEmailInput] = useState(null);
  const email = emailInput !== null ? emailInput : initialEmail || user?.email || '';
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleBack = () => {
    if (returnTo === 'profile' && user) {
      onNavigate?.('profile', { tab: 'tempat-saya', modal: 'settings' });
      return;
    }
    onNavigate?.('login');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    const cleanEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!cleanEmail || !emailRegex.test(cleanEmail)) {
      setErrorMessage('Masukkan alamat email yang valid.');
      return;
    }

    if (newPassword.length < 8) {
      setErrorMessage('Kata sandi baru minimal 8 karakter.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    setIsLoading(true);
    try {
      const result = await api.resetPassword({
        email: cleanEmail,
        newPassword,
        confirmPassword,
      });

      if (user) {
        await logout();
      }

      const message =
        result?.message ||
        'Kata sandi berhasil diperbarui. Silakan masuk dengan kata sandi baru.';

      if (onResetSuccess) {
        onResetSuccess(message);
      } else {
        onNavigate?.('login', { successNotice: message });
      }
    } catch (err) {
      setErrorMessage(
        err?.message || 'Gagal memperbarui kata sandi. Periksa kembali data Anda.',
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full min-h-dvh flex flex-col bg-surface-container-low">
      <header className="w-full px-5 sm:px-8 lg:px-10 pt-5 sm:pt-7 pb-2 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={handleBack}
          className="inline-flex items-center gap-2 min-h-11 text-xs sm:text-sm font-bold text-on-surface bg-surface-card hover:bg-surface-container px-4 py-2 rounded-2xl border border-border-hairline shadow-xs transition-colors cursor-pointer active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-surface"
        >
          <span className="material-symbols-outlined text-[18px] text-on-surface-variant" aria-hidden="true">
            arrow_back
          </span>
          <span>
            {returnTo === 'profile' && user
              ? 'Kembali ke Pengaturan'
              : 'Kembali'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate?.('beranda')}
          className="inline-flex items-center min-h-11 bg-surface-card hover:bg-surface-container px-3.5 py-2 rounded-2xl border border-border-hairline shadow-xs transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-surface"
          aria-label="Kembali ke beranda pNongki!"
        >
          <img
            src="/pNongki-Logo.png"
            alt="pNongki!"
            width={110}
            height={36}
            className="h-6 sm:h-7 w-auto object-contain"
          />
        </button>
      </header>

      <div className="flex-1 flex flex-col justify-center p-5 sm:p-8 lg:p-10">
        <div className="w-full max-w-[460px] mx-auto my-auto">
          <div className="bg-surface-card rounded-3xl p-7 sm:p-9 shadow-xl border border-border-hairline">
            <h1
              id="reset-password-heading"
              className="text-xl sm:text-2xl font-bold text-on-surface mb-1.5"
            >
              Reset Password
            </h1>
            <p className="text-xs sm:text-sm text-charcoal-subtle mb-5 leading-relaxed">
              Masukkan alamat email akun Anda beserta kata sandi baru untuk memperbarui akses masuk.
            </p>

            <AuthAlerts errorMessage={errorMessage} />

            <form
              onSubmit={handleSubmit}
              aria-labelledby="reset-password-heading"
              className="space-y-4"
            >
              <div>
                <label
                  htmlFor="reset-email"
                  className="block text-xs font-bold text-on-surface mb-1.5"
                >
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
                    id="reset-email"
                    name="email"
                    type="email"
                    autoComplete="username"
                    spellCheck={false}
                    autoCapitalize="none"
                    enterKeyHint="next"
                    required
                    value={email}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="nama@gmail.com"
                    className="w-full min-h-12 pl-10 pr-4 py-2.5 rounded-xl bg-surface-container-low border border-outline/60 text-base sm:text-sm text-on-surface placeholder:text-charcoal-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-surface transition-colors"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="reset-new-password"
                  className="block text-xs font-bold text-on-surface mb-1.5"
                >
                  Kata Sandi Baru <span className="text-error" aria-hidden="true">*</span>
                </label>
                <div className="relative">
                  <span
                    className="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  >
                    lock
                  </span>
                  <input
                    id="reset-new-password"
                    name="newPassword"
                    type={showNewPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    enterKeyHint="next"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimal 8 karakter"
                    className="w-full min-h-12 pl-10 pr-12 py-2.5 rounded-xl bg-surface-container-low border border-outline/60 text-base sm:text-sm text-on-surface placeholder:text-charcoal-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-surface transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    aria-pressed={showNewPassword}
                    aria-label={
                      showNewPassword
                        ? 'Sembunyikan kata sandi baru'
                        : 'Tampilkan kata sandi baru'
                    }
                    className="absolute right-1 top-1/2 -translate-y-1/2 min-h-11 min-w-11 flex items-center justify-center rounded-lg text-on-surface-variant hover:text-on-surface focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-on-surface"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      {showNewPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="reset-confirm-password"
                  className="block text-xs font-bold text-on-surface mb-1.5"
                >
                  Konfirmasi Kata Sandi Baru <span className="text-error" aria-hidden="true">*</span>
                </label>
                <div className="relative">
                  <span
                    className="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  >
                    lock_reset
                  </span>
                  <input
                    id="reset-confirm-password"
                    name="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    enterKeyHint="done"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Ulangi kata sandi baru"
                    className="w-full min-h-12 pl-10 pr-12 py-2.5 rounded-xl bg-surface-container-low border border-outline/60 text-base sm:text-sm text-on-surface placeholder:text-charcoal-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-surface transition-colors"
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
                <p className="text-xs text-charcoal-subtle mt-1.5">
                  Setelah berhasil, sesi aktif akan dikeluarkan dan Anda akan diminta masuk ulang.
                </p>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full min-h-12 py-3 px-6 rounded-xl bg-inverse-surface text-inverse-on-surface hover:bg-black font-bold text-sm shadow-sm transition-colors flex items-center justify-center active:scale-[0.99] disabled:opacity-50 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-surface mt-2"
              >
                {isLoading ? 'Menyimpan...' : 'Simpan Password Baru'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
