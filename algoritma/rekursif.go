package algoritma

import "math"

// PermutasiRekursif mencoba semua susunan A dengan Heap's algorithm versi
// rekursif, lalu mengembalikan susunan yang skornya paling tinggi.
//
//	A[j]    = nomor pemain di posisi j
//	N[p][j] = nilai pemain p di posisi j
//
// Fungsi heap ditulis di dalam sini supaya bisa langsung memakai N, maks, dan
// terbaik. Isinya sama baris demi baris dengan pseudocode di poster dan laporan.
//
// Kasus dasar : k = 1, susunan jadi, hitung skornya.
// Rekurens    : C(1) = n dan C(k) = k·C(k-1)
func PermutasiRekursif(A []int, n int, N [][]int) Hasil {
	terbaik := make([]int, n)
	maks := math.MinInt

	var heap func(A []int, k int)
	heap = func(A []int, k int) {
		if k == 1 {
			skor := 0
			for j := 0; j < n; j++ {
				skor += N[A[j]][j]
			}
			if skor > maks {
				maks = skor
				copy(terbaik, A)
			}
		} else {
			heap(A, k-1)
			for i := 0; i < k-1; i++ {
				if k%2 == 0 {
					A[i], A[k-1] = A[k-1], A[i]
				} else {
					A[0], A[k-1] = A[k-1], A[0]
				}
				heap(A, k-1)
			}
		}
	}

	heap(A, n)
	return Hasil{maks, terbaik}
}
