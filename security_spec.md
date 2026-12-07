# Security Specification & Payload-First TDD — Sistem Kas HMPS SI

## 1. Data Invariants
1. **Identity, Role & Approval Integrity**: Pengguna baru yang mendaftar/masuk sendiri melalui Google Auth hanya boleh membuat profilnya dengan `role == 'anggota'`, `status == 'Menunggu'`, dan `aktif == false` (kecuali email admin bootstrap `radenogahpak@gmail.com` yang diverifikasi server `email_verified == true` dan otomatis berstatus `'Aktif'`). Perubahan `role`, `status`, dan `aktif` hanya boleh dilakukan oleh `Admin`. Hanya akun berstatus `'Aktif'` (atau akun lama tanpa field `status` yang tidak dinonaktifkan) yang dapat membaca/menulis data operasional; akun `'Menunggu'` dan `'Ditolak'` hanya dapat membaca dokumen profilnya sendiri.
2. **PII Isolation**: Email dan NIM pada `users/{uid}/private/info` hanya dapat dibaca/ditulis oleh pemilik UID (`isOwner`) atau `Admin`. Nomor kontak anggota pada `members/{id}/private/contact` hanya dapat dibaca/ditulis oleh `Admin`.
3. **Self-Approval Prevention (Aturan Audit Utama)**: Pada `fundRequests/{requestId}`, pengguna yang mengajukan dana (`existing().pengajuUid`) **DILARANG KERAS** menyetujui, menolak, maupun mencairkan pengajuannya sendiri (`request.auth.uid != existing().pengajuUid`).
4. **Role-Segmented Transitions**:
   - Pembuatan `fundRequests` baru wajib berstatus `'Menunggu'` dengan `pengajuUid == request.auth.uid`.
   - Transisi `'Menunggu' -> 'Disetujui' | 'Ditolak'` hanya boleh dilakukan oleh `Ketua Umum` (atau `Admin` untuk koreksi darurat, tetap bukan pengaju).
   - Transisi `'Disetujui' -> 'Dicairkan'` hanya boleh dilakukan oleh `Bendahara`, dan harus disertai pembuatan dokumen `cashTransactions` secara atomik (`existsAfter` / `getAfter` pada batch write).
   - Status `'Ditolak'` dan `'Dicairkan'` adalah *terminal states* yang tidak dapat diubah lagi oleh non-Admin.
5. **Cash Ledger Integrity**: Hanya `Bendahara` yang boleh mencatat `cashTransactions` (kas masuk dan kas keluar). Setiap `cashTransactions` dan `activityExpenses` wajib memiliki `nominal > 0`, `periodId` yang benar-benar ada (`exists()`), dan `dicatatOlehUid == request.auth.uid`.
6. **Temporal Integrity & Path Hardening**: Seluruh `documentId` wajib valid (`^[a-zA-Z0-9_\-]+$`, max 128 karakter), dan `createdAt` / `updatedAt` wajib sama dengan `request.time`.
7. **Division Management**: Pembuatan, perubahan, dan penghapusan daftar divisi pada `divisions/{divisionId}` hanya boleh dilakukan oleh `Admin`; pengguna aktif (`isActiveUser()`) dapat membaca daftar divisi organisasi.

## 2. The "Dirty Dozen" Payloads (Attack Vectors Blocked by Rules)
1. **Self-Assigned Admin Role**: `users/usr_attacker` create with `{"role": "admin"}` -> `PERMISSION_DENIED`.
2. **Privilege Escalation on Update**: `users/usr_attacker` update `{"role": "ketua_umum"}` -> `PERMISSION_DENIED`.
3. **PII Scraping**: Non-owner reading `users/other_uid/private/info` -> `PERMISSION_DENIED`.
4. **Unverified Email Spoofing**: Admin email claim with `email_verified: false` -> `PERMISSION_DENIED`.
5. **Self-Approval Attack**: `pengajuUid == request.auth.uid` updating `fundRequests/req_1` to `status: "Disetujui"` -> `PERMISSION_DENIED`.
6. **Unauthorized Approval by Panitia**: `role: "ketua_panitia"` updating `fundRequests/req_1` to `status: "Disetujui"` -> `PERMISSION_DENIED`.
7. **State Shortcutting**: Updating `fundRequests/req_1` directly from `"Menunggu"` to `"Dicairkan"` -> `PERMISSION_DENIED`.
8. **Orphan Disbursement Without Cash Out**: Bendahara updating `fundRequests/req_1` to `"Dicairkan"` without atomic `cashTransactions` creation -> `PERMISSION_DENIED`.
9. **Terminal State Mutation**: Modifying a `"Dicairkan"` or `"Ditolak"` fund request as non-admin -> `PERMISSION_DENIED`.
10. **Shadow Field Injection**: Creating an `Activity` with extra ghost field `{"isVerifiedAdmin": true}` -> `PERMISSION_DENIED` (`hasOnly` rejects).
11. **Negative / Zero Cash Manipulation**: Creating `cashTransactions` with `{"nominal": -500000}` -> `PERMISSION_DENIED`.
12. **Path / Resource Poisoning**: Creating document with 500-char ID or 2MB string field -> `PERMISSION_DENIED`.
