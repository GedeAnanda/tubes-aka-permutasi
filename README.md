# Papan Formasi

Tugas Besar Analisis Kompleksitas Algoritma 2026/2027, topik 80: **Generate Permutasi/Kombinasi**.

Mencoba semua kemungkinan penempatan pemain sepak bola ke posisi dalam formasi, dengan **Heap's algorithm versi iteratif dan rekursif**, lalu membandingkan running time keduanya. Algoritma dan pengukuran ditulis dengan **Go**, tampilannya dengan **JavaScript (React + Three.js)**.

| Nama | NIM |
|---|---|
| I Gede Ananda Bela Persada | 103012500230 |
| Rafil Junior | 103012530012 |

## Menjalankan

Cukup pasang [Go](https://go.dev/dl/) 1.22 atau lebih baru.

```bash
go run .
```

Lalu buka http://localhost:8080. Dataset dan tampilan website sudah ikut di dalam repo, jadi tidak perlu npm atau internet.

## Fitur

| Syarat tugas | Letaknya |
|---|---|
| Antarmuka utama | Papan: stadion 3D, pilih dari 526 klub dan 4 formasi |
| Pilih iteratif / rekursif | Papan, pilihan Algoritma |
| Tentukan ukuran input | Papan (n = 1 sampai 11) dan Adu cepat (sampai n = 7 sampai 11) |
| Tabel running time | Adu cepat, bisa diunduh sebagai CSV |
| Grafik running time | Adu cepat, skala logaritmik dan linear, bisa diunduh sebagai PNG |
| Skenario terbaik dan terburuk | Adu cepat, pilihan Skenario: "Optimum di awal" = kasus terbaik, "Optimum di akhir" = kasus terburuk |
| Penurunan kompleksitas | Analisis, dari P(n) = n! sampai O(n · n!) |

Visualisasi tambahan:

- **Stadion**: penonton mengangkat kartu yang membentuk angka n!, lalu skor tim terbaik. Jersey mengikuti warna klub (ditulis tangan di `web/src/warnaKlub.js`, karena dataset tidak memuat warna). Klub di luar daftar memakai putih.
- **Satu kursi, satu susunan**: kamera naik dari stadion. 8! mengisi setengah stadion, 9! butuh 5 stadion, 10! butuh 46, dan 11! butuh 499 stadion berisi 80.000 kursi, digambar sebagai kota malam.
- **Permutasi**: keenam susunan 3 pemain dan hitungan skornya, sebelum masuk ke algoritmanya.
- **Cara kerja**: empat tampilan. Simulasi hanya memperlihatkan pertukarannya. Iteratif dan Rekursif memperlihatkan pseudocode dengan baris yang sedang dijalankan, plus isi `A`, `c`, `i` atau tumpukan `heap(k)` di setiap langkah. Bandingkan menaruh larik `c` dan tumpukan pemanggilan berdampingan. Kode Go aslinya bisa dibuka di bawahnya. Papan posisi (`A[0]`, `A[1]`, …) diam dan pemain 3D di atasnya yang berjalan bertukar tempat (`web/src/tukar3d.js`), dengan satu kalimat penjelas dan skor untuk setiap susunan. Di layar besar, menggulir halaman memajukan susunannya.
- **Papan skor**: menghitung siapa yang lebih cepat di setiap n, lalu memutar ulang hasilnya sebagai balapan dua bola di stadion 3D, gerak lambat dengan perbandingan waktu yang asli.
- **Menara n · n!**: satu menara untuk setiap susunan, tingginya n balok, satu balok untuk satu penjumlahan (`web/src/menara3d.js`). Dari 3 sampai 7 pemain, jadi 18 sampai 35.280 balok. Kelompoknya mengikuti pemanggilan `heap(k)`.

Tampilan memakai Three.js, GSAP, dan Lenis, huruf Mona Sans, dan Sofia Sans Extra Condensed untuk nomor punggung.

## Kompleksitas

| | Waktu | Memori tambahan |
|---|---|---|
| Iteratif | O(n · n!) | O(n), larik penghitung `c` |
| Rekursif | O(n · n!) | O(n), tumpukan pemanggilan |

Skenario terbaik dan terburuk sama-sama O(n · n!), karena semua n! susunan selalu dicoba.

## Susunan folder

```
main.go                 menjalankan server
algoritma/iteratif.go   Heap's algorithm iteratif, termasuk hitungan skornya
algoritma/rekursif.go   Heap's algorithm rekursif, termasuk hitungan skornya
algoritma/formasi.go    memilih algoritma dan bentuk hasilnya
algoritma/skenario.go   data skenario terbaik dan terburuk
algoritma/ukur.go       pengukuran running time
algoritma/jejak.go      catatan langkah untuk halaman Cara kerja dan penghitung rekor
data/                   dataset FIFA22 yang sudah diringkas + aturan skor
server/                 API untuk website
web/                    kode tampilan (React), hasil build di web/dist
```

## Tes

```bash
go test ./...
```

Yang diperiksa: tidak ada satu pun dari n! susunan yang terlewat, urutan iteratif dan rekursif sama persis, skor terbaik cocok dengan pembanding (pemrograman dinamis), dan skenario terbaik/terburuk benar.

## Mengubah tampilan

Butuh Node.js. Jalankan `go run .` di satu terminal, lalu di terminal lain:

```bash
cd web
npm install
npm run dev
```

Setelah selesai, `npm run build` memperbarui `web/dist`.

## Data

[FIFA Player Stats Database](https://www.kaggle.com/datasets/bryanb/fifa-player-stats-database) (Kaggle, bryanb), berkas `FIFA22_official_data.csv`, diringkas dengan `go run ./alat/siapkan-data`. FIFA23 tidak dipakai karena 72% pemainnya hanya tercatat sebagai cadangan (`SUB`/`RES`), tanpa posisi asli.
