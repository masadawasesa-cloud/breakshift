# BREAKSHIFT — Art Direction (Tahap 3)

Mengikat sejak Gerbang A. Sumber gaya: comic cel-shaded (pilihan Ndoro 1 Des) —
set referensi `~/workspace/makefun/breakshift-style/arcade-style-studies/` +
CATATAN-REFERENSI.md. Draf awal: `breakshift-style/STYLE-GUIDE-comic.md`.
Kamera resmi brief: **2D top-down sedikit miring** — gambar studi samping hanya
meminjamkan bahasa visualnya, bukan sudut pandangnya.

## Skala & siluet (layar logis 960×640, sudah dikunci Gerbang A)
- Arena satu layar utuh; tidak ada gulir kamera. Aktor digambar dari atas-depan:
  badan terlihat, wajah/visor menghadap pemain, bayangan kontak elips lembut
  bergeser sedikit ke kanan-bawah (dari kemiringan + arah cahaya).
- Ukuran permainan: BOLT badan ±46×42 (tinju terulur +38); Runner ±34; Gunner ±38;
  Bulwark ±56 lebar (perisai mendominasi); Volatile ±36 bulat; FOREMAN ±150 lebar.
- Siluet dulu: setiap musuh dikenali dari bentuknya saja pada ukuran permainan —
  Runner ramping miring ke depan, Gunner laras menonjol, Bulwark perisai lebar,
  Volatile bulat. Outline luar selalu lebih kuat dari detail dalam.

## Outline & cahaya
- Satu warna outline utama: **#0B0E13** (hitam indigo sangat gelap), ketebalan utama
  3 px pada skala logis, detail dalam 1.5 px warna sama dengan alpha lebih rendah.
- Arah cahaya tetap: **dari kiri-atas**. Blok bayangan selalu di kanan-bawah bentuk.
- Bayangan blok rata 2 tingkat per material (dasar + satu tingkat bentuk besar).
  Tanpa gradasi halus pada karakter; gradasi hanya pada cahaya latar yang tenang.

## Palet terbatas (terkunci dari brief) + fungsi
- Latar #101923 · lantai #263442 · baja #52616B · BOLT gading #E9E0C8 ·
  kuning keselamatan #F4C64E · tinju oranye panas #F16B3A · bahaya koral #FF5364 ·
  interaktif sian #65D9E6 · percikan pemain kuning-putih.
- Bahaya/interaktif/dekorasi TIDAK dibedakan oleh warna saja: bahaya juga berbentuk
  runcing + bertelegraf (jalur putus-putus, cincin radius, kedip); interaktif juga
  berbentuk pelat + tanda panah berdenyut; dekorasi tidak punya outline kuat.

## Halftone
- Hanya bercak titik statis tipis di zona gelap lantai/dinding + panel judul/hasil.
- Digambar sekali ke kanvas tersembunyi (baked), tidak dibuat ulang per frame,
  tidak di bawah karakter bergerak, tidak menutupi arena bermain.

## Bahasa benturan (khusus kejadian, bukan hiasan umum)
- Pukulan kena: bintang geometris tajam di titik kontak + 4–8 percikan pendek.
- Benda melesat: 2–3 garis kecepatan sejajar arah gerak + smear singkat di badan.
- Ukuran berjenjang: biasa kecil · rantai sedang · rantai KO panjang & inti FOREMAN
  terbesar. Umur ±120–250 ms. Tidak pernah menutupi ancaman berikutnya.

## Irama animasi (dicatat per kejadian)
- Pukulan: anticipation ±80–120 ms (kaki menanam, badan memutar, piston tertarik) →
  contact 1–2 frame (piston penuh, target squash searah) → recovery (piston kembali,
  pose siap; jendela ritme anti-spam).
- Musuh terlempar: badan berputar mengikuti arah lempar, anggota menekuk, mendarat
  dengan squash + debu kecil; KO = pecah menjadi 4–6 potongan blok + bintang.
- Telegraf selalu lebih dulu dari bahaya: jalur Runner, kilat laras Gunner,
  cincin Volatile — semua terbaca sebelum kejadian.

## Spesifikasi gambar kode (pipeline A)
- Setiap objek = satu fungsi gambar bernama jelas; jangkar (anchor) di tengah kaki;
  arah hadap = sudut bidik/gerak; margin gerak dihitung dalam koordinat logis,
  bukan dari gambar. Hitbox ditetapkan eksplisit di kode simulasi — tidak pernah
  diturunkan dari gambar.
- UI ringkas, semua teks Inggris, fon tumpukan sistem tebal (tanpa aset fon,
  paket tetap nol-aset). Panel UI: baja gelap + garis kuning keselamatan tipis.

## Bukti Tahap 3
- `study/arena-study.png` — studi arena 960×640 digambar dengan kode Canvas yang
  sama gayanya dengan renderer game nanti (keadaan dibekukan/dipentaskan untuk
  studi — BUKAN screenshot gameplay).
- `study/object-sheet.png` — lembar objek latar transparan dari fungsi gambar yang sama.
