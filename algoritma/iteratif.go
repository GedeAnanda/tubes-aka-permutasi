package algoritma

// PermutasiIteratif mencoba semua n! susunan dengan Heap's algorithm tanpa
// rekursi, dan menyimpan susunan yang skornya paling tinggi.
//
//	A[j]    = nomor pemain di posisi j
//	N[p][j] = nilai pemain p kalau ditaruh di posisi j
//	c[i]    = sudah berapa kali elemen ke-i ditukar
//
// Hitungan skornya ditulis langsung di sini, tidak memanggil fungsi lain.
func PermutasiIteratif(A []int, n int, N [][]int) Hasil {
	terbaik := make([]int, n)
	dicoba, rekor := 1, 1

	skor := 0
	for j := 0; j < n; j++ {
		skor += N[A[j]][j]
	}
	maks := skor
	copy(terbaik, A)

	c := make([]int, n)
	i := 1
	for i < n {
		if c[i] < i {
			if i%2 == 0 {
				A[0], A[i] = A[i], A[0]
			} else {
				A[c[i]], A[i] = A[i], A[c[i]]
			}
			skor = 0
			for j := 0; j < n; j++ {
				skor += N[A[j]][j]
			}
			dicoba++
			if skor > maks {
				maks = skor
				copy(terbaik, A)
				rekor++
			}
			c[i]++
			i = 1
		} else {
			c[i] = 0
			i++
		}
	}
	return Hasil{maks, terbaik, dicoba, rekor}
}
