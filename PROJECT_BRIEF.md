# BREAKSHIFT — Project Brief (Tahap 2, menunggu Gerbang A)

Lomba: best-arcade-game-20261201-2000. Buka 2 Des 03:00 WIB, deadline 3 Des 03:00 WIB,
ronde dev 1 tutup 2 Des 09:00 WIB. Brief mekanik yang mengikat:
`~/workspace/makefun/breakshift-design-2026-12-01.md` (konsep Ndoro, terkunci).

## Brief dalam 7 poin
1. **Aturan satu baris:** "Punch enemies into other enemies." Arena pabrik satu layar
   (Furnace Nine, persegi dengan sudut terpotong). Menang = tamatkan 6 wave termasuk bos;
   kalah = 3 nyawa habis. Skor dikejar terus, tidak pernah dihapus.
2. **Mekanik inti:** musuh yang kena pukul berubah menjadi proyektil fisik; tabrakan
   berantai dengan momentum yang menyusut. 2 pelat pantul mengembalikan sebagian
   momentum; dinding biasa menghentikan badan.
3. **Pemain:** BOLT-07, robot pembongkar bertinju hidrolik raksasa. WASD gerak, mouse
   membidik, klik memukul (tanpa charge wajib, ritme pemulihan singkat), Space dash
   hanya untuk kabur (bukan serangan), Esc jeda, R mulai ulang. Pukulan 3 fase:
   ancang-ancang → kontak → pemulihan.
4. **Musuh (masing-masing mengajarkan satu hal):** Runner (garis serbu bertelegraf),
   Gunner (tembakan berdenyut + jeda isi), Bulwark (perisai depan; serang dari samping
   atau lewat rantai), Volatile (setelah rusak berat: berkedip + alarm + cincin radius,
   lalu meledak; lempar ke kerumunan).
5. **Bos:** THE FOREMAN — pres berjalan dengan dua penjepit + inti. Inti dibuka dengan
   memukul unit kecil ke mekanisme sampingnya, lalu pukul intinya. Fase 2: satu lengan
   patah, pola berganti. Bos menguji mekanik inti, tanpa kata kerja baru.
6. **Skor & HUD:** KO dasar + bonus tabrakan rantai + bonus bank-shot + pengali rantai
   (jatuh saat kena pukul, skor tidak hilang) + bonus wave bersih. HUD tetap: SCORE
   tengah atas, nyawa (ikon kepala BOLT) kiri atas, WAVE x/06 kanan atas, pengali di
   bawah skor, indikator dash dekat pemain. Tanpa minimap/inventaris/angka damage.
7. **Rasa & gaya:** comic cel-shaded (dipilih Ndoro 1 Des): outline kuat, bayangan blok,
   halftone selektif, efek benturan grafis bertingkat (terbesar hanya untuk rantai KO
   panjang + pukulan inti bos). Hitstop ±35–60 ms pada pukulan kuat. Efek tidak boleh
   menutupi ancaman berikutnya. Urutan produksi wajib: gerak+pukulan → 1 musuh terlempar
   → tabrakan 2 musuh → pola+skor → wave/bos/polish. **Gerbang prototipe: robot + 1
   musuh + 1 dinding harus enak sendirian.**

## Platform & kontrol (dari brief + RULES lomba)
- Desktop Chrome, keyboard + mouse. **Tanpa kontrol sentuh** (bukan target lomba).
- Berkas statis offline di `game/`, tanpa network, tanpa build step.
- Ukuran logis satu layar: **960×640** (3:2, letterbox) — arena utuh selalu terlihat;
  kamera diam kecuali guncangan arah singkat yang bisa dikurangi.
- Semua teks di dalam game: **Inggris**. Laporan ke Ndoro: Bahasa Indonesia sederhana.

## Pipeline — keputusan untuk Gerbang A
- **Usulan Hoi: A — kode murni (Canvas 2D digambar dengan kode).** Alasan konkret:
  (1) pukulan 3 fase + squash butuh pose prosedural per frame; lembar sprite hasil
  generator tidak konsisten antar-pose dan pose yang dibutuhkan sangat banyak
  (4 musuh + bos × arah lempar/putaran); (2) paket offline nol-aset: kecil, cepat,
  dan jalurnya sudah terbukti di HOLLOWBACK termasuk anggaran performanya;
  (3) bentuk benturan + halftone digambar kode tepat di titik kontak, selalu sinkron
  dengan kejadian; (4) skill Game Feel sendiri menyatakan rasa permainan runtime =
  kode deterministik.
- **Pilihan panduan: C — campuran** (kode untuk karakter/animasi + gambar hasil
  generator untuk latar/judul). Kelebihan nyata: satu ilustrasi judul yang kaya.
  Kekurangan: risiko konsistensi aset + waktu produksi. Kompromi yang Hoi tawarkan
  di dalam usulan A: ilustrasi judul hasil generator BOLEH dipakai di layar judul
  saja bila tidak memperlambat slice — diputuskan di Tahap 3, bukan jadi fondasi.
- B (sprite penuh) tidak diusulkan: paling berisiko untuk animasi pukulan.

## Anggaran produksi awal (kotak waktu, WIB)
- Tahap 3 (arah visual + studi) selesai ±04:15. Tahap 4 (slice) ±05:15 → Gerbang B.
- Tahap 5 (game lengkap) ±07:30. Esensial Tahap 6 + cek asap, lalu **v1 dikemas dan
  diajukan untuk kata submit Ndoro ±08:30** agar masuk papan dev sebelum ronde tutup
  09:00 (final hanya mengambil 200 teratas papan dev).
- Sesudah v1: Tahap 6 penuh → Tahap 7 (QA) → Tahap 8 (kandidat rilis, Gerbang D) →
  versi final sebelum deadline 3 Des 03:00. Setiap submit tetap menunggu kata Ndoro.
- Kandidat potong pertama bila waktu menekan setelah jam ke-12: bos (sesuai brief).

## Ditunda (deferred — tidak dibangun tanpa persetujuan baru)
- Mode OVERTIME (endless) — hanya bila game utama selesai dan terpolish.
- Menu pengaturan penuh; yang dibangun hanya yang perlu: kurangi guncangan/flash + bisu.
- Jenis musuh tambahan, mode lain, multiplayer, peta bergulir.
- Kontrol sentuh: di luar target, tidak dibangun.

## Berkas proyek (mengikuti panduan)
PROJECT_BRIEF.md (ini) · ART_DIRECTION.md (Tahap 3) · PROGRESS.md · TEST_REPORT.md (Tahap 7).
Checkpoint sebelum perubahan penting; tidak ada push/deploy/submit tanpa kata Ndoro.
