# Panduan uji dan rilis aman — Finansial Pribadi

Dokumen ini untuk pembaruan pada branch `redesign-finansial-pribadi`. Website utama belum diubah.

## Yang sudah diperiksa
- Pemeriksaan sintaks JavaScript dan pemeriksaan statis GitHub Actions berhasil.
- Kunci data lokal `finansial-pribadi-v2` tetap digunakan.
- Jalur Firebase Realtime Database dan Google Authentication masih ada.
- Perubahan sinkronisasi tetap memakai node `fin/<UID>` dan hanya mengirim bagian yang berubah.
- Ekspor cadangan JSON mengosongkan kolom token, chat, dan offset Telegram.
- Salinan sumber Cloudflare Worker yang diberikan pengguna disimpan di `cloudflare/worker.mjs` pada branch percobaan; file ini belum diterapkan ke layanan Cloudflare aktif.
- Sintaks Worker dan perhitungan saldo/setor/tarik tabungan sudah diuji lokal; pengujian ini tidak membuktikan Worker aktif sudah memakai versi tersebut.

## Perubahan setoran dan penarikan tabungan di branch percobaan
- Saldo `current` lama tetap dipakai sebagai saldo dasar; tidak dimigrasikan atau ditulis ulang.
- Transaksi baru memakai jenis `sv_in` (setor) dan `sv_out` (tarik), serta menyimpan `savingsId` pada transaksi.
- Setor mengurangi saldo akun sumber dan menambah saldo target tabungan; tarik mengurangi tabungan dan menambah saldo akun tujuan.
- Setor/tarik tidak dihitung sebagai pemasukan, pengeluaran konsumtif, atau pemakaian anggaran.
- Edit/hapus transaksi menghitung ulang kedua saldo dari riwayat, tanpa menggandakan perubahan.
- Target tabungan yang masih dirujuk transaksi tidak dapat dihapus.
- Kategori `Tabungan` tidak lagi ditawarkan sebagai kategori pengeluaran baru; transaksi lama tetap dipertahankan.

## Yang belum diuji
- Login Google pada domain website.
- Membaca dan menulis data pada Firebase dengan akun pemilik.
- Kecocokan data yang dibuat dari aplikasi dan data yang dibuat oleh bot.
- Mengirim pesan dan menerima perintah melalui Telegram.
- Tampilan dan fungsi pada ponsel dan desktop dengan browser nyata.

## Langkah uji sebelum rilis
1. Jangan gabungkan branch ini ke `main` sebelum pengujian selesai.
2. Dari website aktif, pastikan pemilik memiliki cadangan JSON terbaru dan simpan di tempat aman.
3. Gunakan akun dan perangkat uji yang memang diizinkan. Jangan menguji dengan menghapus atau mengubah transaksi asli.
4. Pastikan login Google berhasil dan data yang tampil cocok dengan data sebelumnya.
5. Buat satu transaksi uji bernilai kecil, periksa di Firebase, lalu periksa apakah bot Telegram tetap dapat membaca/mengirim sesuai fungsi yang sudah digunakan.
6. Uji setor dan tarik pada target tabungan uji: pastikan saldo akun dan saldo target berubah berlawanan dengan nominal yang sama, serta Net Worth tetap.
7. Ubah dan hapus transaksi setor/tarik uji; pastikan kedua saldo kembali dihitung tepat satu kali.
8. Pastikan transfer antar-akun tidak menambah pemasukan/pengeluaran, tetapi saldo kedua akun berubah dengan benar.
9. Uji ekspor CSV, cadangan JSON, dan pemulihan hanya pada salinan data uji.
10. Periksa kompatibilitas Cloudflare Worker dengan jenis transaksi `sv_in` dan `sv_out`. Worker berada di luar repository ini dan belum dapat diperiksa; jika belum teruji, jangan rilis fitur setor/tarik ke website aktif.
11. Jika ada perbedaan saldo, data hilang, atau Telegram gagal, hentikan rilis dan jangan gabungkan branch.

## Batas keamanan
- Jangan menempelkan token bot Telegram, kata sandi, atau data rekening ke issue, commit, atau percakapan publik.
- Jangan mengganti Firebase project, database URL, rules, UID, atau Cloudflare Worker untuk keperluan tampilan.
- Jangan menjalankan pemulihan JSON pada database produksi sebagai bagian dari uji.
- Untuk kembali ke versi sebelumnya setelah rilis, siapkan cara mengembalikan deployment ke commit produksi terakhir. Jangan menghapus database sebagai cara rollback.

## Keputusan rilis saat ini
**Belum siap dirilis ke website aktif.** Pemeriksaan otomatis berhasil, tetapi uji browser, Firebase nyata, dan Telegram nyata belum dilaksanakan.
