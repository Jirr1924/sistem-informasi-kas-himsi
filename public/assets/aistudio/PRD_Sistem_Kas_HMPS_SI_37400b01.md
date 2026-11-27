# Product Requirements Document (PRD)

# Sistem Informasi Pengelolaan Kegiatan dan Kas HMPS SI Berbasis Web

| Item | Keterangan |
| --- | --- |
| Proyek Mata Kuliah | Manajemen Proyek Sistem Informasi |
| Dosen Pengampu | Yudi Sutaryana, M.Kom |
| Program Studi | Sistem Informasi, Semester V Kelas B |
| Institusi | STMIK Syaikh Zainuddin NW Anjani |
| Organisasi Pengguna | HMPS SI (Himpunan Mahasiswa Program Studi Sistem Informasi) |
| Model Pengembangan | SDLC Prototype |
| Versi Dokumen | 1.0 — 12 November 2026 |

---

## 1. Pendahuluan

Dokumen ini menjelaskan kebutuhan produk (*product requirements*) untuk pembangunan **Sistem Informasi Pengelolaan Kegiatan dan Kas HMPS SI Berbasis Web**. Sistem ini menggabungkan tiga pekerjaan yang selama ini dilakukan terpisah dan manual di HMPS SI — pencatatan kas oleh bendahara, pengelolaan kegiatan beserta anggarannya, dan penyusunan laporan pertanggungjawaban — ke dalam satu website dengan data terpusat.

### 1.1 Permasalahan pada Kondisi Saat Ini

- Pencatatan kas masih manual sehingga rawan lupa catat dan salah hitung.
- Pengajuan dana dari divisi atau panitia sering disampaikan secara lisan atau lewat pesan sehingga tidak terdokumentasi.
- Bukti transaksi (nota/kuitansi) disimpan masing-masing divisi sehingga berisiko hilang.
- Saldo kas tidak dapat dipantau langsung oleh ketua dan pengurus lain.
- Penyusunan laporan pertanggungjawaban di akhir kegiatan memakan waktu karena seluruh catatan harus direkap ulang.

### 1.2 Tujuan Produk

1. Mendigitalkan pencatatan kas masuk dan keluar HMPS SI.
2. Mendokumentasikan pengajuan dan persetujuan dana secara sistematis.
3. Menyimpan bukti transaksi secara terpusat.
4. Menampilkan saldo dan realisasi anggaran secara langsung (*real-time*).
5. Mempermudah penyusunan laporan keuangan dan laporan kegiatan untuk keperluan pertanggungjawaban.

---

## 2. Pengguna dan Peran

| Peran | Hak Akses Utama |
| --- | --- |
| Admin | Mengelola data pengguna, peran, dan periode kepengurusan. |
| Ketua Umum | Menyetujui atau menolak pengajuan dana; memantau dashboard, kas, dan laporan. |
| Bendahara | Mencatat kas masuk dan keluar, mencairkan dana yang disetujui, mengunggah bukti transaksi, dan menyusun laporan. |
| Ketua Panitia / Ketua Divisi | Membuat kegiatan dan RAB, mengajukan dana, serta mencatat pengeluaran kegiatannya. |
| Anggota | Melihat informasi kegiatan dan laporan yang dipublikasikan. |

> **Aturan penting:** pengguna yang mengajukan dana **tidak dapat menyetujui pengajuannya sendiri**. Setiap persetujuan harus dilakukan oleh peran yang berbeda (Ketua Umum dan/atau Bendahara).

---

## 3. Kebutuhan Fungsional

| Kode | Fitur | Deskripsi |
| --- | --- | --- |
| FR-01 | Login dan Manajemen Pengguna | Pengguna masuk sesuai peran; Admin mengelola akun dan periode kepengurusan. |
| FR-02 | Dashboard | Menampilkan saldo kas terkini, ringkasan kas masuk/keluar, dan grafik keuangan. |
| FR-03 | Data Kegiatan dan RAB | Ketua Panitia/Divisi membuat kegiatan beserta rencana anggaran biaya (RAB). |
| FR-04 | Pengajuan Dana | Divisi/panitia mengajukan kebutuhan dana dari RAB kegiatan melalui sistem. |
| FR-05 | Persetujuan Dana | Ketua Umum menyetujui/menolak pengajuan; Bendahara mencairkan dana yang disetujui. |
| FR-06 | Pencatatan Kas | Bendahara mencatat kas masuk dan keluar serta mengunggah foto nota/kuitansi sebagai bukti. |
| FR-07 | Saldo dan Realisasi | Saldo kas terhitung otomatis; perbandingan anggaran dan realisasi tampil per kegiatan. |
| FR-08 | Data Anggota dan Periode | Pengelolaan data anggota/pengurus dan arsip per periode kepengurusan. |
| FR-09 | Laporan PDF | Laporan keuangan dan laporan kegiatan dapat diekspor menjadi berkas PDF. |

### 3.1 Rincian Fitur Utama

**FR-02 — Dashboard**
- Kartu ringkasan: saldo kas saat ini, total kas masuk, total kas keluar (per periode berjalan).
- Grafik arus kas (masuk vs keluar) per bulan.
- Daftar pengajuan dana terbaru beserta statusnya (menunggu, disetujui, ditolak, dicairkan).

**FR-03 — Data Kegiatan dan RAB**
- Data kegiatan: nama kegiatan, divisi/panitia penyelenggara, tanggal, penanggung jawab, status kegiatan.
- RAB per kegiatan: daftar item kebutuhan, jumlah, harga satuan, dan total yang terhitung otomatis.

**FR-04 & FR-05 — Pengajuan dan Persetujuan Dana**
- Pengajuan dibuat dari RAB kegiatan, berisi item dan nominal yang diajukan.
- Status pengajuan: `Menunggu` → `Disetujui` / `Ditolak` (dengan catatan penolakan) → `Dicairkan`.
- Sistem menolak persetujuan apabila pengguna yang menyetujui adalah pengaju yang sama.

**FR-06 — Pencatatan Kas**
- Kas masuk: tanggal, sumber, keterangan, nominal.
- Kas keluar: tanggal, keperluan, kegiatan terkait, nominal, dan foto nota/kuitansi sebagai bukti.

**FR-07 — Saldo dan Realisasi**
- Saldo kas = total kas masuk − total kas keluar, terhitung otomatis setiap ada transaksi.
- Per kegiatan: total RAB, dana dicairkan, realisasi pengeluaran, sisa, dan persentase serapan anggaran.

**FR-09 — Laporan PDF**
- Laporan keuangan per periode: seluruh kas masuk dan keluar beserta saldo akhir.
- Laporan per kegiatan: RAB vs realisasi, dilengkapi daftar bukti transaksi.

---

## 4. Alur Utama: Pengajuan dan Persetujuan Dana

1. Ketua Panitia/Divisi membuat kegiatan dan RAB, lalu mengajukan dana melalui sistem.
2. Ketua Umum memeriksa pengajuan dan memberikan persetujuan atau penolakan (dengan catatan).
3. Bendahara mencairkan dana yang telah disetujui dan mencatatnya sebagai kas keluar.
4. Setelah kegiatan berjalan, pengeluaran dicatat dan foto nota/kuitansi diunggah sebagai bukti.
5. Saldo kas dan perbandingan anggaran–realisasi terbarui otomatis dan dapat dipantau di dashboard.
6. Di akhir kegiatan, Bendahara menghasilkan laporan keuangan dalam format PDF untuk pertanggungjawaban.

---

## 5. Kebutuhan Non-Fungsional

- **Keamanan:** akses dibatasi berdasarkan peran; setiap pengguna hanya melihat dan mengubah data sesuai haknya.
- **Ketertelusuran:** setiap transaksi tercatat dengan pelaku, waktu, dan bukti nota, sehingga dapat diaudit kembali.
- **Kemudahan penggunaan:** antarmuka sederhana dan konsisten agar dapat digunakan pengurus tanpa latar belakang teknis.
- **Ketersediaan:** sistem berbasis web dan dapat diakses melalui peramban pada komputer maupun telepon genggam.
- **Kinerja:** halaman utama dan laporan dapat dimuat dengan cepat pada koneksi internet kampus yang umum.

---

## 6. Teknologi yang Digunakan

| Komponen | Teknologi |
| --- | --- |
| Kerangka kerja (framework) | Laravel (PHP) dengan pola MVC |
| Basis data | MySQL |
| Tampilan | Blade dan Bootstrap |
| Grafik dashboard | Chart.js |
| Ekspor laporan | Dompdf |

---

## 7. Di Luar Cakupan (Versi 1)

- Aplikasi mobile (Android/iOS) — sistem hanya berbasis web.
- Payment gateway atau pembayaran digital terintegrasi.
- Dukungan multi-organisasi — sistem hanya untuk HMPS SI.
- Akuntansi kompleks seperti jurnal umum dan neraca — pencatatan dibatasi pada kas masuk, kas keluar, dan realisasi anggaran.

---

## 8. Metode Pengembangan

Sistem dikembangkan dengan model **SDLC Prototype**:

1. Komunikasi dengan pengurus HMPS SI untuk menggali kebutuhan.
2. Perencanaan cepat.
3. Pemodelan dan desain cepat, termasuk mockup antarmuka.
4. Konstruksi prototipe.
5. Penyerahan prototipe untuk dievaluasi pengguna, lalu diperbaiki secara berulang (iterasi) sampai sesuai kebutuhan sebelum dibangun menjadi sistem final.

---

## 9. Kriteria Keberhasilan

- Seluruh kas masuk dan keluar HMPS SI tercatat di dalam sistem, tidak lagi pada catatan manual terpisah.
- Pengajuan dana terdokumentasi dan tidak ada persetujuan yang dilakukan oleh pengaju sendiri.
- Saldo kas dan realisasi anggaran dapat dilihat secara *real-time* oleh Ketua Umum dan Bendahara.
- Bukti transaksi (foto nota/kuitansi) tersimpan terpusat dan dapat ditemukan kembali per kegiatan.
- Laporan keuangan dapat dihasilkan dalam format PDF tanpa rekapitulasi manual dari awal.
