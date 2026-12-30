package algoritma

// PermutasiRekursif menyiapkan maks = -∞, lalu memulai heap(A, n).
func PermutasiRekursif(A []int, n int, N [][]int) Hasil {
	h := Hasil{Skor: -1 << 62, Susunan: make([]int, n)}
	heap(A, n, N, &h)
	return h
}

// heap mencoba semua susunan dari k elemen pertama A.
// Fungsi yang dipanggil hanya heap itu sendiri.
//
// Kasus dasar : k = 1, susunan jadi, hitung skornya.
// Rekurens    : C(1) = n dan C(k) = k·C(k-1)
func heap(A []int, k int, N [][]int, h *Hasil) {
	if k == 1 {
		skor := 0
		for j := 0; j < len(A); j++ {
			skor += N[A[j]][j]
		}
		h.Dicoba++
		if skor > h.Skor {
			h.Skor = skor
			copy(h.Susunan, A)
			h.Diperbarui++
		}
	} else {
		heap(A, k-1, N, h)
		for i := 0; i < k-1; i++ {
			if k%2 == 0 {
				A[i], A[k-1] = A[k-1], A[i]
			} else {
				A[0], A[k-1] = A[k-1], A[0]
			}
			heap(A, k-1, N, h)
		}
	}
}
