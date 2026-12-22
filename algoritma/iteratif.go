package algoritma

// PermutasiIteratif membangkitkan semua n! susunan dengan Heap's algorithm
// tanpa rekursi. Larik c menggantikan tumpukan pemanggilan fungsi:
// c[i] mencatat sudah berapa kali elemen ke-i ditukar.
func PermutasiIteratif(n int, kunjungi func(a []int)) {
	a := urutanAwal(n)
	c := make([]int, n)
	kunjungi(a)

	i := 1
	for i < n {
		if c[i] < i {
			if i%2 == 0 {
				a[0], a[i] = a[i], a[0]
			} else {
				a[c[i]], a[i] = a[i], a[c[i]]
			}
			kunjungi(a)
			c[i]++
			i = 1
		} else {
			c[i] = 0
			i++
		}
	}
}
