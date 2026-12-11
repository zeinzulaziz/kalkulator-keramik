# Kalkulator Keramik

Situs statis untuk menghitung kebutuhan keramik, semen perekat (mortar), dan tepung nat beserta estimasi biayanya. Halaman ini adalah versi GitHub Pages dari situs Google Sites pemilik.

## Menjalankan secara lokal

Buka langsung `index.html` di browser, atau jalankan server statis apa pun dari folder ini:

```sh
python3 -m http.server 8000
```

Lalu buka `http://localhost:8000`.

## Mengubah data harga dan ukuran

Ubah file `data-keramik.json`:

- `ukuran_keramik`: daftar ukuran, isi per dus, luas per dus, dan rentang harga per dus.
- `material_pendamping.mortar`: kebutuhan mortar per m2, berat per sak, dan rentang harga per sak.
- `material_pendamping.nat`: kebutuhan nat per dus, berat per bungkus, dan rentang harga per bungkus.
- `metadata`: label sumber referensi dan tanggal pembaruan yang tampil di halaman.

`app.js` memuat `data-keramik.json` sebagai sumber utama. Salinan cadangan di dalam `app.js` hanya dipakai bila file JSON tidak bisa dimuat, misalnya saat `index.html` dibuka langsung lewat `file://`.

## Rumus perhitungan

- Luas bersih = panjang x lebar.
- Luas dengan cadangan = luas bersih x (1 + faktor pola). Faktor pola: lurus standar 5%, diagonal 10%.
- Jumlah dus = ceil(luas dengan cadangan / luas per dus).
- Mortar = ceil(luas bersih x 5 kg/m2 / 40 kg per sak).
- Nat = ceil(jumlah dus x 0,25 kg per dus / 1 kg per bungkus).

Harga mortar dan nat selalu memakai rentang pasar. Harga keramik bisa memakai rentang pasar atau harga manual per dus.

## Kredit gambar

Foto lantai keramik bermotif marble di hero: Unsplash, https://unsplash.com/s/photos/ceramic-floor
Lisensi: https://unsplash.com/license (boleh dipakai gratis untuk keperluan komersial dan nonkomersial, tanpa wajib mencantumkan atribusi). File disimpan sebagai WebP 800x300 agar ringan.
