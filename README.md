# Finansial Pribadi — versi awal

Aplikasi PWA responsif untuk Android dan desktop. Antarmuka menggunakan bahasa Indonesia dan rupiah.

## Fitur yang sudah ada
- Dashboard saldo akun, pemasukan/pengeluaran bulan ini, tabungan, utang, dan net worth.
- Catat pemasukan/pengeluaran, tanggal, akun, kategori, deskripsi, nominal, dan catatan.
- Daftar akun awal dari template: Cash, bank, dan e-wallet.
- Tambah akun dengan saldo awal.
- Simpan data lokal di browser, ekspor CSV, backup/pulihkan JSON.
- Service worker untuk shell aplikasi offline.
- Konektor awal Google Apps Script untuk sinkronisasi snapshot ke sheet terpisah `App_Transactions` dan `App_Accounts`.

## Jalankan lokal
PWA membutuhkan localhost atau HTTPS. Untuk uji cepat, jalankan server statis di folder ini, misalnya:
`python -m http.server 8000`
Lalu buka `http://localhost:8000`.

## Hubungkan Google Sheets
1. Buat Google Spreadsheet baru (disarankan salinan/cadangan, jangan gunakan file master sebelum backup).
2. Dari spreadsheet pilih Extensions > Apps Script.
3. Tempel isi `Code.gs`, simpan, lalu jalankan `setup()` sekali dan berikan izin.
4. Di Apps Script > Project Settings > Script Properties, buat `API_KEY` dengan nilai acak panjang. `SPREADSHEET_ID` diisi otomatis oleh setup.
5. Deploy > New deployment > Web app. Execute as: Me. Who has access: pilih sesuai kebutuhan dan kebijakan akun Anda. Salin URL `/exec`.
6. Di aplikasi buka Pengaturan, masukkan URL dan API key, lalu Simpan konfigurasi dan Sinkronkan sekarang.

## Catatan penting sebelum penggunaan nyata
- Ini starter MVP, bukan aplikasi finansial produksi yang sudah diaudit.
- Data lokal browser belum terenkripsi khusus oleh aplikasi; lindungi perangkat dan akun Google.
- Sinkronisasi awal adalah snapshot satu arah dari perangkat aktif ke sheet. Jangan gunakan bersamaan dari beberapa perangkat karena belum ada merge konflik atau sinkronisasi dua arah.
- API key yang dimasukkan ke browser dapat dilihat oleh pengguna perangkat/browser tersebut. Gunakan hanya untuk spreadsheet pribadi dan jangan membagikan URL/kunci.
- Tab `App_Transactions` dan `App_Accounts` terpisah agar tidak merusak sheet template/skrip WhatsApp yang sudah ada.
- Kategori dan subkategori di tahap ini adalah daftar awal yang dapat dikembangkan. Fitur tabungan, utang, transfer antar akun, anggaran, PIN, dan sinkronisasi dua arah masih tahap berikutnya.
- Skrip WhatsApp yang diberikan tetap terpisah; jangan menimpa kode tersebut dengan `Code.gs` ini.

Update publikasi aplikasi
