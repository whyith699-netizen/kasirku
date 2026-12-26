# KasirKu — Web Kasir Modern

POS (Point of Sale) berbasis web, offline-first, localStorage.

## Jalankan
```bash
cd ~/web-kasir
python -m http.server 8899 --bind 127.0.0.1
# buka http://127.0.0.1:8899/
```

## Fitur
- Kasir: klik produk → cart, qty +/−, hapus.
- Diskon (% / Rp) + PPN 11% otomatis.
- Pembayaran tunai + kembalian, quick-cash.
- Struk digital + cetak (window.print).
- CRUD produk dengan validasi.
- Riwayat transaksi per tanggal + buka ulang struk.
- Laporan harian: jumlah trx, item terjual, omzet.
- Stok otomatis berkurang, blok jual > stok.

## Arsitektur
- `index.html` — shell + 4 view + 3 modal.
- `styles.css` — dark theme, CSS variables.
- `app.js` — semua logika; uang integer rupiah; persist via localStorage.

## Test
```bash
node e2e.js   # Playwright + Chromium headless, 18 skenario
```
