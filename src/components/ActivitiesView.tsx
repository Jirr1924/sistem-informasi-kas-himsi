import React, { useMemo, useState } from 'react';
import {
  CalendarDays,
  Edit3,
  Eye,
  FilePlus2,
  Image as ImageIcon,
  Plus,
  Receipt,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Activity, ActivityStatus, RabItem } from '../types/hmps';
import {
  compressImageFile,
  formatDateID,
  formatRupiah,
  getTodayISO,
} from '../utils/format';
import { ActivityStatusLabel, ConfirmDialog, ReceiptPreviewModal } from './SharedUI';

const DIVISI_LIST = [
  'BPH',
  'Keilmuan & Akademik',
  'Kominfo',
  'Minat & Bakat',
  'Kewirausahaan',
  'Humas & Pengabdian',
];

export function ActivitiesView() {
  const {
    state,
    currentUser,
    isSuperAdmin,
    selectedPeriodId,
    periodActivities,
    getActivityMetrics,
    saveActivity,
    deleteActivity,
    createFundRequest,
    addActivityExpense,
    deleteActivityExpense,
    globalSearch,
    setActiveTab,
    addToast,
  } = useApp();

  const [confirmDelete, setConfirmDelete] = useState<{
    type: 'activity' | 'expense';
    id: string;
    label: string;
  } | null>(null);

  const canManageActivity =
    currentUser?.role === 'ketua_panitia' ||
    currentUser?.role === 'ketua_umum' ||
    currentUser?.role === 'bendahara' ||
    currentUser?.role === 'admin';

  const canRequestFund =
    currentUser?.role === 'ketua_panitia' ||
    currentUser?.role === 'bendahara' ||
    currentUser?.role === 'ketua_umum';

  const canRecordExpense =
    currentUser?.role === 'ketua_panitia' || currentUser?.role === 'bendahara';

  const [statusFilter, setStatusFilter] = useState<'Semua' | ActivityStatus>('Semua');
  const [selectedActivityId, setSelectedActivityId] = useState<string>(
    () => periodActivities[0]?.id || ''
  );
  const [previewReceipt, setPreviewReceipt] = useState<{
    url: string;
    title: string;
    fileName?: string;
  } | null>(null);

  // Modal Tambah / Edit Kegiatan & RAB
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [nama, setNama] = useState('');
  const [divisi, setDivisi] = useState('Keilmuan & Akademik');
  const [tanggal, setTanggal] = useState(getTodayISO());
  const [penanggungJawab, setPenanggungJawab] = useState('');
  const [status, setStatus] = useState<ActivityStatus>('Direncanakan');
  const [deskripsi, setDeskripsi] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [rabItems, setRabItems] = useState<RabItem[]>([]);

  // Modal Ajukan Dana Cepat dari RAB
  const [requestModalActivity, setRequestModalActivity] = useState<Activity | null>(
    null
  );
  const [selectedRabIds, setSelectedRabIds] = useState<Record<string, boolean>>({});
  const [requestNote, setRequestNote] = useState('');

  // Modal Catat Pengeluaran + Nota
  const [expenseModalActivity, setExpenseModalActivity] = useState<Activity | null>(
    null
  );
  const [expTanggal, setExpTanggal] = useState(getTodayISO());
  const [expKeperluan, setExpKeperluan] = useState('');
  const [expNominal, setExpNominal] = useState('');
  const [expSumber, setExpSumber] = useState<'dana_dicairkan' | 'kas_langsung'>(
    'dana_dicairkan'
  );
  const [expNotaUrl, setExpNotaUrl] = useState<string | undefined>(undefined);
  const [expNotaFile, setExpNotaFile] = useState<string | undefined>(undefined);

  const filteredActivities = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return periodActivities.filter((a) => {
      const matchStatus = statusFilter === 'Semua' || a.status === statusFilter;
      const matchSearch =
        !q ||
        a.nama.toLowerCase().includes(q) ||
        a.divisi.toLowerCase().includes(q) ||
        a.penanggungJawab.toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [periodActivities, statusFilter, globalSearch]);

  const activeActivity = useMemo(
    () =>
      filteredActivities.find((a) => a.id === selectedActivityId) ||
      filteredActivities[0] ||
      null,
    [filteredActivities, selectedActivityId]
  );

  const activeMetrics = activeActivity
    ? getActivityMetrics(activeActivity.id)
    : null;

  const activeExpenses = useMemo(() => {
    if (!activeActivity) return [];
    return state.activityExpenses.filter((e) => e.activityId === activeActivity.id);
  }, [state.activityExpenses, activeActivity]);

  const openCreateModal = () => {
    setEditingId(undefined);
    setNama('');
    setDivisi(currentUser?.divisi || 'Keilmuan & Akademik');
    setTanggal(getTodayISO());
    setPenanggungJawab(currentUser?.nama || '');
    setStatus('Direncanakan');
    setDeskripsi('');
    setIsPublished(true);
    setRabItems([
      {
        id: `rab-${Date.now()}`,
        namaItem: '',
        satuan: 'Paket',
        jumlah: 1,
        hargaSatuan: 0,
      },
    ]);
    setFormOpen(true);
  };

  const openEditModal = (act: Activity) => {
    setEditingId(act.id);
    setNama(act.nama);
    setDivisi(act.divisi);
    setTanggal(act.tanggal);
    setPenanggungJawab(act.penanggungJawab);
    setStatus(act.status);
    setDeskripsi(act.deskripsi);
    setIsPublished(act.isPublished);
    setRabItems(act.rabItems.map((item) => ({ ...item })));
    setFormOpen(true);
  };

  const handleAddRabRow = () => {
    setRabItems((prev) => [
      ...prev,
      {
        id: `rab-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        namaItem: '',
        satuan: 'Unit',
        jumlah: 1,
        hargaSatuan: 0,
      },
    ]);
  };

  const handleUpdateRabRow = (
    id: string,
    field: keyof RabItem,
    value: string | number
  ) => {
    setRabItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const handleRemoveRabRow = (id: string) => {
    setRabItems((prev) => prev.filter((item) => item.id !== id));
  };

  const draftRabTotal = rabItems.reduce(
    (sum, item) => sum + (Number(item.jumlah) || 0) * (Number(item.hargaSatuan) || 0),
    0
  );

  const handleSubmitActivity = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanItems = rabItems.filter((item) => item.namaItem.trim() !== '');
    if (cleanItems.length === 0) {
      addToast('error', 'Harap isi minimal satu item kebutuhan pada RAB.');
      return;
    }

    saveActivity({
      id: editingId,
      periodId: selectedPeriodId,
      nama: nama.trim(),
      divisi,
      tanggal,
      penanggungJawab: penanggungJawab.trim(),
      status,
      deskripsi: deskripsi.trim(),
      isPublished,
      rabItems: cleanItems.map((item) => ({
        ...item,
        jumlah: Math.max(1, Number(item.jumlah) || 1),
        hargaSatuan: Math.max(0, Number(item.hargaSatuan) || 0),
      })),
    });
    setFormOpen(false);
  };

  const openQuickRequestModal = (act: Activity) => {
    setRequestModalActivity(act);
    const initialMap: Record<string, boolean> = {};
    act.rabItems.forEach((item) => {
      initialMap[item.id] = true;
    });
    setSelectedRabIds(initialMap);
    setRequestNote('');
  };

  const handleSubmitFundRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestModalActivity) return;

    const chosenItems = requestModalActivity.rabItems
      .filter((item) => selectedRabIds[item.id])
      .map((item) => ({
        rabItemId: item.id,
        namaItem: item.namaItem,
        satuan: item.satuan,
        jumlah: item.jumlah,
        hargaSatuan: item.hargaSatuan,
      }));

    if (chosenItems.length === 0) {
      addToast('error', 'Pilih minimal satu item RAB yang ingin diajukan.');
      return;
    }

    const totalNominal = chosenItems.reduce(
      (sum, item) => sum + item.jumlah * item.hargaSatuan,
      0
    );

    const ok = createFundRequest({
      activityId: requestModalActivity.id,
      activityNama: requestModalActivity.nama,
      divisi: requestModalActivity.divisi,
      items: chosenItems,
      totalNominal,
      keterangan:
        requestNote.trim() ||
        `Pengajuan dana sesuai RAB kegiatan ${requestModalActivity.nama}.`,
    });

    if (ok) {
      setRequestModalActivity(null);
      setActiveTab('pengajuan');
    }
  };

  const openExpenseModal = (act: Activity) => {
    setExpenseModalActivity(act);
    setExpTanggal(getTodayISO());
    setExpKeperluan('');
    setExpNominal('');
    setExpSumber('dana_dicairkan');
    setExpNotaUrl(undefined);
    setExpNotaFile(undefined);
  };

  const handleUploadNota = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      setExpNotaUrl(compressed);
      setExpNotaFile(file.name);
      addToast('success', 'Foto nota berhasil diunggah.');
    } catch {
      addToast('error', 'Gagal memproses file gambar nota.');
    }
  };

  const handleSubmitExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!expenseModalActivity) return;

    const nominal = Number(expNominal);
    if (!nominal || nominal <= 0) {
      addToast('error', 'Nominal pengeluaran harus lebih dari 0.');
      return;
    }

    const ok = addActivityExpense({
      activityId: expenseModalActivity.id,
      tanggal: expTanggal,
      keperluan: expKeperluan.trim(),
      nominal,
      sumberDana: expSumber,
      buktiNotaDataUrl: expNotaUrl,
      buktiNamaFile: expNotaFile,
    });

    if (ok) {
      setExpenseModalActivity(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toolbar Filter & Tambah Kegiatan */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 p-1 bg-white border border-blue-100 rounded-2xl shadow-xs overflow-x-auto">
          {(['Semua', 'Direncanakan', 'Berjalan', 'Selesai'] as const).map(
            (st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === st
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-blue-700 hover:bg-blue-50'
                }`}
              >
                {st}
              </button>
            )
          )}
        </div>

        {canManageActivity && (
          <button
            type="button"
            onClick={openCreateModal}
            className="px-4 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-md shadow-blue-600/20 transition-colors cursor-pointer inline-flex items-center gap-2 whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            Tambah Kegiatan & RAB
          </button>
        )}
      </div>

      {/* Layout Split: Daftar Kegiatan (Kiri) & Detail RAB + Realisasi (Kanan) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Daftar Kegiatan */}
        <div className="lg:col-span-5 space-y-3">
          {filteredActivities.length === 0 ? (
            <div className="surface-card rounded-3xl p-8 text-center">
              <p className="text-sm text-slate-500">
                Belum ada kegiatan yang sesuai filter pada periode ini.
              </p>
              {canManageActivity && (
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="mt-4 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Buat Kegiatan Pertama
                </button>
              )}
            </div>
          ) : (
            filteredActivities.map((act) => {
              const m = getActivityMetrics(act.id);
              const isSelected = activeActivity?.id === act.id;
              return (
                <div
                  key={act.id}
                  onClick={() => setSelectedActivityId(act.id)}
                  className={`rounded-3xl p-5 cursor-pointer transition-all duration-150 ${
                    isSelected
                      ? 'bg-white border-2 border-blue-500 shadow-lg shadow-blue-600/10'
                      : 'surface-card hover:border-blue-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-blue-700 mb-1">
                        {act.divisi}
                      </div>
                      <h3 className="text-base font-bold text-slate-900 leading-snug">
                        {act.nama}
                      </h3>
                    </div>
                    <ActivityStatusLabel status={act.status} />
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="w-3.5 h-3.5 text-slate-400" />
                      {formatDateID(act.tanggal)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      {act.penanggungJawab}
                    </span>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="text-slate-500">Serapan Anggaran</span>
                      <span className="font-mono font-bold text-blue-700 tabular-nums">
                        {m.serapanPersen}%
                      </span>
                    </div>
                    <div className="w-full h-2 bg-blue-50 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-blue-600 to-sky-400 rounded-full"
                        style={{ width: `${m.serapanPersen}%` }}
                      />
                    </div>
                    <div className="mt-2.5 flex items-center justify-between text-xs">
                      <span className="text-slate-500">
                        Total RAB:{' '}
                        <strong className="text-slate-900 font-mono tabular-nums">
                          {formatRupiah(m.totalRab)}
                        </strong>
                      </span>
                      <span className="text-slate-500">
                        Realisasi:{' '}
                        <strong className="text-blue-700 font-mono tabular-nums">
                          {formatRupiah(m.realisasiPengeluaran)}
                        </strong>
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Detail RAB & Realisasi Kegiatan Terpilih */}
        <div className="lg:col-span-7">
          {activeActivity && activeMetrics ? (
            <div className="surface-card rounded-3xl p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-100">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1.5">
                    <span className="font-semibold text-blue-700">
                      {activeActivity.divisi}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{formatDateID(activeActivity.tanggal)}</span>
                    <span aria-hidden="true">·</span>
                    <span>PJ: {activeActivity.penanggungJawab}</span>
                  </div>
                  <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
                    {activeActivity.nama}
                  </h2>
                  {activeActivity.deskripsi && (
                    <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                      {activeActivity.deskripsi}
                    </p>
                  )}
                </div>

                {canManageActivity && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditModal(activeActivity)}
                      className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:text-blue-700 hover:border-blue-200 transition-colors cursor-pointer"
                      title="Edit Kegiatan & RAB"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDelete({
                          type: 'activity',
                          id: activeActivity.id,
                          label: activeActivity.nama,
                        })
                      }
                      className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:text-rose-600 hover:border-rose-200 transition-colors cursor-pointer"
                      title="Hapus Kegiatan"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* 4 Ringkasan Saldo & Realisasi Kegiatan */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-2xl bg-blue-50/60 border border-blue-100">
                  <div className="text-[11px] font-semibold text-slate-500">
                    Total RAB
                  </div>
                  <div className="text-sm font-extrabold text-slate-900 font-mono tabular-nums mt-1">
                    {formatRupiah(activeMetrics.totalRab)}
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-sky-50/70 border border-sky-100">
                  <div className="text-[11px] font-semibold text-slate-500">
                    Dana Dicairkan
                  </div>
                  <div className="text-sm font-extrabold text-sky-700 font-mono tabular-nums mt-1">
                    {formatRupiah(activeMetrics.danaDicairkan)}
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-indigo-50/60 border border-indigo-100">
                  <div className="text-[11px] font-semibold text-slate-500">
                    Realisasi Belanja
                  </div>
                  <div className="text-sm font-extrabold text-indigo-700 font-mono tabular-nums mt-1">
                    {formatRupiah(activeMetrics.realisasiPengeluaran)}
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-100">
                  <div className="text-[11px] font-semibold text-slate-500">
                    Sisa Anggaran RAB
                  </div>
                  <div className="text-sm font-extrabold text-emerald-700 font-mono tabular-nums mt-1">
                    {formatRupiah(activeMetrics.sisaAnggaranRab)}
                  </div>
                </div>
              </div>

              {/* Progress Bar Serapan */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70">
                <div className="flex items-center justify-between text-xs font-semibold mb-2">
                  <span className="text-slate-700">
                    Persentase Serapan Anggaran ({activeMetrics.serapanPersen}%)
                  </span>
                  <span className="text-slate-500 font-mono tabular-nums">
                    Sisa Dana Cair: {formatRupiah(activeMetrics.sisaDanaCair)}
                  </span>
                </div>
                <div className="w-full h-3 bg-blue-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-blue-600 to-sky-400 rounded-full transition-all duration-300"
                    style={{ width: `${activeMetrics.serapanPersen}%` }}
                  />
                </div>
              </div>

              {/* Aksi Utama Kegiatan */}
              {(canRequestFund || canRecordExpense) && (
                <div className="flex flex-wrap items-center gap-3">
                  {canRequestFund && (
                    <button
                      type="button"
                      onClick={() => openQuickRequestModal(activeActivity)}
                      className="px-4 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                    >
                      <FilePlus2 className="w-4 h-4" />
                      Ajukan Dana dari RAB
                    </button>
                  )}
                  {canRecordExpense && (
                    <button
                      type="button"
                      onClick={() => openExpenseModal(activeActivity)}
                      className="px-4 py-2.5 rounded-2xl bg-white border border-blue-200 text-blue-700 hover:bg-blue-50 text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                    >
                      <Receipt className="w-4 h-4" />
                      Catat Pengeluaran + Foto Nota
                    </button>
                  )}
                </div>
              )}

              {/* Tabel Rencana Anggaran Biaya (RAB) */}
              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-3">
                  Rencana Anggaran Biaya (RAB)
                </h3>
                <div className="overflow-x-auto border border-slate-200/80 rounded-2xl">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-slate-50/90 text-xs font-semibold text-slate-500 border-b border-slate-200/80">
                        <th className="py-2.5 px-3.5">Item Kebutuhan</th>
                        <th className="py-2.5 px-3 text-right">Qty</th>
                        <th className="py-2.5 px-3 text-right">Harga Satuan</th>
                        <th className="py-2.5 px-3.5 text-right">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {activeActivity.rabItems.map((item) => (
                        <tr key={item.id} className="hover:bg-blue-50/30">
                          <td className="py-2.5 px-3.5 font-medium text-slate-800">
                            {item.namaItem}
                          </td>
                          <td className="py-2.5 px-3 text-right text-slate-600 font-mono tabular-nums whitespace-nowrap">
                            {item.jumlah} {item.satuan}
                          </td>
                          <td className="py-2.5 px-3 text-right text-slate-600 font-mono tabular-nums whitespace-nowrap">
                            {formatRupiah(item.hargaSatuan)}
                          </td>
                          <td className="py-2.5 px-3.5 text-right font-semibold text-slate-900 font-mono tabular-nums whitespace-nowrap">
                            {formatRupiah(item.jumlah * item.hargaSatuan)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-blue-50/60 font-bold text-slate-900 border-t border-blue-100">
                        <td colSpan={3} className="py-2.5 px-3.5 text-right text-xs">
                          Total Rencana Anggaran Biaya
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-mono tabular-nums text-blue-700 whitespace-nowrap">
                          {formatRupiah(activeMetrics.totalRab)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {/* Daftar Realisasi Pengeluaran & Bukti Nota */}
              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-3">
                  Realisasi Pengeluaran & Bukti Nota ({activeExpenses.length})
                </h3>
                {activeExpenses.length === 0 ? (
                  <p className="text-xs text-slate-500 p-4 rounded-2xl bg-slate-50 border border-slate-200/60 text-center">
                    Belum ada pengeluaran tercatat untuk kegiatan ini.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {activeExpenses.map((exp) => (
                      <div
                        key={exp.id}
                        className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-900">
                            {exp.keperluan}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-1.5">
                            <span>{formatDateID(exp.tanggal)}</span>
                            <span aria-hidden="true">·</span>
                            <span>Oleh {exp.dicatatOlehNama}</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {exp.sumberDana === 'dana_dicairkan'
                                ? 'Dana Dicairkan'
                                : 'Kas Langsung'}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-mono font-bold text-sm text-slate-900 tabular-nums">
                            {formatRupiah(exp.nominal)}
                          </span>
                          {exp.buktiNotaDataUrl ? (
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewReceipt({
                                  url: exp.buktiNotaDataUrl!,
                                  title: exp.keperluan,
                                  fileName: exp.buktiNamaFile,
                                })
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              Lihat Nota
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-400">
                              Tanpa nota
                            </span>
                          )}
                          {(isSuperAdmin ||
                            currentUser?.role === 'bendahara' ||
                            (currentUser?.role === 'ketua_panitia' &&
                              exp.dicatatOlehId === currentUser?.id)) && (
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmDelete({
                                  type: 'expense',
                                  id: exp.id,
                                  label: exp.keperluan,
                                })
                              }
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                              title="Hapus pengeluaran"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="surface-card rounded-3xl p-10 text-center text-sm text-slate-500">
              Pilih kegiatan di sebelah kiri untuk melihat detail RAB dan realisasi
              anggaran.
            </div>
          )}
        </div>
      </div>

      {/* Modal Tambah / Edit Kegiatan & RAB */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
          onClick={() => setFormOpen(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-7 shadow-2xl border border-blue-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 mb-5 pb-4 border-b border-slate-100">
              <h2 className="text-lg font-extrabold text-slate-900">
                {editingId ? 'Edit Kegiatan & RAB' : 'Tambah Kegiatan & RAB Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitActivity} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Kegiatan
                  </label>
                  <input
                    type="text"
                    required
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    placeholder="Contoh: Seminar Nasional Teknologi Informasi 2026"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Divisi / Panitia Penyelenggara
                  </label>
                  <select
                    value={divisi}
                    onChange={(e) => setDivisi(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  >
                    {DIVISI_LIST.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tanggal Pelaksanaan
                  </label>
                  <input
                    type="date"
                    required
                    value={tanggal}
                    onChange={(e) => setTanggal(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Penanggung Jawab
                  </label>
                  <input
                    type="text"
                    required
                    value={penanggungJawab}
                    onChange={(e) => setPenanggungJawab(e.target.value)}
                    placeholder="Nama ketua panitia / koordinator"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Status Kegiatan
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ActivityStatus)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  >
                    <option value="Direncanakan">Direncanakan</option>
                    <option value="Berjalan">Berjalan</option>
                    <option value="Selesai">Selesai</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Deskripsi Singkat
                  </label>
                  <textarea
                    rows={2}
                    value={deskripsi}
                    onChange={(e) => setDeskripsi(e.target.value)}
                    placeholder="Tujuan dan sasaran kegiatan..."
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  />
                </div>

                <div className="sm:col-span-2 flex items-center gap-2">
                  <input
                    id="act-published"
                    type="checkbox"
                    checked={isPublished}
                    onChange={(e) => setIsPublished(e.target.checked)}
                    className="w-4 h-4 rounded text-blue-600"
                  />
                  <label
                    htmlFor="act-published"
                    className="text-xs font-medium text-slate-700"
                  >
                    Publikasikan informasi kegiatan & ringkasan laporan untuk Anggota
                  </label>
                </div>
              </div>

              {/* Builder Item RAB */}
              <div className="pt-4 border-t border-slate-100">
                <div className="flex items-center justify-between gap-3 mb-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Item Rencana Anggaran Biaya (RAB)
                    </h3>
                    <p className="text-xs text-slate-500">
                      Total otomatis terhitung dari jumlah × harga satuan
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddRabRow}
                    className="px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Tambah Baris
                  </button>
                </div>

                <div className="space-y-2.5">
                  {rabItems.map((item, idx) => {
                    const rowTotal =
                      (Number(item.jumlah) || 0) * (Number(item.hargaSatuan) || 0);
                    return (
                      <div
                        key={item.id}
                        className="grid grid-cols-1 sm:grid-cols-12 gap-2 p-3 rounded-2xl bg-slate-50 border border-slate-200/70 items-center"
                      >
                        <div className="sm:col-span-4">
                          <input
                            type="text"
                            required
                            value={item.namaItem}
                            onChange={(e) =>
                              handleUpdateRabRow(item.id, 'namaItem', e.target.value)
                            }
                            placeholder={`Item kebutuhan #${idx + 1}`}
                            className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <input
                            type="text"
                            value={item.satuan}
                            onChange={(e) =>
                              handleUpdateRabRow(item.id, 'satuan', e.target.value)
                            }
                            placeholder="Satuan"
                            className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <input
                            type="number"
                            min={1}
                            required
                            value={item.jumlah}
                            onChange={(e) =>
                              handleUpdateRabRow(
                                item.id,
                                'jumlah',
                                Number(e.target.value)
                              )
                            }
                            placeholder="Qty"
                            className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-mono"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <input
                            type="number"
                            min={0}
                            step={500}
                            required
                            value={item.hargaSatuan}
                            onChange={(e) =>
                              handleUpdateRabRow(
                                item.id,
                                'hargaSatuan',
                                Number(e.target.value)
                              )
                            }
                            placeholder="Harga satuan (Rp)"
                            className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-mono"
                          />
                        </div>
                        <div className="sm:col-span-1 flex items-center justify-between sm:justify-end gap-2">
                          <span className="sm:hidden text-xs font-mono font-bold text-slate-700">
                            {formatRupiah(rowTotal)}
                          </span>
                          {rabItems.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveRabRow(item.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                              aria-label="Hapus baris"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-4 p-3.5 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-between">
                  <span className="text-xs font-bold text-blue-900">
                    Total Anggaran RAB Otomatis
                  </span>
                  <span className="text-base font-extrabold text-blue-700 font-mono tabular-nums">
                    {formatRupiah(draftRabTotal)}
                  </span>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm cursor-pointer"
                >
                  Simpan Kegiatan & RAB
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Ajukan Dana dari RAB */}
      {requestModalActivity && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
          onClick={() => setRequestModalActivity(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-blue-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 mb-4 pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  Ajukan Dana Kegiatan
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {requestModalActivity.nama}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRequestModalActivity(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitFundRequest} className="space-y-4">
              <div>
                <p className="text-xs font-semibold text-slate-700 mb-2">
                  Pilih Item RAB yang Diajukan:
                </p>
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {requestModalActivity.rabItems.map((item) => {
                    const checked = !!selectedRabIds[item.id];
                    const sub = item.jumlah * item.hargaSatuan;
                    return (
                      <label
                        key={item.id}
                        className={`flex items-center justify-between gap-3 p-3 rounded-2xl border cursor-pointer transition-colors ${
                          checked
                            ? 'bg-blue-50/70 border-blue-300'
                            : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) =>
                              setSelectedRabIds((prev) => ({
                                ...prev,
                                [item.id]: e.target.checked,
                              }))
                            }
                            className="w-4 h-4 rounded text-blue-600"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 truncate">
                              {item.namaItem}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {item.jumlah} {item.satuan} ×{' '}
                              {formatRupiah(item.hargaSatuan)}
                            </div>
                          </div>
                        </div>
                        <span className="font-mono font-bold text-xs text-slate-900 tabular-nums shrink-0">
                          {formatRupiah(sub)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Keterangan / Catatan Pengajuan
                </label>
                <textarea
                  rows={2}
                  required
                  value={requestNote}
                  onChange={(e) => setRequestNote(e.target.value)}
                  placeholder="Contoh: Pencairan tahap 1 untuk keperluan DP pemateri dan cetak spanduk..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                />
              </div>

              <div className="p-3.5 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-between">
                <span className="text-xs font-bold text-blue-900">
                  Total Dana Diajukan
                </span>
                <span className="text-base font-extrabold text-blue-700 font-mono tabular-nums">
                  {formatRupiah(
                    requestModalActivity.rabItems
                      .filter((i) => selectedRabIds[i.id])
                      .reduce((s, i) => s + i.jumlah * i.hargaSatuan, 0)
                  )}
                </span>
              </div>

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setRequestModalActivity(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Kirim Pengajuan Dana
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Catat Pengeluaran Kegiatan + Upload Foto Nota */}
      {expenseModalActivity && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
          onClick={() => setExpenseModalActivity(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-blue-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 mb-4 pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  Catat Pengeluaran Kegiatan
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {expenseModalActivity.nama}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExpenseModalActivity(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitExpense} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tanggal Pengeluaran
                </label>
                <input
                  type="date"
                  required
                  value={expTanggal}
                  onChange={(e) => setExpTanggal(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Keperluan / Uraian Belanja
                </label>
                <input
                  type="text"
                  required
                  value={expKeperluan}
                  onChange={(e) => setExpKeperluan(e.target.value)}
                  placeholder="Contoh: Pembelian konsumsi 60 kotak snack"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nominal (Rp)
                </label>
                <input
                  type="number"
                  required
                  min={1000}
                  step={500}
                  value={expNominal}
                  onChange={(e) => setExpNominal(e.target.value)}
                  placeholder="Contoh: 450000"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Sumber Dana Pengeluaran
                </label>
                <select
                  value={expSumber}
                  onChange={(e) =>
                    setExpSumber(
                      e.target.value as 'dana_dicairkan' | 'kas_langsung'
                    )
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  <option value="dana_dicairkan">
                    Realisasi dari Dana yang Sudah Dicairkan (LPJ Kegiatan)
                  </option>
                  {currentUser?.role === 'bendahara' && (
                    <option value="kas_langsung">
                      Potong Langsung dari Kas Umum Bendahara (Kas Keluar Baru)
                    </option>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Unggah Foto Nota / Kuitansi
                </label>
                <label className="flex flex-col items-center justify-center p-4 rounded-2xl border-2 border-dashed border-blue-200 bg-blue-50/40 hover:bg-blue-50 cursor-pointer transition-colors">
                  <Upload className="w-5 h-5 text-blue-600 mb-1.5" />
                  <span className="text-xs font-semibold text-blue-700">
                    {expNotaFile || 'Pilih foto nota / kuitansi (JPG, PNG)'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleUploadNota}
                    className="hidden"
                  />
                </label>
                {expNotaUrl && (
                  <div className="mt-2 flex items-center gap-2 text-xs text-emerald-700 font-medium">
                    <ImageIcon className="w-4 h-4" />
                    Pratinjau foto nota siap disimpan.
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setExpenseModalActivity(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 cursor-pointer"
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
          confirmDelete?.type === 'activity'
            ? 'Hapus Kegiatan & RAB?'
            : 'Hapus Realisasi Pengeluaran?'
        }
        description={`Apakah Anda yakin ingin menghapus "${confirmDelete?.label || ''}"? Tindakan ini bersifat permanen.`}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (!confirmDelete) return;
          if (confirmDelete.type === 'activity') {
            deleteActivity(confirmDelete.id);
          } else {
            deleteActivityExpense(confirmDelete.id);
          }
          setConfirmDelete(null);
        }}
      />
    </div>
  );
}
