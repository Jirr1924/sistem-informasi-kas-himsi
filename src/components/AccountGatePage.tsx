import React, { useState } from 'react';
import { Building2, Clock, LogOut, Mail, ShieldAlert, ShieldX, User } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ThemeToggleButton } from './SharedUI';

export function AccountGatePage() {
  const { currentUser, logout } = useApp();
  const [loggingOut, setLoggingOut] = useState(false);

  if (!currentUser) return null;

  const isRejected = currentUser.status === 'Ditolak';

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F8FD] dark:bg-[#0B1120] flex items-center justify-center p-4 sm:p-8 transition-colors duration-200">
      <div className="max-w-xl w-full surface-card rounded-3xl p-6 sm:p-8 shadow-xl">
        {/* Header Organisasi + Toggle Tema */}
        <div className="flex items-center justify-between gap-3 pb-5 mb-6 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-600/20 shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-extrabold text-slate-900 dark:text-slate-100 leading-tight">
                Sistem Informasi Kegiatan & Kas
              </div>
              <div className="text-xs font-medium text-blue-700 dark:text-blue-400">
                HMPS SI · Program Studi Sistem Informasi
              </div>
            </div>
          </div>
          <ThemeToggleButton />
        </div>

        {/* Ikon Status */}
        <div className="flex flex-col items-center text-center">
          <div
            className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-4 ${
              isRejected
                ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/30'
                : 'bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-500/30'
            }`}
          >
            {isRejected ? (
              <ShieldX className="w-8 h-8" />
            ) : (
              <Clock className="w-8 h-8" />
            )}
          </div>

          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-bold mb-3 ${
              isRejected
                ? 'bg-rose-50 dark:bg-rose-500/15 border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300'
                : 'bg-amber-50 dark:bg-amber-500/15 border-amber-200 dark:border-amber-500/30 text-amber-700 dark:text-amber-300'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            {isRejected ? 'Status Akun: Ditolak / Nonaktif' : 'Status Akun: Menunggu Persetujuan'}
          </span>

          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
            {isRejected
              ? 'Akses Akun Anda Ditolak'
              : 'Akun Sedang Menunggu Persetujuan Admin'}
          </h1>

          <p className="text-sm text-slate-600 dark:text-slate-300 mt-2.5 leading-relaxed max-w-md">
            {isRejected
              ? 'Mohon maaf, pendaftaran akun Anda ditolak atau akun Anda telah dinonaktifkan oleh Admin Utama sehingga tidak dapat mengakses dashboard dan data HMPS SI.'
              : 'Akun Google Anda telah berhasil terdaftar sebagai Anggota dengan status Menunggu. Silakan tunggu hingga Admin Utama menyetujui akun Anda sebelum dapat mengakses dashboard dan menu sistem.'}
          </p>
        </div>

        {/* Ringkasan Identitas Akun */}
        <div className="mt-6 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 space-y-2.5 text-xs">
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
              <User className="w-3.5 h-3.5" />
              Nama Akun
            </span>
            <span className="font-bold text-slate-900 dark:text-slate-100 text-right">
              {currentUser.nama}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
              <Mail className="w-3.5 h-3.5" />
              Email Google
            </span>
            <span className="font-mono text-slate-700 dark:text-slate-200 text-right break-all">
              {currentUser.email || '-'}
            </span>
          </div>
        </div>

        {!isRejected ? (
          <div className="mt-4 p-3.5 rounded-2xl bg-blue-50/80 dark:bg-blue-500/10 border border-blue-100 dark:border-blue-500/20 text-xs text-blue-800 dark:text-blue-300 leading-relaxed text-center">
            Halaman ini akan masuk secara otomatis segera setelah Admin Utama menyetujui akun Anda, atau hubungi Admin jika memerlukan persetujuan segera.
          </div>
        ) : (
          <div className="mt-4 p-3.5 rounded-2xl bg-rose-50/80 dark:bg-rose-500/10 border border-rose-100 dark:border-rose-500/20 text-xs text-rose-700 dark:text-rose-300 leading-relaxed text-center">
            Jika menurut Anda ini adalah kekeliruan, silakan hubungi Admin Utama HMPS SI untuk mengaktifkan kembali akun Anda.
          </div>
        )}

        <div className="mt-6">
          <button
            type="button"
            disabled={loggingOut}
            onClick={handleLogout}
            className="w-full py-3 px-4 rounded-2xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer flex items-center justify-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            <span>{loggingOut ? 'Sedang keluar...' : 'Keluar (Logout)'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
