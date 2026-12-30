package algoritma

// Berkas ini hanya untuk halaman "Cara kerja": algoritma yang sama, tetapi
// setiap langkahnya dicatat. Pengukuran waktu tidak memakai berkas ini.

// Bingkai adalah satu pemanggilan heap(k) yang masih menunggu di tumpukan.
type Bingkai struct {
	K int `json:"k"`
	I int `json:"i"` // -1 = pemanggilan pertama, sebelum loop
}

// Langkah adalah satu kejadian kecil di dalam algoritma.
type Langkah struct {
	Jenis string `json:"jenis"` // tukar | reset | panggil | kembali | catat
	X     int    `json:"x"`
	Y     int    `json:"y"`
}

// Adegan adalah keadaan tepat saat satu susunan selesai dibuat.
type Adegan struct {
	A       []int     `json:"a"`
	Langkah []Langkah `json:"langkah"` // yang terjadi sejak susunan sebelumnya
	C       []int     `json:"c,omitempty"`
	I       int       `json:"i"`
	Tumpuk  []Bingkai `json:"tumpuk,omitempty"`
}

// JejakIteratif mencatat jalannya PermutasiIteratif.
func JejakIteratif(n int) []Adegan {
	a, c := urutanAwal(n), make([]int, n)
	var hasil []Adegan
	var langkah []Langkah
	catat := func(i int) {
		hasil = append(hasil, Adegan{A: salin(a), C: salin(c), I: i, Langkah: langkah})
		langkah = nil
	}
	catat(0)
	i := 1
	for i < n {
		if c[i] < i {
			x := 0
			if i%2 == 1 {
				x = c[i]
			}
			a[x], a[i] = a[i], a[x]
			langkah = append(langkah, Langkah{"tukar", x, i})
			catat(i)
			c[i]++
			i = 1
		} else {
			langkah = append(langkah, Langkah{"reset", i, c[i]})
			c[i] = 0
			i++
		}
	}
	return hasil
}

// JejakRekursif mencatat jalannya PermutasiRekursif.
func JejakRekursif(n int) []Adegan {
	a := urutanAwal(n)
	var hasil []Adegan
	var langkah []Langkah
	var tumpuk []Bingkai
	var jalan func(k int)
	jalan = func(k int) {
		langkah = append(langkah, Langkah{"panggil", k, 0})
		tumpuk = append(tumpuk, Bingkai{K: k, I: -1})
		puncak := len(tumpuk) - 1
		if k <= 1 {
			hasil = append(hasil, Adegan{A: salin(a), Tumpuk: append([]Bingkai(nil), tumpuk...), Langkah: langkah})
			langkah = nil
		} else {
			jalan(k - 1)
			for i := 0; i < k-1; i++ {
				tumpuk[puncak].I = i
				x := 0
				if k%2 == 0 {
					x = i
				}
				a[x], a[k-1] = a[k-1], a[x]
				langkah = append(langkah, Langkah{"tukar", x, k - 1})
				jalan(k - 1)
			}
		}
		tumpuk = tumpuk[:puncak]
		langkah = append(langkah, Langkah{"kembali", k, 0})
	}
	jalan(n)
	return hasil
}

// HitungRekor menghitung berapa susunan yang dicoba dan berapa kali rekor skor
// pecah. Penghitungnya sengaja dipisah dari PermutasiIteratif dan
// PermutasiRekursif supaya kode yang diukur sama dengan pseudocode.
func HitungRekor(nilai [][]int) (dicoba, rekor int) {
	n := len(nilai)
	a, c := urutanAwal(n), make([]int, n)
	maks := SkorSusunan(nilai, a)
	dicoba, rekor = 1, 1
	for i := 1; i < n; {
		if c[i] < i {
			x := 0
			if i%2 == 1 {
				x = c[i]
			}
			a[x], a[i] = a[i], a[x]
			dicoba++
			if skor := SkorSusunan(nilai, a); skor > maks {
				maks = skor
				rekor++
			}
			c[i]++
			i = 1
		} else {
			c[i] = 0
			i++
		}
	}
	return dicoba, rekor
}

func salin(a []int) []int { return append([]int(nil), a...) }
