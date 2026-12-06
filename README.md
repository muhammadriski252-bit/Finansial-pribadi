# Grand Line Finance — Finansial Pribadi

Aplikasi pencatatan keuangan pribadi berbahasa Indonesia dengan tema Grand Line / One Piece. Aplikasi utama berupa PWA statis untuk desktop dan ponsel.

## Fitur aplikasi

- Dashboard saldo pocket, tabungan, sisa hutang, kekayaan bersih, dan grafik arus kas.
- Pencatatan pemasukan, pengeluaran, transfer antar-pocket, setoran tabungan, dan penarikan tabungan.
- Master pocket, kategori, subkategori, target tabungan, dan hutang.
- Anggaran kategori/subkategori dengan peringatan penggunaan.
- Laporan bulanan, akumulasi tahunan Januari–Desember, dan ekspor CSV.
- Backup/pemulihan data JSON. Token dan Chat ID Telegram tidak disertakan dalam file backup.
- Penyimpanan lokal browser; sinkronisasi lintas perangkat melalui Firebase Realtime Database dan Google Authentication.
- Integrasi Telegram opsional melalui Cloudflare Worker.

## Menjalankan aplikasi

PWA membutuhkan HTTPS atau localhost. Untuk menjalankan server statis lokal:

```sh
python -m http.server 8000
```

Buka `http://localhost:8000`.

Untuk memasang PWA, buka aplikasi melalui HTTPS di browser yang mendukung instalasi aplikasi web, lalu gunakan pilihan instalasi browser.

## Firebase

Aplikasi memakai Firebase Authentication (Google) dan Firebase Realtime Database. Masukkan konfigurasi Web App Firebase melalui menu Pengaturan. Database disimpan di bawah `fin/<UID>`.

Atur Firebase Realtime Database Rules agar pengguna hanya dapat membaca dan menulis node UID miliknya sendiri. Contoh dasar:

```json
{
  "rules": {
    "fin": {
      "$uid": {
        ".read": "auth != null && auth.uid === $uid",
        ".write": "auth != null && auth.uid === $uid"
      }
    }
  }
}
```

Tinjau aturan tersebut dan sesuaikan dengan kebutuhan proyek sebelum penggunaan nyata. Jangan membuka akses baca/tulis database untuk publik.

## Telegram Worker (opsional)

Kode Worker berada di `cloudflare/worker.mjs`. Deploy sebagai Cloudflare Worker terpisah dan atur variabel/secret berikut di dashboard Cloudflare:

- `BOT_TOKEN`: token bot Telegram.
- `CHAT_ID`: ID chat Telegram yang diizinkan menerima perintah dan ringkasan.
- `DB_URL`: URL Firebase Realtime Database.
- `OWNER_UID`: UID Google pemilik data yang dibaca bot.
- `SERVICE_ACCOUNT`: JSON service account Google yang memiliki akses yang diperlukan ke database.
- `WEBHOOK_SECRET`: secret token untuk memvalidasi webhook Telegram.
- `TZ_OFFSET`: offset zona waktu dalam jam; default kode adalah UTC+8.

Set webhook Telegram ke endpoint Worker dengan path `/telegram` dan kirim secret token yang sama dengan `WEBHOOK_SECRET`. Atur Cron Trigger bila ingin memakai ringkasan terjadwal. Worker adalah layanan terpisah; keberadaan kodenya di repository tidak berarti Worker sudah dideploy atau webhook sudah aktif.

## Penyimpanan dan batasan

- Data lokal browser tidak dienkripsi khusus oleh aplikasi. Amankan perangkat dan akun Google, terutama pada perangkat bersama.
- Sinkronisasi Firebase memerlukan koneksi internet. Mode lokal dapat dipakai tanpa sinkronisasi, tetapi data pada perangkat tidak otomatis tersedia di perangkat lain.
- Perubahan bersamaan pada catatan yang sama belum memakai sistem konflik tingkat lanjut; perubahan lokal yang tertunda dapat menang atas catatan yang sama dari snapshot server.
- Kode Worker dan pemeriksaan otomatis tidak menggantikan pengujian langsung pada Firebase, Cloudflare, Telegram, atau browser produksi.
- Jangan membagikan konfigurasi rahasia, token bot, private key service account, atau file cadangan kepada orang lain.

## Pemeriksaan otomatis

Jalankan pemeriksaan dari root repository:

```sh
node tests/static-check.mjs
node tests/savings-model.mjs
node tests/worker-savings.mjs
```

Pemeriksaan ini menguji aturan perhitungan, validasi data, sinkronisasi tingkat kode, Worker Telegram, dan struktur PWA. Hasilnya bukan bukti bahwa layanan eksternal sudah tersambung di lingkungan produksi.
