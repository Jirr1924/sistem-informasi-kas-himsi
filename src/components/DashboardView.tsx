import React, { useMemo } from 'react';
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  FileCheck2,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  formatRupiah,
  formatShortDateID,
  getRoleLabel,
} from '../utils/format';
import {
  AllocationDonutChart,
  AllocationSlice,
  MonthlyCashBarChart,
  MonthlyCashPoint,
} from './Charts';
import { RequestStatusLabel } from './SharedUI';

export function DashboardView() {
  const {
    currentUser,
    selectedPeriod,
    setActiveTab,
    periodCashTransactions,
    periodActivities,
    periodFundRequests,
    totalKasMasuk,
    totalKasKeluar,
    saldoKas,
    getActivityMetrics,
    globalSearch,
  } = useApp();

  const monthlyCashData = useMemo<MonthlyCashPoint[]>(() => {
    const map = new Map<string, { masuk: number; keluar: number }>();
    periodCashTransactions.forEach((tx) => {
      const monthKey = tx.tanggal?.trim().slice(0, 7); // YYYY-MM
      if (!monthKey || !/^\d{4}-\d{2}$/.test(monthKey)) return;
      const curr = map.get(monthKey) || { masuk: 0, keluar: 0 };
      if (tx.tipe === 'masuk') curr.masuk += tx.nominal;
      else curr.keluar += tx.nominal;
      map.set(monthKey, curr);
    });

    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([monthKey, val]) => ({
        monthKey,
        masuk: val.masuk,
        keluar: val.keluar,
      }));
  }, [periodCashTransactions]);

  const allocationSlices = useMemo<AllocationSlice[]>(() => {
    const colors = ['#2563eb', '#0ea5e9', '#38bdf8', '#6366f1', '#93c5fd'];
    const map = new Map<string, number>();

    periodCashTransactions
      .filter((t) => t.tipe === 'keluar')
      .forEach((t) => {
        const key = t.activityNama || t.kategori;
        map.set(key, (map.get(key) || 0) + t.nominal);
      });

    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([label, amount], idx) => ({
        label,
        amount,
        color: colors[idx % colors.length],
      }));
  }, [periodCashTransactions]);

  const filteredRequests = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return periodFundRequests
      .filter((r) => {
        if (!q) return true;
        return (
          r.activityNama.toLowerCase().includes(q) ||
          r.divisi.toLowerCase().includes(q) ||
          r.pengajuNama.toLowerCase().includes(q) ||
          r.status.toLowerCase().includes(q)
        );
      })
      .slice(0, 4);
  }, [periodFundRequests, globalSearch]);

  const featuredActivities = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    const limit = currentUser?.role === 'anggota' ? 6 : 3;
    return periodActivities
      .filter((a) => {
        if (!q) return true;
        return (
          a.nama.toLowerCase().includes(q) ||
          a.divisi.toLowerCase().includes(q)
        );
      })
      .slice(0, limit);
  }, [periodActivities, globalSearch, currentUser?.role]);

  const waitingCount = periodFundRequests.filter(
    (r) => r.status === 'Menunggu'
  ).length;
  const approvedReadyCount = periodFundRequests.filter(
    (r) => r.status === 'Disetujui'
  ).length;

  const primaryCta = (() => {
    switch (currentUser?.role) {
      case 'bendahara':
        return {
          label: 'Catat Kas & Pencairan',
          action: () => setActiveTab('kas'),
        };
      case 'ketua_umum':
        return {
          label: `Tinjau Pengajuan (${waitingCount})`,
          action: () => setActiveTab('pengajuan'),
        };
      case 'ketua_panitia':
        return {
          label: 'Kelola Kegiatan & RAB',
          action: () => setActiveTab('kegiatan'),
        };
      case 'admin':
        return {
          label: 'Kelola Pengurus & Periode',
          action: () => setActiveTab('organisasi'),
        };
      default:
        return {
          label: 'Lihat Laporan PDF',
          action: () => setActiveTab('laporan'),
        };
    }
  })();

  const firstName = currentUser?.nama.split(' ')[0] || 'Pengurus';

  return (
    <div className="space-y-6">
      {/* Banner Selamat Datang */}
      <section className="surface-soft-blue rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="max-w-xl">
          <p className="text-xs font-semibold text-blue-700 dark:text-blue-400 mb-1.5">
            {selectedPeriod?.nama || 'Periode Aktif'} ·{' '}
            {currentUser ? getRoleLabel(currentUser.role) : ''}
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight text-balance">
            Selamat Datang, {firstName}!
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
            Pantau arus kas masuk dan keluar, status pengajuan dana divisi, serta
            realisasi anggaran kegiatan HMPS SI secara terpusat dan transparan.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={primaryCta.action}
              className="px-5 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-md shadow-blue-600/20 transition-colors cursor-pointer inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <span>{primaryCta.label}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            {currentUser?.role !== 'anggota' && (
              <button
                type="button"
                onClick={() => setActiveTab('laporan')}
                className="px-4 py-2.5 rounded-2xl bg-white/90 dark:bg-slate-800/90 hover:bg-white dark:hover:bg-slate-800 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-slate-700 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Buka Laporan PDF
              </button>
            )}
          </div>
        </div>

        {/* Ilustrasi Ringan Tema Biru-Putih */}
        <div className="hidden sm:flex items-center justify-center shrink-0">
          <svg
            width="210"
            height="148"
            viewBox="0 0 210 148"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <rect
              x="16"
              y="22"
              width="178"
              height="108"
              rx="22"
              className="fill-white/90 dark:fill-slate-900/90 stroke-blue-200 dark:stroke-blue-500/40"
              strokeWidth="2"
            />
            <rect x="34" y="40" width="68" height="10" rx="5" className="fill-blue-100 dark:fill-slate-800" />
            <rect x="34" y="58" width="44" height="8" rx="4" className="fill-blue-50 dark:fill-slate-800/70" />
            <rect x="34" y="84" width="18" height="30" rx="7" fill="#93C5FD" />
            <rect x="60" y="72" width="18" height="42" rx="7" fill="#3B82F6" />
            <rect x="86" y="60" width="18" height="54" rx="7" fill="#1D4ED8" />
            <rect x="112" y="78" width="18" height="36" rx="7" fill="#38BDF8" />
            <rect
              x="140"
              y="42"
              width="42"
              height="42"
              rx="14"
              fill="#2563EB"
            />
            <path
              d="M153 63L158.5 68.5L170 57"
              stroke="#FFFFFF"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <rect x="142" y="94" width="38" height="8" rx="4" className="fill-blue-200 dark:fill-slate-700" />
            <rect x="148" y="107" width="26" height="6" rx="3" className="fill-sky-100 dark:fill-slate-800" />
          </svg>
        </div>
      </section>

      {/* 4 Kartu KPI */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Saldo Kas */}
        <div className="surface-card rounded-3xl p-5 bg-gradient-to-br from-white to-blue-50/70 dark:from-slate-900 dark:to-blue-950/35">
          <div className="w-10 h-10 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-sm shadow-blue-600/20 mb-4">
            <Wallet className="w-5 h-5" />
          </div>
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Saldo Kas Terkini
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 font-mono tabular-nums mt-1">
            {formatRupiah(saldoKas)}
          </div>
          <div className="text-xs text-blue-700 dark:text-blue-400 font-medium mt-2">
            Terhitung otomatis (Masuk − Keluar)
          </div>
        </div>

        {/* Kas Masuk */}
        <div className="surface-card rounded-3xl p-5 bg-gradient-to-br from-white to-sky-50/70 dark:from-slate-900 dark:to-sky-950/35">
          <div className="w-10 h-10 rounded-2xl bg-sky-500 text-white flex items-center justify-center shadow-sm shadow-sky-500/20 mb-4">
            <ArrowDownLeft className="w-5 h-5" />
          </div>
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Total Kas Masuk
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 font-mono tabular-nums mt-1">
            {formatRupiah(totalKasMasuk)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-2">
            {periodCashTransactions.filter((t) => t.tipe === 'masuk').length}{' '}
            transaksi pemasukan
          </div>
        </div>

        {/* Kas Keluar */}
        <div className="surface-card rounded-3xl p-5 bg-gradient-to-br from-white to-indigo-50/60 dark:from-slate-900 dark:to-indigo-950/35">
          <div className="w-10 h-10 rounded-2xl bg-indigo-500 text-white flex items-center justify-center shadow-sm shadow-indigo-500/20 mb-4">
            <ArrowUpRight className="w-5 h-5" />
          </div>
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Total Kas Keluar
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 font-mono tabular-nums mt-1">
            {formatRupiah(totalKasKeluar)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-2">
            {periodCashTransactions.filter((t) => t.tipe === 'keluar').length}{' '}
            transaksi pengeluaran
          </div>
        </div>

        {/* Pengajuan / Kegiatan */}
        <div className="surface-card rounded-3xl p-5 bg-gradient-to-br from-white to-cyan-50/70 dark:from-slate-900 dark:to-cyan-950/35">
          <div className="w-10 h-10 rounded-2xl bg-cyan-600 text-white flex items-center justify-center shadow-sm shadow-cyan-600/20 mb-4">
            {currentUser?.role === 'anggota' ? (
              <CalendarDays className="w-5 h-5" />
            ) : (
              <FileCheck2 className="w-5 h-5" />
            )}
          </div>
          {currentUser?.role === 'anggota' ? (
            <>
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Kegiatan Dipublikasikan
              </div>
              <div className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 font-mono tabular-nums mt-1">
                {periodActivities.length}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                {periodActivities.filter((a) => a.status === 'Berjalan').length}{' '}
                kegiatan sedang berjalan
              </div>
            </>
          ) : (
            <>
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Antrean Pengajuan Dana
              </div>
              <div className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 font-mono tabular-nums mt-1">
                {waitingCount + approvedReadyCount}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                {waitingCount} menunggu · {approvedReadyCount} siap dicairkan
              </div>
            </>
          )}
        </div>
      </section>

      {/* Grafik Arus Kas & Alokasi Pengeluaran */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 surface-card rounded-3xl p-6">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Arus Kas Masuk vs Keluar
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Rekapitulasi per bulan pada {selectedPeriod?.nama}
              </p>
            </div>
            <span className="text-xs font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-500/15 px-3 py-1.5 rounded-xl">
              Per Bulan
            </span>
          </div>
          <MonthlyCashBarChart data={monthlyCashData} />
        </div>

        <div className="lg:col-span-5 surface-card rounded-3xl p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Distribusi Kas Keluar
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Berdasarkan kegiatan dan operasional
              </p>
            </div>
          </div>
          <AllocationDonutChart slices={allocationSlices} />
        </div>
      </section>

      {/* Daftar Pengajuan Terbaru & Serapan Anggaran Kegiatan */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Pengajuan Dana Terbaru (disembunyikan untuk peran Anggota) */}
        {currentUser?.role !== 'anggota' && (
          <div className="lg:col-span-6 surface-card rounded-3xl p-6">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Pengajuan Dana Terbaru
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Pantauan status persetujuan dan pencairan dana
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('pengajuan')}
                className="px-3 py-1.5 rounded-xl border border-blue-200 dark:border-slate-700 text-xs font-semibold text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Lihat Semua
              </button>
            </div>

            <div className="space-y-3">
              {filteredRequests.length === 0 ? (
                <p className="text-sm text-slate-400 dark:text-slate-500 py-8 text-center">
                  Belum ada pengajuan dana yang sesuai pencarian.
                </p>
              ) : (
                filteredRequests.map((req) => (
                  <div
                    key={req.id}
                    className="p-3.5 rounded-2xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-blue-200 dark:hover:border-blue-500/40 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                        {req.activityNama}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-1.5">
                        <span>{req.divisi}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatShortDateID(req.tanggalPengajuan)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                          {formatRupiah(req.totalNominal)}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <RequestStatusLabel status={req.status} />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Realisasi & Serapan Anggaran Kegiatan */}
        <div
          className={`${
            currentUser?.role === 'anggota' ? 'lg:col-span-12' : 'lg:col-span-6'
          } surface-card rounded-3xl p-6`}
        >
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Realisasi Anggaran Kegiatan
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Perbandingan RAB terhadap realisasi pengeluaran
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('kegiatan')}
              className="px-3 py-1.5 rounded-xl border border-blue-200 dark:border-slate-700 text-xs font-semibold text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Detail RAB
            </button>
          </div>

          <div
            className={
              currentUser?.role === 'anggota' && featuredActivities.length > 0
                ? 'grid grid-cols-1 md:grid-cols-2 gap-4'
                : 'space-y-4'
            }
          >
            {featuredActivities.length === 0 ? (
              <p className="text-sm text-slate-400 dark:text-slate-500 py-8 text-center">
                Belum ada kegiatan terdaftar pada periode ini.
              </p>
            ) : (
              featuredActivities.map((act) => {
                const m = getActivityMetrics(act.id);
                return (
                  <div
                    key={act.id}
                    className="p-4 rounded-2xl bg-blue-50/40 dark:bg-slate-800/60 border border-blue-100 dark:border-slate-700/80"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                          {act.nama}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {act.divisi} · {formatShortDateID(act.tanggal)}
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 dark:text-blue-400 font-mono tabular-nums shrink-0">
                        <TrendingUp className="w-3.5 h-3.5" />
                        {m.serapanPersen}%
                      </span>
                    </div>

                    <div className="mt-3 w-full h-2.5 bg-blue-100 dark:bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-blue-600 to-sky-400 rounded-full transition-all duration-300"
                        style={{ width: `${m.serapanPersen}%` }}
                      />
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
                      <span>
                        Realisasi:{' '}
                        <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                          {formatRupiah(m.realisasiPengeluaran)}
                        </strong>
                      </span>
                      <span>
                        Total RAB:{' '}
                        <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                          {formatRupiah(m.totalRab)}
                        </strong>
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
