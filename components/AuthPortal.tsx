'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Cloud,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  FolderUp,
  Play,
  ShieldCheck,
  Loader2,
  ArrowLeft,
  RefreshCw,
  LogOut,
} from 'lucide-react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import { auth, googleProvider } from '@/lib/firebase';

export interface PortalAuthUser {
  id: string;
  name: string;
  email: string;
  initials: string;
  plan: string;
  createdAt: string;
}

interface AuthPortalProps {
  initialNotice?: string | null;
  verificationUser?: FirebaseUser | null;
  onVerificationRefresh?: () => Promise<void>;
}

function getPasswordStrength(password: string): {
  score: number;
  label: string;
  barClass: string;
  textClass: string;
} {
  if (!password) {
    return { score: 0, label: '', barClass: 'bg-slate-800', textClass: 'text-slate-500' };
  }
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password) || password.length >= 12) score += 1;

  if (score <= 1) {
    return { score: 1, label: 'Lemah', barClass: 'bg-rose-500', textClass: 'text-rose-400' };
  }
  if (score === 2) {
    return { score: 2, label: 'Cukup', barClass: 'bg-amber-500', textClass: 'text-amber-400' };
  }
  if (score === 3) {
    return { score: 3, label: 'Baik', barClass: 'bg-sky-500', textClass: 'text-sky-400' };
  }
  return { score: 4, label: 'Kuat', barClass: 'bg-emerald-500', textClass: 'text-emerald-400' };
}

function mapFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';

  switch (code) {
    case 'auth/operation-not-allowed':
    case 'auth/admin-restricted-operation':
      return 'Provider Email/Kata Sandi belum diaktifkan di Firebase Console (Authentication → Sign-in method → Email/Password). Gunakan tombol Google di atas atau aktifkan di Firebase Console.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email atau kata sandi salah.';
    case 'auth/email-already-in-use':
      return 'Email ini sudah terdaftar. Silakan masuk di tab Sign In.';
    case 'auth/invalid-email':
      return 'Format alamat email tidak valid.';
    case 'auth/weak-password':
      return 'Kata sandi terlalu lemah. Gunakan minimal 8 karakter.';
    case 'auth/too-many-requests':
      return 'Terlalu banyak percobaan. Silakan tunggu beberapa saat sebelum mencoba lagi.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Login dengan Google dibatalkan.';
    case 'auth/popup-blocked':
      return 'Popup login diblokir browser. Izinkan popup untuk melanjutkan.';
    case 'auth/unauthorized-domain':
      return 'Domain aplikasi ini belum ditambahkan ke Authorized Domains di Firebase Console.';
    default:
      return 'Terjadi kesalahan saat memproses autentikasi Firebase. Silakan coba lagi.';
  }
}

export default function AuthPortal({
  initialNotice,
  verificationUser,
  onVerificationRefresh,
}: AuthPortalProps) {
  const [mode, setMode] = useState<'signin' | 'signup' | 'forgot'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [localSuccessNotice, setLocalSuccessNotice] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const strength = getPasswordStrength(password);
  const activeNotice = localSuccessNotice || initialNotice;

  const switchMode = (nextMode: 'signin' | 'signup' | 'forgot') => {
    setMode(nextMode);
    setErrorMsg(null);
    setLocalSuccessNotice(null);
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setLocalSuccessNotice(null);
    setIsGoogleLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      setErrorMsg(mapFirebaseAuthError(error));
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!verificationUser) return;
    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      await sendEmailVerification(verificationUser);
      setLocalSuccessNotice('Email verifikasi baru telah dikirim ke kotak masuk Anda.');
    } catch (error) {
      setErrorMsg(mapFirebaseAuthError(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCheckVerification = async () => {
    if (!verificationUser || !onVerificationRefresh) return;
    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      await onVerificationRefresh();
      if (!auth.currentUser?.emailVerified) {
        setErrorMsg('Email Anda belum terverifikasi. Klik tautan verifikasi di email Anda terlebih dahulu.');
      }
    } catch (error) {
      setErrorMsg(mapFirebaseAuthError(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLocalSuccessNotice(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMsg('Masukkan alamat email yang valid.');
      return;
    }

    if (mode === 'forgot') {
      setIsSubmitting(true);
      try {
        await sendPasswordResetEmail(auth, trimmedEmail);
        setMode('signin');
        setPassword('');
        setConfirmPassword('');
        setLocalSuccessNotice(
          'Tautan reset kata sandi telah dikirim ke email Anda. Periksa kotak masuk atau folder spam.'
        );
      } catch (error) {
        setErrorMsg(mapFirebaseAuthError(error));
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    if (mode === 'signup') {
      const trimmedName = name.trim();
      if (trimmedName.length < 2 || trimmedName.length > 80) {
        setErrorMsg('Nama lengkap harus 2 sampai 80 karakter.');
        return;
      }
      if (password.length < 8) {
        setErrorMsg('Kata sandi minimal 8 karakter.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Konfirmasi kata sandi tidak cocok.');
        return;
      }

      setIsSubmitting(true);
      try {
        const cred = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
        await updateProfile(cred.user, { displayName: trimmedName });
        await sendEmailVerification(cred.user);
      } catch (error) {
        setErrorMsg(mapFirebaseAuthError(error));
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    if (!password) {
      setErrorMsg('Kata sandi wajib diisi.');
      return;
    }

    setIsSubmitting(true);
    try {
      await signInWithEmailAndPassword(auth, trimmedEmail, password);
    } catch (error) {
      setErrorMsg(mapFirebaseAuthError(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      suppressHydrationWarning
      className="min-h-screen w-full bg-[#0c0e14] text-slate-100 flex flex-col lg:flex-row relative overflow-hidden"
    >
      {/* Subtle ambient background glow without clutter */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(255,106,0,0.08),transparent_48%),radial-gradient(ellipse_at_bottom_right,rgba(116,155,194,0.07),transparent_50%)]"
      />

      {/* Left Workspace Overview Panel (Desktop 1440px split presence) */}
      <section className="relative z-10 hidden lg:flex lg:w-[48%] xl:w-[52%] flex-col justify-between p-12 xl:p-16 border-r border-[#1e2433] bg-[#0e1119]/80">
        {/* Top Brand Lockup */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-orange-600 via-orange-500 to-amber-500 flex items-center justify-center text-white shadow-md shadow-orange-500/20 shrink-0">
            <Cloud className="w-5 h-5 fill-white/20" />
          </div>
          <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap">
            AsterDrive
          </span>
        </div>

        {/* Center Editorial Value Proposition */}
        <div className="max-w-lg space-y-8 my-auto py-8">
          <div className="space-y-4">
            <p className="text-xs font-medium tracking-wide text-orange-400">
              AsterDrive Cloud Workspace
            </p>
            <h1 className="font-display text-3xl xl:text-4xl font-bold text-white tracking-tight leading-tight text-balance">
              Ruang penyimpanan cloud yang cepat, rapi, dan tersinkronisasi dengan Firebase.
            </h1>
            <p className="text-sm text-[#749bc2] leading-relaxed">
              Masuk dengan akun Google atau daftar menggunakan email untuk menyimpan struktur folder, riwayat aktivitas, dan daftar kolaborator Anda secara permanen.
            </p>
          </div>

          <div className="space-y-5 pt-4 border-t border-[#1e2433]">
            <div className="flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-lg bg-[#151a26] border border-[#1e2433] flex items-center justify-center text-orange-400 shrink-0">
                <FolderUp className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white">Unggah Berkas &amp; Folder Utuh</h2>
                <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                  Tarik dan lepaskan folder bertingkat atau pilih dari komputer dengan struktur subfolder tersimpan otomatis.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-lg bg-[#151a26] border border-[#1e2433] flex items-center justify-center text-amber-400 shrink-0">
                <Play className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white">Pratinjau Media Instan</h2>
                <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                  Lihat foto resolusi penuh, dokumen, dan putar video langsung di layar penuh bergaya Drive.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-lg bg-[#151a26] border border-[#1e2433] flex items-center justify-center text-emerald-400 shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white">Dilindungi Firebase Auth &amp; Firestore</h2>
                <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                  Data ruang kerja Anda terisolasi per akun dengan aturan keamanan Firestore terverifikasi.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Quiet Footer */}
        <div className="flex items-center justify-between text-xs text-slate-500 pt-6 border-t border-[#1e2433]">
          <span>AsterDrive Workspace Portal</span>
          <span>Secured by Firebase</span>
        </div>
      </section>

      {/* Right Authentication Panel */}
      <main className="relative z-10 flex-1 flex flex-col justify-center items-center p-5 sm:p-8 lg:p-12">
        {/* Mobile Brand Header */}
        <div className="lg:hidden flex items-center gap-2.5 mb-8">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-orange-600 via-orange-500 to-amber-500 flex items-center justify-center text-white shadow-sm shadow-orange-500/25">
            <Cloud className="w-4 h-4 fill-white/20" />
          </div>
          <span className="font-display text-lg font-bold tracking-tight text-white">
            AsterDrive
          </span>
        </div>

        <div className="w-full max-w-[420px] bg-[#11141d] border border-[#1e2433] rounded-2xl shadow-2xl p-6 sm:p-8 select-text">
          {verificationUser ? (
            <div className="space-y-5">
              <div className="w-11 h-11 rounded-xl bg-[#29170a] border border-orange-500/25 flex items-center justify-center text-orange-400">
                <Mail className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-xl font-bold text-white tracking-tight">
                  Verifikasi Email Anda
                </h2>
                <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                  Kami telah mengirim tautan verifikasi ke{' '}
                  <span className="text-slate-200 font-medium">{verificationUser.email}</span>.
                  Klik tautan tersebut di kotak masuk Anda untuk membuka AsterDrive.
                </p>
              </div>

              {activeNotice && !errorMsg && (
                <div className="px-3.5 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                  <span>{activeNotice}</span>
                </div>
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="px-3.5 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2.5"
                >
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleCheckVerification}
                  className="w-full h-10 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 disabled:opacity-60 text-white text-sm font-semibold rounded-lg shadow-lg shadow-orange-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  {isSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <RefreshCw className="w-4 h-4" />
                  )}
                  <span>Saya Sudah Verifikasi Email</span>
                </button>

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleResendVerification}
                  className="w-full h-10 bg-[#0c0e14] hover:bg-slate-800/70 border border-[#1e2433] text-slate-200 text-xs font-medium rounded-lg transition-colors cursor-pointer"
                >
                  Kirim Ulang Email Verifikasi
                </button>

                <button
                  type="button"
                  onClick={() => signOut(auth)}
                  className="w-full h-9 text-xs text-rose-400 hover:text-rose-300 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Keluar &amp; Gunakan Akun Lain</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Segmented Mode Switcher: Sign In / Sign Up */}
              {mode !== 'forgot' ? (
                <div
                  role="tablist"
                  aria-label="Pilih mode autentikasi"
                  className="grid grid-cols-2 gap-1 p-1 bg-[#0c0e14] border border-[#1e2433] rounded-xl mb-6"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'signin'}
                    onClick={() => switchMode('signin')}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      mode === 'signin'
                        ? 'bg-[#29170a] text-[#ff6a00] border border-orange-500/25'
                        : 'text-[#749bc2] hover:text-slate-200 border border-transparent'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'signup'}
                    onClick={() => switchMode('signup')}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      mode === 'signup'
                        ? 'bg-[#29170a] text-[#ff6a00] border border-orange-500/25'
                        : 'text-[#749bc2] hover:text-slate-200 border border-transparent'
                    }`}
                  >
                    Sign Up
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => switchMode('signin')}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#749bc2] hover:text-white mb-5 cursor-pointer transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Kembali ke Sign In</span>
                </button>
              )}

              {/* Initial session / password reset notice */}
              {activeNotice && !errorMsg && mode !== 'forgot' && (
                <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                  <span>{activeNotice}</span>
                </div>
              )}

              {/* Header Copy */}
              <div className="mb-5">
                <h2 className="font-display text-xl font-bold text-white tracking-tight">
                  {mode === 'signin' && 'Masuk ke AsterDrive'}
                  {mode === 'signup' && 'Buat Akun Baru'}
                  {mode === 'forgot' && 'Lupa Kata Sandi'}
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  {mode === 'signin' &&
                    'Masuk dengan Google atau akun email Anda untuk membuka ruang kerja.'}
                  {mode === 'signup' &&
                    'Daftarkan akun Firebase untuk menyimpan berkas dan riwayat Anda.'}
                  {mode === 'forgot' &&
                    'Masukkan alamat email akun Anda untuk menerima tautan reset kata sandi dari Firebase.'}
                </p>
              </div>

              {/* Google Sign-In CTA */}
              {mode !== 'forgot' && (
                <div className="mb-5">
                  <button
                    type="button"
                    disabled={isGoogleLoading || isSubmitting}
                    onClick={handleGoogleSignIn}
                    className="w-full h-10 bg-[#0c0e14] hover:bg-[#171c28] border border-[#252d3f] hover:border-slate-600 text-slate-100 text-xs font-semibold rounded-lg flex items-center justify-center gap-2.5 transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    {isGoogleLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin text-orange-400" />
                    ) : (
                      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          fill="#4285F4"
                          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                        />
                      </svg>
                    )}
                    <span>Lanjutkan dengan Google</span>
                  </button>

                  <div className="relative my-5 flex items-center">
                    <div className="flex-grow border-t border-[#1e2433]" />
                    <span className="px-3 text-[11px] text-slate-500">atau gunakan email</span>
                    <div className="flex-grow border-t border-[#1e2433]" />
                  </div>
                </div>
              )}

              {/* Inline Error Alert */}
              {errorMsg && (
                <div
                  role="alert"
                  className="mb-5 px-3.5 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2.5 leading-relaxed"
                >
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Form */}
              <AnimatePresence mode="wait" initial={false}>
                <motion.form
                  key={mode}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16 }}
                  onSubmit={handleSubmit}
                  className="space-y-4"
                >
                  {mode === 'signup' && (
                    <div>
                      <label
                        htmlFor="auth-name"
                        className="block text-xs font-medium text-slate-300 mb-1.5"
                      >
                        Nama Lengkap
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="auth-name"
                          type="text"
                          required
                          autoComplete="name"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Contoh: Alex Driver"
                          className="w-full h-10 pl-9 pr-3 bg-[#0c0e14] border border-[#1e2433] rounded-lg text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500/40 transition-colors"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="auth-email"
                      className="block text-xs font-medium text-slate-300 mb-1.5"
                    >
                      Alamat Email
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="auth-email"
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="nama@perusahaan.com"
                        className="w-full h-10 pl-9 pr-3 bg-[#0c0e14] border border-[#1e2433] rounded-lg text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500/40 transition-colors"
                      />
                    </div>
                  </div>

                  {mode !== 'forgot' && (
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label
                          htmlFor="auth-password"
                          className="block text-xs font-medium text-slate-300"
                        >
                          Kata Sandi
                        </label>
                        {mode === 'signin' && (
                          <button
                            type="button"
                            onClick={() => switchMode('forgot')}
                            className="text-xs font-medium text-orange-400 hover:text-orange-300 hover:underline cursor-pointer"
                          >
                            Lupa kata sandi?
                          </button>
                        )}
                      </div>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="auth-password"
                          type={showPassword ? 'text' : 'password'}
                          required
                          autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder={
                            mode === 'signin' ? 'Masukkan kata sandi' : 'Minimal 8 karakter'
                          }
                          className="w-full h-10 pl-9 pr-10 bg-[#0c0e14] border border-[#1e2433] rounded-lg text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500/40 transition-colors"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-200 transition-colors"
                        >
                          {showPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>

                      {mode === 'signup' && password.length > 0 && (
                        <div className="mt-2 space-y-1.5">
                          <div className="grid grid-cols-4 gap-1.5">
                            {[1, 2, 3, 4].map((level) => (
                              <div
                                key={level}
                                className={`h-1 rounded-full transition-colors ${
                                  strength.score >= level ? strength.barClass : 'bg-slate-800'
                                }`}
                              />
                            ))}
                          </div>
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-slate-400">Kekuatan kata sandi</span>
                            <span className={`font-medium ${strength.textClass}`}>
                              {strength.label}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {mode === 'signup' && (
                    <div>
                      <label
                        htmlFor="auth-confirm-password"
                        className="block text-xs font-medium text-slate-300 mb-1.5"
                      >
                        Konfirmasi Kata Sandi
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="auth-confirm-password"
                          type={showConfirmPassword ? 'text' : 'password'}
                          required
                          autoComplete="new-password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Ulangi kata sandi"
                          className="w-full h-10 pl-9 pr-10 bg-[#0c0e14] border border-[#1e2433] rounded-lg text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500/40 transition-colors"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword((prev) => !prev)}
                          aria-label={
                            showConfirmPassword
                              ? 'Sembunyikan konfirmasi sandi'
                              : 'Lihat konfirmasi sandi'
                          }
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-200 transition-colors"
                        >
                          {showConfirmPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                      {confirmPassword.length > 0 && (
                        <p
                          className={`mt-1.5 text-[11px] flex items-center gap-1 ${
                            confirmPassword === password ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {confirmPassword === password ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Kata sandi cocok</span>
                            </>
                          ) : (
                            <>
                              <AlertCircle className="w-3.5 h-3.5" />
                              <span>Kata sandi belum cocok</span>
                            </>
                          )}
                        </p>
                      )}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting || isGoogleLoading}
                    className="w-full h-10 mt-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 active:scale-[0.99] disabled:opacity-60 text-white text-sm font-semibold rounded-lg shadow-lg shadow-orange-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>
                          {mode === 'signin' && 'Memproses...'}
                          {mode === 'signup' && 'Mendaftarkan...'}
                          {mode === 'forgot' && 'Mengirim tautan...'}
                        </span>
                      </>
                    ) : (
                      <>
                        <span>
                          {mode === 'signin' && 'Sign In'}
                          {mode === 'signup' && 'Create Account'}
                          {mode === 'forgot' && 'Kirim Tautan Reset ke Email'}
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </motion.form>
              </AnimatePresence>

              {/* Footer Switch Action */}
              <div className="mt-6 pt-5 border-t border-[#1e2433] text-center text-xs text-slate-400">
                {mode === 'signin' && (
                  <p>
                    Belum punya akun?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('signup')}
                      className="text-orange-400 hover:text-orange-300 font-semibold hover:underline cursor-pointer"
                    >
                      Daftar sekarang (Sign Up)
                    </button>
                  </p>
                )}
                {mode === 'signup' && (
                  <p>
                    Sudah memiliki akun?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('signin')}
                      className="text-orange-400 hover:text-orange-300 font-semibold hover:underline cursor-pointer"
                    >
                      Masuk di sini (Sign In)
                    </button>
                  </p>
                )}
                {mode === 'forgot' && (
                  <p>
                    Ingat kata sandi Anda?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('signin')}
                      className="text-orange-400 hover:text-orange-300 font-semibold hover:underline cursor-pointer"
                    >
                      Masuk di sini (Sign In)
                    </button>
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
