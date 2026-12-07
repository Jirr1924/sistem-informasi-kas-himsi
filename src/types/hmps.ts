export type Role =
  | 'admin'
  | 'ketua_umum'
  | 'bendahara'
  | 'ketua_panitia'
  | 'anggota';

export type PageTab =
  | 'dashboard'
  | 'kegiatan'
  | 'pengajuan'
  | 'kas'
  | 'organisasi'
  | 'laporan';

export interface Period {
  id: string;
  nama: string;
  tahunMulai: number;
  tahunSelesai: number;
  status: 'aktif' | 'arsip';
  ketuaUmum: string;
  bendahara: string;
}

export interface Division {
  id: string;
  nama: string;
  deskripsi?: string;
}

export type AccountStatus = 'Menunggu' | 'Aktif' | 'Ditolak';

export interface UserAccount {
  id: string;
  nama: string;
  email: string;
  password: string;
  nim: string;
  role: Role;
  divisi: string;
  jabatan: string;
  aktif: boolean;
  status: AccountStatus;
}

export interface Member {
  id: string;
  periodId: string;
  nim: string;
  nama: string;
  angkatan: string;
  divisi: string;
  jabatan: string;
  status: 'Aktif' | 'Nonaktif';
  kontak: string;
}

export interface RabItem {
  id: string;
  namaItem: string;
  satuan: string;
  jumlah: number;
  hargaSatuan: number;
}

export type ActivityStatus = 'Direncanakan' | 'Berjalan' | 'Selesai';

export interface Activity {
  id: string;
  periodId: string;
  nama: string;
  divisi: string;
  tanggal: string; // YYYY-MM-DD
  penanggungJawab: string;
  status: ActivityStatus;
  deskripsi: string;
  isPublished: boolean;
  rabItems: RabItem[];
  createdById: string;
}

export type FundRequestStatus =
  | 'Menunggu'
  | 'Disetujui'
  | 'Ditolak'
  | 'Dicairkan';

export interface FundRequestItem {
  rabItemId: string;
  namaItem: string;
  satuan: string;
  jumlah: number;
  hargaSatuan: number;
}

export interface FundRequest {
  id: string;
  periodId: string;
  activityId: string;
  activityNama: string;
  divisi: string;
  pengajuId: string;
  pengajuNama: string;
  tanggalPengajuan: string; // YYYY-MM-DD
  items: FundRequestItem[];
  totalNominal: number;
  keterangan: string;
  status: FundRequestStatus;
  catatanPersetujuan?: string;
  diprosesOlehId?: string;
  diprosesOlehNama?: string;
  tanggalDiproses?: string;
  dicairkanOlehUid?: string;
  dicairkanOlehNama?: string;
  tanggalDicairkan?: string;
  cashTransactionId?: string;
}

export type CashTransactionType = 'masuk' | 'keluar';

export interface CashTransaction {
  id: string;
  periodId: string;
  tipe: CashTransactionType;
  tanggal: string; // YYYY-MM-DD
  sumberAtauKeperluan: string;
  kategori: string;
  keterangan: string;
  nominal: number;
  activityId?: string;
  activityNama?: string;
  fundRequestId?: string;
  buktiNotaDataUrl?: string;
  buktiNamaFile?: string;
  dicatatOlehId: string;
  dicatatOlehNama: string;
}

export interface ActivityExpense {
  id: string;
  periodId: string;
  activityId: string;
  tanggal: string; // YYYY-MM-DD
  keperluan: string;
  nominal: number;
  sumberDana: 'dana_dicairkan' | 'kas_langsung';
  buktiNotaDataUrl?: string;
  buktiNamaFile?: string;
  dicatatOlehId: string;
  dicatatOlehNama: string;
  cashTransactionId?: string;
}

export interface AppState {
  periods: Period[];
  divisions: Division[];
  users: UserAccount[];
  members: Member[];
  activities: Activity[];
  fundRequests: FundRequest[];
  cashTransactions: CashTransaction[];
  activityExpenses: ActivityExpense[];
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}
