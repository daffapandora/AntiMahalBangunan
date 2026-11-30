# Audit Closure Matrix

Tanggal update: 2026-03-29
Status legend:
- Fixed: sudah ditangani di codebase dan tervalidasi build/lint.
- Partial: sudah ditangani sebagian, perlu validasi operasional tambahan.
- Infra Needed: butuh konfigurasi infrastruktur/deployment di luar source code.

| Area Audit | Temuan | Status | Implementasi/Bukti | Catatan Lanjutan |
|---|---|---|---|---|
| Auth Session | User login masih bisa akses halaman login | Fixed | app/login/page.tsx, proxy.ts | Sudah redirect role-based untuk session valid |
| Auth Cookie Policy | Cookie auth belum ketat | Fixed | app/api/auth/login/route.ts | sameSite strict untuk refresh/access token |
| Brute-force Login | Tidak ada throttle login yang efektif | Fixed | app/api/auth/login/route.ts, lib/rate-limit.ts | Rate limit + retry-after aktif |
| CSRF Protection | Endpoint mutasi data rawan CSRF | Fixed | proxy.ts | Validasi origin/referer untuk method unsafe |
| RBAC Users | Akses /admin/users belum terkunci server-side | Fixed | app/admin/users/layout.tsx | Permission MANAGE_USERS dipaksa server-side |
| Sensitive Username Exposure | Login ID tampil penuh di daftar user | Fixed | app/admin/users/page.tsx | loginId dimasking di tabel |
| Weak Credential Policy | Password/loginId user baru terlalu lemah | Fixed | app/api/admin/users/route.ts | Policy minimal panjang + karakter campuran |
| Inventory Empty State | Pagination salah pada data kosong | Fixed | app/admin/inventory/page.tsx | Menampilkan 0-0 saat tidak ada data |
| Inventory Loading Dead State | Spinner bisa menggantung tanpa fallback | Fixed | app/admin/inventory/page.tsx | Timeout + error state + retry button |
| Dashboard Dead Links | Quick actions menuju route stub | Fixed | app/admin/page.tsx | Link diarahkan ke modul yang sudah implement |
| Dashboard KPI Consistency | Jumlah transaksi bisa bentrok nilai 0 | Fixed | app/api/admin/dashboard/route.ts | Filter tanggal transaksi + total > 0 |
| Global Error Recovery | Error boundary belum dipasang global | Fixed | app/layout.tsx | Root app dibungkus ErrorBoundary |
| Route Convention Next 16 | middleware deprecated warning | Fixed | proxy.ts (replace middleware.ts) | Sudah migrasi ke file convention proxy |
| Production Run Discipline | Risiko aplikasi dijalankan dengan mode dev | Partial | package.json, README.md, DEPLOYMENT.md | Guard dokumentasi & script sudah ada; disiplin runtime tetap perlu SOP |
| Secrets Hygiene | Default/fallback secret tidak aman | Fixed | lib/auth.ts | NEXTAUTH_SECRET wajib di semua environment |
| Plaintext Credentials in Docs | Dokumen berisi kredensial default | Fixed | README.md, LOGIN_CREDENTIALS.md, README_ADMIN_UI.md | Kredensial tidak lagi disimpan plaintext |
| HTTPS/TLS | Belum ada enforce TLS di level app/proxy infra | Infra Needed | DEPLOYMENT.md | Aktifkan TLS, HSTS, dan hardening cipher di reverse proxy |
| Dependency Security Routine | Audit dependency belum dibakukan | Partial | package.json (audit:deps) | Jalankan rutin di CI/CD |
| UAT Automated Core Flow | UAT belum tervalidasi dengan kredensial valid | Partial | scripts/uat-core-flows.ts | Butuh UAT_LOGIN_ID dan UAT_PASSWORD valid |

## Validation Snapshot
- Lint: pass (`npm run lint`)
- Build: pass (`npm run build`)
- UAT core: belum bisa full pass karena kredensial UAT tidak tersedia pada environment eksekusi.
