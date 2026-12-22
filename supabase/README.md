# Database (Supabase)

Aplikasi web dan ponsel membaca klub, jadwal, hasil dan pertandingan dari Supabase. Semua orang boleh membaca; hanya akun yang terdaftar di tabel `scorers` yang boleh menulis pertandingan.

## Pasang dan tambah pencatat skor

```bash
npm run db:setup
```

Perintah ini menanyakan password database, memasang `schema.sql` dan `seed.sql`, lalu membuat akun pencatat skor dan mengizinkannya. Aman dijalankan ulang, misalnya untuk menambah pencatat. Password hanya dipakai saat itu dan tidak disimpan.

Tanpa perintah itu: jalankan isi `schema.sql` lalu `seed.sql` di **SQL Editor**, buat akun di **Authentication > Users** (centang *Auto Confirm User*), lalu:

```sql
insert into public.scorers (user_id)
select id from auth.users where email = 'EMAIL_PENCATAT';
```

Alamat proyek dan Publishable key ada di `src/data/dbConfig.ts`. Kunci publishable memang boleh terlihat umum. Password database dan kunci `sb_secret_…` / `service_role` jangan pernah masuk ke repo ini.

## Mengubah data liga

Edit tabel `teams`, `fixtures` atau `results` lewat **Table Editor**. Perubahan muncul saat aplikasi dibuka ulang. `sort` menentukan urutan tampil. Peringkat resmi ada di `official_men` / `official_women` pada `teams`.

## Yang perlu diketahui

- Pertandingan disimpan dulu di perangkat, lalu dikirim. Tanpa sinyal, poin menunggu dan terkirim otomatis. Perangkat lain melihat perubahan dalam sekitar 10 detik.
- Satu pertandingan sebaiknya dicatat dari satu perangkat. Kalau dua perangkat mencatat laga yang sama, simpanan terakhir yang menang.
- Bookmark pelatih tetap tersimpan di browser masing-masing.
- `seed.sql` dibuat dari `src/data/iplSeedData.ts` dengan `npm run db:seed`.
