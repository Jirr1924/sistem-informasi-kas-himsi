import React, { useMemo, useState } from 'react';
import {
  CalendarRange,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  Layers,
  Plus,
  RotateCcw,
  Shield,
  ShieldOff,
  Trash2,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../firebase';
import {
  AccountStatus,
  Division,
  Member,
  Period,
  Role,
  UserAccount,
} from '../types/hmps';
import { getRoleLabel } from '../utils/format';
import { ConfirmDialog } from './SharedUI';

export function OrganizationView() {
  const {
    state,
    currentUser,
    isSuperAdmin,
    selectedPeriodId,
    periodMembers,
    saveDivision,
    deleteDivision,
    saveMember,
    deleteMember,
    savePeriod,
    activatePeriod,
    deletePeriod,
    saveUser,
    toggleUserRole,
    updateUserStatus,
    setClearModalOpen,
    globalSearch,
    addToast,
  } = useApp();

  const isAdmin = isSuperAdmin;
  const [subTab, setSubTab] = useState<'anggota' | 'divisi' | 'periode' | 'pengguna'>(
    'anggota'
  );
  const [confirmTarget, setConfirmTarget] = useState<{
    type: 'member' | 'period' | 'division';
    id: string;
    label: string;
  } | null>(null);

  // Modal Anggota
  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [editMemberId, setEditMemberId] = useState<string | undefined>(undefined);
  const [mNim, setMNim] = useState('');
  const [mNama, setMNama] = useState('');
  const [mAngkatan, setMAngkatan] = useState('2025');
  const [mDivisi, setMDivisi] = useState('');
  const [mJabatan, setMJabatan] = useState('Anggota');
  const [mStatus, setMStatus] = useState<'Aktif' | 'Nonaktif'>('Aktif');
  const [mKontak, setMKontak] = useState('');

  // Modal Divisi (Admin)
  const [divisionModalOpen, setDivisionModalOpen] = useState(false);
  const [editDivisionId, setEditDivisionId] = useState<string | undefined>(undefined);
  const [dNama, setDNama] = useState('');
  const [dDeskripsi, setDDeskripsi] = useState('');
  const [divisionSelectTarget, setDivisionSelectTarget] = useState<
    'member' | 'user' | null
  >(null);

  // Modal Periode
  const [periodModalOpen, setPeriodModalOpen] = useState(false);
  const [editPeriodId, setEditPeriodId] = useState<string | undefined>(undefined);
  const [pNama, setPNama] = useState('');
  const [pMulai, setPMulai] = useState(2026);
  const [pSelesai, setPSelesai] = useState(2027);
  const [pKetum, setPKetum] = useState('');
  const [pBendahara, setPBendahara] = useState('');
  const [pStatus, setPStatus] = useState<'aktif' | 'arsip'>('arsip');

  // Modal Pengguna (Admin)
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editUserId, setEditUserId] = useState<string | undefined>(undefined);
  const [uNama, setUNama] = useState('');
  const [uEmail, setUEmail] = useState('');
  const [uNim, setUNim] = useState('');
  const [uRole, setURole] = useState<Role>('anggota');
  const [uDivisi, setUDivisi] = useState('');
  const [uJabatan, setUJabatan] = useState('');
  const [uStatus, setUStatus] = useState<AccountStatus>('Aktif');

  const isProtectedAdmin = (u?: UserAccount | null) =>
    Boolean(
      u &&
        (u.id === currentUser?.id ||
          u.role === 'admin' ||
          u.email === BOOTSTRAPPED_ADMIN_EMAIL)
    );

  const pendingUsers = useMemo(
    () =>
      state.users.filter(
        (u) => u.status === 'Menunggu' && !isProtectedAdmin(u)
      ),
    [state.users, currentUser?.id]
  );

  const filteredMembers = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return periodMembers.filter((m) => {
      if (!q) return true;
      return (
        m.nama.toLowerCase().includes(q) ||
        m.nim.toLowerCase().includes(q) ||
        m.divisi.toLowerCase().includes(q) ||
        m.jabatan.toLowerCase().includes(q)
      );
    });
  }, [periodMembers, globalSearch]);

  const filteredUsers = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return state.users.filter((u) => {
      if (!q) return true;
      return (
        u.nama.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.status.toLowerCase().includes(q) ||
        getRoleLabel(u.role).toLowerCase().includes(q)
      );
    });
  }, [state.users, globalSearch]);

  const filteredDivisions = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return state.divisions.filter((d) => {
      if (!q) return true;
      return (
        d.nama.toLowerCase().includes(q) ||
        (d.deskripsi || '').toLowerCase().includes(q)
      );
    });
  }, [state.divisions, globalSearch]);

  const openDivisionModal = (
    d?: Division,
    selectTarget: 'member' | 'user' | null = null
  ) => {
    setDivisionSelectTarget(selectTarget);
    if (d) {
      setEditDivisionId(d.id);
      setDNama(d.nama);
      setDDeskripsi(d.deskripsi || '');
    } else {
      setEditDivisionId(undefined);
      setDNama('');
      setDDeskripsi('');
    }
    setDivisionModalOpen(true);
  };

  const handleSubmitDivision = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = dNama.trim();
    const ok = saveDivision({
      id: editDivisionId,
      nama: trimmedName,
      deskripsi: dDeskripsi.trim(),
    });
    if (ok) {
      if (divisionSelectTarget === 'member') {
        setMDivisi(trimmedName);
      } else if (divisionSelectTarget === 'user') {
        setUDivisi(trimmedName);
      }
      setDivisionModalOpen(false);
      setDivisionSelectTarget(null);
    }
  };

  const openMemberModal = (m?: Member) => {
    if (!m && state.periods.length === 0) {
      addToast(
        'info',
        'Buat Periode Kepengurusan terlebih dahulu sebelum menambahkan data anggota.'
      );
      setSubTab('periode');
      return;
    }
    if (m) {
      setEditMemberId(m.id);
      setMNim(m.nim);
      setMNama(m.nama);
      setMAngkatan(m.angkatan);
      setMDivisi(m.divisi || state.divisions[0]?.nama || '');
      setMJabatan(m.jabatan);
      setMStatus(m.status);
      setMKontak(m.kontak);
    } else {
      setEditMemberId(undefined);
      setMNim('');
      setMNama('');
      setMAngkatan('2025');
      setMDivisi(state.divisions[0]?.nama || '');
      setMJabatan('Anggota Divisi');
      setMStatus('Aktif');
      setMKontak('');
    }
    setMemberModalOpen(true);
  };

  const handleSubmitMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mDivisi.trim()) {
      addToast('error', 'Pilih atau buat divisi terlebih dahulu.');
      return;
    }
    const ok = saveMember({
      id: editMemberId,
      periodId: selectedPeriodId,
      nim: mNim.trim(),
      nama: mNama.trim(),
      angkatan: mAngkatan.trim(),
      divisi: mDivisi,
      jabatan: mJabatan.trim(),
      status: mStatus,
      kontak: mKontak.trim(),
    });
    if (ok) {
      setMemberModalOpen(false);
    }
  };

  const openPeriodModal = (p?: Period) => {
    if (p) {
      setEditPeriodId(p.id);
      setPNama(p.nama);
      setPMulai(p.tahunMulai);
      setPSelesai(p.tahunSelesai);
      setPKetum(p.ketuaUmum);
      setPBendahara(p.bendahara);
      setPStatus(p.status);
    } else {
      setEditPeriodId(undefined);
      setPNama('Periode 2027/2028');
      setPMulai(2027);
      setPSelesai(2028);
      setPKetum('');
      setPBendahara('');
      setPStatus(state.periods.length === 0 ? 'aktif' : 'arsip');
    }
    setPeriodModalOpen(true);
  };

  const handleSubmitPeriod = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = savePeriod({
      id: editPeriodId,
      nama: pNama.trim(),
      tahunMulai: Number(pMulai),
      tahunSelesai: Number(pSelesai),
      ketuaUmum: pKetum.trim(),
      bendahara: pBendahara.trim(),
      status: pStatus,
    });
    if (ok) {
      setPeriodModalOpen(false);
    }
  };

  const openUserModal = (u?: UserAccount) => {
    if (u) {
      setEditUserId(u.id);
      setUNama(u.nama);
      setUEmail(u.email);
      setUNim(u.nim);
      setURole(u.role);
      setUDivisi(u.divisi || state.divisions[0]?.nama || '');
      setUJabatan(u.jabatan);
      setUStatus(isProtectedAdmin(u) ? 'Aktif' : u.status);
    } else {
      setEditUserId(undefined);
      setUNama('');
      setUEmail('');
      setUNim('');
      setURole('ketua_panitia');
      setUDivisi(state.divisions[0]?.nama || '');
      setUJabatan('Ketua Divisi');
      setUStatus('Aktif');
    }
    setUserModalOpen(true);
  };

  const handleSubmitUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uDivisi.trim()) {
      addToast('error', 'Pilih atau buat divisi terlebih dahulu.');
      return;
    }
    const editingTarget = state.users.find((u) => u.id === editUserId);
    const protectedTarget = isProtectedAdmin(editingTarget);
    const finalStatus: AccountStatus = protectedTarget ? 'Aktif' : uStatus;
    const ok = saveUser({
      id: editUserId,
      nama: uNama.trim(),
      email: uEmail.trim(),
      password: '',
      nim: uNim.trim(),
      role: protectedTarget ? 'admin' : uRole,
      divisi: uDivisi,
      jabatan: uJabatan.trim(),
      status: finalStatus,
      aktif: finalStatus === 'Aktif',
    });
    if (ok) {
      setUserModalOpen(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-Navigasi Tab */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 p-1 bg-white dark:bg-slate-900 border border-blue-100 dark:border-slate-700 rounded-2xl shadow-xs overflow-x-auto">
          <button
            type="button"
            onClick={() => setSubTab('anggota')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 ${
              subTab === 'anggota'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-300 hover:bg-blue-50 dark:hover:bg-slate-800'
            }`}
          >
            <Users className="w-4 h-4" />
            Anggota & Pengurus ({periodMembers.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('divisi')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 ${
              subTab === 'divisi'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-300 hover:bg-blue-50 dark:hover:bg-slate-800'
            }`}
          >
            <Layers className="w-4 h-4" />
            Divisi ({state.divisions.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('periode')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 ${
              subTab === 'periode'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-300 hover:bg-blue-50 dark:hover:bg-slate-800'
            }`}
          >
            <CalendarRange className="w-4 h-4" />
            Periode Kepengurusan ({state.periods.length})
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setSubTab('pengguna')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 ${
                subTab === 'pengguna'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-300 hover:bg-blue-50 dark:hover:bg-slate-800'
              }`}
            >
              <Shield className="w-4 h-4" />
              <span>Akun & Hak Akses ({state.users.length})</span>
              {pendingUsers.length > 0 && (
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                    subTab === 'pengguna'
                      ? 'bg-amber-400 text-slate-900'
                      : 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30'
                  }`}
                >
                  {pendingUsers.length} Menunggu
                </span>
              )}
            </button>
          )}
        </div>

        {isAdmin && (
          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setClearModalOpen(true)}
              className="px-3.5 py-2.5 rounded-2xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/15 hover:bg-rose-100 dark:hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Bersihkan Data Dummy
            </button>
            {subTab === 'anggota' && (
              <button
                type="button"
                onClick={() => openMemberModal()}
                className="px-4 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                Tambah Anggota
              </button>
            )}
            {subTab === 'divisi' && (
              <button
                type="button"
                onClick={() => openDivisionModal()}
                className="px-4 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                Tambah Divisi
              </button>
            )}
            {subTab === 'periode' && (
              <button
                type="button"
                onClick={() => openPeriodModal()}
                className="px-4 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                Tambah Periode
              </button>
            )}
          </div>
        )}
      </div>

      {/* Konten Tab Anggota */}
      {subTab === 'anggota' && (
        <div className="space-y-4">
          {state.periods.length === 0 && (
            <div className="rounded-2xl border border-amber-200 dark:border-amber-500/30 bg-amber-50/80 dark:bg-amber-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
                <strong>Periode kepengurusan belum tersedia.</strong> Buat minimal satu periode aktif terlebih dahulu sebelum menambahkan data anggota.
              </div>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setSubTab('periode')}
                  className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer shrink-0"
                >
                  Buat Periode Sekarang
                </button>
              )}
            </div>
          )}
          <div className="surface-card rounded-3xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50/90 dark:bg-slate-800/80 text-xs font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200/80 dark:border-slate-700/80">
                  <th className="py-3.5 px-5">NIM</th>
                  <th className="py-3.5 px-4">Nama Lengkap</th>
                  <th className="py-3.5 px-4">Divisi & Jabatan</th>
                  <th className="py-3.5 px-4">Angkatan</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Kontak</th>
                  {isAdmin && <th className="py-3.5 px-5 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredMembers.length === 0 ? (
                  <tr>
                    <td
                      colSpan={isAdmin ? 7 : 6}
                      className="py-10 text-center text-sm text-slate-400 dark:text-slate-500"
                    >
                      Belum ada data anggota pada periode ini.
                    </td>
                  </tr>
                ) : (
                  filteredMembers.map((m) => (
                    <tr key={m.id} className="hover:bg-blue-50/30 dark:hover:bg-slate-800/40">
                      <td className="py-3.5 px-5 font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                        {m.nim}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-slate-100">
                        {m.nama}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                          {m.divisi}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">{m.jabatan}</div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                        {m.angkatan}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-lg border text-xs font-semibold ${
                            m.status === 'Aktif'
                              ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                              : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {m.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {m.kontak || '-'}
                      </td>
                      {isAdmin && (
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openMemberModal(m)}
                              className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-blue-700 dark:hover:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-500/15 cursor-pointer"
                              title="Edit anggota"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmTarget({
                                  type: 'member',
                                  id: m.id,
                                  label: m.nama,
                                })
                              }
                              className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 cursor-pointer"
                              title="Hapus anggota"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          </div>
        </div>
      )}

      {/* Konten Tab Divisi */}
      {subTab === 'divisi' && (
        <div className="space-y-4">
          {filteredDivisions.length === 0 ? (
            <div className="surface-card rounded-3xl p-8 text-center space-y-3">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {state.divisions.length === 0
                  ? 'Belum ada divisi HMPS SI yang ditambahkan.'
                  : 'Tidak ada divisi yang cocok dengan pencarian.'}
              </p>
              {isAdmin && state.divisions.length === 0 && (
                <button
                  type="button"
                  onClick={() => openDivisionModal()}
                  className="px-4 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  Tambah Divisi Pertama
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredDivisions.map((d) => {
                const memberCount = periodMembers.filter(
                  (m) => m.divisi.trim().toLowerCase() === d.nama.trim().toLowerCase()
                ).length;

                return (
                  <div
                    key={d.id}
                    className="surface-card rounded-3xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100 truncate">
                            {d.nama}
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                            {d.deskripsi || 'Belum ada keterangan divisi.'}
                          </p>
                        </div>
                        <span className="px-2.5 py-1 rounded-lg border border-blue-200 dark:border-blue-500/30 bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 text-[11px] font-bold whitespace-nowrap shrink-0">
                          {memberCount} Anggota
                        </span>
                      </div>
                    </div>

                    {isAdmin && (
                      <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmTarget({
                              type: 'division',
                              id: d.id,
                              label: d.nama,
                            })
                          }
                          className="px-3 py-1.5 rounded-xl border border-rose-200 dark:border-rose-500/30 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 cursor-pointer inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Hapus
                        </button>
                        <button
                          type="button"
                          onClick={() => openDivisionModal(d)}
                          className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer inline-flex items-center gap-1"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Edit
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Konten Tab Periode Kepengurusan */}
      {subTab === 'periode' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {state.periods.map((p) => (
            <div
              key={p.id}
              className={`surface-card rounded-3xl p-6 flex flex-col justify-between gap-4 ${
                p.status === 'aktif' ? 'ring-2 ring-blue-500/30 border-blue-300 dark:border-blue-500/50' : ''
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
                      {p.nama}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
                      Tahun Masa Bakti {p.tahunMulai} – {p.tahunSelesai}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-lg border text-xs font-semibold ${
                      p.status === 'aktif'
                        ? 'bg-blue-50 dark:bg-blue-500/15 border-blue-200 dark:border-blue-500/30 text-blue-700 dark:text-blue-300'
                        : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {p.status === 'aktif' ? 'Periode Aktif' : 'Arsip'}
                  </span>
                </div>

                <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <div className="text-slate-400 dark:text-slate-500">Ketua Umum</div>
                    <div className="font-bold text-slate-800 dark:text-slate-100 mt-0.5">
                      {p.ketuaUmum}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400 dark:text-slate-500">Bendahara Umum</div>
                    <div className="font-bold text-slate-800 dark:text-slate-100 mt-0.5">
                      {p.bendahara}
                    </div>
                  </div>
                </div>
              </div>

              {isAdmin && (
                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmTarget({
                        type: 'period',
                        id: p.id,
                        label: p.nama,
                      })
                    }
                    className="px-3 py-1.5 rounded-xl border border-rose-200 dark:border-rose-500/30 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 cursor-pointer inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Hapus
                  </button>
                  <button
                    type="button"
                    onClick={() => openPeriodModal(p)}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Edit
                  </button>
                  {p.status !== 'aktif' && (
                    <button
                      type="button"
                      onClick={() => activatePeriod(p.id)}
                      className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Jadikan Aktif
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Konten Tab Akun Pengguna & Peran (Admin Only) */}
      {subTab === 'pengguna' && isAdmin && (
        <div className="space-y-5">
          {/* Antrean Persetujuan Akun Baru (Menunggu) */}
          <div className="surface-card rounded-3xl p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                    Persetujuan Akun Baru ({pendingUsers.length})
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Pengguna Google baru otomatis terdaftar sebagai Anggota berstatus Menunggu hingga disetujui Admin.
                  </p>
                </div>
              </div>
            </div>

            {pendingUsers.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 px-4 py-5 text-center text-xs text-slate-500 dark:text-slate-400">
                Tidak ada akun baru yang sedang menunggu persetujuan Admin.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {pendingUsers.map((u) => (
                  <div
                    key={u.id}
                    className="rounded-2xl border border-amber-200 dark:border-amber-500/30 bg-amber-50/50 dark:bg-amber-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                          {u.nama}
                        </span>
                        <span className="inline-flex px-2 py-0.5 rounded-md border border-amber-200 dark:border-amber-500/30 bg-amber-100 dark:bg-amber-500/20 text-[11px] font-bold text-amber-800 dark:text-amber-300">
                          Menunggu
                        </span>
                      </div>
                      <div className="text-xs font-mono text-slate-600 dark:text-slate-300 truncate mt-0.5">
                        {u.email}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                        Peran awal: {getRoleLabel(u.role)} · {u.divisi || 'Umum'}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateUserStatus(u.id, 'Aktif')}
                        className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 shadow-xs"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Setujui
                      </button>
                      <button
                        type="button"
                        onClick={() => updateUserStatus(u.id, 'Ditolak')}
                        className="px-3 py-2 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-white dark:bg-slate-900 hover:bg-rose-50 dark:hover:bg-rose-500/15 text-rose-600 dark:text-rose-400 text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Tolak
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Tabel Seluruh Akun Pengguna */}
          <div className="surface-card rounded-3xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50/90 dark:bg-slate-800/80 text-xs font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200/80 dark:border-slate-700/80">
                    <th className="py-3.5 px-5">Nama & NIM</th>
                    <th className="py-3.5 px-4">Email Login</th>
                    <th className="py-3.5 px-4">Divisi & Jabatan</th>
                    <th className="py-3.5 px-4">Peran Sistem</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredUsers.map((u) => {
                    const lockedAdmin = isProtectedAdmin(u);
                    const statusBadgeClass =
                      u.status === 'Aktif'
                        ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                        : u.status === 'Menunggu'
                          ? 'bg-amber-50 dark:bg-amber-500/15 border-amber-200 dark:border-amber-500/30 text-amber-700 dark:text-amber-300'
                          : 'bg-rose-50 dark:bg-rose-500/15 border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300';

                    return (
                      <tr key={u.id} className="hover:bg-blue-50/30 dark:hover:bg-slate-800/40">
                        <td className="py-3.5 px-5">
                          <div className="font-bold text-slate-900 dark:text-slate-100">{u.nama}</div>
                          <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                            {u.nim}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs text-slate-600 dark:text-slate-300">
                          {u.email}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                            {u.divisi}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">{u.jabatan}</div>
                        </td>
                        <td className="py-3.5 px-4">
                          {lockedAdmin ? (
                            <span className="inline-flex items-center px-2.5 py-1.5 rounded-xl border border-blue-200 dark:border-blue-500/30 bg-blue-50 dark:bg-blue-500/15 text-xs font-bold text-blue-800 dark:text-blue-300">
                              Admin Utama (Terkunci)
                            </span>
                          ) : (
                            <select
                              value={u.role}
                              onChange={(e) =>
                                toggleUserRole(u.id, e.target.value as Role)
                              }
                              className="px-2.5 py-1.5 rounded-xl border border-blue-200 dark:border-slate-700 bg-blue-50/60 dark:bg-slate-800 text-xs font-semibold text-blue-800 dark:text-blue-300 cursor-pointer"
                            >
                              <option value="ketua_umum">Ketua Umum</option>
                              <option value="bendahara">Bendahara</option>
                              <option value="ketua_panitia">Ketua Panitia / Divisi</option>
                              <option value="anggota">Anggota</option>
                            </select>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex px-2.5 py-1 rounded-lg border text-xs font-semibold whitespace-nowrap ${statusBadgeClass}`}
                          >
                            {u.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {!lockedAdmin && u.status === 'Menunggu' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => updateUserStatus(u.id, 'Aktif')}
                                  className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1"
                                  title="Setujui akun"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  Setujui
                                </button>
                                <button
                                  type="button"
                                  onClick={() => updateUserStatus(u.id, 'Ditolak')}
                                  className="px-2.5 py-1.5 rounded-lg border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 text-xs font-semibold cursor-pointer inline-flex items-center gap-1"
                                  title="Tolak akun"
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                  Tolak
                                </button>
                              </>
                            )}
                            {!lockedAdmin && u.status === 'Aktif' && (
                              <button
                                type="button"
                                onClick={() => updateUserStatus(u.id, 'Ditolak')}
                                className="px-2.5 py-1.5 rounded-lg border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 text-xs font-semibold cursor-pointer inline-flex items-center gap-1"
                                title="Nonaktifkan akun"
                              >
                                <ShieldOff className="w-3.5 h-3.5" />
                                Nonaktifkan
                              </button>
                            )}
                            {!lockedAdmin && u.status === 'Ditolak' && (
                              <button
                                type="button"
                                onClick={() => updateUserStatus(u.id, 'Aktif')}
                                className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1"
                                title="Aktifkan kembali akun"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                Aktifkan Kembali
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => openUserModal(u)}
                              className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-blue-700 dark:hover:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-500/15 cursor-pointer"
                              title="Edit akun pengguna"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modal Tambah/Edit Anggota */}
      {memberModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 dark:bg-slate-950/75 backdrop-blur-xs p-4"
          onClick={() => setMemberModalOpen(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-blue-100 dark:border-slate-700"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
                {editMemberId ? 'Edit Data Anggota' : 'Tambah Anggota Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setMemberModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitMember} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    NIM
                  </label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={30}
                    placeholder="Min. 3 karakter"
                    value={mNim}
                    onChange={(e) => setMNim(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Angkatan
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={10}
                    value={mAngkatan}
                    onChange={(e) => setMAngkatan(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  value={mNama}
                  onChange={(e) => setMNama(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Divisi
                    </label>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => openDivisionModal(undefined, 'member')}
                        className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                      >
                        + Tambah Divisi
                      </button>
                    )}
                  </div>
                  <select
                    required
                    value={mDivisi}
                    onChange={(e) => setMDivisi(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  >
                    <option value="" disabled>
                      {state.divisions.length === 0
                        ? 'Belum ada divisi — buat divisi dulu'
                        : '-- Pilih Divisi --'}
                    </option>
                    {state.divisions.map((d) => (
                      <option key={d.id} value={d.nama}>
                        {d.nama}
                      </option>
                    ))}
                    {editMemberId &&
                      mDivisi &&
                      !state.divisions.some((d) => d.nama === mDivisi) && (
                        <option value={mDivisi}>{mDivisi} (divisi lama)</option>
                      )}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Jabatan
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={mJabatan}
                    onChange={(e) => setMJabatan(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Status Keaktifan
                  </label>
                  <select
                    value={mStatus}
                    onChange={(e) =>
                      setMStatus(e.target.value as 'Aktif' | 'Nonaktif')
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Nonaktif">Nonaktif</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    No. WhatsApp / Kontak
                  </label>
                  <input
                    type="text"
                    maxLength={40}
                    value={mKontak}
                    onChange={(e) => setMKontak(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm font-mono"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setMemberModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Simpan Anggota
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Tambah/Edit Periode */}
      {periodModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 dark:bg-slate-950/75 backdrop-blur-xs p-4"
          onClick={() => setPeriodModalOpen(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full p-6 shadow-2xl border border-blue-100 dark:border-slate-700"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
                {editPeriodId ? 'Edit Periode' : 'Tambah Periode Kepengurusan'}
              </h2>
              <button
                type="button"
                onClick={() => setPeriodModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmitPeriod} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Nama Periode
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={60}
                  value={pNama}
                  onChange={(e) => setPNama(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Tahun Mulai
                  </label>
                  <input
                    type="number"
                    required
                    min={2020}
                    max={2100}
                    value={pMulai}
                    onChange={(e) => setPMulai(Number(e.target.value))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Tahun Selesai
                  </label>
                  <input
                    type="number"
                    required
                    min={2020}
                    max={2100}
                    value={pSelesai}
                    onChange={(e) => setPSelesai(Number(e.target.value))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Nama Ketua Umum
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  value={pKetum}
                  onChange={(e) => setPKetum(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Nama Bendahara Umum
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  value={pBendahara}
                  onChange={(e) => setPBendahara(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Status Periode
                </label>
                <select
                  value={pStatus}
                  onChange={(e) =>
                    setPStatus(e.target.value as 'aktif' | 'arsip')
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                >
                  <option value="aktif">Aktif</option>
                  <option value="arsip">Arsip</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setPeriodModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Simpan Periode
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Tambah/Edit Pengguna */}
      {userModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 dark:bg-slate-950/75 backdrop-blur-xs p-4"
          onClick={() => setUserModalOpen(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-blue-100 dark:border-slate-700"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
                {editUserId ? 'Edit Akun Pengguna' : 'Tambah Akun Pengguna Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setUserModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmitUser} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={100}
                    value={uNama}
                    onChange={(e) => setUNama(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    NIM
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={30}
                    value={uNim}
                    onChange={(e) => setUNim(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Email Akun Google
                </label>
                <input
                  type="email"
                  readOnly
                  disabled
                  value={uEmail}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 text-sm font-mono"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Peran Sistem
                  </label>
                  {isProtectedAdmin(state.users.find((u) => u.id === editUserId)) ? (
                    <div className="w-full px-3.5 py-2 rounded-xl border border-blue-200 dark:border-blue-500/30 bg-blue-50 dark:bg-blue-500/15 text-xs font-bold text-blue-800 dark:text-blue-300">
                      Admin Utama (Terkunci)
                    </div>
                  ) : (
                    <select
                      value={uRole}
                      onChange={(e) => setURole(e.target.value as Role)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                    >
                      <option value="ketua_umum">Ketua Umum</option>
                      <option value="bendahara">Bendahara</option>
                      <option value="ketua_panitia">Ketua Panitia / Divisi</option>
                      <option value="anggota">Anggota</option>
                    </select>
                  )}
                </div>
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Divisi
                    </label>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => openDivisionModal(undefined, 'user')}
                        className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                      >
                        + Tambah Divisi
                      </button>
                    )}
                  </div>
                  <select
                    required
                    value={uDivisi}
                    onChange={(e) => setUDivisi(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  >
                    <option value="" disabled>
                      {state.divisions.length === 0
                        ? 'Belum ada divisi — buat divisi dulu'
                        : '-- Pilih Divisi --'}
                    </option>
                    {state.divisions.map((d) => (
                      <option key={d.id} value={d.nama}>
                        {d.nama}
                      </option>
                    ))}
                    {editUserId &&
                      uDivisi &&
                      !state.divisions.some((d) => d.nama === uDivisi) && (
                        <option value={uDivisi}>{uDivisi} (divisi lama)</option>
                      )}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 items-start">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Jabatan
                  </label>
                  <input
                    type="text"
                    required
                    value={uJabatan}
                    onChange={(e) => setUJabatan(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Status Persetujuan Akun
                  </label>
                  {isProtectedAdmin(state.users.find((u) => u.id === editUserId)) ? (
                    <div className="w-full px-3.5 py-2 rounded-xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/15 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                      Aktif (Terkunci Admin Utama)
                    </div>
                  ) : (
                    <select
                      value={uStatus}
                      onChange={(e) => setUStatus(e.target.value as AccountStatus)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                    >
                      <option value="Menunggu">Menunggu</option>
                      <option value="Aktif">Aktif</option>
                      <option value="Ditolak">Ditolak</option>
                    </select>
                  )}
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setUserModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Simpan Akun
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Tambah/Edit Divisi */}
      {divisionModalOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 dark:bg-slate-950/75 backdrop-blur-xs p-4"
          onClick={() => {
            setDivisionModalOpen(false);
            setDivisionSelectTarget(null);
          }}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full p-6 shadow-2xl border border-blue-100 dark:border-slate-700"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
                {editDivisionId ? 'Edit Divisi' : 'Tambah Divisi Baru'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setDivisionModalOpen(false);
                  setDivisionSelectTarget(null);
                }}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmitDivision} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Nama Divisi
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={60}
                  placeholder="Contoh: BPH, PSDM, Medinfo, Riset & Teknologi"
                  value={dNama}
                  onChange={(e) => setDNama(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Deskripsi Singkat (Opsional)
                </label>
                <textarea
                  rows={2}
                  maxLength={300}
                  placeholder="Tugas pokok dan ruang lingkup divisi..."
                  value={dDeskripsi}
                  onChange={(e) => setDDeskripsi(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setDivisionModalOpen(false);
                    setDivisionSelectTarget(null);
                  }}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Simpan Divisi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        title={
          confirmTarget?.type === 'period'
            ? 'Hapus Periode Kepengurusan?'
            : confirmTarget?.type === 'division'
              ? 'Hapus Divisi?'
              : 'Hapus Data Anggota?'
        }
        description={`Apakah Anda yakin ingin menghapus "${confirmTarget?.label || ''}"? Tindakan ini bersifat permanen.`}
        onCancel={() => setConfirmTarget(null)}
        onConfirm={() => {
          if (!confirmTarget) return;
          if (confirmTarget.type === 'period') {
            deletePeriod(confirmTarget.id);
          } else if (confirmTarget.type === 'division') {
            deleteDivision(confirmTarget.id);
          } else {
            deleteMember(confirmTarget.id);
          }
          setConfirmTarget(null);
        }}
      />
    </div>
  );
}
