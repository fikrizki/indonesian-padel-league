# MidnightStats di ponsel

Aplikasi ponsel MidnightStats untuk Indonesian Padel League: catat skor per poin dari pinggir lapangan, lihat klasemen, statistik pertandingan dan skuad klub. Bisa dipasang ke layar utama dan tetap jalan tanpa sinyal.

```bash
npm install
npm run dev      # http://localhost:5180
npm test         # aturan skor, servis, tie-break, batal
npm run build    # hasil di dist/
npm run preview  # http://localhost:5181, termasuk mode offline
```

Alamat: https://fikrizki.github.io/indonesian-padel-league/mobile/. Terbitkan web dan aplikasi ponsel sekaligus dengan `npm run deploy` dari folder utama repo.

Data liga, tipe, terjemahan dan mesin statistik diimpor langsung dari `../src` milik aplikasi web, jadi folder ini harus tetap berada di dalam repo.

Pemasangan ke layar utama dan mode offline butuh HTTPS (atau localhost). Rekaman disimpan di ponsel dulu, lalu dikirim ke database setelah masuk lewat menu Pengaturan. Tanpa masuk, hanya klasemen, jadwal dan hasil yang tampil (lihat [supabase/README.md](../supabase/README.md)). Tanpa database, pindahkan ke aplikasi web lewat Bagikan, lalu "Muat file (.JSON)" di halaman Pemain & Data.
