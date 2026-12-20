# Kamus data PostgreSQL dan aturan perubahan

Rancangan logis untuk CORE-05, CORE-06 dan modul A–E. Ini belum berupa migrasi terpasang. [OpenAPI](../api/openapi.yaml) menggunakan nama yang sama dengan kontrak publik. ID pendek dalam fixture hanya penanda contoh.

```mermaid
erDiagram
    USERS ||--o{ SESSIONS : membuka
    USERS ||--o{ MEMBERSHIPS : memiliki
    BUSINESSES ||--o{ MEMBERSHIPS : mengizinkan
    BUSINESSES ||--|{ BRANCHES : menaungi
    MEMBERSHIPS ||--o{ BRANCH_GRANTS : membatasi
    BRANCHES ||--o{ BRANCH_GRANTS : mencakup
    BRANCHES ||--o{ PROFILES : memiliki
    PROFILES ||--|{ PROFILE_VERSIONS : menyimpan
    PROFILE_VERSIONS ||--o{ PRODUCTS : memuat
    PRODUCTS ||--o{ RECIPES : membutuhkan
    INGREDIENTS ||--o{ RECIPES : digunakan
    INGREDIENTS ||--o{ OBSERVATIONS : dicatat
    PROFILE_VERSIONS ||--o{ RISKS : terpapar
    RISKS ||--|{ RISK_EVIDENCE : merujuk
    OBSERVATIONS ||--o{ RISK_EVIDENCE : mendukung
    RISKS ||--o{ SIMULATIONS : diuji
    SIMULATIONS ||--|{ OPTIONS : membandingkan
    PLANS ||--|{ PLAN_REVISIONS : memiliki
    OPTIONS ||--o{ PLAN_REVISIONS : dipilih
    PLAN_REVISIONS ||--o| DECISIONS : diputuskan
    DECISIONS ||--o{ OUTCOMES : dievaluasi
    OUTCOMES ||--o{ MEMORIES : memberi
    CONVERSATIONS ||--o{ MESSAGES : memuat
    JOBS ||--o{ TOOL_RUNS : mencatat
```

## Konvensi dan batas akses

Kunci entitas menggunakan UUID. Setiap tabel milik usaha memiliki business_id wajib dan kunci unik gabungan bisnis dengan ID lokal. Kunci asing wajib menyertakan business_id, termasuk pada tabel penghubung. Sertakan branch_id bila cakupan cabang diperlukan. Untuk versi gunakan pasangan ID induk dan nomor positif. Setiap rekaman memiliki created_at bertipe timestamptz dan pembuat yang dapat diaudit. Gunakan hari kalender usaha untuk period_start. Simpan zona IANA pada versi. Simpan rupiah sebagai bigint, kuantitas desimal sebagai numeric dengan presisi disepakati sebelum migrasi. Tolak nilai yang tidak dapat dipindahkan tepat ke kontrak web.

Keterangan kolom berikut melengkapi kunci dan metadata umum tersebut. Tanda ? berarti boleh kosong. Status dibatasi dengan CHECK atau tabel referensi. Untuk draf, izinkan data bisnis belum lengkap tetapi tetap wajibkan identitas dan ruang usaha. Validasi penuh dan pembekuan dilakukan saat konfirmasi.

| Tabel | Kolom dan relasi penting | Aturan dan indeks |
|---|---|---|
| users, contact_challenges | user_id, contact_normalized, verified_at?, state. challenge_id, purpose, digest, expires_at, used_at?, attempts | Kontak aktif unik. Batasi percobaan. Konsumsi tantangan sekali secara atomik. Jangan simpan kode mentah |
| sessions, deletion_requests | session_digest, user_id, expires_at, revoked_at?. request_id, user_id, requested_at, state, resolved_at? | Cari menurut digest unik. Indeks sesi aktif per pengguna. Satu permintaan penghapusan aktif per pengguna |
| businesses, branches | business_id, name, timezone, state. branch_id, name, region, state | Nama bukan identitas. Jangan hapus cabang dengan keputusan historis melalui penghapusan berantai |
| memberships, branch_grants | user_id, role, state, expires_at?, revoked_at?. branch_id, user_id, access_scope | Satu keanggotaan per pengguna dan usaha. Hak cabang merujuk keanggotaan aktif. Cegah pencabutan pemilik terakhir sebelum pengalihan sah |
| profiles, profile_versions | profile_id, branch_id, period_start, current_version?. version, status, opening_cash?, reserve?, fixed_cost?, timezone, confirmed_by?, confirmed_at? | Nomor versi unik per profil. Kunci induk saat konfirmasi. Saldo bisa negatif. Biaya dan cadangan minimal nol. Draf tidak mengganti versi sah |
| suppliers, ingredients, products | supplier_id, name, region. ingredient_id, supplier_id?, unit, unit_cost. product_id, name, unit_price, units_sold | Ikat ke versi profil. Jangan memuat harga terbaru ketika menghitung ulang versi historis |
| recipes | profile_id, version, product_id, ingredient_id, quantity_per_unit, requirement, substitution_rule? | Satu baris bahan per produk pada versi tersebut. Kuantitas positif. Bedakan wajib, bersyarat dan pelengkap |
| observations, risks, risk_evidence | observation_id, ingredient_id, source, source_url?, observed_at, valid_until?, unit, unit_cost, grade?, region. risk_id, profile_id, version, urgency, confidence, impact?. risk_id dan observation_id | Simpan nilai asli dan konversi. Indeks bahan, lokasi dan waktu. Deduplikasi sumber yang sama. Risiko tanpa bukti yang cukup tidak boleh memalsukan dampak nol |
| simulations, options | simulation_id, risk_id, version, formula_version, baseline_cash, shock_cash. option_id, product_id, units_sold, unit_price, purchase_mode, action_cost, closing_cash, benefit, reserve_gap | Hasil tidak berubah. Opsi unik per simulasi. Untuk pembelian tetap, simpan rincian kuantitas per opsi dan bahan dalam option_purchases |
| plans, plan_revisions | plan_id, current_revision. revision, simulation_id, option_id, goal, constraints, actions, review_date, parameter_hash, expires_at, state | Pilihan harus milik simulasi yang dirujuk. Bekukan tindakan dan batas sebagai JSONB tervalidasi. Nomor revisi unik per rencana |
| decisions, outcomes | decision_id, plan_id, revision, actor_id, choice, decided_at, execution. outcome_id, decision_id, period_start, revision, actual_cash?, executed, confirmed, effective, allow_memory | Unik per rencana dan revisi untuk keputusan. Satu hasil efektif per rencana dan periode termasuk lintas revisi. Rujuk plan_id melalui FK gabungan dengan keputusan. Koreksi mengganti kontribusi dalam transaksi yang sama |
| preferences, memories | user_id, allow_memory, consent_version, revoked_at?. memory_id, user_id, source_id, source_revision, kind, summary, expires_at, revoked_at? | Batasi per pengguna, usaha dan cabang. Indeks cakupan serta kedaluwarsa. Periksa izin saat baca, sebelum penulisan dan sebelum pengiriman |
| conversations, messages | conversation_id, branch_id, owner_id, period_start. message_id, conversation_id, role, redacted_text, evidence_ids, created_at | Indeks cakupan, conversation_id, created_at dan message_id untuk kursor. Riwayat hanya dengan dasar penyimpanan. Tanpa izin gunakan konteks sementara |
| jobs, tool_runs | job_id, actor_id, source_id, source_version, state, claim_until?, cancel_requested_at?, result_id?. tool_run_id, job_id, tool, schema_version, result_ref?, duration_ms, status | Indeks antrean state dan claim_until. Jangan tulis payload privat, token atau penalaran internal |
| idempotency_keys, audit_events | actor_id, operation, key, request_digest, result_ref?, expires_at. event_id, actor_id, scope, action, result, request_id | Unik menurut usaha, aktor, operasi dan kunci. Sebelum login gunakan ruang terpisah. Log audit memiliki izin baca terbatas dan masa simpan eksplisit |

## Perluasan setelah alur tunai

| Perluasan | Relasi dan aturan | Bukti |
|---|---|---|
| Persediaan | stock_movements mencatat perubahan bertanda per bahan, lot dan lokasi. reservations menyimpan jumlah terikat, tenggat dan status. Pisahkan rusak dari dipesan | M1–M3. Uji dua reservasi memperebutkan unit terakhir dan pelepasan ganda |
| Piutang dan uang muka | invoices mencatat nilai dan tenggat. payments menghubungkan pembayaran aktual ke tagihan. Catat retur dengan referensi asal | G1, G2, J1. Pembayaran sebagian tidak menggandakan pendapatan. Uang muka yang dikembalikan dicatat satu kali |
| Transfer | transfers menyimpan lokasi asal, tujuan, jumlah, biaya dan status. Referensi pemindahan serta sisi unik | C1. Dua sisi berlawanan pada bisnis sama. Biaya pengiriman hanya sekali. Uang dalam perjalanan tidak tersedia di tujuan |
| Jasa | service_slots mengikat sumber daya, awal dan akhir. Simpan rentang setengah terbuka dan larang tumpang tindih aktif per sumber daya | J2. Akhir sesi boleh sama dengan awal sesi berikutnya jika tidak ada jeda wajib |

## Transaksi yang paling berisiko

1. **Dua persetujuan bersamaan.** Validasi pengguna, buka transaksi, tetapkan konteks lokal, klaim kunci dan kunci profil lalu rencana dalam urutan konsisten. Bandingkan versi, batas, sidik, kedaluwarsa serta hak pemilik. Tulis keputusan, referensi hasil dan audit bersama. Kegagalan membatalkan semuanya. Permintaan identik membaca hasil semula. Pilihan berbeda atas revisi yang telah diputuskan ditolak.
2. **Koreksi hasil.** Periksa keputusan benar-benar disetujui dan periode cocok. Kunci rekaman induk, nonaktifkan kontribusi lama, tambahkan versi baru, perbarui referensi memori bila masih diizinkan. Jika proses berhenti di tengah, seluruh transaksi dibatalkan dan hasil lama tetap efektif.
3. **Hak dicabut selama pekerjaan berjalan.** Cabut sesi dan hak yang relevan, hentikan pengambilan konteks serta pekerjaan tertunda. Periksa ulang saat menyimpan atau menyajikan hasil. Jangan membiarkan akses tersisa melalui cache, URL unduh atau koneksi pool.
4. **Hapus akun.** Verifikasi ulang, identifikasi kepemilikan usaha dan kewajiban simpan, cabut sesi, hapus data personal yang boleh dihapus dan seluruh turunannya. Pisahkan data bersama yang masih sah disimpan. Gunakan daftar penghapusan untuk mencegah data hidup kembali ketika cadangan dipulihkan.

## Migrasi dan pengujian wajib

Bangun skema pada database kosong dan salinan sintetis versi sebelumnya. Buat kolom kompatibel dahulu, isi ulang bertahap dengan pemeriksaan jumlah, baru aktifkan batas wajib setelah semua pembaca kompatibel. Hapus kolom lama pada rilis lain. Periksa peran aplikasi tidak memiliki BYPASSRLS atau tabel. Ulangi uji daftar, detail, tulis, ekspor dan pekerjaan pada dua usaha melalui koneksi yang dipakai ulang setelah rollback. Tanpa konteks, akses harus tertutup.

Sebelum data nyata, pemilik data menetapkan masa simpan per kategori, dasar pemrosesan, prosedur keberatan, lokasi cadangan, batas kehilangan dan waktu pemulihan. Uji penghapusan setelah restore. Jangan menetapkan masa simpan tanpa keputusan tersebut.
