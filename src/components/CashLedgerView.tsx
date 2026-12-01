import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Eye,
  Image as ImageIcon,
  Plus,
  Receipt,
  Trash2,
  Upload,
  Wallet,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CashTransactionType } from '../types/hmps';
import {
  compressImageFile,
  formatDateID,
  formatRupiah,
  getTodayISO,
} from '../utils/format';
import { ConfirmDialog, ReceiptPreviewModal } from './SharedUI';

export function CashLedgerView() {
  const {
    state,
    currentUser,
    isSuperAdmin,
    selectedPeriodId,
    periodCashTransactions,
    periodActivities,
    totalKasMasuk,
    totalKasKeluar,
    saldoKas,
    addCashTransaction,
    deleteCashTransaction,
    addActivityExpense,
    deleteActivityExpense,
    globalSearch,
    addToast,
  } = useApp();

  const isBendahara = currentUser?.role === 'bendahara';
  const isKetuaPanitia = currentUser?.role === 'ketua_panitia';
  const [confirmDelete, setConfirmDelete] = useState<{
    type: 'tx' | 'exp';
    id: string;
    label: string;
  } | null>(null);

  const [filterType, setFilterType] = useState<'semua' | 'masuk' | 'keluar' | 'nota'>(
    'semua'
  );
  const [previewReceipt, setPreviewReceipt] = useState<{
    url: string;
    title: string;
    fileName?: string;
  } | null>(null);

  // Modal Catat Kas Masuk / Keluar (Bendahara)
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txTipe, setTxTipe] = useState<CashTransactionType>('masuk');
  const [txTanggal, setTxTanggal] = useState(getTodayISO());
  const [txSumberAtauKeperluan, setTxSumberAtauKeperluan] = useState('');
  const [txKategori, setTxKategori] = useState('Iuran Anggota');
  const [txKeterangan, setTxKeterangan] = useState('');
  const [txNominal, setTxNominal] = useState('');
  const [txActivityId, setTxActivityId] = useState('');
  const [txNotaUrl, setTxNotaUrl] = useState<string | undefined>(undefined);
  const [txNotaFile, setTxNotaFile] = useState<string | undefined>(undefined);

  // Modal Catat Pengeluaran Kegiatan (Ketua Panitia)
  const [expModalOpen, setExpModalOpen] = useState(false);
  const [expActivityId, setExpActivityId] = useState(
    () => periodActivities[0]?.id || ''
  );
  const [expTanggal, setExpTanggal] = useState(getTodayISO());
  const [expKeperluan, setExpKeperluan] = useState('');
  const [expNominal, setExpNominal] = useState('');
  const [expNotaUrl, setExpNotaUrl] = useState<string | undefined>(undefined);
  const [expNotaFile, setExpNotaFile] = useState<string | undefined>(undefined);

  const filteredTransactions = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return [...periodCashTransactions]
      .sort((a, b) => b.tanggal.localeCompare(a.tanggal))
      .filter((t) => {
        if (filterType === 'masuk' && t.tipe !== 'masuk') return false;
        if (filterType === 'keluar' && t.tipe !== 'keluar') return false;
        if (!q) return true;
        return (
          t.sumberAtauKeperluan.toLowerCase().includes(q) ||
          t.kategori.toLowerCase().includes(q) ||
          t.keterangan.toLowerCase().includes(q) ||
          (t.activityNama || '').toLowerCase().includes(q)
        );
      });
  }, [periodCashTransactions, filterType, globalSearch]);

  const periodExpensesWithNotes = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return state.activityExpenses
      .filter((e) => e.periodId === selectedPeriodId)
      .sort((a, b) => b.tanggal.localeCompare(a.tanggal))
      .filter((e) => {
        if (!q) return true;
        const act = state.activities.find((a) => a.id === e.activityId);
        return (
          e.keperluan.toLowerCase().includes(q) ||
          e.dicatatOlehNama.toLowerCase().includes(q) ||
          (act?.nama || '').toLowerCase().includes(q)
        );
      });
  }, [state.activityExpenses, state.activities, selectedPeriodId, globalSearch]);

  const openTxModal = (tipe: CashTransactionType) => {
    setTxTipe(tipe);
    setTxTanggal(getTodayISO());
    setTxSumberAtauKeperluan('');
    setTxKategori(tipe === 'masuk' ? 'Iuran Anggota' : 'Operasional Sekretariat');
    setTxKeterangan('');
    setTxNominal('');
    setTxActivityId('');
    setTxNotaUrl(undefined);
    setTxNotaFile(undefined);
    setTxModalOpen(true);
  };

  const handleUploadTxNota = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      setTxNotaUrl(compressed);
      setTxNotaFile(file.name);
      addToast('success', 'Foto nota transaksi siap disimpan.');
    } catch {
      addToast('error', 'Gagal memproses foto nota.');
    }
  };

  const handleSubmitTx = (e: React.FormEvent) => {
    e.preventDefault();
    const nominal = Number(txNominal);
    if (!nominal || nominal <= 0) {
      addToast('error', 'Nominal transaksi harus lebih dari Rp 0.');
      return;
    }

    const linkedActivity = periodActivities.find((a) => a.id === txActivityId);

    const ok = addCashTransaction({
      periodId: selectedPeriodId,
      tipe: txTipe,
      tanggal: txTanggal,
      sumberAtauKeperluan: txSumberAtauKeperluan.trim(),
      kategori: txKategori,
      keterangan: txKeterangan.trim(),
      nominal,
      activityId: linkedActivity?.id,
      activityNama: linkedActivity?.nama,
      buktiNotaDataUrl: txTipe === 'keluar' ? txNotaUrl : undefined,
      buktiNamaFile: txTipe === 'keluar' ? txNotaFile : undefined,
    });

    if (ok) {
      setTxModalOpen(false);
    }
  };

  const handleUploadExpNota = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      setExpNotaUrl(compressed);
      setExpNotaFile(file.name);
      addToast('success', 'Foto nota berhasil diunggah.');
    } catch {
      addToast('error', 'Gagal memproses gambar nota.');
    }
  };

  const handleSubmitExp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!expActivityId) {
      addToast('error', 'Pilih kegiatan terlebih dahulu.');
      return;
    }
    const nominal = Number(expNominal);
    if (!nominal || nominal <= 0) {
      addToast('error', 'Nominal pengeluaran harus lebih dari 0.');
      return;
    }

    const ok = addActivityExpense({
      activityId: expActivityId,
      tanggal: expTanggal,
      keperluan: expKeperluan.trim(),
      nominal,
      sumberDana: 'dana_dicairkan',
      buktiNotaDataUrl: expNotaUrl,
      buktiNamaFile: expNotaFile,
    });

    if (ok) {
      setExpModalOpen(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 3 Kartu Ringkasan Saldo */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="surface-card rounded-3xl p-5 bg-gradient-to-br from-white to-blue-50/80 dark:from-slate-900 dark:to-blue-950/35 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-sm">
            <Wallet className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Saldo Kas Terkini
            </div>
            <div className="text-xl font-extrabold text-slate-900 dark:text-slate-100 font-mono tabular-nums mt-0.5">
              {formatRupiah(saldoKas)}
            </div>
          </div>
        </div>

        <div className="surface-card rounded-3xl p-5 bg-gradient-to-br from-white to-sky-50/70 dark:from-slate-900 dark:to-sky-950/35 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-sky-500 text-white flex items-center justify-center shrink-0 shadow-sm">
            <ArrowDownLeft className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Total Kas Masuk
            </div>
            <div className="text-xl font-extrabold text-slate-900 dark:text-slate-100 font-mono tabular-nums mt-0.5">
              {formatRupiah(totalKasMasuk)}
            </div>
          </div>
        </div>

        <div className="surface-card rounded-3xl p-5 bg-gradient-to-br from-white to-indigo-50/60 dark:from-slate-900 dark:to-indigo-950/35 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-500 text-white flex items-center justify-center shrink-0 shadow-sm">
            <ArrowUpRight className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Total Kas Keluar
            </div>
            <div className="text-xl font-extrabold text-slate-900 dark:text-slate-100 font-mono tabular-nums mt-0.5">
              {formatRupiah(totalKasKeluar)}
            </div>
          </div>
        </div>
      </section>

      {/* Bar Filter & Tombol Catat Transaksi */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 p-1 bg-white dark:bg-slate-900 border border-blue-100 dark:border-slate-700 rounded-2xl shadow-xs overflow-x-auto">
          {(
            [
              { id: 'semua', label: 'Semua Kas' },
              { id: 'masuk', label: 'Kas Masuk' },
              { id: 'keluar', label: 'Kas Keluar' },
              { id: 'nota', label: 'Nota Pengeluaran Kegiatan' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterType(tab.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filterType === tab.id
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-300 hover:bg-blue-50 dark:hover:bg-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isBendahara && (
            <>
              <button
                type="button"
                onClick={() => openTxModal('masuk')}
                className="px-4 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                Catat Kas Masuk
              </button>
              <button
                type="button"
                onClick={() => openTxModal('keluar')}
                className="px-4 py-2.5 rounded-2xl bg-white dark:bg-slate-800 border border-blue-200 dark:border-slate-700 text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-slate-700 text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Receipt className="w-4 h-4" />
                Catat Kas Keluar + Nota
              </button>
            </>
          )}

          {isKetuaPanitia && (
            <button
              type="button"
              onClick={() => {
                setExpActivityId(periodActivities[0]?.id || '');
                setExpTanggal(getTodayISO());
                setExpKeperluan('');
                setExpNominal('');
                setExpNotaUrl(undefined);
                setExpNotaFile(undefined);
                setExpModalOpen(true);
              }}
              className="px-4 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Receipt className="w-4 h-4" />
              Catat Pengeluaran Kegiatan + Nota
            </button>
          )}
        </div>
      </div>

      {/* Tabel Buku Kas atau Daftar Nota Pengeluaran Kegiatan */}
      {filterType !== 'nota' ? (
        <div className="surface-card rounded-3xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50/90 dark:bg-slate-800/80 text-xs font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200/80 dark:border-slate-700/80">
                  <th className="py-3.5 px-5">Tanggal</th>
                  <th className="py-3.5 px-4">Sumber / Keperluan</th>
                  <th className="py-3.5 px-4">Kategori & Kegiatan</th>
                  <th className="py-3.5 px-4">Tipe</th>
                  <th className="py-3.5 px-4 text-right">Nominal</th>
                  <th className="py-3.5 px-5 text-right">Bukti / Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredTransactions.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-12 text-center text-sm text-slate-400 dark:text-slate-500"
                    >
                      Belum ada transaksi kas yang tercatat pada filter ini.
                    </td>
                  </tr>
                ) : (
                  filteredTransactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-blue-50/30 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="py-3.5 px-5 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap font-mono tabular-nums">
                        {formatDateID(tx.tanggal)}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {tx.sumberAtauKeperluan}
                        </div>
                        {tx.keterangan && (
                          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                            {tx.keterangan}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300">
                        <div className="font-medium text-slate-800 dark:text-slate-200">
                          {tx.kategori}
                        </div>
                        {tx.activityNama && (
                          <div className="text-[11px] text-blue-700 dark:text-blue-400 mt-0.5 truncate max-w-[200px]">
                            {tx.activityNama}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {tx.tipe === 'masuk' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
                            <ArrowDownLeft className="w-3.5 h-3.5" />
                            Masuk
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-semibold">
                            <ArrowUpRight className="w-3.5 h-3.5" />
                            Keluar
                          </span>
                        )}
                      </td>
                      <td
                        className={`py-3.5 px-4 text-right font-mono font-bold tabular-nums whitespace-nowrap ${
                          tx.tipe === 'masuk' ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {tx.tipe === 'masuk' ? '+' : '−'}{' '}
                        {formatRupiah(tx.nominal)}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          {tx.buktiNotaDataUrl ? (
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewReceipt({
                                  url: tx.buktiNotaDataUrl!,
                                  title: tx.sumberAtauKeperluan,
                                  fileName: tx.buktiNamaFile,
                                })
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-500/25 text-xs font-semibold cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              Nota
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-400 dark:text-slate-500">
                              {tx.fundRequestId ? 'Via Pencairan' : '—'}
                            </span>
                          )}
                          {(isSuperAdmin || (isBendahara && !tx.fundRequestId)) && (
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmDelete({
                                  type: 'tx',
                                  id: tx.id,
                                  label: tx.sumberAtauKeperluan,
                                })
                              }
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 cursor-pointer"
                              title="Hapus transaksi"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {periodExpensesWithNotes.length === 0 ? (
            <div className="md:col-span-2 lg:col-span-3 surface-card rounded-3xl p-10 text-center text-sm text-slate-500 dark:text-slate-400">
              Belum ada bukti nota pengeluaran kegiatan yang diunggah.
            </div>
          ) : (
            periodExpensesWithNotes.map((exp) => {
              const act = state.activities.find((a) => a.id === exp.activityId);
              return (
                <div
                  key={exp.id}
                  className="surface-card rounded-3xl p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1">
                      <span className="font-mono">{formatDateID(exp.tanggal)}</span>
                      <span className="font-semibold text-blue-700 dark:text-blue-400 truncate max-w-[160px]">
                        {act?.divisi || 'Kegiatan'}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {exp.keperluan}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">
                      {act?.nama}
                    </p>
                  </div>

                  {exp.buktiNotaDataUrl ? (
                    <div
                      onClick={() =>
                        setPreviewReceipt({
                          url: exp.buktiNotaDataUrl!,
                          title: exp.keperluan,
                          fileName: exp.buktiNamaFile,
                        })
                      }
                      className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/60 p-2 cursor-pointer hover:border-blue-300 dark:hover:border-blue-500/50 transition-colors"
                    >
                      <img
                        src={exp.buktiNotaDataUrl}
                        alt={exp.keperluan}
                        referrerPolicy="no-referrer"
                        className="w-full h-36 object-contain rounded-xl"
                      />
                    </div>
                  ) : (
                    <div className="h-36 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 flex items-center justify-center text-xs text-slate-400 dark:text-slate-500">
                      Tanpa lampiran foto nota
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      Oleh {exp.dicatatOlehNama.split(' ')[0]}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-extrabold text-sm text-blue-700 dark:text-blue-400 tabular-nums">
                        {formatRupiah(exp.nominal)}
                      </span>
                      {(isSuperAdmin ||
                        isBendahara ||
                        (isKetuaPanitia && exp.dicatatOlehId === currentUser?.id)) && (
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDelete({
                              type: 'exp',
                              id: exp.id,
                              label: exp.keperluan,
                            })
                          }
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 cursor-pointer"
                          title="Hapus pengeluaran & nota"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Modal Catat Kas Masuk / Keluar (Bendahara) */}
      {txModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 dark:bg-slate-950/75 backdrop-blur-xs p-4"
          onClick={() => setTxModalOpen(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-blue-100 dark:border-slate-700"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
                {txTipe === 'masuk' ? 'Catat Kas Masuk' : 'Catat Kas Keluar'}
              </h2>
              <button
                type="button"
                onClick={() => setTxModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitTx} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Tanggal Transaksi
                  </label>
                  <input
                    type="date"
                    required
                    value={txTanggal}
                    onChange={(e) => setTxTanggal(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Kategori
                  </label>
                  <select
                    value={txKategori}
                    onChange={(e) => setTxKategori(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  >
                    {txTipe === 'masuk' ? (
                      <>
                        <option value="Iuran Anggota">Iuran Anggota</option>
                        <option value="Dana Kampus">Dana Kampus</option>
                        <option value="Sponsorship">Sponsorship</option>
                        <option value="Usaha Dana">Usaha Dana (Danus)</option>
                        <option value="Sisa Dana Kegiatan">
                          Pengembalian Sisa Dana Kegiatan
                        </option>
                        <option value="Lainnya">Lainnya</option>
                      </>
                    ) : (
                      <>
                        <option value="Operasional Sekretariat">
                          Operasional Sekretariat
                        </option>
                        <option value="Operasional Digital">
                          Operasional Digital
                        </option>
                        <option value="Pengeluaran Kegiatan">
                          Pengeluaran Kegiatan
                        </option>
                        <option value="Lainnya">Lainnya</option>
                      </>
                    )}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {txTipe === 'masuk'
                    ? 'Sumber Pemasukan'
                    : 'Keperluan Pengeluaran'}
                </label>
                <input
                  type="text"
                  required
                  value={txSumberAtauKeperluan}
                  onChange={(e) => setTxSumberAtauKeperluan(e.target.value)}
                  placeholder={
                    txTipe === 'masuk'
                      ? 'Contoh: Iuran Kas Pengurus Bulan November'
                      : 'Contoh: Pembelian Tinta Printer & Kertas HVS'
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Nominal (Rp)
                </label>
                <input
                  type="number"
                  required
                  min={1000}
                  step={500}
                  value={txNominal}
                  onChange={(e) => setTxNominal(e.target.value)}
                  placeholder="Contoh: 250000"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Kegiatan Terkait (Opsional)
                </label>
                <select
                  value={txActivityId}
                  onChange={(e) => setTxActivityId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                >
                  <option value="">-- Kas Umum / Tidak Terikat Kegiatan --</option>
                  {periodActivities.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.nama}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Keterangan Tambahan
                </label>
                <textarea
                  rows={2}
                  value={txKeterangan}
                  onChange={(e) => setTxKeterangan(e.target.value)}
                  placeholder="Catatan detail transaksi..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm"
                />
              </div>

              {txTipe === 'keluar' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Unggah Foto Nota / Kuitansi
                  </label>
                  <label className="flex flex-col items-center justify-center p-4 rounded-2xl border-2 border-dashed border-blue-200 dark:border-blue-500/40 bg-blue-50/40 dark:bg-blue-500/10 hover:bg-blue-50 dark:hover:bg-blue-500/20 cursor-pointer transition-colors">
                    <Upload className="w-5 h-5 text-blue-600 dark:text-blue-400 mb-1.5" />
                    <span className="text-xs font-semibold text-blue-700 dark:text-blue-300">
                      {txNotaFile || 'Pilih foto nota / kuitansi (JPG, PNG)'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleUploadTxNota}
                      className="hidden"
                    />
                  </label>
                  {txNotaUrl && (
                    <div className="mt-2 flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                      <ImageIcon className="w-4 h-4" />
                      Foto nota siap dilampirkan.
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setTxModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Simpan Transaksi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Catat Pengeluaran Kegiatan (Ketua Panitia) */}
      {expModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 dark:bg-slate-950/75 backdrop-blur-xs p-4"
          onClick={() => setExpModalOpen(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-blue-100 dark:border-slate-700"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
                Catat Pengeluaran Kegiatan & Nota
              </h2>
              <button
                type="button"
                onClick={() => setExpModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitExp} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Kegiatan Terkait
                </label>
                <select
                  value={expActivityId}
                  onChange={(e) => setExpActivityId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                >
                  {periodActivities.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.nama}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Tanggal Belanja
                </label>
                <input
                  type="date"
                  required
                  value={expTanggal}
                  onChange={(e) => setExpTanggal(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Keperluan / Item yang Dibeli
                </label>
                <input
                  type="text"
                  required
                  value={expKeperluan}
                  onChange={(e) => setExpKeperluan(e.target.value)}
                  placeholder="Contoh: Cetak sertifikat & lanyard panitia"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Nominal (Rp)
                </label>
                <input
                  type="number"
                  required
                  min={1000}
                  step={500}
                  value={expNominal}
                  onChange={(e) => setExpNominal(e.target.value)}
                  placeholder="Contoh: 350000"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Unggah Foto Nota / Kuitansi
                </label>
                <label className="flex flex-col items-center justify-center p-4 rounded-2xl border-2 border-dashed border-blue-200 dark:border-blue-500/40 bg-blue-50/40 dark:bg-blue-500/10 hover:bg-blue-50 dark:hover:bg-blue-500/20 cursor-pointer transition-colors">
                  <Upload className="w-5 h-5 text-blue-600 dark:text-blue-400 mb-1.5" />
                  <span className="text-xs font-semibold text-blue-700 dark:text-blue-300">
                    {expNotaFile || 'Pilih foto nota / kuitansi (JPG, PNG)'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleUploadExpNota}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setExpModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Simpan Pengeluaran
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ReceiptPreviewModal
        imageUrl={previewReceipt?.url || null}
        title={previewReceipt?.title}
        fileName={previewReceipt?.fileName}
        onClose={() => setPreviewReceipt(null)}
      />

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title={
          confirmDelete?.type === 'tx'
            ? 'Hapus Catatan Transaksi Kas?'
            : 'Hapus Pengeluaran & Nota?'
        }
        description={`Apakah Anda yakin ingin menghapus "${confirmDelete?.label || ''}"? Tindakan ini tidak dapat dibatalkan.`}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (!confirmDelete) return;
          if (confirmDelete.type === 'tx') {
            deleteCashTransaction(confirmDelete.id);
          } else {
            deleteActivityExpense(confirmDelete.id);
          }
          setConfirmDelete(null);
        }}
      />
    </div>
  );
}
