# Bahan laporan

Urutannya mengikuti 7 bagian wajib di PDF tugas. Angkanya dari hasil ukur 30 Desember 2026. Kalau mengukur ulang di laptop lain, ganti semua angkanya bersamaan.

## 1. Judul

**Pembangkitan Permutasi Formasi Tim Sepak Bola dengan Heap's Algorithm: Perbandingan Versi Iteratif dan Rekursif**

## 2. Nama anggota

Ditulis di laporan dan poster.

## 3. Deskripsi studi kasus

Pelatih harus menempatkan n pemain ke n posisi dalam formasi, misalnya 4-3-3. Setiap pemain punya rating (Overall) dan posisi terbaik (Best Position) dari dataset FIFA22. Kalau ditaruh di posisi lain, skornya dipotong:

| Kondisi | Skor |
|---|---|
| Posisi sama dengan posisi terbaiknya | Overall |
| Masih satu lini, misalnya CB di LB | Overall − 5 |
| Beda lini, misalnya CM di ST | Overall − 15 |
| Kiper jadi pemain lapangan atau sebaliknya | Overall − 40 |

Besar potongan ini ditentukan sendiri untuk studi kasus, bukan dari dataset. Tujuannya mencari penempatan dengan total skor tertinggi. Supaya pasti yang terbaik, semua kemungkinan dicoba, yaitu semua permutasi n pemain: n! susunan. Untuk 11 pemain ada 39.916.800 susunan.

**Data.** FIFA Player Stats Database (Kaggle, bryanb), `FIFA22_official_data.csv`. Setelah pemain tanpa klub dan pemain sisa edisi lama dibuang, ada 13.559 pemain. Klub yang bisa dipilih ada 526, yaitu yang punya minimal satu kiper dan sepuluh pemain lain. Yang diambil: kiper terbaik dan sepuluh pemain lain dengan Overall tertinggi. FIFA23 tidak dipakai karena 72% pemainnya hanya tercatat SUB/RES, tanpa posisi asli.

**Ukuran input** n = banyak pemain = banyak posisi, dari 1 sampai 11. Batasnya 11 karena satu tim memang punya 11 pemain.

## 4. Deskripsi algoritma

Kedua versi memakai **Heap's algorithm** (B. R. Heap, 1963). Alasannya untuk kasus ini:

- Setiap susunan baru didapat dari **satu kali tukar dua pemain**, sama seperti pelatih menukar posisi dua pemain.
- Versi iteratif dan rekursifnya menghasilkan **urutan susunan yang persis sama**, jadi yang dibandingkan benar-benar gaya iteratif lawan rekursif, bukan dua metode yang berbeda.
- Memori tambahannya hanya O(n), tidak perlu menyimpan semua susunan.

**Iteratif** (`algoritma/iteratif.go`). Larik `c` mencatat berapa kali tiap elemen sudah ditukar, menggantikan tumpukan rekursi. Selama `i < n`: kalau `c[i] < i`, tukar (`A[0]` dengan `A[i]` jika i genap, `A[c[i]]` dengan `A[i]` jika i ganjil), hitung skornya, tambah `c[i]`, dan kembali ke `i = 1`. Kalau tidak, `c[i]` dikembalikan ke 0 dan `i` naik.

**Rekursif** (`algoritma/rekursif.go`). `heap(k)` mempermutasikan k elemen pertama. Kasus dasar `k = 1`: susunan sudah jadi, hitung skornya. Selain itu panggil `heap(k−1)`, lalu untuk `i = 0` sampai `k−2`: tukar (`A[i]` dengan `A[k−1]` jika k genap, `A[0]` dengan `A[k−1]` jika k ganjil) dan panggil `heap(k−1)` lagi.

Setiap susunan dinilai dengan menjumlah n skor, `skor += N[A[j]][j]`. Kalau lebih tinggi dari rekor, susunannya disimpan. Hitungan ini ditulis langsung di kedua versi, sama dengan pseudocode di poster dan website.

## 5. Grafik perbandingan running time

Tempel dari website:

1. `running-time-klub.png` skala logaritmik, dan sekali lagi skala linear supaya lonjakan n besar terlihat.
2. `running-time-terbaik.png` dan `running-time-terburuk.png`.
3. `pertumbuhan-klub.png`: waktu naik berapa kali saat n bertambah satu, dibanding teori n²/(n−1).

**Cara mengukur:**

- Bahasa Go 1.25.1, MacBook Pro Apple M4 Pro, RAM 24 GB, macOS 27.3.1.
- Untuk n kecil, algoritma diulang sampai satu pengukuran minimal 10 ms, lalu dibagi banyak ulangan.
- Setiap ukuran diukur 9 kali (5 kali untuk n = 11), iteratif dan rekursif bergantian.
- Yang dipakai waktu **tercepat**, karena program lain di laptop hanya bisa memperlambat. Mediannya tetap ada di CSV.
- Tiga skenario: data klub, terbaik, dan terburuk.

**Kenapa tidak sampai n = 10.000 seperti contoh di soal?** Contoh itu cocok untuk algoritma polinomial. Untuk n!, 15 pemain saja sudah butuh hitungan jam dan 20 pemain ratusan tahun (angka untuk laptop kalian ada di bagian Analisis website).

## 6. Analisis perbandingan

**Iteratif.** Loop berputar ⌊(e−1)·n!⌋ − 1 kali untuk n ≥ 1, sekitar 1,718·n!. Dari jumlah itu, n! − 1 putaran menukar dan menilai, sisanya mengembalikan `c[i]` ke 0. Menilai satu susunan butuh n penjumlahan.
T(n) = n·n! + O(n!) = **O(n·n!)**. Memori O(n).

**Rekursif.** T(k) = k·T(k−1) + O(k) dengan T(1) = n (menilai satu susunan).
Diuraikan: T(n) = n·(n−1)·…·2·T(1) + O(n!) = n·n! + O(n!) = **O(n·n!)**. Banyak pemanggilan P(k) = k·P(k−1) + 1 = ⌊(e−1)·n!⌋. Memori O(n) karena tumpukannya sedalam n.

Di daftar topik tertulis O(n!). Itu biaya membangkitkan susunannya. Faktor n tambahan datang dari menilai setiap susunan.

**Skenario terbaik dan terburuk:**

| | Terbaik | Terburuk |
|---|---|---|
| Data | Susunan pertama sudah paling tinggi | Susunan paling tinggi muncul paling akhir |
| Rekor pecah pada n = 10 | 1 kali | 6.359 kali |
| Susunan yang dicoba | n! | n! |
| Kompleksitas | O(n·n!) | O(n·n!) |

Yang berbeda hanya berapa kali rekor disimpan, dan itu kecil dibanding n!. Tidak ada jalan pintas: program tidak tahu susunan pertama sudah terbaik sebelum mencoba semuanya. Hasil ukur: pada n = 11, waktu terbaik dan terburuk berbeda 0,2% (iteratif) dan 0,5% (rekursif).

**Hasil pengukuran:**

- Pada n = 11, iteratif 230 ms dan rekursif 278 ms.
- Rata-rata untuk n ≥ 6, waktu rekursif 1,24× waktu iteratif.
- Saat n bertambah satu, waktunya naik 12,0 kali (iteratif) dan 11,8 kali (rekursif) dari n = 10 ke 11, mendekati teori n²/(n−1).
- Di semua ukuran, kedua algoritma menemukan skor terbaik yang sama.

**Kenapa waktunya berbeda.** Banyak putaran loop dan banyak pemanggilan fungsi hanya berselisih satu, jadi bedanya ada di biaya per langkah. Pemanggilan fungsi harus menyiapkan bingkai di tumpukan, mengirim parameter, lalu kembali. Versi iteratif cukup membaca dan menulis larik `c`. [Cocokkan dengan hasil ukur kalian.]

**Kesimpulan.** Keduanya satu kelas, O(n·n!), dan hanya berbeda konstanta. Iteratif lebih cepat; rekursif butuh rata-rata 24% waktu lebih lama (21% untuk 11 pemain) di pengujian ini. Versi rekursif lebih pendek dan mudah dibaca. Mencoba semua susunan masih tepat untuk 11 pemain, tetapi tidak untuk skuad yang lebih besar. Untuk masalah penempatan seperti ini ada Hungarian algorithm dengan O(n³).

## 7. Referensi

1. Heap, B. R. (1963). Permutations by Interchanges. *The Computer Journal*, 6(3), 293–294.
2. Sedgewick, R. (1977). Permutation Generation Methods. *ACM Computing Surveys*, 9(2), 137–164.
3. Kuhn, H. W. (1955). The Hungarian Method for the Assignment Problem. *Naval Research Logistics Quarterly*, 2(1–2), 83–97.
4. Cormen, T. H., Leiserson, C. E., Rivest, R. L., & Stein, C. (2022). *Introduction to Algorithms* (4th ed.). MIT Press.
5. bryanb. FIFA Player Stats Database. Kaggle. https://www.kaggle.com/datasets/bryanb/fifa-player-stats-database

## Pertanyaan yang mungkin muncul saat presentasi

- **Kenapa O(n·n!), bukan O(n!)?** Setiap susunan harus dinilai, dan menilai satu susunan butuh n penjumlahan.
- **Kenapa terbaik dan terburuk sama?** Semua susunan tetap dicoba, tidak ada kondisi berhenti lebih awal.
- **Kenapa n maksimal 11?** Satu tim punya 11 posisi, dan n = 15 saja sudah butuh hitungan jam.
- **Dari mana tahu hasilnya benar?** `go test ./...` memeriksa tidak ada satu pun dari n! susunan yang terlewat, dan skor terbaiknya dibandingkan dengan pemrograman dinamis.
- **Apakah lapangan 3D memengaruhi waktu?** Tidak dihitung: waktunya diukur di dalam program Go, bukan di browser. Selama Adu cepat mengukur, stadion 3D juga berhenti digambar, lalu jalan lagi untuk memutar balapannya.
