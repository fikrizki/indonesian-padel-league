# Indonesian Padel League (IPL) 2026 — Match Statistics & Team Tactical Intelligence

Aplikasi web analitik pertandingan, perekam skor per poin (*Live Match Scorer*), dan portal studi taktik tim peserta **Indonesian Padel League (IPL) 2026**.

## Fitur Utama

1. **Analisa Pertandingan Lengkap (PadlStats-Compatible + Tactical Court Lab)**
   - Papan skor resmi per set (`SET 1`, `SET 2`, `SET 3`, `POINT`) beserta indikator pemegang servis.
   - Kartu performa 4 pemain (`HOME RIGHT`, `HOME LEFT`, `AWAY LEFT`, `AWAY RIGHT`) dengan selisih bersih `DIFF` (`Winners - Unforced Errors`), lencana `★ MVP`, dan persentase beban bola (*Indeks Kulkas*).
   - Grafik stepped **Performance Evolution** interaktif dalam mode **Pair** maupun **Individual** lengkap dengan filter `Whole Match | Set 1 | Set 2 | Set 3` dan *crosshair tooltip*.
   - Tabel komparasi **Stats** dengan *winning pill* otomatis (`Points Won`, `Winners`, `Unforced Errors`, `DIFF`, `Points Won on Serve %`, `Service Games Won`, `Break Points`).
   - **Laboratorium Lapangan Padel 20×10m Interaktif**: Peta lintasan pukulan, *Heatmap* 8 zona lapangan, animasi *replay* reli 2D, dan pemutar sinkronisasi file video rekaman pertandingan (`.MP4`).
   - **Shot Statistics Per Pemain**: Rincian seluruh pukulan *Winner* (`Smash`, `Smash for 3`, `Smash for 4`, `Counter Smash`, `Vibora`, `Bandeja`, `Bajada`, `Chikita`, `Gancho`, `Rulo`, `Forehand/Backhand Volley`, `Lob`, `Service Return`) dan arah *Unforced Error* (`Net`, `Out Back`, `Out Left`, `Out Right`).
   - **Log Kronologis Poin & Bookmark Pelatih**: Filter berdasarkan Set, Hasil, Jenis Pukulan, maupun *Break Point*, serta fitur menyimpan poin penting ke buku studi taktik tim.

2. **Perekam Pertandingan Resmi (`Rekam Pertandingan / Live Scorer`)**
   - Mesin skor padel otomatis (`0 - 15 - 30 - 40 - Punto de Oro / Advantage`), rotasi servis 4 pemain, dan deteksi *Break Point* otomatis.
   - Input cepat 3 klik (Pemain → *Winner / Unforced Error* → Jenis Pukulan & Arah Error) + klik langsung pada lapangan 20×10m untuk memetakan arah bola + sinkronisasi timestamp video.

3. **Ruang Studi Tim & Intelijen Scouting Lawan (`Ruang Studi Tim`)**
   - Grafik Radar 6 Dimensi membandingkan kekuatan tim Anda vs calon lawan.
   - Bedah kerentanan sisi Kiri (*Revés*) vs sisi Kanan (*Drive*) lawan untuk strategi isolasi (*Kulkas*).
   - 4 Instruksi *Gameplan* Pelatih otomatis berbasis data rekaman liga & daftar klip catatan pelatih.

4. **Klasemen Liga, Peringkat Pemain & Pusat Data Terbuka (`CSV / JSON`)**
   - Klasemen resmi 8 klub peserta IPL 2026, arsip rekaman pertandingan lintas kategori, peringkat MVP pemain, serta ekspor/impor dataset `.CSV` dan `.JSON`.

## Database

Klub, jadwal, hasil dan pertandingan dibaca dari Supabase. Cara memasangnya ada di [supabase/README.md](supabase/README.md). Selama kunci di `src/data/dbConfig.ts` kosong, aplikasi memakai data bawaan.

## Cara Menjalankan

```bash
npm install
npm run dev
```
