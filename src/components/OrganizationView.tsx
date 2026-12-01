import React, { useMemo, useState } from 'react';
import {
  CalendarRange,
  CheckCircle2,
  Edit3,
  Plus,
  Shield,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Member, Period, Role, UserAccount } from '../types/hmps';
import { getRoleLabel } from '../utils/format';
import { ConfirmDialog } from './SharedUI';

const DIVISI_OPTIONS = [
  'BPH',
  'Keilmuan & Akademik',
  'Kominfo',
  'Minat & Bakat',
  'Kewirausahaan',
  'Humas & Pengabdian',
  'Kesekretariatan & Sistem',
];

export function OrganizationView() {
  const {
    state,
    currentUser,
    isSuperAdmin,
    selectedPeriodId,
    periodMembers,
    saveMember,
    deleteMember,
    savePeriod,
    activatePeriod,
    deletePeriod,
    saveUser,
    toggleUserRole,
    setClearModalOpen,
    globalSearch,
  } = useApp();

  const isAdmin = isSuperAdmin;
  const [subTab, setSubTab] = useState<'anggota' | 'periode' | 'pengguna'>(
    'anggota'
  );
  const [confirmTarget, setConfirmTarget] = useState<{
    type: 'member' | 'period';
    id: string;
    label: string;
  } | null>(null);

  // Modal Anggota
  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [editMemberId, setEditMemberId] = useState<string | undefined>(undefined);
  const [mNim, setMNim] = useState('');
  const [mNama, setMNama] = useState('');
  const [mAngkatan, setMAngkatan] = useState('2025');
  const [mDivisi, setMDivisi] = useState('Keilmuan & Akademik');
  const [mJabatan, setMJabatan] = useState('Anggota');
  const [mStatus, setMStatus] = useState<'Aktif' | 'Nonaktif'>('Aktif');
  const [mKontak, setMKontak] = useState('');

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
  const [uDivisi, setUDivisi] = useState('Kominfo');
  const [uJabatan, setUJabatan] = useState('');
  const [uAktif, setUAktif] = useState(true);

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
        getRoleLabel(u.role).toLowerCase().includes(q)
      );
    });
  }, [state.users, globalSearch]);

  const openMemberModal = (m?: Member) => {
    if (m) {
      setEditMemberId(m.id);
      setMNim(m.nim);
      setMNama(m.nama);
      setMAngkatan(m.angkatan);
      setMDivisi(m.divisi);
      setMJabatan(m.jabatan);
      setMStatus(m.status);
      setMKontak(m.kontak);
    } else {
      setEditMemberId(undefined);
      setMNim('');
      setMNama('');
      setMAngkatan('2025');
      setMDivisi('Keilmuan & Akademik');
      setMJabatan('Anggota Divisi');
      setMStatus('Aktif');
      setMKontak('');
    }
    setMemberModalOpen(true);
  };

  const handleSubmitMember = (e: React.FormEvent) => {
    e.preventDefault();
    saveMember({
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
    setMemberModalOpen(false);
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
      setPStatus('arsip');
    }
    setPeriodModalOpen(true);
  };

  const handleSubmitPeriod = (e: React.FormEvent) => {
    e.preventDefault();
    savePeriod({
      id: editPeriodId,
      nama: pNama.trim(),
      tahunMulai: Number(pMulai),
      tahunSelesai: Number(pSelesai),
      ketuaUmum: pKetum.trim(),
      bendahara: pBendahara.trim(),
      status: pStatus,
    });
    setPeriodModalOpen(false);
  };

  const openUserModal = (u?: UserAccount) => {
    if (u) {
      setEditUserId(u.id);
      setUNama(u.nama);
      setUEmail(u.email);
      setUNim(u.nim);
      setURole(u.role);
      setUDivisi(u.divisi);
      setUJabatan(u.jabatan);
      setUAktif(u.aktif);
    } else {
      setEditUserId(undefined);
      setUNama('');
      setUEmail('');
      setUNim('');
      setURole('ketua_panitia');
      setUDivisi('Kominfo');
      setUJabatan('Ketua Divisi');
      setUAktif(true);
    }
    setUserModalOpen(true);
  };

  const handleSubmitUser = (e: React.FormEvent) => {
    e.preventDefault();
    saveUser({
      id: editUserId,
      nama: uNama.trim(),
      email: uEmail.trim(),
      password: '',
      nim: uNim.trim(),
      role: uRole,
      divisi: uDivisi,
      jabatan: uJabatan.trim(),
      aktif: uAktif,
    });
    setUserModalOpen(false);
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
              Akun & Hak Akses ({state.users.length})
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
                {filteredUsers.map((u) => (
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
                      {u.id === currentUser?.id ? (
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
                        className={`inline-flex px-2.5 py-1 rounded-lg border text-xs font-semibold ${
                          u.aktif
                            ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                            : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {u.aktif ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => openUserModal(u)}
                        className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-blue-700 dark:hover:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-500/15 cursor-pointer"
                        title="Edit akun pengguna"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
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
                  value={mNama}
                  onChange={(e) => setMNama(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Divisi
                  </label>
                  <select
                    value={mDivisi}
                    onChange={(e) => setMDivisi(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  >
                    {DIVISI_OPTIONS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Jabatan
                  </label>
                  <input
                    type="text"
                    required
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
                  {editUserId === currentUser?.id ? (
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
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Divisi
                  </label>
                  <select
                    value={uDivisi}
                    onChange={(e) => setUDivisi(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  >
                    {DIVISI_OPTIONS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 items-center">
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
                <label className="flex items-center gap-2 pt-4 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={editUserId === currentUser?.id ? true : uAktif}
                    disabled={editUserId === currentUser?.id}
                    onChange={(e) => setUAktif(e.target.checked)}
                    className="w-4 h-4 rounded text-blue-600"
                  />
                  Akun Aktif
                </label>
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

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        title={
          confirmTarget?.type === 'period'
            ? 'Hapus Periode Kepengurusan?'
            : 'Hapus Data Anggota?'
        }
        description={`Apakah Anda yakin ingin menghapus "${confirmTarget?.label || ''}"? Tindakan ini bersifat permanen.`}
        onCancel={() => setConfirmTarget(null)}
        onConfirm={() => {
          if (!confirmTarget) return;
          if (confirmTarget.type === 'period') {
            deletePeriod(confirmTarget.id);
          } else {
            deleteMember(confirmTarget.id);
          }
          setConfirmTarget(null);
        }}
      />
    </div>
  );
}
