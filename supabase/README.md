# Database (Supabase)

Aplikasi web dan ponsel membaca klasemen, jadwal, hasil dan pertandingan dari Supabase.

## Peran

| Peran | Siapa | Bisa apa |
|---|---|---|
| Guest | Tanpa login | Melihat klasemen, jadwal, hasil dan daftar pemain dari SkorApp |
| Admin | Akun yang ditambahkan superadmin | Mencatat, analisa, studi tim, impor/ekspor, dan membuang laga yang belum disimpan |
| Superadmin | Akun pertama | Seperti admin, ditambah menghapus laga yang sudah disimpan dan mengatur pengguna |

Batas ini dijaga database (RLS), bukan hanya disembunyikan di tampilan. Pengguna ditambah, diubah perannya, atau dicabut aksesnya lewat tab **Pengguna** di web, atau **Pengaturan > Kelola pengguna** di ponsel. Menambah email yang sudah terdaftar akan mengganti password dan perannya, jadi cara ini juga dipakai kalau ada yang lupa password. Harus selalu ada minimal satu superadmin.

## Pasang

```bash
npm run db:setup
```

Perintah ini menanyakan password database, memasang `schema.sql` dan `seed.sql`, mengambil data SkorApp, lalu membuat superadmin kalau belum ada. Kalau sudah ada akun dari versi lama, akun tertua menjadi superadmin. Aman dijalankan ulang. Untuk menambah superadmin atau mengganti passwordnya dari sini: `npm run db:setup -- superadmin`. Password database hanya dipakai saat itu dan tidak disimpan.

Alamat proyek dan Publishable key ada di `src/data/dbConfig.ts`. Kunci publishable memang boleh terlihat umum. Password database dan kunci `sb_secret_…` / `service_role` jangan pernah masuk ke repo ini.

## Mengubah data liga

Klasemen, jadwal, hasil dan susunan pemain datang otomatis dari [SkorApp](https://event.skorapp.id/matches?id=ipl), jadi tidak perlu diedit:

1. Setiap 2 menit database memanggil `private.sync_skorapp()` (lewat `pg_cron` dan `http`) dan menyimpan salinannya di tabel `skorapp`. Daftar pertandingan yang besar hanya diambil kalau klasemen berubah, atau setiap 30 menit.
2. Aplikasi yang sedang terbuka mengecek tabel itu setiap menit.
3. Kalau SkorApp bermasalah, salinan terakhir yang benar tetap dipakai.

Cek kapan terakhir berhasil: `select checked_at, changed_at from public.skorapp;`. Lihat kegagalan: `select start_time, return_message from cron.job_run_details where status = 'failed' order by start_time desc limit 10;`. Ambil sekarang juga: `select private.sync_skorapp(true);`.

Nama singkat, warna dan pemain yang belum pernah main ada di tabel `teams`. Tabel `fixtures` dan `results` dari versi lama tidak dipakai lagi. Sebelum database pernah terbaca, aplikasi memakai salinan di `src/data/skorappSnapshot.json`.

## Cek rutin

Proyek Supabase gratis di-pause kalau seminggu terlalu sepi. Enam kali sehari GitHub menjalankan `supabase/check.sh` (lihat `.github/workflows/database-check.yml`): database harus menjawab, dan tamu tidak boleh bisa membaca `matches` atau `scorers`. Kalau gagal, GitHub mengirim email. Jalankan sendiri: `bash supabase/check.sh`.

GitHub mematikan jadwal ini kalau repo 60 hari tanpa commit. Nyalakan lagi di tab **Actions > Database check > Enable workflow**.

## Yang perlu diketahui

- Pertandingan disimpan dulu di perangkat, lalu dikirim. Tanpa sinyal, poin menunggu dan terkirim otomatis. Perangkat lain melihat perubahan dalam sekitar 10 detik.
- Saat laga selesai, pencatat memilih **Simpan** atau **Buang**. Hasil akhir baru dikirim setelah Simpan. Buang juga menghapus poin yang sudah terkirim selama laga berjalan.
- Satu pertandingan sebaiknya dicatat dari satu perangkat. Kalau dua perangkat mencatat laga yang sama, simpanan terakhir yang menang.
- Bookmark pelatih tetap tersimpan di browser masing-masing.
- `seed.sql` dibuat dari `src/data/iplSeedData.ts` dengan `npm run db:seed`.
