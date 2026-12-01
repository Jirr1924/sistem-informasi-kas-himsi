import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  Moon,
  Sun,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { ActivityStatus, FundRequestStatus } from '../types/hmps';

export function ThemeToggleButton({
  showLabel = false,
  className = '',
}: {
  showLabel?: boolean;
  className?: string;
}) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Ubah ke Mode Terang' : 'Ubah ke Mode Gelap'}
      title={isDark ? 'Ubah ke Mode Terang' : 'Ubah ke Mode Gelap'}
      className={`rounded-2xl bg-white dark:bg-slate-800/90 border border-blue-100 dark:border-slate-700 text-slate-600 dark:text-amber-300 hover:text-blue-700 dark:hover:text-amber-200 hover:border-blue-200 dark:hover:border-slate-600 flex items-center justify-center gap-2 shadow-xs transition-colors cursor-pointer ${
        showLabel ? 'px-3.5 py-2 text-xs font-semibold' : 'w-10 h-10 sm:w-auto sm:px-3.5 sm:h-10 text-xs font-semibold'
      } ${className}`}
    >
      {isDark ? (
        <>
          <Sun className="w-4 h-4 shrink-0 text-amber-400" />
          <span className={showLabel ? 'inline' : 'hidden sm:inline text-slate-200'}>
            Terang
          </span>
        </>
      ) : (
        <>
          <Moon className="w-4 h-4 shrink-0 text-blue-600" />
          <span className={showLabel ? 'inline' : 'hidden sm:inline text-slate-700'}>
            Gelap
          </span>
        </>
      )}
    </button>
  );
}

export function RequestStatusLabel({ status }: { status: FundRequestStatus }) {
  const styles: Record<
    FundRequestStatus,
    { bg: string; text: string; icon: React.ReactNode }
  > = {
    Menunggu: {
      bg: 'bg-amber-50 dark:bg-amber-500/15 border-amber-200/80 dark:border-amber-500/30',
      text: 'text-amber-700 dark:text-amber-300',
      icon: <Clock className="w-3.5 h-3.5 shrink-0" />,
    },
    Disetujui: {
      bg: 'bg-sky-50 dark:bg-sky-500/15 border-sky-200/80 dark:border-sky-500/30',
      text: 'text-sky-700 dark:text-sky-300',
      icon: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />,
    },
    Ditolak: {
      bg: 'bg-rose-50 dark:bg-rose-500/15 border-rose-200/80 dark:border-rose-500/30',
      text: 'text-rose-700 dark:text-rose-300',
      icon: <XCircle className="w-3.5 h-3.5 shrink-0" />,
    },
    Dicairkan: {
      bg: 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200/80 dark:border-emerald-500/30',
      text: 'text-emerald-700 dark:text-emerald-300',
      icon: <Wallet className="w-3.5 h-3.5 shrink-0" />,
    },
  };

  const s = styles[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 ${s.bg} ${s.text}`}
    >
      {s.icon}
      {status}
    </span>
  );
}

export function ActivityStatusLabel({ status }: { status: ActivityStatus }) {
  const styles: Record<ActivityStatus, { bg: string; text: string }> = {
    Direncanakan: {
      bg: 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700',
      text: 'text-slate-700 dark:text-slate-300',
    },
    Berjalan: {
      bg: 'bg-blue-50 dark:bg-blue-500/15 border-blue-200 dark:border-blue-500/30',
      text: 'text-blue-700 dark:text-blue-300',
    },
    Selesai: {
      bg: 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-500/30',
      text: 'text-emerald-700 dark:text-emerald-300',
    },
  };
  const s = styles[status];
  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 ${s.bg} ${s.text}`}
    >
      {status}
    </span>
  );
}

export function ReceiptPreviewModal({
  imageUrl,
  title,
  fileName,
  onClose,
}: {
  imageUrl: string | null;
  title?: string;
  fileName?: string;
  onClose: () => void;
}) {
  if (!imageUrl) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 dark:bg-slate-950/75 backdrop-blur-xs p-4 no-print"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-blue-100 dark:border-slate-700"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              {title || 'Bukti Nota / Kuitansi Transaksi'}
            </h3>
            {fileName && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono">{fileName}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Tutup pratinjau nota"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="bg-slate-50 dark:bg-slate-950/70 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3 flex items-center justify-center max-h-[70vh] overflow-auto">
          <img
            src={imageUrl}
            alt={title || 'Bukti Nota Transaksi'}
            referrerPolicy="no-referrer"
            className="max-w-full max-h-[62vh] object-contain rounded-xl"
          />
        </div>

        <div className="mt-4 flex justify-end gap-3">
          <a
            href={imageUrl}
            download={fileName || 'bukti-nota-hmps-si'}
            className="px-4 py-2 rounded-xl bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-500/25 text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            Unduh Berkas
          </a>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-blue-600 text-white hover:bg-blue-700 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}

export function ToastContainer() {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-2 max-w-md w-[calc(100vw-2rem)] pointer-events-none no-print">
      {toasts.map((toast) => {
        const icon =
          toast.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          ) : toast.type === 'error' ? (
            <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
          ) : (
            <Info className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
          );

        const border =
          toast.type === 'success'
            ? 'border-emerald-200 dark:border-emerald-500/35 bg-white dark:bg-slate-900'
            : toast.type === 'error'
              ? 'border-rose-200 dark:border-rose-500/35 bg-white dark:bg-slate-900'
              : 'border-blue-200 dark:border-blue-500/35 bg-white dark:bg-slate-900';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto w-full flex items-start gap-3 p-3.5 rounded-2xl border shadow-lg ${border}`}
          >
            {icon}
            <p className="text-sm font-medium text-slate-800 dark:text-slate-100 flex-1 leading-snug">
              {toast.message}
            </p>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5 cursor-pointer"
              aria-label="Tutup notifikasi"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Hapus Data',
  cancelLabel = 'Batal',
  tone = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 dark:bg-slate-950/75 backdrop-blur-xs p-4 no-print"
      onClick={loading ? undefined : onCancel}
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full p-6 shadow-2xl border border-blue-100 dark:border-slate-700"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3.5">
          <div
            className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
              tone === 'danger'
                ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/30'
                : 'bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-500/30'
            }`}
          >
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100">{title}</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
              {description}
            </p>
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2.5">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`px-4 py-2 rounded-xl text-white text-xs font-semibold cursor-pointer disabled:opacity-50 ${
              tone === 'danger'
                ? 'bg-rose-600 hover:bg-rose-700'
                : 'bg-blue-600 hover:bg-blue-700'
            }`}
          >
            {loading ? 'Memproses...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
