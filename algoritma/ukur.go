package algoritma

import (
	"context"
	"runtime"
	"sort"
	"time"
)

// Waktu adalah hasil ukur satu algoritma, dalam nanodetik per sekali jalan.
type Waktu struct {
	Tercepat float64 `json:"tercepat"` // yang dipakai di tabel dan grafik
	Median   float64 `json:"median"`   // jauh di atas tercepat = laptop sedang sibuk
}

// Baris adalah satu baris tabel running time.
type Baris struct {
	Skenario   Skenario `json:"skenario"`
	N          int      `json:"n"`
	Faktorial  int      `json:"faktorial"`
	Iteratif   Waktu    `json:"iteratif"`
	Rekursif   Waktu    `json:"rekursif"`
	Batch      int      `json:"batch"`      // banyak pengukuran
	Ulang      int      `json:"ulang"`      // pengulangan dalam satu pengukuran
	Diperbarui int      `json:"diperbarui"` // berapa kali rekor pecah
	Sama       bool     `json:"sama"`       // kedua algoritma memberi hasil sama
}

// satu pengukuran minimal selama ini supaya jauh di atas ketelitian jam
const waktuMinimal = 10 * time.Millisecond

// Ukur menjalankan kedua algoritma pada data yang sama.
//
// Supaya adil: input kecil diulang sampai minimal 10 ms lalu dirata-rata,
// urutan iteratif/rekursif bergantian tiap batch, dan yang dipakai adalah waktu
// tercepat. Program lain di laptop hanya bisa memperlambat, tidak pernah
// mempercepat, jadi waktu tercepat paling dekat dengan kerja algoritmanya.
func Ukur(ctx context.Context, skenario Skenario, nilai [][]int) (Baris, error) {
	n := len(nilai)
	b := Baris{Skenario: skenario, N: n, Faktorial: Faktorial(n), Batch: 9}
	if n >= 11 {
		b.Batch = 5
	}

	runtime.LockOSThread()
	defer runtime.UnlockOSThread()

	// Jalan pertama: pemanasan sekaligus memeriksa hasil keduanya sama.
	hi := CariFormasi(Iteratif, nilai)
	hr := CariFormasi(Rekursif, nilai)
	b.Sama = hi.Skor == hr.Skor && hi.Dicoba == hr.Dicoba && hi.Diperbarui == hr.Diperbarui
	b.Diperbarui = hi.Diperbarui

	b.Ulang = cariUlang(nilai)

	var ti, tr []float64
	runtime.GC()
	for k := 0; k < b.Batch; k++ {
		if ctx.Err() != nil {
			return b, ctx.Err()
		}
		urut := []Cara{Iteratif, Rekursif}
		if k%2 == 1 {
			urut[0], urut[1] = urut[1], urut[0]
		}
		for _, cara := range urut {
			t := float64(sekali(cara, nilai, b.Ulang)) / float64(b.Ulang)
			if cara == Iteratif {
				ti = append(ti, t)
			} else {
				tr = append(tr, t)
			}
		}
	}
	b.Iteratif, b.Rekursif = ringkas(ti), ringkas(tr)
	return b, nil
}

// Jalankan mencari formasi terbaik dengan algoritma yang diminta dan mengukur
// waktunya. Kalau dua algoritma diminta, pengukurannya bergantian.
func Jalankan(cara []Cara, nilai [][]int) (map[Cara]Hasil, map[Cara]Waktu) {
	runtime.LockOSThread()
	defer runtime.UnlockOSThread()

	hasil := map[Cara]Hasil{}
	for _, c := range cara {
		hasil[c] = CariFormasi(c, nilai)
	}
	ulang := cariUlang(nilai)
	catatan := map[Cara][]float64{}
	for k := 0; k < 4; k++ {
		for _, c := range cara {
			catatan[c] = append(catatan[c], float64(sekali(c, nilai, ulang))/float64(ulang))
		}
	}
	waktu := map[Cara]Waktu{}
	for _, c := range cara {
		waktu[c] = ringkas(catatan[c])
	}
	return hasil, waktu
}

// cariUlang mencari berapa kali algoritma perlu diulang supaya satu
// pengukuran berlangsung minimal 10 ms.
func cariUlang(nilai [][]int) int {
	ulang := 1
	for sekali(Iteratif, nilai, ulang) < waktuMinimal {
		ulang *= 2
	}
	return ulang
}

func sekali(cara Cara, nilai [][]int, ulang int) time.Duration {
	mulai := time.Now()
	for r := 0; r < ulang; r++ {
		CariFormasi(cara, nilai)
	}
	return time.Since(mulai)
}

func ringkas(t []float64) Waktu {
	sort.Float64s(t)
	return Waktu{Tercepat: t[0], Median: t[len(t)/2]}
}
