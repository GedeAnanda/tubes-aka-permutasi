package algoritma

// PermutasiRekursif membangkitkan semua n! susunan dengan Heap's algorithm
// versi rekursif. Urutan susunannya sama persis dengan versi iteratif.
func PermutasiRekursif(n int, kunjungi func(a []int)) {
	heap(urutanAwal(n), n, kunjungi)
}

// heap mempermutasikan k elemen pertama dari a.
// Kasus dasar : k = 1, satu susunan sudah jadi.
// Rekurens    : T(k) = k·T(k-1) + O(k)
func heap(a []int, k int, kunjungi func(a []int)) {
	if k <= 1 {
		kunjungi(a)
		return
	}
	heap(a, k-1, kunjungi)
	for i := 0; i < k-1; i++ {
		if k%2 == 0 {
			a[i], a[k-1] = a[k-1], a[i]
		} else {
			a[0], a[k-1] = a[k-1], a[0]
		}
		heap(a, k-1, kunjungi)
	}
}
