import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Plus,
  ShieldAlert,
  Trash2,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { FundRequest, FundRequestStatus } from '../types/hmps';
import { formatDateID, formatRupiah, getTodayISO } from '../utils/format';
import { ConfirmDialog, RequestStatusLabel } from './SharedUI';

export function FundRequestsView() {
  const {
    currentUser,
    isSuperAdmin,
    periodActivities,
    periodFundRequests,
    createFundRequest,
    processFundRequest,
    disburseFundRequest,
    deleteFundRequest,
    globalSearch,
    addToast,
  } = useApp();

  const [deleteTarget, setDeleteTarget] = useState<FundRequest | null>(null);

  const [filterStatus, setFilterStatus] = useState<'Semua' | FundRequestStatus>(
    'Semua'
  );

  // Modal buat pengajuan baru
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedActivityId, setSelectedActivityId] = useState(
    () => periodActivities[0]?.id || ''
  );
  const [selectedItemIds, setSelectedItemIds] = useState<Record<string, boolean>>(
    {}
  );
  const [keterangan, setKeterangan] = useState('');

  // Modal persetujuan Ketua Umum
  const [reviewReq, setReviewReq] = useState<FundRequest | null>(null);
  const [reviewDecision, setReviewDecision] = useState<'Disetujui' | 'Ditolak'>(
    'Disetujui'
  );
  const [reviewCatatan, setReviewCatatan] = useState('');

  // Modal pencairan Bendahara
  const [disburseReq, setDisburseReq] = useState<FundRequest | null>(null);
  const [disburseDate, setDisburseDate] = useState(getTodayISO());
  const [disburseNote, setDisburseNote] = useState('');

  const canCreateRequest =
    currentUser?.role === 'ketua_panitia' ||
    currentUser?.role === 'bendahara' ||
    currentUser?.role === 'ketua_umum';

  const isKetum = currentUser?.role === 'ketua_umum';
  const isBendahara = currentUser?.role === 'bendahara';

  const filteredRequests = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return periodFundRequests.filter((r) => {
      const matchStatus = filterStatus === 'Semua' || r.status === filterStatus;
      const matchSearch =
        !q ||
        r.activityNama.toLowerCase().includes(q) ||
        r.divisi.toLowerCase().includes(q) ||
        r.pengajuNama.toLowerCase().includes(q) ||
        r.keterangan.toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [periodFundRequests, filterStatus, globalSearch]);

  const counts = useMemo(
    () => ({
      Semua: periodFundRequests.length,
      Menunggu: periodFundRequests.filter((r) => r.status === 'Menunggu').length,
      Disetujui: periodFundRequests.filter((r) => r.status === 'Disetujui').length,
      Ditolak: periodFundRequests.filter((r) => r.status === 'Ditolak').length,
      Dicairkan: periodFundRequests.filter((r) => r.status === 'Dicairkan').length,
    }),
    [periodFundRequests]
  );

  const selectedActivity = useMemo(
    () =>
      periodActivities.find((a) => a.id === selectedActivityId) ||
      periodActivities[0] ||
      null,
    [periodActivities, selectedActivityId]
  );

  const openCreateModal = () => {
    const firstAct = periodActivities[0];
    if (!firstAct) {
      addToast('error', 'Buat kegiatan dan RAB terlebih dahulu sebelum mengajukan dana.');
      return;
    }
    setSelectedActivityId(firstAct.id);
    const map: Record<string, boolean> = {};
    firstAct.rabItems.forEach((i) => {
      map[i.id] = true;
    });
    setSelectedItemIds(map);
    setKeterangan('');
    setCreateOpen(true);
  };

  const handleChangeActivity = (actId: string) => {
    setSelectedActivityId(actId);
    const act = periodActivities.find((a) => a.id === actId);
    const map: Record<string, boolean> = {};
    act?.rabItems.forEach((i) => {
      map[i.id] = true;
    });
    setSelectedItemIds(map);
  };

  const handleSubmitCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedActivity) return;

    const items = selectedActivity.rabItems
      .filter((i) => selectedItemIds[i.id])
      .map((i) => ({
        rabItemId: i.id,
        namaItem: i.namaItem,
        satuan: i.satuan,
        jumlah: i.jumlah,
        hargaSatuan: i.hargaSatuan,
      }));

    if (items.length === 0) {
      addToast('error', 'Pilih minimal satu item RAB yang diajukan.');
      return;
    }

    const totalNominal = items.reduce(
      (sum, i) => sum + i.jumlah * i.hargaSatuan,
      0
    );

    const ok = createFundRequest({
      activityId: selectedActivity.id,
      activityNama: selectedActivity.nama,
      divisi: selectedActivity.divisi,
      items,
      totalNominal,
      keterangan: keterangan.trim(),
    });

    if (ok) {
      setCreateOpen(false);
    }
  };

  const openReviewModal = (
    req: FundRequest,
    decision: 'Disetujui' | 'Ditolak'
  ) => {
    setReviewReq(req);
    setReviewDecision(decision);
    setReviewCatatan(
      decision === 'Disetujui' ? 'Disetujui sesuai RAB yang diajukan.' : ''
    );
  };

  const handleConfirmReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewReq) return;
    const ok = processFundRequest(reviewReq.id, reviewDecision, reviewCatatan);
    if (ok) {
      setReviewReq(null);
    }
  };

  const openDisburseModal = (req: FundRequest) => {
    setDisburseReq(req);
    setDisburseDate(getTodayISO());
    setDisburseNote(
      `Pencairan dana kegiatan ${req.activityNama} kepada ${req.pengajuNama}`
    );
  };

  const handleConfirmDisburse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!disburseReq) return;
    const ok = disburseFundRequest(disburseReq.id, disburseDate, disburseNote);
    if (ok) {
      setDisburseReq(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Filter + Tombol Ajukan */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 p-1 bg-white border border-blue-100 rounded-2xl shadow-xs overflow-x-auto">
          {(
            ['Semua', 'Menunggu', 'Disetujui', 'Ditolak', 'Dicairkan'] as const
          ).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilterStatus(st)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                filterStatus === st
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-blue-700 hover:bg-blue-50'
              }`}
            >
              <span>{st}</span>
              <span
                className={`font-mono tabular-nums text-[11px] ${
                  filterStatus === st ? 'text-blue-100' : 'text-slate-400'
                }`}
              >
                {counts[st]}
              </span>
            </button>
          ))}
        </div>

        {canCreateRequest && (
          <button
            type="button"
            onClick={openCreateModal}
            className="px-4 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-md shadow-blue-600/20 transition-colors cursor-pointer inline-flex items-center gap-2 whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            Buat Pengajuan Dana
          </button>
        )}
      </div>

      {/* Info Aturan Pemisahan Wewenang */}
      <div className="p-4 rounded-2xl bg-blue-50/80 border border-blue-200/70 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
        <div className="text-xs text-slate-700 leading-relaxed">
          <strong className="text-blue-900">Alur Tata Kelola Dana:</strong>{' '}
          Pengajuan dikirim oleh Ketua Panitia/Divisi (<span className="font-semibold">Menunggu</span>) → diperiksa oleh{' '}
          <span className="font-semibold">Ketua Umum</span> (<span className="font-semibold">Disetujui / Ditolak</span>) → dicairkan oleh{' '}
          <span className="font-semibold">Bendahara</span> (<span className="font-semibold">Dicairkan</span> & otomatis tercatat sebagai Kas Keluar). Pengaju tidak diizinkan menyetujui pengajuannya sendiri.
        </div>
      </div>

      {/* Daftar Pengajuan Dana */}
      <div className="space-y-4">
        {filteredRequests.length === 0 ? (
          <div className="surface-card rounded-3xl p-10 text-center text-sm text-slate-500">
            Tidak ada pengajuan dana pada status ini.
          </div>
        ) : (
          filteredRequests.map((req) => {
            const isSelfSubmitter = req.pengajuId === currentUser?.id;

            return (
              <div key={req.id} className="surface-card rounded-3xl p-6">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-blue-700">
                        {req.divisi}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Diajukan {formatDateID(req.tanggalPengajuan)}</span>
                      <span aria-hidden="true">·</span>
                      <span>Pengaju: {req.pengajuNama}</span>
                    </div>
                    <h3 className="text-lg font-bold text-slate-900">
                      {req.activityNama}
                    </h3>
                    <p className="text-sm text-slate-600">{req.keterangan}</p>
                  </div>

                  <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end justify-between gap-2 shrink-0">
                    <div className="flex items-center gap-2">
                      <RequestStatusLabel status={req.status} />
                      {isSuperAdmin && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(req)}
                          className="p-1.5 rounded-xl border border-slate-200 text-slate-400 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Hapus pengajuan dana"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <div className="text-xl font-extrabold text-slate-900 font-mono tabular-nums">
                      {formatRupiah(req.totalNominal)}
                    </div>
                  </div>
                </div>

                {/* Rincian Item yang Diajukan */}
                <div className="mt-4 pt-4 border-t border-slate-100">
                  <div className="text-xs font-semibold text-slate-500 mb-2">
                    Rincian Item Anggaran yang Diajukan:
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {req.items.map((item, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-800 truncate">
                            {item.namaItem}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {item.jumlah} {item.satuan} ×{' '}
                            {formatRupiah(item.hargaSatuan)}
                          </div>
                        </div>
                        <span className="font-mono font-bold text-slate-900 tabular-nums shrink-0">
                          {formatRupiah(item.jumlah * item.hargaSatuan)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Jejak Catatan Persetujuan / Pencairan */}
                {(req.catatanPersetujuan || req.tanggalDicairkan) && (
                  <div className="mt-4 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 text-xs space-y-1">
                    {req.catatanPersetujuan && (
                      <div className="text-slate-700">
                        <span className="font-bold">
                          Catatan {req.diprosesOlehNama || 'Ketua Umum'}:
                        </span>{' '}
                        {req.catatanPersetujuan}{' '}
                        {req.tanggalDiproses && (
                          <span className="text-slate-400">
                            ({formatDateID(req.tanggalDiproses)})
                          </span>
                        )}
                      </div>
                    )}
                    {req.tanggalDicairkan && (
                      <div className="text-emerald-700 font-medium">
                        Dicairkan oleh {req.dicairkanOlehNama} pada{' '}
                        {formatDateID(req.tanggalDicairkan)} (Tercatat di Kas Keluar)
                      </div>
                    )}
                  </div>
                )}

                {/* Tombol Aksi Berbasis Peran */}
                {req.status === 'Menunggu' && isKetum && (
                  <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                    {isSelfSubmitter ? (
                      <div className="inline-flex items-center gap-2 text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-3 py-2 rounded-xl">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        Pengaju dana tidak diizinkan menyetujui pengajuannya sendiri.
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2.5 ml-auto">
                        <button
                          type="button"
                          onClick={() => openReviewModal(req, 'Ditolak')}
                          className="px-4 py-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          <XCircle className="w-4 h-4" />
                          Tolak Pengajuan
                        </button>
                        <button
                          type="button"
                          onClick={() => openReviewModal(req, 'Disetujui')}
                          className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm cursor-pointer whitespace-nowrap"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          Setujui Pengajuan
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {req.status === 'Disetujui' && isBendahara && (
                  <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-end">
                    {isSelfSubmitter ? (
                      <div className="inline-flex items-center gap-2 text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-3 py-2 rounded-xl">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        Pengaju tidak dapat mencairkan pengajuannya sendiri.
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => openDisburseModal(req)}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm cursor-pointer whitespace-nowrap"
                      >
                        <Wallet className="w-4 h-4" />
                        Cairkan Dana (Catat Kas Keluar)
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Modal Buat Pengajuan Baru */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
          onClick={() => setCreateOpen(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-blue-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 mb-4 pb-3 border-b border-slate-100">
              <h2 className="text-lg font-extrabold text-slate-900">
                Buat Pengajuan Dana dari RAB
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Pilih Kegiatan
                </label>
                <select
                  value={selectedActivityId}
                  onChange={(e) => handleChangeActivity(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  {periodActivities.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.nama} ({a.divisi})
                    </option>
                  ))}
                </select>
              </div>

              {selectedActivity && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-2">
                    Item RAB yang Diajukan
                  </label>
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {selectedActivity.rabItems.map((item) => {
                      const checked = !!selectedItemIds[item.id];
                      const sub = item.jumlah * item.hargaSatuan;
                      return (
                        <label
                          key={item.id}
                          className={`flex items-center justify-between gap-3 p-3 rounded-2xl border cursor-pointer ${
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
                                setSelectedItemIds((prev) => ({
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
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Keterangan Pengajuan
                </label>
                <textarea
                  rows={2}
                  required
                  value={keterangan}
                  onChange={(e) => setKeterangan(e.target.value)}
                  placeholder="Jelaskan urgensi atau tahap pencairan dana..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              {selectedActivity && (
                <div className="p-3.5 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-between">
                  <span className="text-xs font-bold text-blue-900">
                    Total Nominal Pengajuan
                  </span>
                  <span className="text-base font-extrabold text-blue-700 font-mono tabular-nums">
                    {formatRupiah(
                      selectedActivity.rabItems
                        .filter((i) => selectedItemIds[i.id])
                        .reduce((s, i) => s + i.jumlah * i.hargaSatuan, 0)
                    )}
                  </span>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Ajukan Dana
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Setujui / Tolak (Ketua Umum) */}
      {reviewReq && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
          onClick={() => setReviewReq(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-blue-100"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-extrabold text-slate-900">
              {reviewDecision === 'Disetujui'
                ? 'Setujui Pengajuan Dana'
                : 'Tolak Pengajuan Dana'}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {reviewReq.activityNama} · {formatRupiah(reviewReq.totalNominal)}
            </p>

            <form onSubmit={handleConfirmReview} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {reviewDecision === 'Ditolak'
                    ? 'Alasan Penolakan (Wajib Diisi)'
                    : 'Catatan Persetujuan'}
                </label>
                <textarea
                  rows={3}
                  required={reviewDecision === 'Ditolak'}
                  value={reviewCatatan}
                  onChange={(e) => setReviewCatatan(e.target.value)}
                  placeholder={
                    reviewDecision === 'Ditolak'
                      ? 'Tuliskan bagian anggaran yang perlu direvisi...'
                      : 'Catatan tambahan untuk bendahara atau panitia...'
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setReviewReq(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className={`px-5 py-2 rounded-xl text-white text-xs font-semibold cursor-pointer ${
                    reviewDecision === 'Disetujui'
                      ? 'bg-blue-600 hover:bg-blue-700'
                      : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  {reviewDecision === 'Disetujui'
                    ? 'Konfirmasi Setujui'
                    : 'Konfirmasi Tolak'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Pencairan Dana (Bendahara) */}
      {disburseReq && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
          onClick={() => setDisburseReq(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-blue-100"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-extrabold text-slate-900">
              Cairkan Dana Pengajuan
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {disburseReq.activityNama} ·{' '}
              <strong className="font-mono text-slate-900">
                {formatRupiah(disburseReq.totalNominal)}
              </strong>
            </p>

            <form onSubmit={handleConfirmDisburse} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tanggal Pencairan
                </label>
                <input
                  type="date"
                  required
                  value={disburseDate}
                  onChange={(e) => setDisburseDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Keterangan Transaksi Kas Keluar
                </label>
                <textarea
                  rows={2}
                  value={disburseNote}
                  onChange={(e) => setDisburseNote(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                Dana sebesar{' '}
                <strong className="font-mono">
                  {formatRupiah(disburseReq.totalNominal)}
                </strong>{' '}
                akan otomatis dicatat sebagai <strong>Kas Keluar</strong> dan
                mengurangi saldo kas terkini.
              </div>

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setDisburseReq(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Cairkan Dana Sekarang
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Pengajuan Dana?"
        description={`Apakah Anda yakin ingin menghapus pengajuan dana untuk "${deleteTarget?.activityNama || ''}"? Data pengajuan ini akan dihapus permanen.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteFundRequest(deleteTarget.id);
          }
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
