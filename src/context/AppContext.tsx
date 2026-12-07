import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  User as FirebaseUser,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { createDemoDataset } from '../data/demoData';
import { INITIAL_SEED_DATA } from '../data/seedData';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  ORG_ID,
} from '../firebase';
import {
  AccountStatus,
  Activity,
  ActivityExpense,
  AppState,
  CashTransaction,
  Division,
  FundRequest,
  Member,
  PageTab,
  Period,
  Role,
  ToastMessage,
  UserAccount,
} from '../types/hmps';
import { getRoleLabel, getTodayISO } from '../utils/format';

export interface ActivityMetrics {
  totalRab: number;
  danaDicairkan: number;
  realisasiPengeluaran: number;
  sisaAnggaranRab: number;
  sisaDanaCair: number;
  serapanPersen: number;
}

interface AppContextValue {
  state: AppState;
  isDemoMode: boolean;
  authLoading: boolean;
  dataLoading: boolean;
  firebaseUser: FirebaseUser | null;
  currentUser: UserAccount | null;
  isSuperAdmin: boolean;
  activeTab: PageTab;
  setActiveTab: (tab: PageTab) => void;
  selectedPeriodId: string;
  setSelectedPeriodId: (id: string) => void;
  activePeriod: Period | undefined;
  selectedPeriod: Period | undefined;
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
  toasts: ToastMessage[];
  addToast: (type: ToastMessage['type'], message: string) => void;
  dismissToast: (id: string) => void;

  // Auth & Demo Mode
  loginWithGoogle: () => Promise<void>;
  enterDemoMode: (role: Role) => void;
  logout: () => Promise<void>;

  // Derived metrics for selectedPeriodId
  periodCashTransactions: CashTransaction[];
  periodActivities: Activity[];
  periodFundRequests: FundRequest[];
  periodMembers: Member[];
  totalKasMasuk: number;
  totalKasKeluar: number;
  saldoKas: number;
  getActivityMetrics: (activityId: string) => ActivityMetrics;

  // CRUD Kegiatan & RAB
  saveActivity: (
    activity: Omit<Activity, 'id' | 'createdById'> & { id?: string }
  ) => boolean;
  deleteActivity: (activityId: string) => void;

  // Pengajuan & Persetujuan Dana
  createFundRequest: (
    payload: Omit<
      FundRequest,
      | 'id'
      | 'pengajuId'
      | 'pengajuNama'
      | 'tanggalPengajuan'
      | 'status'
      | 'periodId'
    >
  ) => boolean;
  processFundRequest: (
    requestId: string,
    decision: 'Disetujui' | 'Ditolak',
    catatan: string
  ) => boolean;
  disburseFundRequest: (
    requestId: string,
    tanggalDicairkan: string,
    keteranganTambahan?: string
  ) => boolean;
  deleteFundRequest: (requestId: string) => void;

  // Kas & Pengeluaran Kegiatan
  addCashTransaction: (
    payload: Omit<CashTransaction, 'id' | 'dicatatOlehId' | 'dicatatOlehNama'>
  ) => boolean;
  deleteCashTransaction: (txId: string) => void;
  addActivityExpense: (
    payload: Omit<ActivityExpense, 'id' | 'dicatatOlehId' | 'dicatatOlehNama' | 'periodId'>
  ) => boolean;
  deleteActivityExpense: (expenseId: string) => void;

  // Organisasi: Periode, Divisi, Anggota, Pengguna
  savePeriod: (period: Omit<Period, 'id'> & { id?: string }) => boolean;
  activatePeriod: (periodId: string) => void;
  deletePeriod: (periodId: string) => void;
  saveDivision: (division: Omit<Division, 'id'> & { id?: string }) => boolean;
  deleteDivision: (divisionId: string) => void;
  saveMember: (member: Omit<Member, 'id'> & { id?: string }) => boolean;
  deleteMember: (memberId: string) => void;
  saveUser: (user: Omit<UserAccount, 'id'> & { id?: string }) => boolean;
  toggleUserRole: (userId: string, role: Role) => void;
  updateUserStatus: (userId: string, status: AccountStatus) => void;

  // Seed / Reset / Clear Dummy
  resetDemoData: () => void;
  clearAllData: (mode: 'dummy_only' | 'all_data') => Promise<boolean>;
  clearModalOpen: boolean;
  setClearModalOpen: (open: boolean) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const EMPTY_STATE: AppState = {
  periods: [],
  divisions: [],
  users: [],
  members: [],
  activities: [],
  fundRequests: [],
  cashTransactions: [],
  activityExpenses: [],
};

const DEMO_STATE_STORAGE_KEY = 'hmps_si_demo_state_v1';
const DEMO_ROLE_STORAGE_KEY = 'hmps_si_demo_role_v1';
const DEMO_PERIOD_STORAGE_KEY = 'hmps_si_demo_period_v1';

const VALID_ROLES: Role[] = [
  'admin',
  'ketua_umum',
  'bendahara',
  'ketua_panitia',
  'anggota',
];

function isValidRole(value: unknown): value is Role {
  return typeof value === 'string' && VALID_ROLES.includes(value as Role);
}

function resolveAccountStatus(
  rawStatus: unknown,
  rawAktif: unknown,
  isAdminAccount = false
): AccountStatus {
  if (isAdminAccount) return 'Aktif';
  if (rawStatus === 'Menunggu' || rawStatus === 'Aktif' || rawStatus === 'Ditolak') {
    return rawStatus;
  }
  return rawAktif === false ? 'Ditolak' : 'Aktif';
}

function normalizeDemoUsers(users: UserAccount[]): UserAccount[] {
  return users.map((u) => {
    const isAdminAcc = u.role === 'admin' || u.email === BOOTSTRAPPED_ADMIN_EMAIL;
    const status = resolveAccountStatus(u.status, u.aktif, isAdminAcc);
    return {
      ...u,
      role: isAdminAcc ? 'admin' : u.role,
      status,
      aktif: status === 'Aktif',
    };
  });
}

function loadPersistedDemoState(): AppState {
  try {
    const raw = window.localStorage.getItem(DEMO_STATE_STORAGE_KEY);
    if (!raw) return createDemoDataset();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (
      parsed &&
      Array.isArray(parsed.periods) &&
      Array.isArray(parsed.users) &&
      Array.isArray(parsed.members) &&
      Array.isArray(parsed.activities) &&
      Array.isArray(parsed.fundRequests) &&
      Array.isArray(parsed.cashTransactions) &&
      Array.isArray(parsed.activityExpenses)
    ) {
      return {
        ...(parsed as AppState),
        divisions: Array.isArray(parsed.divisions)
          ? parsed.divisions
          : createDemoDataset().divisions,
        users: normalizeDemoUsers(parsed.users),
      };
    }
  } catch {
    // Gunakan dataset awal jika penyimpanan lokal belum tersedia atau rusak
  }
  return createDemoDataset();
}

function loadPersistedDemoRole(): Role | null {
  try {
    const raw = window.localStorage.getItem(DEMO_ROLE_STORAGE_KEY);
    return isValidRole(raw) ? raw : null;
  } catch {
    return null;
  }
}

function resolveDemoUserForRole(dataset: AppState, role: Role): UserAccount {
  const fallbackUsers = createDemoDataset().users;
  return (
    dataset.users.find((u) => u.role === role && u.status === 'Aktif') ||
    dataset.users.find((u) => u.role === role) ||
    fallbackUsers.find((u) => u.role === role) ||
    dataset.users[0] ||
    fallbackUsers[0]
  );
}

const clamp = (val: string | undefined, max: number, fallback = ''): string => {
  const s = (val ?? fallback).trim();
  return s.length > max ? s.slice(0, max) : s;
};

export function AppProvider({ children }: { children: React.ReactNode }) {
  const initialDemoBoot = useMemo(() => {
    const savedState = loadPersistedDemoState();
    const savedRole = loadPersistedDemoRole();
    let savedPeriodId = '';
    try {
      savedPeriodId = window.localStorage.getItem(DEMO_PERIOD_STORAGE_KEY) || '';
    } catch {
      savedPeriodId = '';
    }
    return { savedState, savedRole, savedPeriodId };
  }, []);

  const [firestoreState, setFirestoreState] = useState<AppState>(EMPTY_STATE);
  const [demoState, setDemoState] = useState<AppState>(() => initialDemoBoot.savedState);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(
    () => initialDemoBoot.savedRole !== null
  );
  const isDemoModeRef = useRef(initialDemoBoot.savedRole !== null);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authLoading, setAuthLoading] = useState(
    () => initialDemoBoot.savedRole === null
  );
  const [dataLoading, setDataLoading] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(() =>
    initialDemoBoot.savedRole
      ? resolveDemoUserForRole(initialDemoBoot.savedState, initialDemoBoot.savedRole)
      : null
  );
  const [fatalError, setFatalError] = useState<Error | null>(null);

  const [activeTab, setActiveTab] = useState<PageTab>('dashboard');
  const [globalSearch, setGlobalSearch] = useState('');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>(() => {
    if (initialDemoBoot.savedRole) {
      const hasSavedPeriod = initialDemoBoot.savedState.periods.some(
        (p) => p.id === initialDemoBoot.savedPeriodId
      );
      if (hasSavedPeriod) return initialDemoBoot.savedPeriodId;
      const active =
        initialDemoBoot.savedState.periods.find((p) => p.status === 'aktif') ||
        initialDemoBoot.savedState.periods[0];
      return active?.id || 'per-demo-2026';
    }
    return 'per-2026';
  });
  const [clearModalOpen, setClearModalOpen] = useState(false);

  isDemoModeRef.current = isDemoMode;
  const state = isDemoMode ? demoState : firestoreState;
  const setState = setFirestoreState;

  // Simpan perubahan data Mode Demo ke localStorage agar persisten lintas refresh & tab
  useEffect(() => {
    try {
      window.localStorage.setItem(
        DEMO_STATE_STORAGE_KEY,
        JSON.stringify(demoState)
      );
    } catch {
      // Abaikan jika kapasitas penyimpanan browser penuh
    }
  }, [demoState]);

  useEffect(() => {
    if (!isDemoMode || !selectedPeriodId) return;
    try {
      window.localStorage.setItem(DEMO_PERIOD_STORAGE_KEY, selectedPeriodId);
    } catch {
      // Abaikan error storage
    }
  }, [isDemoMode, selectedPeriodId]);

  // Sinkronkan perubahan demoState antar tab pada browser yang sama
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === DEMO_STATE_STORAGE_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue) as AppState;
          if (parsed && Array.isArray(parsed.periods) && Array.isArray(parsed.users)) {
            setDemoState({
              ...parsed,
              divisions: Array.isArray(parsed.divisions) ? parsed.divisions : [],
              users: normalizeDemoUsers(parsed.users),
            });
          }
        } catch {
          // Abaikan data tidak valid
        }
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  if (fatalError) {
    throw fatalError;
  }

  const addToast = (type: ToastMessage['type'], message: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const isSuperAdmin = isDemoMode
    ? currentUser?.role === 'admin'
    : !!firebaseUser &&
      firebaseUser.emailVerified &&
      firebaseUser.email === BOOTSTRAPPED_ADMIN_EMAIL;

  const activePeriod = useMemo(
    () => state.periods.find((p) => p.status === 'aktif') || state.periods[0],
    [state.periods]
  );

  const selectedPeriod = useMemo(
    () => state.periods.find((p) => p.id === selectedPeriodId) || activePeriod,
    [state.periods, selectedPeriodId, activePeriod]
  );

  useEffect(() => {
    if (state.periods.length === 0) {
      if (selectedPeriodId !== '') {
        setSelectedPeriodId('');
      }
      return;
    }
    if (activePeriod && !state.periods.some((p) => p.id === selectedPeriodId)) {
      setSelectedPeriodId(activePeriod.id);
    }
  }, [activePeriod, state.periods, selectedPeriodId]);

  // Seed initial sample data to Firestore if empty (Admin only)
  const seedFirestoreIfEmpty = async (fbUser: FirebaseUser, force = false) => {
    try {
      if (!force) {
        try {
          const metaSnap = await getDoc(doc(db, 'appMeta', 'seed'));
          if (metaSnap.exists() && metaSnap.data().seedStatus === 'cleared') {
            return;
          }
        } catch {
          // Lanjut cek periods jika meta belum ada
        }
      }

      const periodsSnap = await getDocs(
        query(collection(db, 'periods'), where('orgId', '==', ORG_ID))
      );
      if (!periodsSnap.empty) {
        if (force) {
          addToast(
            'info',
            'Database masih memiliki data periode. Bersihkan data terlebih dahulu jika ingin memuat ulang contoh.'
          );
        }
        return;
      }

      const batch = writeBatch(db);
      const now = serverTimestamp();

      for (const p of INITIAL_SEED_DATA.periods) {
        batch.set(doc(db, 'periods', p.id), {
          orgId: ORG_ID,
          nama: clamp(p.nama, 60),
          tahunMulai: p.tahunMulai,
          tahunSelesai: p.tahunSelesai,
          status: p.status,
          ketuaUmum: clamp(p.ketuaUmum, 100),
          bendahara: clamp(p.bendahara, 100),
          createdAt: now,
          updatedAt: now,
        });
      }

      for (const d of INITIAL_SEED_DATA.divisions) {
        const divPayload: Record<string, unknown> = {
          orgId: ORG_ID,
          nama: clamp(d.nama, 60),
          createdAt: now,
          updatedAt: now,
        };
        if (d.deskripsi) {
          divPayload.deskripsi = clamp(d.deskripsi, 300);
        }
        batch.set(doc(db, 'divisions', d.id), divPayload);
      }

      for (const m of INITIAL_SEED_DATA.members) {
        batch.set(doc(db, 'members', m.id), {
          orgId: ORG_ID,
          periodId: m.periodId,
          nim: clamp(m.nim, 30),
          nama: clamp(m.nama, 100),
          angkatan: clamp(m.angkatan, 10),
          divisi: clamp(m.divisi, 60),
          jabatan: clamp(m.jabatan, 80),
          status: m.status,
          createdAt: now,
          updatedAt: now,
        });
        batch.set(doc(db, 'members', m.id, 'private', 'contact'), {
          kontak: clamp(m.kontak, 40),
          updatedAt: now,
        });
      }

      for (const a of INITIAL_SEED_DATA.activities) {
        batch.set(doc(db, 'activities', a.id), {
          orgId: ORG_ID,
          periodId: a.periodId,
          nama: clamp(a.nama, 160),
          divisi: clamp(a.divisi, 60),
          tanggal: a.tanggal,
          penanggungJawab: clamp(a.penanggungJawab, 100),
          status: a.status,
          deskripsi: clamp(a.deskripsi, 1000),
          isPublished: a.isPublished,
          rabItems: a.rabItems.slice(0, 50),
          createdByUid: fbUser.uid,
          createdAt: now,
          updatedAt: now,
        });
      }

      for (const r of INITIAL_SEED_DATA.fundRequests) {
        const reqPayload: Record<string, unknown> = {
          orgId: ORG_ID,
          periodId: r.periodId,
          activityId: r.activityId,
          activityNama: clamp(r.activityNama, 160),
          divisi: clamp(r.divisi, 60),
          pengajuUid: 'seed-panitia',
          pengajuNama: clamp(r.pengajuNama, 100),
          tanggalPengajuan: r.tanggalPengajuan,
          items: r.items.slice(0, 50),
          totalNominal: r.totalNominal,
          keterangan: clamp(r.keterangan, 600),
          status: r.status,
          createdAt: now,
          updatedAt: now,
        };
        if (r.catatanPersetujuan) {
          reqPayload.catatanPersetujuan = clamp(r.catatanPersetujuan, 600);
        }
        if (r.diprosesOlehId) {
          reqPayload.diprosesOlehUid = r.diprosesOlehId;
        }
        if (r.diprosesOlehNama) {
          reqPayload.diprosesOlehNama = clamp(r.diprosesOlehNama, 100);
        }
        if (r.tanggalDiproses) {
          reqPayload.tanggalDiproses = r.tanggalDiproses;
        }
        if (r.dicairkanOlehNama) {
          reqPayload.dicairkanOlehUid = 'seed-bendahara';
          reqPayload.dicairkanOlehNama = clamp(r.dicairkanOlehNama, 100);
        }
        if (r.tanggalDicairkan) {
          reqPayload.tanggalDicairkan = r.tanggalDicairkan;
        }
        if (r.cashTransactionId) {
          reqPayload.cashTransactionId = r.cashTransactionId;
        }
        batch.set(doc(db, 'fundRequests', r.id), reqPayload);
      }

      for (const tx of INITIAL_SEED_DATA.cashTransactions) {
        const txPayload: Record<string, unknown> = {
          orgId: ORG_ID,
          periodId: tx.periodId,
          tipe: tx.tipe,
          tanggal: tx.tanggal,
          sumberAtauKeperluan: clamp(tx.sumberAtauKeperluan, 200),
          kategori: clamp(tx.kategori, 80),
          keterangan: clamp(tx.keterangan, 600),
          nominal: tx.nominal,
          dicatatOlehUid: fbUser.uid,
          dicatatOlehNama: clamp(tx.dicatatOlehNama, 100),
          createdAt: now,
        };
        if (tx.activityId) txPayload.activityId = tx.activityId;
        if (tx.activityNama) txPayload.activityNama = clamp(tx.activityNama, 160);
        if (tx.fundRequestId) txPayload.fundRequestId = tx.fundRequestId;
        if (tx.buktiNotaDataUrl && tx.buktiNotaDataUrl.length <= 350000) {
          txPayload.buktiNotaDataUrl = tx.buktiNotaDataUrl;
        }
        if (tx.buktiNamaFile) txPayload.buktiNamaFile = clamp(tx.buktiNamaFile, 160);
        batch.set(doc(db, 'cashTransactions', tx.id), txPayload);
      }

      for (const exp of INITIAL_SEED_DATA.activityExpenses) {
        const expPayload: Record<string, unknown> = {
          orgId: ORG_ID,
          periodId: exp.periodId,
          activityId: exp.activityId,
          tanggal: exp.tanggal,
          keperluan: clamp(exp.keperluan, 200),
          nominal: exp.nominal,
          sumberDana: 'dana_dicairkan',
          dicatatOlehUid: fbUser.uid,
          dicatatOlehNama: clamp(exp.dicatatOlehNama, 100),
          createdAt: now,
        };
        if (exp.buktiNotaDataUrl && exp.buktiNotaDataUrl.length <= 350000) {
          expPayload.buktiNotaDataUrl = exp.buktiNotaDataUrl;
        }
        if (exp.buktiNamaFile) expPayload.buktiNamaFile = clamp(exp.buktiNamaFile, 160);
        batch.set(doc(db, 'activityExpenses', exp.id), expPayload);
      }

      batch.set(doc(db, 'appMeta', 'seed'), {
        orgId: ORG_ID,
        seedStatus: 'seeded',
        updatedAt: now,
      });

      await batch.commit();
      addToast('success', 'Data awal organisasi HMPS SI berhasil dimuat ke Firestore.');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, 'periods/seed');
      } catch (thrown) {
        setFatalError(thrown as Error);
      }
    }
  };

  // Monitor Firebase Auth state & ensure user profile exists
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (!fbUser) {
        setState(EMPTY_STATE);
        if (!isDemoModeRef.current) {
          setCurrentUser(null);
        }
        setAuthLoading(false);
        return;
      }
      setIsDemoMode(false);
      isDemoModeRef.current = false;
      try {
        window.localStorage.removeItem(DEMO_ROLE_STORAGE_KEY);
      } catch {
        // Abaikan error storage
      }

      if (!fbUser.emailVerified) {
        addToast(
          'error',
          'Email akun Google belum terverifikasi. Gunakan akun Google terverifikasi untuk masuk.'
        );
        try {
          await signOut(auth);
        } catch {
          // Abaikan error signOut
        }
        setAuthLoading(false);
        setDataLoading(false);
        return;
      }

      try {
        setDataLoading(true);
        const userRef = doc(db, 'users', fbUser.uid);
        let snap;
        try {
          snap = await getDoc(userRef);
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, `users/${fbUser.uid}`);
          return;
        }

        const isAdminEmail = Boolean(
          fbUser.emailVerified && fbUser.email === BOOTSTRAPPED_ADMIN_EMAIL
        );

        let profile: UserAccount;
        if (!snap.exists()) {
          const role: Role = isAdminEmail ? 'admin' : 'anggota';
          const status: AccountStatus = isAdminEmail ? 'Aktif' : 'Menunggu';
          const aktif = status === 'Aktif';
          const rawNama = (
            fbUser.displayName ||
            fbUser.email?.split('@')[0] ||
            'Pengurus HMPS SI'
          ).trim();
          const nama = clamp(
            rawNama.length >= 2 ? rawNama : 'Pengurus HMPS SI',
            100,
            'Pengurus HMPS SI'
          );
          const safeEmail = clamp(
            fbUser.email && fbUser.email.trim().length >= 3
              ? fbUser.email
              : `${fbUser.uid}@google.local`,
            150
          );
          const divisi = isAdminEmail ? 'Pengurus Inti' : 'Umum';
          const jabatan = isAdminEmail ? 'Administrator Sistem' : 'Calon Anggota';

          const batch = writeBatch(db);
          batch.set(userRef, {
            uid: fbUser.uid,
            nama,
            role,
            divisi,
            jabatan,
            aktif,
            status,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          batch.set(doc(db, 'users', fbUser.uid, 'private', 'info'), {
            email: safeEmail,
            nim: '-',
            updatedAt: serverTimestamp(),
          });
          try {
            await batch.commit();
          } catch (err) {
            handleFirestoreError(err, OperationType.CREATE, `users/${fbUser.uid}`);
            return;
          }

          profile = {
            id: fbUser.uid,
            nama,
            email: safeEmail,
            password: '',
            nim: '-',
            role,
            divisi,
            jabatan,
            aktif,
            status,
          };
        } else {
          const data = snap.data();
          let email = fbUser.email || '';
          let nim = '-';
          try {
            const privSnap = await getDoc(
              doc(db, 'users', fbUser.uid, 'private', 'info')
            );
            if (privSnap.exists()) {
              email = (privSnap.data().email as string) || email;
              nim = (privSnap.data().nim as string) || '-';
            }
          } catch {
            // Abaikan jika belum ada
          }

          const resolvedRole: Role = isAdminEmail
            ? 'admin'
            : data.role === 'admin'
              ? 'anggota'
              : (data.role as Role) || 'anggota';
          const resolvedStatus = resolveAccountStatus(
            data.status,
            data.aktif,
            isAdminEmail
          );
          const resolvedAktif = resolvedStatus === 'Aktif';

          // Pastikan Admin Utama selalu berstatus Aktif dan berperan admin di Firestore
          if (
            isAdminEmail &&
            (data.role !== 'admin' ||
              data.status !== 'Aktif' ||
              data.aktif !== true)
          ) {
            try {
              await updateDoc(userRef, {
                role: 'admin',
                status: 'Aktif',
                aktif: true,
                updatedAt: serverTimestamp(),
              });
            } catch {
              // Abaikan jika gagal memperbarui otomatis, tetap aktif secara sesi
            }
          }

          profile = {
            id: fbUser.uid,
            nama: (data.nama as string) || fbUser.displayName || 'Pengurus',
            email,
            password: '',
            nim,
            role: resolvedRole,
            divisi: (data.divisi as string) || 'Umum',
            jabatan: (data.jabatan as string) || 'Anggota',
            aktif: resolvedAktif,
            status: resolvedStatus,
          };
        }

        setCurrentUser(profile);
        if (isAdminEmail) {
          await seedFirestoreIfEmpty(fbUser);
        }
      } catch (err) {
        setFatalError(err as Error);
      } finally {
        setAuthLoading(false);
        setDataLoading(false);
      }
    });

    return () => unsub();
  }, []);

  // Attach Firestore realtime listeners ONLY when authenticated & NOT in demo mode
  useEffect(() => {
    if (isDemoMode || !firebaseUser || !currentUser) return;

    const isAdminEmail = Boolean(
      firebaseUser.emailVerified && firebaseUser.email === BOOTSTRAPPED_ADMIN_EMAIL
    );
    const isActiveAccount = currentUser.status === 'Aktif' || isAdminEmail;

    // Jika akun masih Menunggu atau Ditolak, hentikan listener operasional agar sesuai rules
    // dan dengarkan perubahan dokumen pengguna sendiri secara live.
    if (!isActiveAccount) {
      setState(EMPTY_STATE);
      const unsubSelf = onSnapshot(
        doc(db, 'users', firebaseUser.uid),
        (snap) => {
          if (!snap.exists()) return;
          const data = snap.data();
          const resolvedStatus = resolveAccountStatus(data.status, data.aktif, false);
          const resolvedRole: Role =
            data.role === 'admin' ? 'anggota' : (data.role as Role) || 'anggota';
          setCurrentUser((prev) =>
            prev
              ? {
                  ...prev,
                  nama: String(data.nama || prev.nama),
                  role: resolvedRole,
                  divisi: String(data.divisi || prev.divisi),
                  jabatan: String(data.jabatan || prev.jabatan),
                  status: resolvedStatus,
                  aktif: resolvedStatus === 'Aktif',
                }
              : prev
          );
        },
        (err) => {
          try {
            handleFirestoreError(err, OperationType.GET, `users/${firebaseUser.uid}`);
          } catch (thrown) {
            setFatalError(thrown as Error);
          }
        }
      );
      return () => unsubSelf();
    }

    let cancelled = false;
    const unsubs: (() => void)[] = [];

    const onSnapErr = (path: string) => (err: unknown) => {
      const errCode = (err as { code?: string })?.code || '';
      const errMsg = err instanceof Error ? err.message : String(err);
      const isPermErr =
        errCode === 'permission-denied' ||
        errMsg.toLowerCase().includes('missing or insufficient permissions');

      if (isPermErr && !isAdminEmail) {
        void getDoc(doc(db, 'users', firebaseUser.uid))
          .then((snap) => {
            if (cancelled) return;
            if (snap.exists()) {
              const data = snap.data();
              const resolvedStatus = resolveAccountStatus(
                data.status,
                data.aktif,
                false
              );
              const resolvedRole: Role =
                data.role === 'admin'
                  ? 'anggota'
                  : (data.role as Role) || 'anggota';

              if (resolvedStatus !== 'Aktif') {
                setState(EMPTY_STATE);
                setCurrentUser((prev) =>
                  prev
                    ? {
                        ...prev,
                        role: resolvedRole,
                        status: resolvedStatus,
                        aktif: false,
                      }
                    : prev
                );
                return;
              }
              if (resolvedRole !== currentUser.role) {
                setCurrentUser((prev) =>
                  prev
                    ? {
                        ...prev,
                        role: resolvedRole,
                      }
                    : prev
                );
                return;
              }
            }
            try {
              handleFirestoreError(err, OperationType.LIST, path);
            } catch (thrown) {
              setFatalError(thrown as Error);
            }
          })
          .catch(() => {
            if (cancelled) return;
            try {
              handleFirestoreError(err, OperationType.LIST, path);
            } catch (thrown) {
              setFatalError(thrown as Error);
            }
          });
        return;
      }

      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (thrown) {
        setFatalError(thrown as Error);
      }
    };

    // 1. Periods
    unsubs.push(
      onSnapshot(
        query(collection(db, 'periods'), where('orgId', '==', ORG_ID)),
        (snap) => {
          const list: Period[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              nama: String(data.nama || ''),
              tahunMulai: Number(data.tahunMulai || 2026),
              tahunSelesai: Number(data.tahunSelesai || 2027),
              status: (data.status as Period['status']) || 'arsip',
              ketuaUmum: String(data.ketuaUmum || ''),
              bendahara: String(data.bendahara || ''),
            };
          });
          setState((prev) => ({ ...prev, periods: list }));
        },
        onSnapErr('periods')
      )
    );

    // 1b. Divisions
    unsubs.push(
      onSnapshot(
        query(collection(db, 'divisions'), where('orgId', '==', ORG_ID)),
        (snap) => {
          const list: Division[] = snap.docs
            .map((d) => {
              const data = d.data();
              return {
                id: d.id,
                nama: String(data.nama || ''),
                deskripsi: data.deskripsi ? String(data.deskripsi) : '',
              };
            })
            .sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
          setState((prev) => ({ ...prev, divisions: list }));
        },
        onSnapErr('divisions')
      )
    );

    // 2. Members
    unsubs.push(
      onSnapshot(
        query(collection(db, 'members'), where('orgId', '==', ORG_ID)),
        (snap) => {
          const list: Member[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              periodId: String(data.periodId || ''),
              nim: String(data.nim || ''),
              nama: String(data.nama || ''),
              angkatan: String(data.angkatan || ''),
              divisi: String(data.divisi || ''),
              jabatan: String(data.jabatan || ''),
              status: (data.status as Member['status']) || 'Aktif',
              kontak: '-',
            };
          });
          setState((prev) => ({ ...prev, members: list }));
        },
        onSnapErr('members')
      )
    );

    // 3. Activities
    const isAdminOrOfficer =
      (firebaseUser.email === BOOTSTRAPPED_ADMIN_EMAIL &&
        firebaseUser.emailVerified) ||
      currentUser.role !== 'anggota';
    const isBootstrappedAdminSession =
      firebaseUser.email === BOOTSTRAPPED_ADMIN_EMAIL &&
      firebaseUser.emailVerified;
    const activitiesQuery = isAdminOrOfficer
      ? query(collection(db, 'activities'), where('orgId', '==', ORG_ID))
      : query(
          collection(db, 'activities'),
          where('orgId', '==', ORG_ID),
          where('isPublished', '==', true)
        );
    unsubs.push(
      onSnapshot(
        activitiesQuery,
        (snap) => {
          const list: Activity[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              periodId: String(data.periodId || ''),
              nama: String(data.nama || ''),
              divisi: String(data.divisi || ''),
              tanggal: String(data.tanggal || ''),
              penanggungJawab: String(data.penanggungJawab || ''),
              status: (data.status as Activity['status']) || 'Direncanakan',
              deskripsi: String(data.deskripsi || ''),
              isPublished: Boolean(data.isPublished),
              rabItems: Array.isArray(data.rabItems) ? data.rabItems : [],
              createdById: String(data.createdByUid || ''),
            };
          });
          setState((prev) => ({ ...prev, activities: list }));
        },
        onSnapErr('activities')
      )
    );

    // 4. Fund Requests (hanya selain anggota)
    if (currentUser.role !== 'anggota') {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'fundRequests'), where('orgId', '==', ORG_ID)),
          (snap) => {
            const list: FundRequest[] = snap.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                periodId: String(data.periodId || ''),
                activityId: String(data.activityId || ''),
                activityNama: String(data.activityNama || ''),
                divisi: String(data.divisi || ''),
                pengajuId: String(data.pengajuUid || ''),
                pengajuNama: String(data.pengajuNama || ''),
                tanggalPengajuan: String(data.tanggalPengajuan || ''),
                items: Array.isArray(data.items) ? data.items : [],
                totalNominal: Number(data.totalNominal || 0),
                keterangan: String(data.keterangan || ''),
                status: (data.status as FundRequest['status']) || 'Menunggu',
                catatanPersetujuan: data.catatanPersetujuan
                  ? String(data.catatanPersetujuan)
                  : undefined,
                diprosesOlehId: data.diprosesOlehUid
                  ? String(data.diprosesOlehUid)
                  : undefined,
                diprosesOlehNama: data.diprosesOlehNama
                  ? String(data.diprosesOlehNama)
                  : undefined,
                tanggalDiproses: data.tanggalDiproses
                  ? String(data.tanggalDiproses)
                  : undefined,
                dicairkanOlehUid: data.dicairkanOlehUid
                  ? String(data.dicairkanOlehUid)
                  : undefined,
                dicairkanOlehNama: data.dicairkanOlehNama
                  ? String(data.dicairkanOlehNama)
                  : undefined,
                tanggalDicairkan: data.tanggalDicairkan
                  ? String(data.tanggalDicairkan)
                  : undefined,
                cashTransactionId: data.cashTransactionId
                  ? String(data.cashTransactionId)
                  : undefined,
              };
            });
            setState((prev) => ({ ...prev, fundRequests: list }));
          },
          onSnapErr('fundRequests')
        )
      );
    } else {
      setState((prev) =>
        prev.fundRequests.length === 0 ? prev : { ...prev, fundRequests: [] }
      );
    }

    // 5. Cash Transactions
    unsubs.push(
      onSnapshot(
        query(collection(db, 'cashTransactions'), where('orgId', '==', ORG_ID)),
        (snap) => {
          const list: CashTransaction[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              periodId: String(data.periodId || ''),
              tipe: (data.tipe as CashTransaction['tipe']) || 'masuk',
              tanggal: String(data.tanggal || ''),
              sumberAtauKeperluan: String(data.sumberAtauKeperluan || ''),
              kategori: String(data.kategori || ''),
              keterangan: String(data.keterangan || ''),
              nominal: Number(data.nominal || 0),
              activityId: data.activityId ? String(data.activityId) : undefined,
              activityNama: data.activityNama
                ? String(data.activityNama)
                : undefined,
              fundRequestId: data.fundRequestId
                ? String(data.fundRequestId)
                : undefined,
              buktiNotaDataUrl: data.buktiNotaDataUrl
                ? String(data.buktiNotaDataUrl)
                : undefined,
              buktiNamaFile: data.buktiNamaFile
                ? String(data.buktiNamaFile)
                : undefined,
              dicatatOlehId: String(data.dicatatOlehUid || ''),
              dicatatOlehNama: String(data.dicatatOlehNama || ''),
            };
          });
          setState((prev) => ({ ...prev, cashTransactions: list }));
        },
        onSnapErr('cashTransactions')
      )
    );

    // 6. Activity Expenses
    unsubs.push(
      onSnapshot(
        query(collection(db, 'activityExpenses'), where('orgId', '==', ORG_ID)),
        (snap) => {
          const list: ActivityExpense[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              periodId: String(data.periodId || ''),
              activityId: String(data.activityId || ''),
              tanggal: String(data.tanggal || ''),
              keperluan: String(data.keperluan || ''),
              nominal: Number(data.nominal || 0),
              sumberDana:
                (data.sumberDana as ActivityExpense['sumberDana']) ||
                'dana_dicairkan',
              buktiNotaDataUrl: data.buktiNotaDataUrl
                ? String(data.buktiNotaDataUrl)
                : undefined,
              buktiNamaFile: data.buktiNamaFile
                ? String(data.buktiNamaFile)
                : undefined,
              dicatatOlehId: String(data.dicatatOlehUid || ''),
              dicatatOlehNama: String(data.dicatatOlehNama || ''),
              cashTransactionId: data.cashTransactionId
                ? String(data.cashTransactionId)
                : undefined,
            };
          });
          setState((prev) => ({ ...prev, activityExpenses: list }));
        },
        onSnapErr('activityExpenses')
      )
    );

    // 7. Users list (hanya 1 akun Admin Utama yang dapat melihat semua user; lainnya hanya profil sendiri)
    const usersQuery = isBootstrappedAdminSession
      ? collection(db, 'users')
      : query(collection(db, 'users'), where('uid', '==', firebaseUser.uid));
    unsubs.push(
      onSnapshot(
        usersQuery,
        async (snap) => {
          const list: UserAccount[] = await Promise.all(
            snap.docs.map(async (d) => {
              const data = d.data();
              let email =
                d.id === firebaseUser.uid ? firebaseUser.email || '' : 'Terisolasi';
              let nim = '-';

              if (isBootstrappedAdminSession || d.id === firebaseUser.uid) {
                try {
                  const privSnap = await getDoc(
                    doc(db, 'users', d.id, 'private', 'info')
                  );
                  if (privSnap.exists()) {
                    email = String(privSnap.data().email || email);
                    nim = String(privSnap.data().nim || '-');
                  }
                } catch {
                  // Abaikan jika private/info belum tersedia
                }
              }

              const isRowAdmin =
                email === BOOTSTRAPPED_ADMIN_EMAIL ||
                (d.id === firebaseUser.uid && isBootstrappedAdminSession);
              const resolvedRole: Role = isRowAdmin
                ? 'admin'
                : data.role === 'admin'
                  ? 'anggota'
                  : (data.role as Role) || 'anggota';
              const resolvedStatus = resolveAccountStatus(
                data.status,
                data.aktif,
                isRowAdmin
              );

              return {
                id: d.id,
                nama: String(data.nama || ''),
                email,
                password: '',
                nim,
                role: resolvedRole,
                divisi: String(data.divisi || ''),
                jabatan: String(data.jabatan || ''),
                aktif: resolvedStatus === 'Aktif',
                status: resolvedStatus,
              };
            })
          );
          setState((prev) => ({ ...prev, users: list }));
          const self = list.find((u) => u.id === firebaseUser.uid);
          if (self) {
            setCurrentUser((prev) =>
              prev ? { ...prev, ...self, email: prev.email || self.email } : self
            );
          }
        },
        onSnapErr('users')
      )
    );

    return () => {
      cancelled = true;
      unsubs.forEach((u) => u());
    };
  }, [isDemoMode, firebaseUser, currentUser?.id, currentUser?.role, currentUser?.status]);

  const loginWithGoogle = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      setIsDemoMode(false);
      isDemoModeRef.current = false;
      try {
        window.localStorage.removeItem(DEMO_ROLE_STORAGE_KEY);
      } catch {
        // Abaikan error storage
      }
      setActiveTab('dashboard');
      setGlobalSearch('');
      addToast('success', 'Berhasil terhubung dengan akun Google.');
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request'
      ) {
        addToast(
          'info',
          'Login Google dibatalkan. Silakan klik kembali jika ingin masuk.'
        );
        return;
      }
      const msg =
        err instanceof Error ? err.message : 'Gagal masuk dengan Google.';
      addToast('error', `Login dibatalkan atau gagal: ${msg}`);
    }
  };

  const enterDemoMode = (role: Role) => {
    const latestDemoState = loadPersistedDemoState();
    setDemoState(latestDemoState);
    const demoUser = resolveDemoUserForRole(latestDemoState, role);

    isDemoModeRef.current = true;
    setIsDemoMode(true);
    setCurrentUser(demoUser);
    try {
      window.localStorage.setItem(DEMO_ROLE_STORAGE_KEY, role);
    } catch {
      // Abaikan error storage
    }

    const activeDemoPeriod =
      latestDemoState.periods.find((p) => p.status === 'aktif') ||
      latestDemoState.periods[0];
    if (activeDemoPeriod) {
      setSelectedPeriodId(activeDemoPeriod.id);
    }
    setActiveTab('dashboard');
    setGlobalSearch('');
    addToast('info', `Masuk ke Mode Demo sebagai ${getRoleLabel(role)}.`);
  };

  const logout = async () => {
    if (isDemoMode) {
      isDemoModeRef.current = false;
      setIsDemoMode(false);
      setCurrentUser(null);
      setGlobalSearch('');
      setActiveTab('dashboard');
      setClearModalOpen(false);
      try {
        window.localStorage.removeItem(DEMO_ROLE_STORAGE_KEY);
      } catch {
        // Abaikan error storage
      }
      addToast('info', 'Anda telah keluar dari Mode Demo. Perubahan data demo tetap tersimpan.');
      return;
    }
    await signOut(auth);
    setGlobalSearch('');
    addToast('info', 'Anda telah keluar dari sistem.');
  };

  const periodCashTransactions = useMemo(
    () => state.cashTransactions.filter((t) => t.periodId === selectedPeriodId),
    [state.cashTransactions, selectedPeriodId]
  );

  const periodActivities = useMemo(() => {
    const list = state.activities.filter((a) => a.periodId === selectedPeriodId);
    if (currentUser?.role === 'anggota') {
      return list.filter((a) => a.isPublished);
    }
    return list;
  }, [state.activities, selectedPeriodId, currentUser]);

  const periodFundRequests = useMemo(
    () =>
      currentUser?.role === 'anggota'
        ? []
        : state.fundRequests.filter((r) => r.periodId === selectedPeriodId),
    [state.fundRequests, selectedPeriodId, currentUser?.role]
  );

  const periodMembers = useMemo(
    () => state.members.filter((m) => m.periodId === selectedPeriodId),
    [state.members, selectedPeriodId]
  );

  const totalKasMasuk = useMemo(
    () =>
      periodCashTransactions
        .filter((t) => t.tipe === 'masuk')
        .reduce((acc, t) => acc + t.nominal, 0),
    [periodCashTransactions]
  );

  const totalKasKeluar = useMemo(
    () =>
      periodCashTransactions
        .filter((t) => t.tipe === 'keluar')
        .reduce((acc, t) => acc + t.nominal, 0),
    [periodCashTransactions]
  );

  const saldoKas = totalKasMasuk - totalKasKeluar;

  const getActivityMetrics = (activityId: string): ActivityMetrics => {
    const act = state.activities.find((a) => a.id === activityId);
    const totalRab = act
      ? act.rabItems.reduce((sum, item) => sum + item.jumlah * item.hargaSatuan, 0)
      : 0;

    const danaDicairkan = state.fundRequests
      .filter((r) => r.activityId === activityId && r.status === 'Dicairkan')
      .reduce((sum, r) => sum + r.totalNominal, 0);

    const realisasiPengeluaran = state.activityExpenses
      .filter((e) => e.activityId === activityId)
      .reduce((sum, e) => sum + e.nominal, 0);

    const sisaAnggaranRab = Math.max(0, totalRab - realisasiPengeluaran);
    const sisaDanaCair = danaDicairkan - realisasiPengeluaran;
    const serapanPersen =
      totalRab > 0
        ? Math.min(100, Math.round((realisasiPengeluaran / totalRab) * 100))
        : 0;

    return {
      totalRab,
      danaDicairkan,
      realisasiPengeluaran,
      sisaAnggaranRab,
      sisaDanaCair,
      serapanPersen,
    };
  };

  // === Mutations (Mode Demo lokal atau Firestore) ===
  const saveActivity: AppContextValue['saveActivity'] = (activity) => {
    if (!currentUser) return false;
    if (!isDemoMode && (!firebaseUser || currentUser.status !== 'Aktif')) return false;

    const targetPeriodId = activity.periodId || selectedPeriodId;
    if (!targetPeriodId || !state.periods.some((p) => p.id === targetPeriodId)) {
      addToast(
        'error',
        'Belum ada Periode Kepengurusan aktif. Buat periode terlebih dahulu di menu Anggota & Periode.'
      );
      return false;
    }

    if (activity.nama.trim().length < 3) {
      addToast('error', 'Nama kegiatan minimal 3 karakter.');
      return false;
    }
    if (activity.divisi.trim().length < 2) {
      addToast('error', 'Divisi penyelenggara minimal 2 karakter.');
      return false;
    }
    if (activity.penanggungJawab.trim().length < 2) {
      addToast('error', 'Nama penanggung jawab minimal 2 karakter.');
      return false;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(activity.tanggal)) {
      addToast('error', 'Format tanggal kegiatan tidak valid.');
      return false;
    }

    const cleanItems = activity.rabItems.slice(0, 50).map((item) => ({
      id: item.id,
      namaItem: clamp(item.namaItem, 120, 'Item'),
      satuan: clamp(item.satuan, 30, ''),
      jumlah: Math.max(1, Number(item.jumlah) || 1),
      hargaSatuan: Math.max(0, Number(item.hargaSatuan) || 0),
    }));

    if (cleanItems.length === 0) {
      addToast('error', 'Harap isi minimal satu item kebutuhan pada RAB.');
      return false;
    }

    if (isDemoMode) {
      if (activity.id) {
        setDemoState((prev) => ({
          ...prev,
          activities: prev.activities.map((a) =>
            a.id === activity.id
              ? {
                  ...a,
                  periodId: targetPeriodId,
                  nama: clamp(activity.nama, 160),
                  divisi: clamp(activity.divisi, 60),
                  tanggal: activity.tanggal,
                  penanggungJawab: clamp(activity.penanggungJawab, 100),
                  status: activity.status,
                  deskripsi: clamp(activity.deskripsi, 1000),
                  isPublished: Boolean(activity.isPublished),
                  rabItems: cleanItems,
                }
              : a
          ),
        }));
        addToast('success', 'Kegiatan dan RAB berhasil diperbarui (Mode Demo).');
      } else {
        const newAct: Activity = {
          id: `demo-act-${Date.now()}`,
          periodId: targetPeriodId,
          nama: clamp(activity.nama, 160),
          divisi: clamp(activity.divisi, 60),
          tanggal: activity.tanggal,
          penanggungJawab: clamp(activity.penanggungJawab, 100),
          status: activity.status,
          deskripsi: clamp(activity.deskripsi, 1000),
          isPublished: Boolean(activity.isPublished),
          rabItems: cleanItems,
          createdById: currentUser.id,
        };
        setDemoState((prev) => ({
          ...prev,
          activities: [newAct, ...prev.activities],
        }));
        addToast('success', 'Kegiatan dan RAB baru tersimpan di sesi demo.');
      }
      return true;
    }

    if (!firebaseUser) return false;
    if (activity.id) {
      const ref = doc(db, 'activities', activity.id);
      void updateDoc(ref, {
        periodId: targetPeriodId,
        nama: clamp(activity.nama, 160),
        divisi: clamp(activity.divisi, 60),
        tanggal: activity.tanggal,
        penanggungJawab: clamp(activity.penanggungJawab, 100),
        status: activity.status,
        deskripsi: clamp(activity.deskripsi, 1000),
        isPublished: Boolean(activity.isPublished),
        rabItems: cleanItems,
        updatedAt: serverTimestamp(),
      })
        .then(() => addToast('success', 'Kegiatan dan RAB berhasil diperbarui.'))
        .catch((err) => {
          try {
            handleFirestoreError(err, OperationType.UPDATE, `activities/${activity.id}`);
          } catch (thrown) {
            setFatalError(thrown as Error);
          }
        });
    } else {
      const newId = `act-${Date.now()}`;
      const ref = doc(db, 'activities', newId);
      void setDoc(ref, {
        orgId: ORG_ID,
        periodId: targetPeriodId,
        nama: clamp(activity.nama, 160),
        divisi: clamp(activity.divisi, 60),
        tanggal: activity.tanggal,
        penanggungJawab: clamp(activity.penanggungJawab, 100),
        status: activity.status,
        deskripsi: clamp(activity.deskripsi, 1000),
        isPublished: Boolean(activity.isPublished),
        rabItems: cleanItems,
        createdByUid: firebaseUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
        .then(() => addToast('success', 'Kegiatan dan RAB baru tersimpan ke Firestore.'))
        .catch((err) => {
          try {
            handleFirestoreError(err, OperationType.CREATE, `activities/${newId}`);
          } catch (thrown) {
            setFatalError(thrown as Error);
          }
        });
    }
    return true;
  };

  const deleteActivity = (activityId: string) => {
    if (!currentUser) return;
    if (!isDemoMode && (!firebaseUser || currentUser.status !== 'Aktif')) return;
    if (isDemoMode) {
      setDemoState((prev) => ({
        ...prev,
        activities: prev.activities.filter((a) => a.id !== activityId),
      }));
      addToast('info', 'Kegiatan berhasil dihapus dari sesi demo.');
      return;
    }
    void deleteDoc(doc(db, 'activities', activityId))
      .then(() => addToast('info', 'Kegiatan berhasil dihapus.'))
      .catch((err) => {
        try {
          handleFirestoreError(err, OperationType.DELETE, `activities/${activityId}`);
        } catch (thrown) {
          setFatalError(thrown as Error);
        }
      });
  };

  const createFundRequest: AppContextValue['createFundRequest'] = (payload) => {
    if (!currentUser) return false;
    if (!isDemoMode && (!firebaseUser || currentUser.status !== 'Aktif')) return false;
    if (!selectedPeriodId || !state.periods.some((p) => p.id === selectedPeriodId)) {
      addToast('error', 'Belum ada Periode Kepengurusan aktif untuk pengajuan dana.');
      return false;
    }
    if (!payload.activityId || !state.activities.some((a) => a.id === payload.activityId)) {
      addToast('error', 'Kegiatan tujuan pengajuan dana tidak ditemukan.');
      return false;
    }
    if (payload.totalNominal <= 0) {
      addToast('error', 'Nominal pengajuan dana harus lebih dari Rp 0.');
      return false;
    }

    if (isDemoMode) {
      const newReq: FundRequest = {
        id: `demo-req-${Date.now()}`,
        periodId: selectedPeriodId,
        activityId: payload.activityId,
        activityNama: clamp(payload.activityNama, 160),
        divisi: clamp(payload.divisi, 60),
        pengajuId: currentUser.id,
        pengajuNama: clamp(currentUser.nama, 100),
        tanggalPengajuan: getTodayISO(),
        items: payload.items.slice(0, 50),
        totalNominal: payload.totalNominal,
        keterangan: clamp(payload.keterangan, 600),
        status: 'Menunggu',
      };
      setDemoState((prev) => ({
        ...prev,
        fundRequests: [newReq, ...prev.fundRequests],
      }));
      addToast('success', 'Pengajuan dana berhasil dikirim (Mode Demo).');
      return true;
    }

    if (!firebaseUser) return false;
    const newId = `req-${Date.now()}`;
    void setDoc(doc(db, 'fundRequests', newId), {
      orgId: ORG_ID,
      periodId: selectedPeriodId,
      activityId: payload.activityId,
      activityNama: clamp(payload.activityNama, 160),
      divisi: clamp(payload.divisi, 60),
      pengajuUid: firebaseUser.uid,
      pengajuNama: clamp(currentUser.nama, 100),
      tanggalPengajuan: getTodayISO(),
      items: payload.items.slice(0, 50),
      totalNominal: payload.totalNominal,
      keterangan: clamp(payload.keterangan, 600),
      status: 'Menunggu',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
      .then(() =>
        addToast('success', 'Pengajuan dana berhasil dikirim ke Firestore.')
      )
      .catch((err) => {
        try {
          handleFirestoreError(err, OperationType.CREATE, `fundRequests/${newId}`);
        } catch (thrown) {
          setFatalError(thrown as Error);
        }
      });
    return true;
  };

  const processFundRequest: AppContextValue['processFundRequest'] = (
    requestId,
    decision,
    catatan
  ) => {
    if (!currentUser) return false;
    if (!isDemoMode && (!firebaseUser || currentUser.status !== 'Aktif')) return false;
    if (currentUser.role !== 'ketua_umum') {
      addToast(
        'error',
        'Hanya Ketua Umum yang berhak menyetujui atau menolak pengajuan dana.'
      );
      return false;
    }

    const req = state.fundRequests.find((r) => r.id === requestId);
    if (!req) return false;

    if (req.pengajuId === currentUser.id) {
      addToast(
        'error',
        'Akses ditolak: Pengaju dana tidak diperbolehkan menyetujui pengajuannya sendiri.'
      );
      return false;
    }

    if (req.status !== 'Menunggu') {
      addToast('error', 'Pengajuan ini sudah diproses sebelumnya.');
      return false;
    }

    if (decision === 'Ditolak' && !catatan.trim()) {
      addToast('error', 'Harap sertakan catatan alasan penolakan.');
      return false;
    }

    if (isDemoMode) {
      setDemoState((prev) => ({
        ...prev,
        fundRequests: prev.fundRequests.map((r) =>
          r.id === requestId
            ? {
                ...r,
                status: decision,
                catatanPersetujuan: clamp(
                  catatan.trim() || 'Disetujui oleh Ketua Umum.',
                  600
                ),
                diprosesOlehId: currentUser.id,
                diprosesOlehNama: clamp(currentUser.nama, 100),
                tanggalDiproses: getTodayISO(),
              }
            : r
        ),
      }));
      addToast(
        decision === 'Disetujui' ? 'success' : 'info',
        decision === 'Disetujui'
          ? 'Pengajuan dana disetujui. Menunggu pencairan Bendahara.'
          : 'Pengajuan dana ditolak dengan catatan evaluasi.'
      );
      return true;
    }

    if (!firebaseUser) return false;
    void updateDoc(doc(db, 'fundRequests', requestId), {
      status: decision,
      catatanPersetujuan: clamp(
        catatan.trim() || 'Disetujui oleh Ketua Umum.',
        600
      ),
      diprosesOlehUid: firebaseUser.uid,
      diprosesOlehNama: clamp(currentUser.nama, 100),
      tanggalDiproses: getTodayISO(),
      updatedAt: serverTimestamp(),
    })
      .then(() =>
        addToast(
          decision === 'Disetujui' ? 'success' : 'info',
          decision === 'Disetujui'
            ? 'Pengajuan dana disetujui. Menunggu pencairan Bendahara.'
            : 'Pengajuan dana ditolak dengan catatan evaluasi.'
        )
      )
      .catch((err) => {
        try {
          handleFirestoreError(err, OperationType.UPDATE, `fundRequests/${requestId}`);
        } catch (thrown) {
          setFatalError(thrown as Error);
        }
      });

    return true;
  };

  const disburseFundRequest: AppContextValue['disburseFundRequest'] = (
    requestId,
    tanggalDicairkan,
    keteranganTambahan
  ) => {
    if (!currentUser) return false;
    if (!isDemoMode && (!firebaseUser || currentUser.status !== 'Aktif')) return false;
    if (currentUser.role !== 'bendahara') {
      addToast('error', 'Hanya Bendahara yang berhak mencairkan dana.');
      return false;
    }

    const req = state.fundRequests.find((r) => r.id === requestId);
    if (!req || req.status !== 'Disetujui') {
      addToast('error', 'Hanya pengajuan Disetujui yang dapat dicairkan.');
      return false;
    }

    if (req.pengajuId === currentUser.id) {
      addToast('error', 'Pengaju dana tidak dapat mencairkan pengajuannya sendiri.');
      return false;
    }

    const txId = `${isDemoMode ? 'demo-' : ''}tx-out-${Date.now()}`;
    const tgl = tanggalDicairkan || getTodayISO();

    if (isDemoMode) {
      const newTx: CashTransaction = {
        id: txId,
        periodId: req.periodId,
        tipe: 'keluar',
        tanggal: tgl,
        sumberAtauKeperluan: clamp(`Pencairan Dana: ${req.activityNama}`, 200),
        kategori: 'Pencairan Dana Kegiatan',
        keterangan: clamp(
          keteranganTambahan?.trim() ||
            `Pencairan pengajuan dana (${req.pengajuNama}) — ${req.keterangan}`,
          600
        ),
        nominal: req.totalNominal,
        activityId: req.activityId,
        activityNama: clamp(req.activityNama, 160),
        fundRequestId: req.id,
        dicatatOlehId: currentUser.id,
        dicatatOlehNama: clamp(currentUser.nama, 100),
      };
      setDemoState((prev) => ({
        ...prev,
        cashTransactions: [newTx, ...prev.cashTransactions],
        fundRequests: prev.fundRequests.map((r) =>
          r.id === requestId
            ? {
                ...r,
                status: 'Dicairkan',
                dicairkanOlehUid: currentUser.id,
                dicairkanOlehNama: clamp(currentUser.nama, 100),
                tanggalDicairkan: tgl,
                cashTransactionId: txId,
              }
            : r
        ),
      }));
      addToast(
        'success',
        'Dana berhasil dicairkan dan otomatis tercatat sebagai Kas Keluar (Mode Demo).'
      );
      return true;
    }

    if (!firebaseUser) return false;
    const batch = writeBatch(db);

    batch.set(doc(db, 'cashTransactions', txId), {
      orgId: ORG_ID,
      periodId: req.periodId,
      tipe: 'keluar',
      tanggal: tgl,
      sumberAtauKeperluan: clamp(`Pencairan Dana: ${req.activityNama}`, 200),
      kategori: 'Pencairan Dana Kegiatan',
      keterangan: clamp(
        keteranganTambahan?.trim() ||
          `Pencairan pengajuan dana (${req.pengajuNama}) — ${req.keterangan}`,
        600
      ),
      nominal: req.totalNominal,
      activityId: req.activityId,
      activityNama: clamp(req.activityNama, 160),
      fundRequestId: req.id,
      dicatatOlehUid: firebaseUser.uid,
      dicatatOlehNama: clamp(currentUser.nama, 100),
      createdAt: serverTimestamp(),
    });

    batch.update(doc(db, 'fundRequests', requestId), {
      status: 'Dicairkan',
      dicairkanOlehUid: firebaseUser.uid,
      dicairkanOlehNama: clamp(currentUser.nama, 100),
      tanggalDicairkan: tgl,
      cashTransactionId: txId,
      updatedAt: serverTimestamp(),
    });

    void batch
      .commit()
      .then(() =>
        addToast(
          'success',
          'Dana berhasil dicairkan dan otomatis tercatat sebagai Kas Keluar.'
        )
      )
      .catch((err) => {
        try {
          handleFirestoreError(err, OperationType.WRITE, `fundRequests/${requestId}`);
        } catch (thrown) {
          setFatalError(thrown as Error);
        }
      });

    return true;
  };

  const addCashTransaction: AppContextValue['addCashTransaction'] = (payload) => {
    if (!currentUser) return false;
    if (!isDemoMode && (!firebaseUser || currentUser.status !== 'Aktif')) return false;
    const targetPeriodId = payload.periodId || selectedPeriodId;
    if (!targetPeriodId || !state.periods.some((p) => p.id === targetPeriodId)) {
      addToast('error', 'Belum ada Periode Kepengurusan aktif. Buat periode terlebih dahulu.');
      return false;
    }
    if (payload.sumberAtauKeperluan.trim().length < 2) {
      addToast('error', 'Sumber atau keperluan kas minimal 2 karakter.');
      return false;
    }
    if (payload.kategori.trim().length < 2) {
      addToast('error', 'Kategori kas minimal 2 karakter.');
      return false;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(payload.tanggal)) {
      addToast('error', 'Format tanggal transaksi tidak valid.');
      return false;
    }
    if (payload.nominal <= 0) {
      addToast('error', 'Nominal transaksi harus lebih dari Rp 0.');
      return false;
    }

    const txId = `${isDemoMode ? 'demo-' : ''}tx-${payload.tipe}-${Date.now()}`;

    if (isDemoMode) {
      const newTx: CashTransaction = {
        id: txId,
        periodId: payload.periodId,
        tipe: payload.tipe,
        tanggal: payload.tanggal,
        sumberAtauKeperluan: clamp(payload.sumberAtauKeperluan, 200),
        kategori: clamp(payload.kategori, 80),
        keterangan: clamp(payload.keterangan, 600),
        nominal: payload.nominal,
        activityId: payload.activityId,
        activityNama: payload.activityNama ? clamp(payload.activityNama, 160) : undefined,
        buktiNotaDataUrl:
          payload.buktiNotaDataUrl && payload.buktiNotaDataUrl.length <= 350000
            ? payload.buktiNotaDataUrl
            : undefined,
        buktiNamaFile: payload.buktiNamaFile
          ? clamp(payload.buktiNamaFile, 160)
          : undefined,
        dicatatOlehId: currentUser.id,
        dicatatOlehNama: clamp(currentUser.nama, 100),
      };
      const newExp: ActivityExpense | null =
        payload.tipe === 'keluar' && payload.activityId
          ? {
              id: `demo-exp-${Date.now()}`,
              periodId: payload.periodId,
              activityId: payload.activityId,
              tanggal: payload.tanggal,
              keperluan: clamp(payload.sumberAtauKeperluan, 200),
              nominal: payload.nominal,
              sumberDana: 'kas_langsung',
              buktiNotaDataUrl:
                payload.buktiNotaDataUrl && payload.buktiNotaDataUrl.length <= 350000
                  ? payload.buktiNotaDataUrl
                  : undefined,
              buktiNamaFile: payload.buktiNamaFile
                ? clamp(payload.buktiNamaFile, 160)
                : undefined,
              dicatatOlehId: currentUser.id,
              dicatatOlehNama: clamp(currentUser.nama, 100),
              cashTransactionId: txId,
            }
          : null;

      setDemoState((prev) => ({
        ...prev,
        cashTransactions: [newTx, ...prev.cashTransactions],
        activityExpenses: newExp
          ? [newExp, ...prev.activityExpenses]
          : prev.activityExpenses,
      }));
      addToast(
        'success',
        payload.tipe === 'masuk'
          ? 'Transaksi Kas Masuk tersimpan di sesi demo.'
          : 'Transaksi Kas Keluar tersimpan di sesi demo.'
      );
      return true;
    }

    if (!firebaseUser) return false;
    const batch = writeBatch(db);

    const txDoc: Record<string, unknown> = {
      orgId: ORG_ID,
      periodId: payload.periodId,
      tipe: payload.tipe,
      tanggal: payload.tanggal,
      sumberAtauKeperluan: clamp(payload.sumberAtauKeperluan, 200),
      kategori: clamp(payload.kategori, 80),
      keterangan: clamp(payload.keterangan, 600),
      nominal: payload.nominal,
      dicatatOlehUid: firebaseUser.uid,
      dicatatOlehNama: clamp(currentUser.nama, 100),
      createdAt: serverTimestamp(),
    };
    if (payload.activityId) txDoc.activityId = payload.activityId;
    if (payload.activityNama) {
      txDoc.activityNama = clamp(payload.activityNama, 160);
    }
    if (payload.buktiNotaDataUrl && payload.buktiNotaDataUrl.length <= 350000) {
      txDoc.buktiNotaDataUrl = payload.buktiNotaDataUrl;
    }
    if (payload.buktiNamaFile) {
      txDoc.buktiNamaFile = clamp(payload.buktiNamaFile, 160);
    }

    batch.set(doc(db, 'cashTransactions', txId), txDoc);

    if (payload.tipe === 'keluar' && payload.activityId) {
      const expId = `exp-${Date.now()}`;
      const expDoc: Record<string, unknown> = {
        orgId: ORG_ID,
        periodId: payload.periodId,
        activityId: payload.activityId,
        tanggal: payload.tanggal,
        keperluan: clamp(payload.sumberAtauKeperluan, 200),
        nominal: payload.nominal,
        sumberDana: 'kas_langsung',
        dicatatOlehUid: firebaseUser.uid,
        dicatatOlehNama: clamp(currentUser.nama, 100),
        cashTransactionId: txId,
        createdAt: serverTimestamp(),
      };
      if (payload.buktiNotaDataUrl && payload.buktiNotaDataUrl.length <= 350000) {
        expDoc.buktiNotaDataUrl = payload.buktiNotaDataUrl;
      }
      if (payload.buktiNamaFile) {
        expDoc.buktiNamaFile = clamp(payload.buktiNamaFile, 160);
      }
      batch.set(doc(db, 'activityExpenses', expId), expDoc);
    }

    void batch
      .commit()
      .then(() =>
        addToast(
          'success',
          payload.tipe === 'masuk'
            ? 'Transaksi Kas Masuk tersimpan di Firestore.'
            : 'Transaksi Kas Keluar tersimpan di Firestore.'
        )
      )
      .catch((err) => {
        try {
          handleFirestoreError(err, OperationType.CREATE, `cashTransactions/${txId}`);
        } catch (thrown) {
          setFatalError(thrown as Error);
        }
      });

    return true;
  };

  const deleteFundRequest = (requestId: string) => {
    if (!isSuperAdmin) {
      addToast('error', 'Hanya Admin Utama yang dapat menghapus pengajuan dana.');
      return;
    }
    if (isDemoMode) {
      setDemoState((prev) => ({
        ...prev,
        fundRequests: prev.fundRequests.filter((r) => r.id !== requestId),
      }));
      addToast('info', 'Data pengajuan dana dihapus dari sesi demo.');
      return;
    }
    void deleteDoc(doc(db, 'fundRequests', requestId))
      .then(() => addToast('info', 'Data pengajuan dana berhasil dihapus.'))
      .catch((err) => {
        try {
          handleFirestoreError(err, OperationType.DELETE, `fundRequests/${requestId}`);
        } catch (thrown) {
          setFatalError(thrown as Error);
        }
      });
  };

  const deleteCashTransaction = (txId: string) => {
    if (!currentUser) return;
    if (!isDemoMode && (!firebaseUser || currentUser.status !== 'Aktif')) return;
    const tx = state.cashTransactions.find((t) => t.id === txId);
    if (!isSuperAdmin && currentUser?.role !== 'bendahara') {
      addToast('error', 'Hanya Bendahara atau Admin Utama yang dapat menghapus transaksi kas.');
      return;
    }
    if (!isSuperAdmin && tx?.fundRequestId) {
      addToast('error', 'Transaksi kas hasil pencairan hanya dapat dihapus oleh Admin Utama.');
      return;
    }

    if (isDemoMode) {
      setDemoState((prev) => ({
        ...prev,
        cashTransactions: prev.cashTransactions.filter((t) => t.id !== txId),
        activityExpenses: prev.activityExpenses.filter(
          (e) => e.cashTransactionId !== txId
        ),
      }));
      addToast('info', 'Catatan transaksi kas dihapus dari sesi demo.');
      return;
    }

    const linkedExps = state.activityExpenses.filter(
      (e) => e.cashTransactionId === txId
    );
    const batch = writeBatch(db);
    batch.delete(doc(db, 'cashTransactions', txId));
    linkedExps.forEach((e) => {
      batch.delete(doc(db, 'activityExpenses', e.id));
    });

    void batch
      .commit()
      .then(() => addToast('info', 'Catatan transaksi kas dihapus.'))
      .catch((err) => {
        try {
          handleFirestoreError(err, OperationType.DELETE, `cashTransactions/${txId}`);
        } catch (thrown) {
          setFatalError(thrown as Error);
        }
      });
  };

  const deleteActivityExpense = (expenseId: string) => {
    if (!currentUser) return;
    if (!isDemoMode && (!firebaseUser || currentUser.status !== 'Aktif')) return;
    const exp = state.activityExpenses.find((e) => e.id === expenseId);
    if (!exp) return;
    const canDelete =
      isSuperAdmin ||
      currentUser?.role === 'bendahara' ||
      (currentUser?.role === 'ketua_panitia' && exp.dicatatOlehId === currentUser?.id);
    if (!canDelete) {
      addToast('error', 'Anda tidak memiliki izin untuk menghapus pengeluaran ini.');
      return;
    }

    if (isDemoMode) {
      setDemoState((prev) => ({
        ...prev,
        activityExpenses: prev.activityExpenses.filter((e) => e.id !== expenseId),
        cashTransactions:
          exp.cashTransactionId && (isSuperAdmin || currentUser?.role === 'bendahara')
            ? prev.cashTransactions.filter((t) => t.id !== exp.cashTransactionId)
            : prev.cashTransactions,
      }));
      addToast('info', 'Catatan pengeluaran dan bukti nota dihapus dari sesi demo.');
      return;
    }

    const batch = writeBatch(db);
    batch.delete(doc(db, 'activityExpenses', expenseId));
    if (exp.cashTransactionId && (isSuperAdmin || currentUser?.role === 'bendahara')) {
      batch.delete(doc(db, 'cashTransactions', exp.cashTransactionId));
    }

    void batch
      .commit()
      .then(() => addToast('info', 'Catatan pengeluaran dan bukti nota berhasil dihapus.'))
      .catch((err) => {
        try {
          handleFirestoreError(err, OperationType.DELETE, `activityExpenses/${expenseId}`);
        } catch (thrown) {
          setFatalError(thrown as Error);
        }
      });
  };

  const addActivityExpense: AppContextValue['addActivityExpense'] = (payload) => {
    if (!currentUser) return false;
    if (!isDemoMode && (!firebaseUser || currentUser.status !== 'Aktif')) return false;
    if (!selectedPeriodId || !state.periods.some((p) => p.id === selectedPeriodId)) {
      addToast('error', 'Belum ada Periode Kepengurusan aktif.');
      return false;
    }
    if (payload.keperluan.trim().length < 2) {
      addToast('error', 'Keperluan pengeluaran minimal 2 karakter.');
      return false;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(payload.tanggal)) {
      addToast('error', 'Format tanggal pengeluaran tidak valid.');
      return false;
    }
    if (payload.nominal <= 0) {
      addToast('error', 'Nominal pengeluaran harus lebih dari Rp 0.');
      return false;
    }

    const expId = `${isDemoMode ? 'demo-' : ''}exp-${Date.now()}`;
    const act = state.activities.find((a) => a.id === payload.activityId);
    if (!act) {
      addToast('error', 'Kegiatan tidak ditemukan.');
      return false;
    }

    if (isDemoMode) {
      let newTx: CashTransaction | null = null;
      let txId: string | undefined;
      if (payload.sumberDana === 'kas_langsung') {
        txId = `demo-tx-out-${Date.now()}`;
        newTx = {
          id: txId,
          periodId: selectedPeriodId,
          tipe: 'keluar',
          tanggal: payload.tanggal,
          sumberAtauKeperluan: clamp(payload.keperluan, 200),
          kategori: 'Pengeluaran Kegiatan',
          keterangan: clamp(`Pengeluaran langsung kegiatan ${act?.nama || ''}`, 600),
          nominal: payload.nominal,
          activityId: payload.activityId,
          activityNama: clamp(act?.nama || 'Kegiatan', 160),
          buktiNotaDataUrl:
            payload.buktiNotaDataUrl && payload.buktiNotaDataUrl.length <= 350000
              ? payload.buktiNotaDataUrl
              : undefined,
          buktiNamaFile: payload.buktiNamaFile
            ? clamp(payload.buktiNamaFile, 160)
            : undefined,
          dicatatOlehId: currentUser.id,
          dicatatOlehNama: clamp(currentUser.nama, 100),
        };
      }
      const newExp: ActivityExpense = {
        id: expId,
        periodId: selectedPeriodId,
        activityId: payload.activityId,
        tanggal: payload.tanggal,
        keperluan: clamp(payload.keperluan, 200),
        nominal: payload.nominal,
        sumberDana: payload.sumberDana,
        buktiNotaDataUrl:
          payload.buktiNotaDataUrl && payload.buktiNotaDataUrl.length <= 350000
            ? payload.buktiNotaDataUrl
            : undefined,
        buktiNamaFile: payload.buktiNamaFile
          ? clamp(payload.buktiNamaFile, 160)
          : undefined,
        dicatatOlehId: currentUser.id,
        dicatatOlehNama: clamp(currentUser.nama, 100),
        cashTransactionId: txId,
      };
      setDemoState((prev) => ({
        ...prev,
        activityExpenses: [newExp, ...prev.activityExpenses],
        cashTransactions: newTx ? [newTx, ...prev.cashTransactions] : prev.cashTransactions,
      }));
      addToast('success', 'Pengeluaran kegiatan dan foto nota tersimpan di sesi demo.');
      return true;
    }

    if (!firebaseUser) return false;
    const batch = writeBatch(db);
    let txId: string | undefined;

    if (payload.sumberDana === 'kas_langsung') {
      txId = `tx-out-${Date.now()}`;
      const txDoc: Record<string, unknown> = {
        orgId: ORG_ID,
        periodId: selectedPeriodId,
        tipe: 'keluar',
        tanggal: payload.tanggal,
        sumberAtauKeperluan: clamp(payload.keperluan, 200),
        kategori: 'Pengeluaran Kegiatan',
        keterangan: clamp(`Pengeluaran langsung kegiatan ${act?.nama || ''}`, 600),
        nominal: payload.nominal,
        activityId: payload.activityId,
        activityNama: clamp(act?.nama || 'Kegiatan', 160),
        dicatatOlehUid: firebaseUser.uid,
        dicatatOlehNama: clamp(currentUser.nama, 100),
        createdAt: serverTimestamp(),
      };
      if (payload.buktiNotaDataUrl && payload.buktiNotaDataUrl.length <= 350000) {
        txDoc.buktiNotaDataUrl = payload.buktiNotaDataUrl;
      }
      if (payload.buktiNamaFile) {
        txDoc.buktiNamaFile = clamp(payload.buktiNamaFile, 160);
      }
      batch.set(doc(db, 'cashTransactions', txId), txDoc);
    }

    const expDoc: Record<string, unknown> = {
      orgId: ORG_ID,
      periodId: selectedPeriodId,
      activityId: payload.activityId,
      tanggal: payload.tanggal,
      keperluan: clamp(payload.keperluan, 200),
      nominal: payload.nominal,
      sumberDana: payload.sumberDana,
      dicatatOlehUid: firebaseUser.uid,
      dicatatOlehNama: clamp(currentUser.nama, 100),
      createdAt: serverTimestamp(),
    };
    if (payload.buktiNotaDataUrl && payload.buktiNotaDataUrl.length <= 350000) {
      expDoc.buktiNotaDataUrl = payload.buktiNotaDataUrl;
    }
    if (payload.buktiNamaFile) {
      expDoc.buktiNamaFile = clamp(payload.buktiNamaFile, 160);
    }
    if (txId) expDoc.cashTransactionId = txId;

    batch.set(doc(db, 'activityExpenses', expId), expDoc);

    void batch
      .commit()
      .then(() =>
        addToast('success', 'Pengeluaran kegiatan dan foto nota tersimpan di Firestore.')
      )
      .catch((err) => {
        try {
          handleFirestoreError(err, OperationType.CREATE, `activityExpenses/${expId}`);
        } catch (thrown) {
          setFatalError(thrown as Error);
        }
      });

    return true;
  };

  const savePeriod: AppContextValue['savePeriod'] = (period) => {
    if (!isSuperAdmin) {
      addToast('error', 'Hanya Admin Utama yang dapat mengelola periode kepengurusan.');
      return false;
    }
    if (period.nama.trim().length < 3) {
      addToast('error', 'Nama periode minimal 3 karakter.');
      return false;
    }
    const mulai = Number(period.tahunMulai);
    const selesai = Number(period.tahunSelesai);
    if (
      Number.isNaN(mulai) ||
      Number.isNaN(selesai) ||
      mulai < 2020 ||
      mulai > 2100 ||
      selesai < 2020 ||
      selesai > 2100
    ) {
      addToast('error', 'Tahun mulai dan tahun selesai harus di antara 2020–2100.');
      return false;
    }
    if (period.ketuaUmum.trim().length < 2) {
      addToast('error', 'Nama Ketua Umum minimal 2 karakter.');
      return false;
    }
    if (period.bendahara.trim().length < 2) {
      addToast('error', 'Nama Bendahara Umum minimal 2 karakter.');
      return false;
    }

    if (isDemoMode) {
      if (period.id) {
        setDemoState((prev) => ({
          ...prev,
          periods: prev.periods.map((p) => {
            if (p.id === period.id) {
              return {
                id: p.id,
                nama: clamp(period.nama, 60),
                tahunMulai: mulai,
                tahunSelesai: selesai,
                status: period.status,
                ketuaUmum: clamp(period.ketuaUmum, 100),
                bendahara: clamp(period.bendahara, 100),
              };
            }
            if (period.status === 'aktif' && p.status === 'aktif') {
              return { ...p, status: 'arsip' };
            }
            return p;
          }),
        }));
        if (period.status === 'aktif') setSelectedPeriodId(period.id);
        addToast('success', 'Data periode kepengurusan diperbarui (Mode Demo).');
      } else {
        const newId = `demo-per-${Date.now()}`;
        const newPeriod: Period = {
          id: newId,
          nama: clamp(period.nama, 60),
          tahunMulai: mulai,
          tahunSelesai: selesai,
          status: period.status,
          ketuaUmum: clamp(period.ketuaUmum, 100),
          bendahara: clamp(period.bendahara, 100),
        };
        setDemoState((prev) => ({
          ...prev,
          periods: [
            ...(period.status === 'aktif'
              ? prev.periods.map((p) => ({ ...p, status: 'arsip' as const }))
              : prev.periods),
            newPeriod,
          ],
        }));
        if (period.status === 'aktif') setSelectedPeriodId(newId);
        addToast('success', 'Periode kepengurusan baru ditambahkan (Mode Demo).');
      }
      return true;
    }

    if (period.id) {
      void updateDoc(doc(db, 'periods', period.id), {
        nama: clamp(period.nama, 60),
        tahunMulai: mulai,
        tahunSelesai: selesai,
        status: period.status,
        ketuaUmum: clamp(period.ketuaUmum, 100),
        bendahara: clamp(period.bendahara, 100),
        updatedAt: serverTimestamp(),
      })
        .then(() => addToast('success', 'Data periode kepengurusan diperbarui.'))
        .catch((err) => {
          try {
            handleFirestoreError(err, OperationType.UPDATE, `periods/${period.id}`);
          } catch (thrown) {
            setFatalError(thrown as Error);
          }
        });
    } else {
      const newId = `per-${Date.now()}`;
      const batch = writeBatch(db);
      if (period.status === 'aktif') {
        state.periods.forEach((p) => {
          if (p.status === 'aktif') {
            batch.update(doc(db, 'periods', p.id), {
              status: 'arsip',
              updatedAt: serverTimestamp(),
            });
          }
        });
      }
      batch.set(doc(db, 'periods', newId), {
        orgId: ORG_ID,
        nama: clamp(period.nama, 60),
        tahunMulai: mulai,
        tahunSelesai: selesai,
        status: period.status,
        ketuaUmum: clamp(period.ketuaUmum, 100),
        bendahara: clamp(period.bendahara, 100),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      void batch
        .commit()
        .then(() => {
          if (period.status === 'aktif' || state.periods.length === 0) {
            setSelectedPeriodId(newId);
          }
          addToast('success', 'Periode kepengurusan baru berhasil ditambahkan.');
        })
        .catch((err) => {
          try {
            handleFirestoreError(err, OperationType.CREATE, `periods/${newId}`);
          } catch (thrown) {
            setFatalError(thrown as Error);
          }
        });
    }
    return true;
  };

  const activatePeriod = (periodId: string) => {
    if (isDemoMode) {
      setDemoState((prev) => ({
        ...prev,
        periods: prev.periods.map((p) => ({
          ...p,
          status: p.id === periodId ? 'aktif' : 'arsip',
        })),
      }));
      setSelectedPeriodId(periodId);
      addToast('success', 'Periode aktif berhasil diubah (Mode Demo).');
      return;
    }

    const batch = writeBatch(db);
    state.periods.forEach((p) => {
      batch.update(doc(db, 'periods', p.id), {
        status: p.id === periodId ? 'aktif' : 'arsip',
        updatedAt: serverTimestamp(),
      });
    });

    void batch
      .commit()
      .then(() => {
        setSelectedPeriodId(periodId);
        addToast('success', 'Periode aktif berhasil diubah.');
      })
      .catch((err) => {
        try {
          handleFirestoreError(err, OperationType.UPDATE, `periods/${periodId}`);
        } catch (thrown) {
          setFatalError(thrown as Error);
        }
      });
  };

  const saveMember: AppContextValue['saveMember'] = (member) => {
    if (!isSuperAdmin) {
      addToast('error', 'Hanya Admin Utama yang dapat menambah atau mengubah data anggota.');
      return false;
    }
    const targetPeriodId = member.periodId || selectedPeriodId;
    if (!targetPeriodId || !state.periods.some((p) => p.id === targetPeriodId)) {
      addToast(
        'error',
        'Belum ada Periode Kepengurusan aktif. Buat periode terlebih dahulu di tab Periode Kepengurusan.'
      );
      return false;
    }
    if (member.nim.trim().length < 3) {
      addToast('error', 'NIM anggota minimal 3 karakter.');
      return false;
    }
    if (member.nama.trim().length < 2) {
      addToast('error', 'Nama lengkap anggota minimal 2 karakter.');
      return false;
    }
    if (member.angkatan.trim().length < 2) {
      addToast('error', 'Angkatan minimal 2 karakter (contoh: 2025).');
      return false;
    }
    if (member.divisi.trim().length < 2) {
      addToast('error', 'Divisi anggota minimal 2 karakter.');
      return false;
    }
    if (member.jabatan.trim().length < 2) {
      addToast('error', 'Jabatan anggota minimal 2 karakter.');
      return false;
    }

    if (isDemoMode) {
      if (member.id) {
        setDemoState((prev) => ({
          ...prev,
          members: prev.members.map((m) =>
            m.id === member.id
              ? {
                  id: m.id,
                  periodId: targetPeriodId,
                  nim: clamp(member.nim, 30),
                  nama: clamp(member.nama, 100),
                  angkatan: clamp(member.angkatan, 10),
                  divisi: clamp(member.divisi, 60),
                  jabatan: clamp(member.jabatan, 80),
                  status: member.status,
                  kontak: clamp(member.kontak || '-', 40, '-'),
                }
              : m
          ),
        }));
        addToast('success', 'Data anggota diperbarui (Mode Demo).');
      } else {
        const newMember: Member = {
          id: `demo-mbr-${Date.now()}`,
          periodId: targetPeriodId,
          nim: clamp(member.nim, 30),
          nama: clamp(member.nama, 100),
          angkatan: clamp(member.angkatan, 10),
          divisi: clamp(member.divisi, 60),
          jabatan: clamp(member.jabatan, 80),
          status: member.status,
          kontak: clamp(member.kontak || '-', 40, '-'),
        };
        setDemoState((prev) => ({
          ...prev,
          members: [...prev.members, newMember],
        }));
        addToast('success', 'Anggota baru ditambahkan (Mode Demo).');
      }
      return true;
    }

    const batch = writeBatch(db);
    if (member.id) {
      batch.update(doc(db, 'members', member.id), {
        periodId: targetPeriodId,
        nim: clamp(member.nim, 30),
        nama: clamp(member.nama, 100),
        angkatan: clamp(member.angkatan, 10),
        divisi: clamp(member.divisi, 60),
        jabatan: clamp(member.jabatan, 80),
        status: member.status,
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'members', member.id, 'private', 'contact'), {
        kontak: clamp(member.kontak || '-', 40, '-'),
        updatedAt: serverTimestamp(),
      });
      void batch
        .commit()
        .then(() => addToast('success', 'Data anggota berhasil diperbarui.'))
        .catch((err) => {
          try {
            handleFirestoreError(err, OperationType.UPDATE, `members/${member.id}`);
          } catch (thrown) {
            setFatalError(thrown as Error);
          }
        });
    } else {
      const newId = `mbr-${Date.now()}`;
      batch.set(doc(db, 'members', newId), {
        orgId: ORG_ID,
        periodId: targetPeriodId,
        nim: clamp(member.nim, 30),
        nama: clamp(member.nama, 100),
        angkatan: clamp(member.angkatan, 10),
        divisi: clamp(member.divisi, 60),
        jabatan: clamp(member.jabatan, 80),
        status: member.status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'members', newId, 'private', 'contact'), {
        kontak: clamp(member.kontak || '-', 40, '-'),
        updatedAt: serverTimestamp(),
      });
      void batch
        .commit()
        .then(() => addToast('success', 'Anggota baru berhasil ditambahkan.'))
        .catch((err) => {
          try {
            handleFirestoreError(err, OperationType.CREATE, `members/${newId}`);
          } catch (thrown) {
            setFatalError(thrown as Error);
          }
        });
    }
    return true;
  };

  const saveDivision: AppContextValue['saveDivision'] = (division) => {
    if (!isSuperAdmin) {
      addToast('error', 'Hanya Admin Utama yang dapat mengelola daftar divisi.');
      return false;
    }
    const cleanNama = clamp(division.nama, 60);
    const cleanDeskripsi = clamp(division.deskripsi, 300);
    if (cleanNama.length < 2) {
      addToast('error', 'Nama divisi minimal 2 karakter.');
      return false;
    }
    const isDuplicate = state.divisions.some(
      (d) =>
        d.id !== division.id &&
        d.nama.trim().toLowerCase() === cleanNama.toLowerCase()
    );
    if (isDuplicate) {
      addToast('error', `Divisi "${cleanNama}" sudah ada di daftar.`);
      return false;
    }

    if (isDemoMode) {
      if (division.id) {
        setDemoState((prev) => ({
          ...prev,
          divisions: prev.divisions
            .map((d) =>
              d.id === division.id
                ? { ...d, nama: cleanNama, deskripsi: cleanDeskripsi }
                : d
            )
            .sort((a, b) => a.nama.localeCompare(b.nama, 'id')),
        }));
        addToast('success', 'Data divisi diperbarui (Mode Demo).');
      } else {
        const newDiv: Division = {
          id: `demo-div-${Date.now()}`,
          nama: cleanNama,
          deskripsi: cleanDeskripsi,
        };
        setDemoState((prev) => ({
          ...prev,
          divisions: [...prev.divisions, newDiv].sort((a, b) =>
            a.nama.localeCompare(b.nama, 'id')
          ),
        }));
        addToast('success', `Divisi "${cleanNama}" ditambahkan (Mode Demo).`);
      }
      return true;
    }

    if (division.id) {
      const payload: Record<string, unknown> = {
        nama: cleanNama,
        deskripsi: cleanDeskripsi,
        updatedAt: serverTimestamp(),
      };
      void updateDoc(doc(db, 'divisions', division.id), payload)
        .then(() => addToast('success', 'Data divisi berhasil diperbarui.'))
        .catch((err) => {
          try {
            handleFirestoreError(err, OperationType.UPDATE, `divisions/${division.id}`);
          } catch (thrown) {
            setFatalError(thrown as Error);
          }
        });
    } else {
      const newId = `div-${Date.now()}`;
      const payload: Record<string, unknown> = {
        orgId: ORG_ID,
        nama: cleanNama,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (cleanDeskripsi) {
        payload.deskripsi = cleanDeskripsi;
      }
      void setDoc(doc(db, 'divisions', newId), payload)
        .then(() => addToast('success', `Divisi "${cleanNama}" berhasil ditambahkan.`))
        .catch((err) => {
          try {
            handleFirestoreError(err, OperationType.CREATE, `divisions/${newId}`);
          } catch (thrown) {
            setFatalError(thrown as Error);
          }
        });
    }
    return true;
  };

  const deleteDivision = (divisionId: string) => {
    if (!isSuperAdmin) {
      addToast('error', 'Hanya Admin Utama yang dapat menghapus divisi.');
      return;
    }
    if (isDemoMode) {
      setDemoState((prev) => ({
        ...prev,
        divisions: prev.divisions.filter((d) => d.id !== divisionId),
      }));
      addToast('info', 'Divisi dihapus dari sesi demo.');
      return;
    }
    void deleteDoc(doc(db, 'divisions', divisionId))
      .then(() => addToast('info', 'Divisi berhasil dihapus.'))
      .catch((err) => {
        try {
          handleFirestoreError(err, OperationType.DELETE, `divisions/${divisionId}`);
        } catch (thrown) {
          setFatalError(thrown as Error);
        }
      });
  };

  const deletePeriod = (periodId: string) => {
    if (!isSuperAdmin) {
      addToast('error', 'Hanya Admin Utama yang dapat menghapus periode kepengurusan.');
      return;
    }
    if (isDemoMode) {
      setDemoState((prev) => ({
        ...prev,
        periods: prev.periods.filter((p) => p.id !== periodId),
      }));
      if (selectedPeriodId === periodId) {
        const next = state.periods.find((p) => p.id !== periodId);
        setSelectedPeriodId(next?.id || '');
      }
      addToast('info', 'Periode kepengurusan dihapus dari sesi demo.');
      return;
    }
    void deleteDoc(doc(db, 'periods', periodId))
      .then(() => {
        if (selectedPeriodId === periodId) {
          const next = state.periods.find((p) => p.id !== periodId);
          setSelectedPeriodId(next?.id || '');
        }
        addToast('info', 'Periode kepengurusan berhasil dihapus.');
      })
      .catch((err) => {
        try {
          handleFirestoreError(err, OperationType.DELETE, `periods/${periodId}`);
        } catch (thrown) {
          setFatalError(thrown as Error);
        }
      });
  };

  const deleteMember = (memberId: string) => {
    if (!isSuperAdmin) {
      addToast('error', 'Hanya Admin Utama yang dapat menghapus data anggota.');
      return;
    }
    if (isDemoMode) {
      setDemoState((prev) => ({
        ...prev,
        members: prev.members.filter((m) => m.id !== memberId),
      }));
      addToast('info', 'Data anggota dihapus dari sesi demo.');
      return;
    }
    const batch = writeBatch(db);
    batch.delete(doc(db, 'members', memberId));
    batch.delete(doc(db, 'members', memberId, 'private', 'contact'));
    void batch
      .commit()
      .then(() => addToast('info', 'Data anggota berhasil dihapus.'))
      .catch((err) => {
        try {
          handleFirestoreError(err, OperationType.DELETE, `members/${memberId}`);
        } catch (thrown) {
          setFatalError(thrown as Error);
        }
      });
  };

  const isProtectedAdminAccount = (target?: UserAccount | null, targetId?: string) => {
    if (!target && !targetId) return false;
    if (targetId && currentUser && targetId === currentUser.id) return true;
    if (!target) return false;
    return (
      target.role === 'admin' ||
      target.email === BOOTSTRAPPED_ADMIN_EMAIL
    );
  };

  const saveUser: AppContextValue['saveUser'] = (user) => {
    if (!isSuperAdmin || !currentUser) {
      addToast('error', 'Hanya Admin Utama yang dapat mengubah data dan peran pengguna.');
      return false;
    }
    if (!isDemoMode && !firebaseUser) {
      addToast('error', 'Hanya Admin Utama yang dapat mengubah data dan peran pengguna.');
      return false;
    }

    if (user.id) {
      if (user.nama.trim().length < 2) {
        addToast('error', 'Nama lengkap pengguna minimal 2 karakter.');
        return false;
      }
      if (user.divisi.trim().length < 1) {
        addToast('error', 'Divisi pengguna harus diisi.');
        return false;
      }
      if (user.jabatan.trim().length < 1) {
        addToast('error', 'Jabatan pengguna harus diisi.');
        return false;
      }

      const existingTarget = state.users.find((u) => u.id === user.id);
      const isMainAdminTarget =
        isProtectedAdminAccount(existingTarget, user.id) ||
        user.email === BOOTSTRAPPED_ADMIN_EMAIL;

      if (!isMainAdminTarget && user.role === 'admin') {
        addToast(
          'error',
          'Peran Admin hanya diperuntukkan bagi 1 akun pengendali utama.'
        );
        return false;
      }

      const safeRole: Role = isMainAdminTarget ? 'admin' : user.role;
      const safeStatus: AccountStatus = isMainAdminTarget ? 'Aktif' : user.status;
      const safeAktif = safeStatus === 'Aktif';

      if (isDemoMode) {
        setDemoState((prev) => ({
          ...prev,
          users: prev.users.map((u) =>
            u.id === user.id
              ? {
                  ...u,
                  nama: clamp(user.nama, 100),
                  email: clamp(user.email, 150),
                  nim: clamp(user.nim || '-', 30, '-'),
                  role: safeRole,
                  divisi: clamp(user.divisi, 60),
                  jabatan: clamp(user.jabatan, 80),
                  status: safeStatus,
                  aktif: safeAktif,
                }
              : u
          ),
        }));
        if (user.id === currentUser.id) {
          setCurrentUser((prev) =>
            prev
              ? {
                  ...prev,
                  nama: clamp(user.nama, 100),
                  nim: clamp(user.nim || '-', 30, '-'),
                  divisi: clamp(user.divisi, 60),
                  jabatan: clamp(user.jabatan, 80),
                  status: 'Aktif',
                  aktif: true,
                }
              : prev
          );
        }
        addToast('success', 'Data akun pengguna diperbarui (Mode Demo).');
        return true;
      }

      const batch = writeBatch(db);
      batch.update(doc(db, 'users', user.id), {
        nama: clamp(user.nama, 100),
        role: safeRole,
        divisi: clamp(user.divisi, 60),
        jabatan: clamp(user.jabatan, 80),
        status: safeStatus,
        aktif: safeAktif,
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'users', user.id, 'private', 'info'), {
        email: clamp(user.email, 150),
        nim: clamp(user.nim || '-', 30, '-'),
        updatedAt: serverTimestamp(),
      });
      void batch
        .commit()
        .then(() => addToast('success', 'Data akun pengguna diperbarui.'))
        .catch((err) => {
          try {
            handleFirestoreError(err, OperationType.UPDATE, `users/${user.id}`);
          } catch (thrown) {
            setFatalError(thrown as Error);
          }
        });
      return true;
    } else {
      addToast(
        'info',
        'Pengguna baru akan otomatis terdaftar saat login pertama dengan Google, lalu Admin Utama dapat menyetujui dan mengatur perannya di halaman ini.'
      );
      return false;
    }
  };

  const toggleUserRole = (userId: string, role: Role) => {
    if (!isSuperAdmin || !currentUser) {
      addToast('error', 'Hanya Admin Utama yang dapat mengubah peran pengguna.');
      return;
    }
    if (!isDemoMode && !firebaseUser) {
      addToast('error', 'Hanya Admin Utama yang dapat mengubah peran pengguna.');
      return;
    }
    const targetUser = state.users.find((u) => u.id === userId);
    if (isProtectedAdminAccount(targetUser, userId)) {
      addToast('error', 'Peran Admin Utama tidak dapat diubah.');
      return;
    }
    if (role === 'admin') {
      addToast(
        'error',
        'Peran Admin hanya diperuntukkan bagi 1 akun pengendali utama.'
      );
      return;
    }

    if (isDemoMode) {
      setDemoState((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === userId ? { ...u, role } : u)),
      }));
      addToast('success', 'Peran pengguna diperbarui (Mode Demo).');
      return;
    }

    const currentStatus = resolveAccountStatus(
      targetUser?.status,
      targetUser?.aktif,
      false
    );
    void updateDoc(doc(db, 'users', userId), {
      role,
      status: currentStatus,
      aktif: currentStatus === 'Aktif',
      updatedAt: serverTimestamp(),
    })
      .then(() => addToast('success', 'Peran pengguna berhasil diperbarui.'))
      .catch((err) => {
        try {
          handleFirestoreError(err, OperationType.UPDATE, `users/${userId}`);
        } catch (thrown) {
          setFatalError(thrown as Error);
        }
      });
  };

  const updateUserStatus = (userId: string, status: AccountStatus) => {
    if (!isSuperAdmin || !currentUser) {
      addToast('error', 'Hanya Admin Utama yang dapat mengubah status persetujuan akun.');
      return;
    }
    if (!isDemoMode && !firebaseUser) {
      addToast('error', 'Hanya Admin Utama yang dapat mengubah status persetujuan akun.');
      return;
    }
    const targetUser = state.users.find((u) => u.id === userId);
    if (isProtectedAdminAccount(targetUser, userId)) {
      addToast(
        'error',
        'Akun Admin Utama harus selalu berstatus Aktif dan tidak dapat ditolak atau dinonaktifkan.'
      );
      return;
    }

    const nextAktif = status === 'Aktif';
    const prevStatus = targetUser?.status || 'Menunggu';
    const successMessage =
      status === 'Aktif'
        ? prevStatus === 'Menunggu'
          ? `Akun ${targetUser?.nama || 'pengguna'} disetujui dan sekarang Aktif.`
          : `Akun ${targetUser?.nama || 'pengguna'} berhasil diaktifkan kembali.`
        : status === 'Ditolak'
          ? prevStatus === 'Aktif'
            ? `Akun ${targetUser?.nama || 'pengguna'} dinonaktifkan.`
            : `Pendaftaran akun ${targetUser?.nama || 'pengguna'} ditolak.`
          : `Status akun ${targetUser?.nama || 'pengguna'} diubah menjadi Menunggu.`;

    if (isDemoMode) {
      setDemoState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === userId ? { ...u, status, aktif: nextAktif } : u
        ),
      }));
      addToast(
        status === 'Aktif' ? 'success' : 'info',
        `${successMessage} (Mode Demo)`
      );
      return;
    }

    const updatePayload: Record<string, unknown> = {
      status,
      aktif: nextAktif,
      updatedAt: serverTimestamp(),
    };
    if (status === 'Aktif' && targetUser?.jabatan === 'Calon Anggota') {
      updatePayload.jabatan = 'Anggota Aktif';
    }

    void updateDoc(doc(db, 'users', userId), updatePayload)
      .then(() =>
        addToast(status === 'Aktif' ? 'success' : 'info', successMessage)
      )
      .catch((err) => {
        try {
          handleFirestoreError(err, OperationType.UPDATE, `users/${userId}`);
        } catch (thrown) {
          setFatalError(thrown as Error);
        }
      });
  };

  const resetDemoData = () => {
    if (isDemoMode) {
      const fresh = createDemoDataset();
      setDemoState(fresh);
      try {
        window.localStorage.setItem(DEMO_STATE_STORAGE_KEY, JSON.stringify(fresh));
      } catch {
        // Abaikan error storage
      }
      const matchingUser =
        fresh.users.find((u) => u.role === currentUser?.role) || fresh.users[0];
      setCurrentUser(matchingUser);
      if (fresh.periods[0]) {
        setSelectedPeriodId(fresh.periods[0].id);
      }
      addToast('success', 'Data Mode Demo dikembalikan ke kondisi contoh awal.');
      return;
    }
    if (!firebaseUser || !isSuperAdmin) {
      addToast('error', 'Hanya Admin Utama yang dapat memuat ulang data awal.');
      return;
    }
    void seedFirestoreIfEmpty(firebaseUser, true);
  };

  const clearAllData = async (mode: 'dummy_only' | 'all_data'): Promise<boolean> => {
    if (!isSuperAdmin) {
      addToast('error', 'Hanya Admin Utama yang dapat membersihkan data.');
      return false;
    }

    if (isDemoMode) {
      const initialDemo = createDemoDataset();
      const dummyIds = {
        periods: new Set(initialDemo.periods.map((p) => p.id)),
        divisions: new Set(initialDemo.divisions.map((d) => d.id)),
        members: new Set(initialDemo.members.map((m) => m.id)),
        activities: new Set(initialDemo.activities.map((a) => a.id)),
        fundRequests: new Set(initialDemo.fundRequests.map((r) => r.id)),
        cashTransactions: new Set(initialDemo.cashTransactions.map((t) => t.id)),
        activityExpenses: new Set(initialDemo.activityExpenses.map((e) => e.id)),
      };
      setDemoState((prev) => ({
        ...prev,
        periods:
          mode === 'all_data'
            ? []
            : prev.periods.filter((p) => !dummyIds.periods.has(p.id)),
        divisions:
          mode === 'all_data'
            ? []
            : prev.divisions.filter((d) => !dummyIds.divisions.has(d.id)),
        members:
          mode === 'all_data'
            ? []
            : prev.members.filter((m) => !dummyIds.members.has(m.id)),
        activities:
          mode === 'all_data'
            ? []
            : prev.activities.filter((a) => !dummyIds.activities.has(a.id)),
        fundRequests:
          mode === 'all_data'
            ? []
            : prev.fundRequests.filter((r) => !dummyIds.fundRequests.has(r.id)),
        cashTransactions:
          mode === 'all_data'
            ? []
            : prev.cashTransactions.filter((t) => !dummyIds.cashTransactions.has(t.id)),
        activityExpenses:
          mode === 'all_data'
            ? []
            : prev.activityExpenses.filter((e) => !dummyIds.activityExpenses.has(e.id)),
      }));
      addToast(
        'success',
        mode === 'dummy_only'
          ? 'Data contoh awal berhasil dibersihkan dari sesi demo.'
          : 'Seluruh data operasional sesi demo dikosongkan.'
      );
      return true;
    }

    if (!firebaseUser) {
      addToast('error', 'Hanya Admin Utama yang dapat membersihkan data.');
      return false;
    }

    try {
      const dummyIds = {
        periods: new Set(INITIAL_SEED_DATA.periods.map((p) => p.id)),
        divisions: new Set(INITIAL_SEED_DATA.divisions.map((d) => d.id)),
        members: new Set(INITIAL_SEED_DATA.members.map((m) => m.id)),
        activities: new Set(INITIAL_SEED_DATA.activities.map((a) => a.id)),
        fundRequests: new Set(INITIAL_SEED_DATA.fundRequests.map((r) => r.id)),
        cashTransactions: new Set(INITIAL_SEED_DATA.cashTransactions.map((t) => t.id)),
        activityExpenses: new Set(INITIAL_SEED_DATA.activityExpenses.map((e) => e.id)),
      };

      const targetCols = [
        'activityExpenses',
        'cashTransactions',
        'fundRequests',
        'activities',
        'members',
        'divisions',
        'periods',
      ] as const;

      const refsToDelete: ReturnType<typeof doc>[] = [];

      for (const colName of targetCols) {
        const snap = await getDocs(
          query(collection(db, colName), where('orgId', '==', ORG_ID))
        );
        snap.docs.forEach((d) => {
          if (mode === 'all_data' || dummyIds[colName].has(d.id)) {
            refsToDelete.push(doc(db, colName, d.id));
            if (colName === 'members') {
              refsToDelete.push(doc(db, 'members', d.id, 'private', 'contact'));
            }
          }
        });
      }

      const CHUNK_SIZE = 400;
      for (let i = 0; i < refsToDelete.length; i += CHUNK_SIZE) {
        const chunk = refsToDelete.slice(i, i + CHUNK_SIZE);
        const batch = writeBatch(db);
        chunk.forEach((ref) => batch.delete(ref));
        if (i + CHUNK_SIZE >= refsToDelete.length) {
          batch.set(doc(db, 'appMeta', 'seed'), {
            orgId: ORG_ID,
            seedStatus: 'cleared',
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
      }

      if (refsToDelete.length === 0) {
        await setDoc(doc(db, 'appMeta', 'seed'), {
          orgId: ORG_ID,
          seedStatus: 'cleared',
          updatedAt: serverTimestamp(),
        });
      }

      addToast(
        'success',
        mode === 'dummy_only'
          ? 'Seluruh data contoh (dummy) berhasil dibersihkan dari Firestore.'
          : 'Seluruh data operasional berhasil dikosongkan. Akun pengguna tetap aman.'
      );
      return true;
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, 'clearAllData');
      } catch (thrown) {
        setFatalError(thrown as Error);
      }
      return false;
    }
  };

  return (
    <AppContext.Provider
      value={{
        state,
        isDemoMode,
        authLoading,
        dataLoading,
        firebaseUser,
        currentUser,
        isSuperAdmin,
        activeTab,
        setActiveTab,
        selectedPeriodId,
        setSelectedPeriodId,
        activePeriod,
        selectedPeriod,
        globalSearch,
        setGlobalSearch,
        toasts,
        addToast,
        dismissToast,
        loginWithGoogle,
        enterDemoMode,
        logout,
        periodCashTransactions,
        periodActivities,
        periodFundRequests,
        periodMembers,
        totalKasMasuk,
        totalKasKeluar,
        saldoKas,
        getActivityMetrics,
        saveActivity,
        deleteActivity,
        createFundRequest,
        processFundRequest,
        disburseFundRequest,
        deleteFundRequest,
        addCashTransaction,
        deleteCashTransaction,
        addActivityExpense,
        deleteActivityExpense,
        savePeriod,
        activatePeriod,
        deletePeriod,
        saveDivision,
        deleteDivision,
        saveMember,
        deleteMember,
        saveUser,
        toggleUserRole,
        updateUserStatus,
        resetDemoData,
        clearAllData,
        clearModalOpen,
        setClearModalOpen,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
