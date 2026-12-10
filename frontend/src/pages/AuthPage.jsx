import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/useAuth';
import AuthHeader from '../components/auth/AuthHeader';
import AuthBanner from '../components/auth/AuthBanner';
import AuthAlerts from '../components/auth/AuthAlerts';
import AuthLoginForm from '../components/auth/AuthLoginForm';
import AuthRegisterForm from '../components/auth/AuthRegisterForm';

export default function AuthPage({ initialMode = 'login', onNavigate, requiredNotice = '' }) {
  const { login, register } = useAuth();

  const [mode, setMode] = useState(initialMode === 'register' ? 'register' : 'login');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);

  const [fullName, setFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [campus, setCampus] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(true);

  useEffect(() => {
    setMode(initialMode === 'register' ? 'register' : 'login');
  }, [initialMode]);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setErrorMessage('');
    setSuccessMessage('');
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    setIsLoading(true);

    try {
      const { user: authUser } = await login(loginEmail, loginPassword, { rememberMe });
      const role = authUser?.role || 'mahasiswa';
      const isAdmin = role === 'super_admin' || role === 'admin';
      const isOwner = role === 'owner';

      setSuccessMessage(
        isAdmin
          ? 'Berhasil masuk. Mengalihkan ke Dashboard Admin...'
          : isOwner
          ? 'Berhasil masuk. Mengalihkan ke Dashboard Owner...'
          : 'Berhasil masuk. Mengalihkan ke beranda...',
      );

      const targetPage = isAdmin ? 'admin' : isOwner ? 'owner-dashboard' : 'beranda';
      setTimeout(() => {
        if (onNavigate) {
          onNavigate(targetPage, { user: authUser });
        }
      }, 300);
    } catch (err) {
      setErrorMessage(err.message || 'Email atau kata sandi tidak sesuai.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    const cleanRegEmail = regEmail.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!cleanRegEmail || !emailRegex.test(cleanRegEmail) || cleanRegEmail.includes('@admin.pnongki')) {
      setErrorMessage('Gunakan alamat email aktif yang valid (contoh: email@kampus.ac.id).');
      return;
    }

    if (regPassword.length < 8) {
      setErrorMessage('Kata sandi minimal 8 karakter.');
      return;
    }

    if (regPassword !== confirmPassword) {
      setErrorMessage('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    if (!agreeTerms) {
      setErrorMessage('Setujui Pedoman Komunitas pNongki! terlebih dahulu.');
      return;
    }

    setIsLoading(true);

    try {
      const { user: authUser } = await register({
        email: cleanRegEmail,
        password: regPassword,
        fullName: fullName.trim(),
        campus: campus.trim(),
        phoneNumber: phoneNumber.trim(),
      });

      setSuccessMessage('Pendaftaran berhasil. Mengalihkan ke beranda...');
      setTimeout(() => {
        if (onNavigate) {
          onNavigate('beranda', { user: authUser });
        }
      }, 400);
    } catch (err) {
      setErrorMessage(err.message || 'Gagal mendaftarkan akun. Periksa kembali data Anda.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full min-h-dvh bg-surface flex flex-col items-center justify-center py-6 sm:py-10 px-4 sm:px-6">
      <div className="max-w-[1040px] w-full flex flex-col gap-5">
        <AuthHeader onNavigate={onNavigate} />

        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-stretch">
          <div className="lg:col-span-7 order-1 lg:order-2 flex flex-col justify-center">
            <div className="bg-surface-card rounded-3xl p-6 sm:p-8 shadow-xl border border-border-hairline">
              <h1 id="auth-form-heading" className="text-xl sm:text-2xl font-bold text-on-surface mb-4">
                {mode === 'login' ? 'Masuk ke Akun pNongki!' : 'Daftar Akun Mahasiswa'}
              </h1>

              <AuthAlerts
                requiredNotice={requiredNotice}
                errorMessage={errorMessage}
                successMessage={successMessage}
              />

              <div
                role="tablist"
                aria-label="Pilih mode autentikasi"
                className="flex gap-1 p-1 rounded-2xl bg-surface-container-low border border-border-hairline mb-6"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'login'}
                  onClick={() => switchMode('login')}
                  className={`flex-1 min-h-11 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-surface ${
                    mode === 'login'
                      ? 'bg-surface-card text-on-surface shadow-xs'
                      : 'text-charcoal-subtle hover:text-on-surface'
                  }`}
                >
                  Masuk
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'register'}
                  onClick={() => switchMode('register')}
                  className={`flex-1 min-h-11 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-surface ${
                    mode === 'register'
                      ? 'bg-surface-card text-on-surface shadow-xs'
                      : 'text-charcoal-subtle hover:text-on-surface'
                  }`}
                >
                  Daftar Akun Baru
                </button>
              </div>

              {mode === 'login' ? (
                <AuthLoginForm
                  loginEmail={loginEmail}
                  setLoginEmail={setLoginEmail}
                  loginPassword={loginPassword}
                  setLoginPassword={setLoginPassword}
                  showPassword={showPassword}
                  setShowPassword={setShowPassword}
                  rememberMe={rememberMe}
                  setRememberMe={setRememberMe}
                  isLoading={isLoading}
                  handleLoginSubmit={handleLoginSubmit}
                />
              ) : (
                <AuthRegisterForm
                  fullName={fullName}
                  setFullName={setFullName}
                  regEmail={regEmail}
                  setRegEmail={setRegEmail}
                  campus={campus}
                  setCampus={setCampus}
                  phoneNumber={phoneNumber}
                  setPhoneNumber={setPhoneNumber}
                  regPassword={regPassword}
                  setRegPassword={setRegPassword}
                  confirmPassword={confirmPassword}
                  setConfirmPassword={setConfirmPassword}
                  showPassword={showPassword}
                  setShowPassword={setShowPassword}
                  showConfirmPassword={showConfirmPassword}
                  setShowConfirmPassword={setShowConfirmPassword}
                  agreeTerms={agreeTerms}
                  setAgreeTerms={setAgreeTerms}
                  isLoading={isLoading}
                  handleRegisterSubmit={handleRegisterSubmit}
                />
              )}

              <div className="mt-6 pt-4 border-t border-border-hairline text-center">
                {mode === 'login' ? (
                  <p className="text-xs sm:text-sm text-on-surface-variant">
                    Belum punya akun?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('register')}
                      className="font-bold text-primary hover:underline py-2 px-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-surface"
                    >
                      Daftar Akun Baru
                    </button>
                  </p>
                ) : (
                  <p className="text-xs sm:text-sm text-on-surface-variant">
                    Sudah memiliki akun?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className="font-bold text-primary hover:underline py-2 px-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-surface"
                    >
                      Masuk di sini
                    </button>
                  </p>
                )}
              </div>
            </div>
          </div>

          <AuthBanner />
        </div>
      </div>
    </div>
  );
}
