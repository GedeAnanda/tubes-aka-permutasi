// Package algoritma berisi inti tugas besar: pembangkit permutasi versi
// iteratif dan rekursif, pencarian formasi terbaik, dan pengukuran waktunya.
package algoritma

// Cara adalah pilihan algoritma.
type Cara string

const (
	Iteratif Cara = "iteratif"
	Rekursif Cara = "rekursif"
)

// Hasil pencarian formasi terbaik.
type Hasil struct {
	Skor       int   `json:"skor"`       // total skor terbaik
	Susunan    []int `json:"susunan"`    // Susunan[s] = nomor pemain di posisi s
	Dicoba     int   `json:"dicoba"`     // banyak susunan yang dinilai, selalu n!
	Diperbarui int   `json:"diperbarui"` // berapa kali rekor skor pecah
}

// CariFormasi mencoba semua susunan dan menyimpan yang skornya tertinggi.
// nilai[p][s] = skor pemain p kalau ditaruh di posisi s.
//
// Menilai satu susunan butuh n penjumlahan, dan ada n! susunan, jadi
// totalnya n·n! untuk kedua cara.
func CariFormasi(cara Cara, nilai [][]int) Hasil {
	n := len(nilai)
	h := Hasil{Skor: -1 << 62, Susunan: make([]int, n)}

	kunjungi := func(a []int) {
		skor := 0
		for s, p := range a {
			skor += nilai[p][s]
		}
		h.Dicoba++
		if skor > h.Skor {
			h.Skor = skor
			h.Diperbarui++
			copy(h.Susunan, a)
		}
	}

	if cara == Rekursif {
		PermutasiRekursif(n, kunjungi)
	} else {
		PermutasiIteratif(n, kunjungi)
	}
	return h
}

// SkorSusunan menghitung total skor satu susunan.
func SkorSusunan(nilai [][]int, a []int) int {
	skor := 0
	for s, p := range a {
		skor += nilai[p][s]
	}
	return skor
}

// Faktorial menghitung n!.
func Faktorial(n int) int {
	f := 1
	for i := 2; i <= n; i++ {
		f *= i
	}
	return f
}

// BanyakPanggilan menghitung berapa kali fungsi heap dipanggil:
// P(1) = 1 dan P(k) = k·P(k-1) + 1, hasilnya mendekati (e-1)·n!.
func BanyakPanggilan(n int) int {
	p := 1
	for k := 2; k <= n; k++ {
		p = k*p + 1
	}
	return p
}

// BanyakPutaran menghitung putaran loop for di versi iteratif.
// Nilainya selalu satu kurang dari banyak panggilan versi rekursif.
func BanyakPutaran(n int) int { return BanyakPanggilan(n) - 1 }

func urutanAwal(n int) []int {
	a := make([]int, n)
	for i := range a {
		a[i] = i
	}
	return a
}
