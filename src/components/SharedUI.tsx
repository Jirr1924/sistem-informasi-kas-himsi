import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ActivityStatus, FundRequestStatus } from '../types/hmps';

export function RequestStatusLabel({ status }: { status: FundRequestStatus }) {
  const styles: Record<
    FundRequestStatus,
    { bg: string; text: string; icon: React.ReactNode }
  > = {
    Menunggu: {
      bg: 'bg-amber-50 border-amber-200/80',
      text: 'text-amber-700',
      icon: <Clock className="w-3.5 h-3.5 shrink-0" />,
    },
    Disetujui: {
      bg: 'bg-sky-50 border-sky-200/80',
      text: 'text-sky-700',
      icon: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />,
    },
    Ditolak: {
      bg: 'bg-rose-50 border-rose-200/80',
      text: 'text-rose-700',
      icon: <XCircle className="w-3.5 h-3.5 shrink-0" />,
    },
    Dicairkan: {
      bg: 'bg-emerald-50 border-emerald-200/80',
      text: 'text-emerald-700',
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
      bg: 'bg-slate-100 border-slate-200',
      text: 'text-slate-700',
    },
    Berjalan: {
      bg: 'bg-blue-50 border-blue-200',
      text: 'text-blue-700',
    },
    Selesai: {
      bg: 'bg-emerald-50 border-emerald-200',
      text: 'text-emerald-700',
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 no-print"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-blue-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              {title || 'Bukti Nota / Kuitansi Transaksi'}
            </h3>
            {fileName && (
              <p className="text-xs text-slate-500 mt-0.5 font-mono">{fileName}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
            aria-label="Tutup pratinjau nota"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="bg-slate-50 rounded-2xl border border-slate-200/80 p-3 flex items-center justify-center max-h-[70vh] overflow-auto">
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
            className="px-4 py-2 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            Unduh Berkas
          </a>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-blue-600 text-white hover:bg-blue-700 text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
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
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : toast.type === 'error' ? (
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          ) : (
            <Info className="w-5 h-5 text-blue-600 shrink-0" />
          );

        const border =
          toast.type === 'success'
            ? 'border-emerald-200 bg-white'
            : toast.type === 'error'
              ? 'border-rose-200 bg-white'
              : 'border-blue-200 bg-white';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto w-full flex items-start gap-3 p-3.5 rounded-2xl border shadow-lg ${border}`}
          >
            {icon}
            <p className="text-sm font-medium text-slate-800 flex-1 leading-snug">
              {toast.message}
            </p>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="text-slate-400 hover:text-slate-600 p-0.5"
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 no-print"
      onClick={loading ? undefined : onCancel}
    >
      <div
        className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-blue-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3.5">
          <div
            className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
              tone === 'danger'
                ? 'bg-rose-50 text-rose-600 border border-rose-200'
                : 'bg-blue-50 text-blue-600 border border-blue-200'
            }`}
          >
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-extrabold text-slate-900">{title}</h3>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              {description}
            </p>
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2.5">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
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
