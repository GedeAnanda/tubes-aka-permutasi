package algoritma

// Skenario adalah jenis data masukan yang diuji.
type Skenario string

const (
	Klub     Skenario = "klub"     // data pemain asli dari klub yang dipilih
	Terbaik  Skenario = "terbaik"  // susunan pertama langsung yang terbaik
	Terburuk Skenario = "terburuk" // rekor pecah terus, yang terbaik muncul paling akhir
)

// NilaiTerbaik membuat data yang susunan pertamanya sudah optimal, jadi
// rekor hanya dicatat sekali.
func NilaiTerbaik(n int) [][]int {
	m := matriks(n)
	for p := range m {
		for s := range m[p] {
			m[p][s] = 60
			if p == s {
				m[p][s] = 90
			}
		}
	}
	return m
}

// NilaiTerburuk membuat data yang susunan terbaiknya baru muncul di
// percobaan terakhir. Posisi yang isinya paling jarang berganti diberi bobot
// paling besar, sehingga skor cenderung terus naik dan rekor sering pecah.
func NilaiTerburuk(n int) [][]int {
	m := matriks(n)
	a := urutanAwal(n)
	bobot := make([]int, n)
	b := 1
	for s := range bobot {
		bobot[s] = b
		b *= n + 1
	}
	// Telusuri hanya cabang terakhir di tiap tingkat.
	for k := n; k >= 1; k-- {
		var awalCabang []int
		for i := 0; i < k; i++ {
			awalCabang = append(awalCabang[:0], a...)
			m[a[k-1]][k-1] = (i + 1) * bobot[k-1]
			if i < k-1 {
				terapkanHeap(a, k-1)
				tukarHeap(a, k, i)
			}
		}
		copy(a, awalCabang)
	}
	return m
}

func tukarHeap(a []int, k, i int) {
	if k%2 == 0 {
		a[i], a[k-1] = a[k-1], a[i]
	} else {
		a[0], a[k-1] = a[k-1], a[0]
	}
}

// terapkanHeap mengubah a menjadi keadaan setelah heap(a, k) selesai, tanpa
// menjalani semua permutasinya: cukup hitung efek satu panggilan heap(k-1)
// lalu ulangi efek itu k kali.
func terapkanHeap(a []int, k int) {
	efek := []int{0} // efek[i] = asal elemen yang berakhir di i
	for t := 2; t <= k; t++ {
		x := urutanAwal(t)
		for i := 0; i < t; i++ {
			lama := append([]int(nil), x...)
			for j, asal := range efek {
				x[j] = lama[asal]
			}
			if i < t-1 {
				tukarHeap(x, t, i)
			}
		}
		efek = x
	}
	lama := append([]int(nil), a...)
	for j := 0; j < k && j < len(efek); j++ {
		a[j] = lama[efek[j]]
	}
}

func matriks(n int) [][]int {
	m := make([][]int, n)
	for i := range m {
		m[i] = make([]int, n)
	}
	return m
}
