import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CalendarDays,
  Check,
  ChevronDown,
  ClipboardList,
  FileCheck2,
  FileText,
  Home,
  LogOut,
  Menu,
  RotateCcw,
  Search,
  Trash2,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PageTab } from '../types/hmps';
import { formatRupiah, getInitials, getRoleLabel } from '../utils/format';
import { ThemeToggleButton } from './SharedUI';

const PAGE_TITLES: Record<PageTab, string> = {
  dashboard: 'Dashboard',
  kegiatan: 'Kegiatan & RAB',
  pengajuan: 'Pengajuan Dana',
  kas: 'Pencatatan Kas',
  organisasi: 'Anggota & Periode',
  laporan: 'Laporan Keuangan',
};

export function Layout({ children }: { children: React.ReactNode }) {
  const {
    state,
    isDemoMode,
    currentUser,
    isSuperAdmin,
    activeTab,
    setActiveTab,
    selectedPeriodId,
    selectedPeriod,
    setSelectedPeriodId,
    globalSearch,
    setGlobalSearch,
    periodFundRequests,
    logout,
    resetDemoData,
    clearAllData,
    clearModalOpen,
    setClearModalOpen,
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [periodMenuOpen, setPeriodMenuOpen] = useState(false);
  const [clearLoading, setClearLoading] = useState(false);
  const periodMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!periodMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        periodMenuRef.current &&
        !periodMenuRef.current.contains(e.target as Node)
      ) {
        setPeriodMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [periodMenuOpen]);

  const firstName = currentUser?.nama.split(' ')[0] || 'Pengurus';

  const pendingAccountCount = useMemo(
    () =>
      isSuperAdmin
        ? state.users.filter((u) => u.status === 'Menunggu' && u.role !== 'admin').length
        : 0,
    [isSuperAdmin, state.users]
  );

  const navItems = useMemo(() => {
    const role = currentUser?.role;
    const all: { id: PageTab; label: string; icon: React.ReactNode; visible: boolean; badge?: number }[] = [
      {
        id: 'dashboard',
        label: 'Dashboard',
        icon: <Home className="w-4 h-4" />,
        visible: true,
      },
      {
        id: 'kegiatan',
        label: 'Kegiatan & RAB',
        icon: <CalendarDays className="w-4 h-4" />,
        visible: true,
      },
      {
        id: 'pengajuan',
        label: 'Pengajuan Dana',
        icon: <FileCheck2 className="w-4 h-4" />,
        visible: role !== 'anggota',
        badge:
          role === 'ketua_umum'
            ? periodFundRequests.filter((r) => r.status === 'Menunggu').length
            : role === 'bendahara'
              ? periodFundRequests.filter((r) => r.status === 'Disetujui').length
              : undefined,
      },
      {
        id: 'kas',
        label: 'Pencatatan Kas',
        icon: <Wallet className="w-4 h-4" />,
        visible: role !== 'anggota',
      },
      {
        id: 'organisasi',
        label: 'Anggota & Periode',
        icon: <Users className="w-4 h-4" />,
        visible: true,
        badge: isSuperAdmin && pendingAccountCount > 0 ? pendingAccountCount : undefined,
      },
      {
        id: 'laporan',
        label: 'Laporan PDF',
        icon: <FileText className="w-4 h-4" />,
        visible: true,
      },
    ];
    return all.filter((item) => item.visible);
  }, [currentUser, periodFundRequests, isSuperAdmin, pendingAccountCount]);

  const notifications = useMemo(() => {
    const list: { id: string; title: string; detail: string; targetTab: PageTab }[] = [];
    const waiting = periodFundRequests.filter((r) => r.status === 'Menunggu');
    const approved = periodFundRequests.filter((r) => r.status === 'Disetujui');

    if (isSuperAdmin) {
      state.users
        .filter((u) => u.status === 'Menunggu' && u.role !== 'admin')
        .forEach((u) => {
          list.push({
            id: `pending-user-${u.id}`,
            title: `Persetujuan Akun: ${u.nama}`,
            detail: `${u.email} · Menunggu persetujuan Admin`,
            targetTab: 'organisasi',
          });
        });
    }

    if (currentUser?.role === 'ketua_umum') {
      waiting.forEach((r) => {
        list.push({
          id: r.id,
          title: `Menunggu Persetujuan: ${r.activityNama}`,
          detail: `Pengaju ${r.pengajuNama} · ${formatRupiah(r.totalNominal)}`,
          targetTab: 'pengajuan',
        });
      });
    } else if (currentUser?.role === 'bendahara') {
      approved.forEach((r) => {
        list.push({
          id: r.id,
          title: `Siap Dicairkan: ${r.activityNama}`,
          detail: `Disetujui Ketua Umum · ${formatRupiah(r.totalNominal)}`,
          targetTab: 'pengajuan',
        });
      });
    } else {
      periodFundRequests.slice(0, 3).forEach((r) => {
        list.push({
          id: r.id,
          title: `${r.activityNama}`,
          detail: `Status: ${r.status} · ${formatRupiah(r.totalNominal)}`,
          targetTab: currentUser?.role === 'anggota' ? 'kegiatan' : 'pengajuan',
        });
      });
    }
    return list;
  }, [periodFundRequests, currentUser, isSuperAdmin, state.users]);

  const handleSelectNav = (tab: PageTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  const sidebarContent = (
    <div className="h-full flex flex-col justify-between p-5">
      <div>
        {/* Profil Avatar Bulat + Sapaan sesuai referensi desain */}
        <div className="flex flex-col items-center text-center pt-2 pb-6">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-600 to-sky-400 p-1 shadow-lg shadow-blue-600/20 mb-3">
            <div className="w-full h-full rounded-full bg-white dark:bg-slate-900 flex items-center justify-center text-xl font-extrabold text-blue-700 dark:text-blue-400 font-display">
              {getInitials(currentUser?.nama || 'HM')}
            </div>
          </div>
          <div className="text-base font-bold text-slate-900 dark:text-slate-100">
            Halo, {firstName}!
          </div>
          <div className="text-xs font-medium text-blue-700 dark:text-blue-400 mt-0.5">
            {currentUser ? getRoleLabel(currentUser.role) : ''}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            HMPS Sistem Informasi
          </div>
        </div>

        {/* Menu Navigasi */}
        <nav className="space-y-1.5" aria-label="Navigasi utama">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectNav(item.id)}
                className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-2xl text-sm font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'nav-item-active text-blue-700 dark:text-blue-400'
                    : 'text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-300 hover:bg-white/60 dark:hover:bg-slate-800/60'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${
                      isActive
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'bg-blue-100/80 dark:bg-slate-800 text-blue-700 dark:text-blue-300'
                    }`}
                  >
                    {item.icon}
                  </span>
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="px-2 py-0.5 rounded-lg bg-blue-600 text-white text-[11px] font-bold font-mono tabular-nums shrink-0">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Kartu Bawah Sidebar: Periode Kepengurusan & Aksi Cepat (terinspirasi kartu bawah di referensi desain) */}
      <div className="mt-6 rounded-2xl bg-gradient-to-br from-blue-600 to-blue-700 text-white p-4 shadow-lg shadow-blue-700/20">
        <div className="flex items-center gap-2.5 mb-2">
          <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
            <ClipboardList className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] text-blue-100 font-medium">
              Arsip & Periode
            </div>
            <div className="text-xs font-bold truncate">HMPS SI</div>
          </div>
        </div>

        <div ref={periodMenuRef} className="relative mt-1 mb-3">
          <button
            id="sidebar-period-select"
            type="button"
            aria-haspopup="listbox"
            aria-expanded={periodMenuOpen}
            aria-label="Pilih Periode Kepengurusan"
            onClick={() => setPeriodMenuOpen((prev) => !prev)}
            className="w-full px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-semibold text-white text-left flex items-center justify-between gap-2 transition-colors focus:outline-none focus:bg-blue-800 cursor-pointer"
          >
            <span className="whitespace-normal break-words leading-snug">
              {selectedPeriod
                ? `${selectedPeriod.nama} ${selectedPeriod.status === 'aktif' ? '(Aktif)' : '(Arsip)'}`
                : 'Belum ada periode'}
            </span>
            <ChevronDown
              className={`w-4 h-4 shrink-0 text-white/85 transition-transform ${
                periodMenuOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {periodMenuOpen && state.periods.length > 0 && (
            <div
              role="listbox"
              aria-labelledby="sidebar-period-select"
              className="absolute bottom-full left-0 right-0 mb-1.5 bg-white dark:bg-slate-900 rounded-xl border border-blue-100 dark:border-slate-700 shadow-xl p-1.5 z-50 max-h-56 overflow-y-auto space-y-1"
            >
              {state.periods.map((p) => {
                const isSelected = p.id === selectedPeriod?.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      setSelectedPeriodId(p.id);
                      setPeriodMenuOpen(false);
                    }}
                    className={`w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-start justify-between gap-2 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-blue-50 dark:bg-blue-500/20 text-blue-800 dark:text-blue-300 font-bold'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium'
                    }`}
                  >
                    <span className="whitespace-normal break-words leading-snug">
                      {p.nama} {p.status === 'aktif' ? '(Aktif)' : '(Arsip)'}
                    </span>
                    {isSelected && (
                      <Check className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => void logout()}
          className="w-full py-2 px-3 rounded-xl bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-slate-800 text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <LogOut className="w-3.5 h-3.5" />
          {isDemoMode ? 'Keluar dari Demo' : 'Keluar / Ganti Akun'}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F4F8FD] dark:bg-[#0B1120] flex flex-col transition-colors duration-200 print:block print:min-h-0 print:bg-white">
      {isDemoMode && (
        <div className="bg-blue-700 text-white px-4 sm:px-8 py-2.5 border-b border-blue-800/40 no-print">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium min-w-0">
              <span className="px-2.5 py-0.5 rounded-lg bg-amber-400 text-slate-950 text-[11px] font-extrabold tracking-wider uppercase shrink-0">
                MODE DEMO
              </span>
              <span className="text-blue-50 truncate">
                Simulasi sebagai{' '}
                <strong className="text-white">
                  {currentUser ? getRoleLabel(currentUser.role) : ''}
                </strong>{' '}
                (data lokal terpisah dari Firestore)
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={resetDemoData}
                className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Demo
              </button>
              <button
                type="button"
                onClick={() => void logout()}
                className="px-3.5 py-1.5 rounded-xl bg-white text-blue-700 hover:bg-blue-50 text-xs font-bold shadow-xs transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                Keluar dari Demo
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex-1 flex min-w-0 print:block">
        {/* Sidebar Desktop */}
        <aside className="hidden lg:block w-64 shrink-0 sidebar-shell sticky top-0 h-screen overflow-y-auto no-print">
          {sidebarContent}
        </aside>

      {/* Drawer Sidebar Mobile */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex no-print"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div className="fixed inset-0 bg-slate-900/40 dark:bg-slate-950/70 backdrop-blur-xs" />
          <aside
            className="relative w-72 max-w-[85vw] h-full sidebar-shell overflow-y-auto z-10 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute top-4 right-4 p-2 rounded-xl bg-white/80 dark:bg-slate-800/90 text-slate-600 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              aria-label="Tutup menu"
            >
              <X className="w-5 h-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Area Konten Utama */}
      <div className="flex-1 min-w-0 flex flex-col print:block">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-30 bg-[#F4F8FD]/90 dark:bg-[#0B1120]/90 backdrop-blur-md border-b border-blue-100/80 dark:border-slate-800 px-4 sm:px-8 py-4 no-print transition-colors">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-blue-100 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:text-blue-700 dark:hover:text-blue-400 shadow-xs cursor-pointer"
                aria-label="Buka menu navigasi"
              >
                <Menu className="w-5 h-5" />
              </button>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight truncate">
                {PAGE_TITLES[activeTab]}
              </h1>
            </div>

            {/* Pencarian Tengah */}
            <div className="hidden md:flex flex-1 max-w-md mx-4">
              <div className="relative w-full">
                <Search className="w-4 h-4 text-slate-400 dark:text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  placeholder="Cari kegiatan, divisi, pengajuan, atau kas..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-blue-100 dark:border-slate-700 text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 shadow-xs focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-400 transition-all"
                />
              </div>
            </div>

            {/* Kontrol Kanan: Tema, Notifikasi & Ganti Peran Cepat */}
            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0 relative">
              <ThemeToggleButton />

              {/* Tombol Notifikasi */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen((prev) => !prev);
                    setAccountMenuOpen(false);
                  }}
                  className="relative w-10 h-10 rounded-2xl bg-white dark:bg-slate-800/90 border border-blue-100 dark:border-slate-700 text-slate-600 dark:text-slate-200 hover:text-blue-700 dark:hover:text-blue-400 hover:border-blue-200 dark:hover:border-slate-600 flex items-center justify-center shadow-xs transition-colors cursor-pointer"
                  aria-label="Notifikasi"
                >
                  <Bell className="w-4 h-4" />
                  {notifications.length > 0 && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center font-mono tabular-nums shadow-xs">
                      {notifications.length}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-900 rounded-2xl border border-blue-100 dark:border-slate-700 shadow-xl p-3 z-40">
                    <div className="flex items-center justify-between px-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                      <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        Notifikasi Tugas & Pengajuan
                      </span>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                      >
                        Tutup
                      </button>
                    </div>
                    <div className="mt-2 space-y-1.5 max-h-72 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <p className="text-xs text-slate-500 dark:text-slate-400 p-3 text-center">
                          Tidak ada pemberitahuan mendesak saat ini.
                        </p>
                      ) : (
                        notifications.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              setActiveTab(n.targetTab);
                              setNotifOpen(false);
                            }}
                            className="w-full text-left p-2.5 rounded-xl hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                          >
                            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 line-clamp-1">
                              {n.title}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                              {n.detail}
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Tombol Ganti Akun / Profil Cepat */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setAccountMenuOpen((prev) => !prev);
                    setNotifOpen(false);
                  }}
                  className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-2xl bg-white dark:bg-slate-800/90 border border-blue-100 dark:border-slate-700 hover:border-blue-200 dark:hover:border-slate-600 shadow-xs transition-colors cursor-pointer"
                >
                  <div className="w-7 h-7 rounded-xl bg-blue-600 text-white text-xs font-bold flex items-center justify-center">
                    {getInitials(currentUser?.nama || 'HM')}
                  </div>
                  <span className="hidden sm:inline text-xs font-semibold text-slate-700 dark:text-slate-200 max-w-[120px] truncate">
                    {currentUser ? getRoleLabel(currentUser.role) : ''}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                </button>

                {accountMenuOpen && (
                  <div className="absolute right-0 mt-2 w-72 bg-white dark:bg-slate-900 rounded-2xl border border-blue-100 dark:border-slate-700 shadow-xl p-3 z-40">
                    <div className="px-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                        {currentUser?.nama}
                      </div>
                      <div className="text-[11px] text-blue-700 dark:text-blue-400 font-semibold truncate mt-0.5">
                        {currentUser ? getRoleLabel(currentUser.role) : ''}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {currentUser?.jabatan} · {currentUser?.email}
                      </div>
                    </div>

                    <div className="mt-2 pt-1 space-y-1.5">
                      {isSuperAdmin && (
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              resetDemoData();
                              setAccountMenuOpen(false);
                            }}
                            className="py-1.5 px-2.5 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Muat Contoh
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setClearModalOpen(true);
                              setAccountMenuOpen(false);
                            }}
                            className="py-1.5 px-2.5 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-50/70 dark:bg-rose-500/15 hover:bg-rose-100 dark:hover:bg-rose-500/25 flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Bersihkan
                          </button>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => void logout()}
                        className="w-full py-1.5 px-2.5 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        {isDemoMode ? 'Keluar dari Demo' : 'Keluar'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Search Bar Mobile */}
          <div className="mt-3 md:hidden">
            <div className="relative w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Cari kegiatan, pengajuan, kas..."
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-blue-100 dark:border-slate-700 text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/25"
              />
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto print:p-0 print:max-w-none print:m-0">
          {children}
        </main>
      </div>
      </div>

      {/* Modal Bersihkan Data Dummy / Operasional (Khusus Admin Utama) */}
      {isSuperAdmin && clearModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 dark:bg-slate-950/75 backdrop-blur-xs p-4 no-print"
          onClick={() => {
            if (!clearLoading) setClearModalOpen(false);
          }}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full p-6 shadow-2xl border border-blue-100 dark:border-slate-700"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                    Bersihkan Data Aplikasi
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Khusus Admin Utama
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={clearLoading}
                onClick={() => setClearModalOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
              Pilih cakupan pembersihan database Firestore. Akun pengguna dan
              peran yang sudah diatur tidak akan ikut terhapus, dan data contoh
              tidak akan dimuat ulang otomatis saat halaman dimuat ulang.
            </p>

            <div className="space-y-2.5">
              <button
                type="button"
                disabled={clearLoading}
                onClick={async () => {
                  setClearLoading(true);
                  const ok = await clearAllData('dummy_only');
                  setClearLoading(false);
                  if (ok) setClearModalOpen(false);
                }}
                className="w-full text-left p-3.5 rounded-2xl border border-blue-200 dark:border-blue-500/30 bg-blue-50/60 dark:bg-blue-500/10 hover:bg-blue-100/70 dark:hover:bg-blue-500/20 transition-colors cursor-pointer disabled:opacity-50"
              >
                <div className="text-xs font-bold text-blue-900 dark:text-blue-300">
                  {clearLoading ? 'Sedang membersihkan...' : 'Hapus Hanya Data Contoh (Dummy)'}
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                  Menghapus semua data bawaan contoh sambil tetap menyimpan data asli
                  yang sudah Anda buat.
                </div>
              </button>

              <button
                type="button"
                disabled={clearLoading}
                onClick={async () => {
                  setClearLoading(true);
                  const ok = await clearAllData('all_data');
                  setClearLoading(false);
                  if (ok) setClearModalOpen(false);
                }}
                className="w-full text-left p-3.5 rounded-2xl border border-rose-200 dark:border-rose-500/30 bg-rose-50/60 dark:bg-rose-500/10 hover:bg-rose-100/70 dark:hover:bg-rose-500/20 transition-colors cursor-pointer disabled:opacity-50"
              >
                <div className="text-xs font-bold text-rose-800 dark:text-rose-300">
                  {clearLoading ? 'Sedang mengosongkan...' : 'Kosongkan Seluruh Data Operasional'}
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                  Menghapus semua periode, anggota, kegiatan, pengajuan dana, kas,
                  dan nota agar mulai benar-benar dari nol.
                </div>
              </button>
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                disabled={clearLoading}
                onClick={() => setClearModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
