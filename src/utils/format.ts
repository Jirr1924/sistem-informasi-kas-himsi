import { Role } from '../types/hmps';

export function formatRupiah(amount: number): string {
  const rounded = Math.round(amount || 0);
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(rounded);
}

export function formatRupiahCompact(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1_000_000_000) {
    return `${sign}Rp ${(abs / 1_000_000_000).toFixed(1).replace('.', ',')} M`;
  }
  if (abs >= 1_000_000) {
    return `${sign}Rp ${(abs / 1_000_000).toFixed(1).replace('.', ',')} Jt`;
  }
  if (abs >= 1_000) {
    return `${sign}Rp ${Math.round(abs / 1_000)} Rb`;
  }
  return `${sign}Rp ${abs}`;
}

const BULAN_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const BULAN_PENDEK_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

export function formatDateID(isoDate?: string): string {
  if (!isoDate) return '-';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const [y, m, d] = parts;
  const monthIdx = parseInt(m, 10) - 1;
  const day = parseInt(d, 10);
  if (Number.isNaN(monthIdx) || monthIdx < 0 || monthIdx > 11 || Number.isNaN(day)) {
    return isoDate;
  }
  return `${day} ${BULAN_ID[monthIdx]} ${y}`;
}

export function formatShortDateID(isoDate?: string): string {
  if (!isoDate) return '-';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const [y, m, d] = parts;
  const monthIdx = parseInt(m, 10) - 1;
  const day = parseInt(d, 10);
  if (Number.isNaN(monthIdx) || monthIdx < 0 || monthIdx > 11 || Number.isNaN(day)) {
    return isoDate;
  }
  return `${day} ${BULAN_PENDEK_ID[monthIdx]} ${y}`;
}

export function getShortMonthLabel(monthKey: string): string {
  // monthKey: YYYY-MM
  const [y, m] = monthKey.split('-');
  const idx = parseInt(m, 10) - 1;
  if (idx < 0 || idx > 11) return monthKey;
  return `${BULAN_PENDEK_ID[idx]} '${y.slice(2)}`;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getRoleLabel(role: Role): string {
  switch (role) {
    case 'admin':
      return 'Admin';
    case 'ketua_umum':
      return 'Ketua Umum';
    case 'bendahara':
      return 'Bendahara';
    case 'ketua_panitia':
      return 'Ketua Panitia / Divisi';
    case 'anggota':
      return 'Anggota';
  }
}

export function getRoleDescription(role: Role): string {
  switch (role) {
    case 'admin':
      return 'Mengelola data pengguna, peran, anggota, dan periode kepengurusan.';
    case 'ketua_umum':
      return 'Menyetujui atau menolak pengajuan dana serta memantau kas dan laporan.';
    case 'bendahara':
      return 'Mencatat kas masuk/keluar, mencairkan dana, unggah nota, dan ekspor laporan.';
    case 'ketua_panitia':
      return 'Membuat kegiatan dan RAB, mengajukan dana, serta mencatat pengeluaran.';
    case 'anggota':
      return 'Melihat informasi kegiatan dan laporan keuangan yang dipublikasikan.';
  }
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

export async function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca berkas gambar.'));
    reader.onload = () => {
      const result = reader.result as string;
      if (!file.type.startsWith('image/')) {
        resolve(result);
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(result);
      img.onload = () => {
        const maxWidth = 760;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        let quality = 0.72;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        while (dataUrl.length > 300000 && quality > 0.3) {
          quality -= 0.12;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        resolve(dataUrl);
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

export function createSampleReceiptSvg(
  toko: string,
  tanggal: string,
  item: string,
  nominal: number,
  nomorNota: string
): string {
  const formatted = formatRupiah(nominal);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="320" viewBox="0 0 420 320">
    <rect width="420" height="320" rx="12" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2"/>
    <rect x="20" y="20" width="380" height="58" rx="8" fill="#1d4ed8"/>
    <text x="36" y="47" font-family="sans-serif" font-size="15" font-weight="bold" fill="#ffffff">${toko}</text>
    <text x="36" y="66" font-family="monospace" font-size="11" fill="#dbeafe">NOTA RESMI · ${nomorNota}</text>
    <text x="36" y="110" font-family="sans-serif" font-size="12" fill="#475569">Tanggal Transaksi</text>
    <text x="384" y="110" text-anchor="end" font-family="sans-serif" font-size="12" font-weight="bold" fill="#0f172a">${tanggal}</text>
    <line x1="36" y1="126" x2="384" y2="126" stroke="#e2e8f0" stroke-dasharray="4 4"/>
    <text x="36" y="154" font-family="sans-serif" font-size="12" fill="#475569">Uraian / Keperluan</text>
    <text x="36" y="176" font-family="sans-serif" font-size="13" font-weight="bold" fill="#0f172a">${item}</text>
    <line x1="36" y1="202" x2="384" y2="202" stroke="#e2e8f0" stroke-dasharray="4 4"/>
    <text x="36" y="232" font-family="sans-serif" font-size="13" font-weight="bold" fill="#334155">TOTAL BAYAR</text>
    <text x="384" y="234" text-anchor="end" font-family="monospace" font-size="18" font-weight="bold" fill="#1d4ed8">${formatted}</text>
    <rect x="260" y="254" width="124" height="34" rx="6" fill="#dcfce7" stroke="#86efac"/>
    <text x="322" y="276" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="bold" fill="#15803d">LUNAS / SAH</text>
    <text x="36" y="276" font-family="sans-serif" font-size="11" fill="#64748b">Arsip Digital HMPS SI</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
