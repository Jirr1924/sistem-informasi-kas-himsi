import React, { useMemo, useState } from 'react';
import { CalendarDays, FileSpreadsheet, Printer } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatDateID, formatRupiah, getTodayISO } from '../utils/format';

export function ReportsView() {
  const {
    state,
    selectedPeriod,
    periodCashTransactions,
    periodActivities,
    getActivityMetrics,
  } = useApp();

  const [reportType, setReportType] = useState<'keuangan' | 'kegiatan'>(
    'keuangan'
  );
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selectedActivityId, setSelectedActivityId] = useState(
    () => periodActivities[0]?.id || ''
  );

  const filteredLedger = useMemo(() => {
    return [...periodCashTransactions]
      .sort((a, b) => a.tanggal.localeCompare(b.tanggal))
      .filter((tx) => {
        if (dateFrom && tx.tanggal < dateFrom) return false;
        if (dateTo && tx.tanggal > dateTo) return false;
        return true;
      });
  }, [periodCashTransactions, dateFrom, dateTo]);

  const ledgerSummary = useMemo(() => {
    const masuk = filteredLedger
      .filter((t) => t.tipe === 'masuk')
      .reduce((s, t) => s + t.nominal, 0);
    const keluar = filteredLedger
      .filter((t) => t.tipe === 'keluar')
      .reduce((s, t) => s + t.nominal, 0);
    return { masuk, keluar, saldo: masuk - keluar };
  }, [filteredLedger]);

  const activeActivity = useMemo(
    () =>
      periodActivities.find((a) => a.id === selectedActivityId) ||
      periodActivities[0] ||
      null,
    [periodActivities, selectedActivityId]
  );

  const activityMetrics = activeActivity
    ? getActivityMetrics(activeActivity.id)
    : null;

  const activityExpenses = useMemo(() => {
    if (!activeActivity) return [];
    return state.activityExpenses
      .filter((e) => e.activityId === activeActivity.id)
      .sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  }, [state.activityExpenses, activeActivity]);

  const handlePrintPdf = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Toolbar Kontrol Laporan (Tersembunyi saat Print PDF) */}
      <div className="surface-card rounded-3xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-2xl">
            <button
              type="button"
              onClick={() => setReportType('keuangan')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                reportType === 'keuangan'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-blue-700'
              }`}
            >
              Laporan Keuangan Periode
            </button>
            <button
              type="button"
              onClick={() => setReportType('kegiatan')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                reportType === 'kegiatan'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-blue-700'
              }`}
            >
              Laporan Per Kegiatan (RAB vs Realisasi)
            </button>
          </div>

          {reportType === 'keuangan' ? (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="text-slate-500">Dari:</span>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs"
                />
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-slate-500">Sampai:</span>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs"
                />
              </div>
              {(dateFrom || dateTo) && (
                <button
                  type="button"
                  onClick={() => {
                    setDateFrom('');
                    setDateTo('');
                  }}
                  className="text-xs text-blue-600 font-semibold hover:underline cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>
          ) : (
            <select
              value={activeActivity?.id || ''}
              onChange={(e) => setSelectedActivityId(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700"
            >
              {periodActivities.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nama}
                </option>
              ))}
            </select>
          )}
        </div>

        <button
          type="button"
          onClick={handlePrintPdf}
          className="px-5 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-md shadow-blue-600/20 transition-colors cursor-pointer inline-flex items-center gap-2 whitespace-nowrap shrink-0 self-start lg:self-auto"
        >
          <Printer className="w-4 h-4" />
          Ekspor / Cetak PDF
        </button>
      </div>

      {/* Lembar Laporan Cetak-Siap */}
      <div className="surface-card rounded-3xl p-6 sm:p-10 print-container bg-white">
        {/* Kop Resmi HMPS SI */}
        <div className="border-b-2 border-slate-900 pb-5 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-bold text-blue-700 tracking-wide">
              HIMPUNAN MAHASISWA PROGRAM STUDI SISTEM INFORMASI (HMPS SI)
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">
              {reportType === 'keuangan'
                ? 'Laporan Pertanggungjawaban Keuangan Kas'
                : 'Laporan Pertanggungjawaban Anggaran Kegiatan'}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              STMIK Syaikh Zainuddin NW Anjani · {selectedPeriod?.nama}
            </p>
          </div>
          <div className="text-xs text-slate-500 sm:text-right">
            <div>Tanggal Cetak: {formatDateID(getTodayISO())}</div>
            <div>
              Ketua Umum: <strong>{selectedPeriod?.ketuaUmum}</strong>
            </div>
            <div>
              Bendahara: <strong>{selectedPeriod?.bendahara}</strong>
            </div>
          </div>
        </div>

        {reportType === 'keuangan' ? (
          <div className="space-y-6">
            {/* Ringkasan Angka */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-100">
                <div className="text-xs font-semibold text-slate-500">
                  Total Kas Masuk
                </div>
                <div className="text-lg font-extrabold text-emerald-700 font-mono tabular-nums mt-1">
                  {formatRupiah(ledgerSummary.masuk)}
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                <div className="text-xs font-semibold text-slate-500">
                  Total Kas Keluar
                </div>
                <div className="text-lg font-extrabold text-rose-700 font-mono tabular-nums mt-1">
                  {formatRupiah(ledgerSummary.keluar)}
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-blue-600 text-white">
                <div className="text-xs font-medium text-blue-100">
                  Saldo Kas Akhir
                </div>
                <div className="text-lg font-extrabold font-mono tabular-nums mt-1">
                  {formatRupiah(ledgerSummary.saldo)}
                </div>
              </div>
            </div>

            {/* Tabel Mutasi Kas Lengkap */}
            <div className="overflow-x-auto border border-slate-200 rounded-2xl">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-slate-50 text-xs font-bold text-slate-700 border-b border-slate-200">
                    <th className="py-3 px-4">No</th>
                    <th className="py-3 px-4">Tanggal</th>
                    <th className="py-3 px-4">Uraian Transaksi</th>
                    <th className="py-3 px-4">Kategori</th>
                    <th className="py-3 px-4 text-right">Kas Masuk</th>
                    <th className="py-3 px-4 text-right">Kas Keluar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredLedger.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-8 text-center text-slate-400 text-xs"
                      >
                        Tidak ada transaksi pada rentang tanggal yang dipilih.
                      </td>
                    </tr>
                  ) : (
                    filteredLedger.map((tx, idx) => (
                      <tr key={tx.id}>
                        <td className="py-2.5 px-4 font-mono text-slate-500">
                          {idx + 1}
                        </td>
                        <td className="py-2.5 px-4 whitespace-nowrap font-mono text-slate-600">
                          {formatDateID(tx.tanggal)}
                        </td>
                        <td className="py-2.5 px-4">
                          <div className="font-semibold text-slate-900">
                            {tx.sumberAtauKeperluan}
                          </div>
                          {tx.keterangan && (
                            <div className="text-xs text-slate-500">
                              {tx.keterangan}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-slate-600">
                          {tx.kategori}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-emerald-700 font-semibold whitespace-nowrap">
                          {tx.tipe === 'masuk' ? formatRupiah(tx.nominal) : '—'}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-rose-700 font-semibold whitespace-nowrap">
                          {tx.tipe === 'keluar' ? formatRupiah(tx.nominal) : '—'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-50 font-bold border-t border-slate-200">
                    <td colSpan={4} className="py-3 px-4 text-right">
                      Jumlah Total Mutasi
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700 whitespace-nowrap">
                      {formatRupiah(ledgerSummary.masuk)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-rose-700 whitespace-nowrap">
                      {formatRupiah(ledgerSummary.keluar)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        ) : activeActivity && activityMetrics ? (
          <div className="space-y-6">
            {/* Info Kegiatan */}
            <div className="p-5 rounded-2xl bg-blue-50/60 border border-blue-100">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-blue-700">
                    {activeActivity.divisi} · Status: {activeActivity.status}
                  </div>
                  <h3 className="text-lg font-extrabold text-slate-900 mt-0.5">
                    {activeActivity.nama}
                  </h3>
                </div>
                <div className="text-xs text-slate-600 flex items-center gap-1.5">
                  <CalendarDays className="w-4 h-4 text-blue-600" />
                  <span>
                    {formatDateID(activeActivity.tanggal)} · PJ:{' '}
                    {activeActivity.penanggungJawab}
                  </span>
                </div>
              </div>
            </div>

            {/* Ringkasan RAB vs Realisasi */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-2xl border border-slate-200">
                <div className="text-xs text-slate-500">Total RAB</div>
                <div className="text-base font-extrabold text-slate-900 font-mono tabular-nums mt-1">
                  {formatRupiah(activityMetrics.totalRab)}
                </div>
              </div>
              <div className="p-3.5 rounded-2xl border border-slate-200">
                <div className="text-xs text-slate-500">Dana Dicairkan</div>
                <div className="text-base font-extrabold text-blue-700 font-mono tabular-nums mt-1">
                  {formatRupiah(activityMetrics.danaDicairkan)}
                </div>
              </div>
              <div className="p-3.5 rounded-2xl border border-slate-200">
                <div className="text-xs text-slate-500">Realisasi Pengeluaran</div>
                <div className="text-base font-extrabold text-indigo-700 font-mono tabular-nums mt-1">
                  {formatRupiah(activityMetrics.realisasiPengeluaran)}
                </div>
              </div>
              <div className="p-3.5 rounded-2xl border border-slate-200">
                <div className="text-xs text-slate-500">
                  Sisa Anggaran ({activityMetrics.serapanPersen}% terserap)
                </div>
                <div className="text-base font-extrabold text-emerald-700 font-mono tabular-nums mt-1">
                  {formatRupiah(activityMetrics.sisaAnggaranRab)}
                </div>
              </div>
            </div>

            {/* Tabel Rencana Anggaran Biaya */}
            <div>
              <h4 className="text-sm font-bold text-slate-900 mb-2 flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-blue-600" />
                A. Rincian Rencana Anggaran Biaya (RAB)
              </h4>
              <div className="overflow-x-auto border border-slate-200 rounded-2xl">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-slate-50 text-xs font-bold text-slate-700 border-b border-slate-200">
                      <th className="py-2.5 px-4">No</th>
                      <th className="py-2.5 px-4">Item Kebutuhan</th>
                      <th className="py-2.5 px-4 text-right">Volume</th>
                      <th className="py-2.5 px-4 text-right">Harga Satuan</th>
                      <th className="py-2.5 px-4 text-right">Total RAB</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {activeActivity.rabItems.map((item, idx) => (
                      <tr key={item.id}>
                        <td className="py-2.5 px-4 font-mono text-slate-500">
                          {idx + 1}
                        </td>
                        <td className="py-2.5 px-4 font-medium text-slate-900">
                          {item.namaItem}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                          {item.jumlah} {item.satuan}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                          {formatRupiah(item.hargaSatuan)}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono font-bold tabular-nums">
                          {formatRupiah(item.jumlah * item.hargaSatuan)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-50 font-bold border-t border-slate-200">
                      <td colSpan={4} className="py-2.5 px-4 text-right">
                        Total Anggaran RAB
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-blue-700">
                        {formatRupiah(activityMetrics.totalRab)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            {/* Tabel Realisasi & Bukti Nota */}
            <div>
              <h4 className="text-sm font-bold text-slate-900 mb-2">
                B. Realisasi Pengeluaran & Daftar Bukti Transaksi
              </h4>
              <div className="overflow-x-auto border border-slate-200 rounded-2xl">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-slate-50 text-xs font-bold text-slate-700 border-b border-slate-200">
                      <th className="py-2.5 px-4">No</th>
                      <th className="py-2.5 px-4">Tanggal</th>
                      <th className="py-2.5 px-4">Keperluan</th>
                      <th className="py-2.5 px-4">Bukti Nota</th>
                      <th className="py-2.5 px-4 text-right">Nominal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {activityExpenses.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="py-6 text-center text-xs text-slate-400"
                        >
                          Belum ada pengeluaran terealisasi pada kegiatan ini.
                        </td>
                      </tr>
                    ) : (
                      activityExpenses.map((exp, idx) => (
                        <tr key={exp.id}>
                          <td className="py-2.5 px-4 font-mono text-slate-500">
                            {idx + 1}
                          </td>
                          <td className="py-2.5 px-4 font-mono whitespace-nowrap">
                            {formatDateID(exp.tanggal)}
                          </td>
                          <td className="py-2.5 px-4 font-medium text-slate-900">
                            {exp.keperluan}
                          </td>
                          <td className="py-2.5 px-4">
                            {exp.buktiNotaDataUrl ? (
                              <img
                                src={exp.buktiNotaDataUrl}
                                alt={exp.keperluan}
                                referrerPolicy="no-referrer"
                                className="h-14 w-20 object-contain rounded-lg border border-slate-200 bg-slate-50"
                              />
                            ) : (
                              <span className="text-xs text-slate-400">
                                Tidak ada lampiran
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono font-bold tabular-nums whitespace-nowrap">
                            {formatRupiah(exp.nominal)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-50 font-bold border-t border-slate-200">
                      <td colSpan={4} className="py-2.5 px-4 text-right">
                        Total Realisasi Pengeluaran
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-blue-700">
                        {formatRupiah(activityMetrics.realisasiPengeluaran)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>
        ) : (
          <p className="text-sm text-slate-500 text-center py-8">
            Belum ada data kegiatan untuk ditampilkan.
          </p>
        )}

        {/* Blok Pengesahan Tanda Tangan */}
        <div className="mt-10 pt-6 border-t border-slate-200 grid grid-cols-2 gap-8 text-xs text-slate-700">
          <div className="text-center">
            <div>Mengetahui,</div>
            <div className="font-bold">Ketua Umum HMPS SI</div>
            <div className="h-16" />
            <div className="font-bold underline">{selectedPeriod?.ketuaUmum}</div>
          </div>
          <div className="text-center">
            <div>Anjani, {formatDateID(getTodayISO())}</div>
            <div className="font-bold">Bendahara Umum HMPS SI</div>
            <div className="h-16" />
            <div className="font-bold underline">{selectedPeriod?.bendahara}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
