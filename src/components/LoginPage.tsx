import React, { useEffect, useRef, useState } from 'react';
import {
  Building2,
  ClipboardCheck,
  PlayCircle,
  ShieldCheck,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEMO_ROLE_BUTTONS } from '../data/demoData';
import { auth } from '../firebase';
import { Role } from '../types/hmps';
import { getRoleDescription, getRoleLabel } from '../utils/format';
import { ThemeToggleButton } from './SharedUI';

const ROLE_LIST: { role: Role; badge: string; icon: React.ReactNode }[] = [
  {
    role: 'admin',
    badge: 'bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300',
    icon: <ShieldCheck className="w-5 h-5" />,
  },
  {
    role: 'ketua_umum',
    badge: 'bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300',
    icon: <UserCheck className="w-5 h-5" />,
  },
  {
    role: 'bendahara',
    badge: 'bg-sky-100 dark:bg-sky-500/20 text-sky-700 dark:text-sky-300',
    icon: <Wallet className="w-5 h-5" />,
  },
  {
    role: 'ketua_panitia',
    badge: 'bg-cyan-100 dark:bg-cyan-500/20 text-cyan-700 dark:text-cyan-300',
    icon: <ClipboardCheck className="w-5 h-5" />,
  },
  {
    role: 'anggota',
    badge: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300',
    icon: <Users className="w-5 h-5" />,
  },
];

export function LoginPage() {
  const { loginWithGoogle, enterDemoMode } = useApp();
  const [signingIn, setSigningIn] = useState(false);
  const attemptRef = useRef(0);

  // Pastikan tombol login Google kembali aktif jika popup ditutup user
  // tanpa memicu rejection dari SDK (misalnya karena COOP / iframe browser).
  useEffect(() => {
    if (!signingIn) return;
    const currentAttempt = attemptRef.current;
    let focusTimer: number | undefined;

    const handleWindowReturn = () => {
      if (document.visibilityState === 'hidden') return;
      window.clearTimeout(focusTimer);
      focusTimer = window.setTimeout(() => {
        if (attemptRef.current === currentAttempt && !auth.currentUser) {
          setSigningIn(false);
        }
      }, 1200);
    };

    window.addEventListener('focus', handleWindowReturn);
    document.addEventListener('visibilitychange', handleWindowReturn);

    const fallbackTimer = window.setTimeout(() => {
      if (attemptRef.current === currentAttempt && !auth.currentUser) {
        setSigningIn(false);
      }
    }, 15000);

    return () => {
      window.clearTimeout(focusTimer);
      window.clearTimeout(fallbackTimer);
      window.removeEventListener('focus', handleWindowReturn);
      document.removeEventListener('visibilitychange', handleWindowReturn);
    };
  }, [signingIn]);

  const handleGoogleLogin = async () => {
    const thisAttempt = ++attemptRef.current;
    setSigningIn(true);
    try {
      await loginWithGoogle();
    } finally {
      if (attemptRef.current === thisAttempt) {
        setSigningIn(false);
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F8FD] dark:bg-[#0B1120] flex items-center justify-center p-4 sm:p-8 transition-colors duration-200">
      <div className="max-w-6xl w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Panel Kiri: Identitas & Matriks Hak Akses 5 Peran */}
        <div className="lg:col-span-7 surface-soft-blue rounded-3xl p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3.5 mb-6">
              <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-600/25 shrink-0">
                <Building2 className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
                  Sistem Informasi Kegiatan & Kas
                </h1>
                <p className="text-sm font-medium text-blue-700 dark:text-blue-400">
                  HMPS SI · Program Studi Sistem Informasi
                </p>
              </div>
            </div>

            <div className="mb-5">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Pembagian Peran & Hak Akses Terpusat
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                Seluruh data kegiatan, RAB, pengajuan dana, dan kas tersinkronisasi
                secara real-time melalui Cloud Firestore dengan penegakan aturan
                keamanan di sisi server.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ROLE_LIST.map((item) => (
                <div
                  key={item.role}
                  className="rounded-2xl p-4 bg-white/95 dark:bg-slate-900/80 border border-blue-100 dark:border-slate-700/80 shadow-xs flex flex-col gap-2"
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${item.badge}`}
                    >
                      {item.icon}
                    </div>
                    <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {getRoleLabel(item.role)}
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {getRoleDescription(item.role)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-blue-200/70 dark:border-slate-700/70 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
            <span>STMIK Syaikh Zainuddin NW Anjani</span>
            <span>Aturan Audit: Pengaju dilarang menyetujui pengajuannya sendiri</span>
          </div>
        </div>

        {/* Panel Kanan: Login Google Firebase Auth + Mode Demo */}
        <div className="lg:col-span-5 surface-card rounded-3xl p-6 sm:p-8 flex flex-col justify-center">
          <div className="mb-6">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="w-11 h-11 rounded-2xl bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <ThemeToggleButton showLabel />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
              Masuk ke Sistem HMPS SI
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
              Gunakan akun Google Anda untuk masuk. Pengurus baru yang pertama
              kali login otomatis terdaftar sebagai Anggota dan dapat diatur
              perannya oleh Admin.
            </p>
          </div>

          <button
            type="button"
            disabled={signingIn}
            onClick={handleGoogleLogin}
            className="w-full py-3.5 px-4 rounded-2xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold shadow-md shadow-blue-600/20 transition-colors cursor-pointer flex items-center justify-center gap-3"
          >
            <svg className="w-5 h-5 bg-white rounded-full p-0.5" viewBox="0 0 24 24" aria-hidden="true">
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
            <span>{signingIn ? 'Menghubungkan ke Google...' : 'Masuk dengan Akun Google'}</span>
          </button>

          {/* Bagian Mode Demo */}
          <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2 mb-1.5">
              <PlayCircle className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                Mode Demo — untuk presentasi dan pengujian
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-3 leading-relaxed">
              Pilih peran untuk langsung mencoba alur aplikasi tanpa login Google
              menggunakan data contoh lokal terpisah.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {DEMO_ROLE_BUTTONS.map((btn, idx) => {
                const roleMeta = ROLE_LIST.find((r) => r.role === btn.role);
                const isLastOdd = idx === DEMO_ROLE_BUTTONS.length - 1;
                return (
                  <button
                    key={btn.role}
                    type="button"
                    onClick={() => enterDemoMode(btn.role)}
                    className={`text-left p-3 min-h-[76px] rounded-2xl border border-blue-100 dark:border-slate-700 bg-blue-50/40 dark:bg-slate-800/70 hover:bg-blue-50 dark:hover:bg-slate-800 hover:border-blue-300 dark:hover:border-blue-500/50 transition-colors cursor-pointer flex items-start gap-2.5 ${
                      isLastOdd ? 'sm:col-span-2 min-h-[64px]' : ''
                    }`}
                  >
                    <span
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                        roleMeta?.badge || 'bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300'
                      }`}
                    >
                      {roleMeta?.icon}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-bold text-slate-900 dark:text-slate-100 leading-snug whitespace-normal">
                        {btn.label}
                      </span>
                      <span className="block text-[11px] text-slate-500 dark:text-slate-400 leading-snug whitespace-normal mt-0.5">
                        {btn.subtitle}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-6 p-4 rounded-2xl bg-blue-50/70 dark:bg-slate-800/70 border border-blue-100 dark:border-slate-700">
            <h3 className="text-xs font-bold text-blue-900 dark:text-blue-300 mb-2">
              Alur Utama Pengelolaan Dana
            </h3>
            <ol className="text-xs text-slate-600 dark:text-slate-300 space-y-1.5 list-decimal list-inside leading-relaxed">
              <li>Ketua Panitia membuat Kegiatan + RAB dan mengajukan dana.</li>
              <li>Ketua Umum memeriksa & menyetujui atau menolak pengajuan.</li>
              <li>Bendahara mencairkan dana (otomatis tercatat Kas Keluar).</li>
              <li>Pengeluaran kegiatan dicatat beserta unggah foto nota/kuitansi.</li>
              <li>Saldo kas & serapan terbarui otomatis hingga cetak Laporan PDF.</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
