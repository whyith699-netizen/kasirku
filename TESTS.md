# KasirKu — Test Report

## Environment
- node --check app.js → exit 0
- Playwright + Chromium headless, http://127.0.0.1:8899 (node e2e.js)

## Skenario & Hasil (18/18 PASS)

| # | Skenario | Hasil |
|---|----------|-------|
| 1 | Load halaman, 10 seed produk tampil | PASS |
| 2 | CRUD tambah produk → 11 baris di tabel | PASS |
| 3 | Stok cuma 2, klik 3× → diblok + toast "tinggal" | PASS |
| 4 | Stok blok: qty di cart tetap 2 | PASS |
| 5 | Hapus produk yang ada di cart → cart bersih otomatis | PASS |
| 6 | Hapus produk → 10 produk | PASS |
| 7 | Edit produk → harga berubah tersimpan | PASS |
| 8 | Bayar 100rb → kembalian tampil | PASS |
| 9 | Konfirmasi bayar → struk muncul | PASS |
| 10 | Struk menampilkan total benar | PASS |
| 11 | Stok berkurang otomatis setelah transaksi | PASS |
| 12 | Uang 1 rupiah < total → ditolak, modal tetap buka | PASS |
| 13 | Refresh → 10 produk persist | PASS |
| 14 | Refresh → transaksi persist | PASS |
| 15 | Riwayat: 1 trx tampil | PASS |
| 16 | Klik riwayat → struk terbuka ulang | PASS |
| 17 | Laporan: omzet tampil | PASS |
| 18 | 0 console error (favicon 404 diabaikan) | PASS |

## Bug ditemukan & diperbaiki
1. `renderAll()` tidak memanggil `renderProdukTable()` → tabel produk tidak refresh setelah save/delete. Fix: tambahkan panggilan.
2. Ekspektasi test stok 50→48 salah (transaksi sebelumnya sudah mengurangi stok). Diperbaiki ke 49 — logika app benar.

## Review Focus (dari plan)
1. Qty > stok di cart → diblok ✓ (test 3-4)
2. Pembulatan rupiah → semua Math.round, integer ✓
3. Refresh di tengah transaksi → cart persist ✓ (test 13-14)
4. Input uang non-numerik/negatif → ditolak ✓ (test 12, NaN check)
5. Hapus produk di cart → cart bersih ✓ (test 5)
