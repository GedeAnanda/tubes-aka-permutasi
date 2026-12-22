package algoritma

import (
	"context"
	"fmt"
	"math/bits"
	"math/rand"
	"reflect"
	"testing"
)

func kumpulkan(f func(int, func([]int)), n int) []string {
	var s []string
	f(n, func(a []int) { s = append(s, fmt.Sprint(a)) })
	return s
}

func TestSemuaSusunanMunculSekali(t *testing.T) {
	for n := 1; n <= 8; n++ {
		it, re := kumpulkan(PermutasiIteratif, n), kumpulkan(PermutasiRekursif, n)
		if !reflect.DeepEqual(it, re) {
			t.Fatalf("n=%d: urutan iteratif dan rekursif berbeda", n)
		}
		unik := map[string]bool{}
		for _, s := range it {
			unik[s] = true
		}
		if len(it) != Faktorial(n) || len(unik) != Faktorial(n) {
			t.Fatalf("n=%d: %d susunan, %d unik, harusnya %d", n, len(it), len(unik), Faktorial(n))
		}
	}
}

// Pembanding independen: pemrograman dinamis bitmask O(n·2^n).
func optimalDP(nilai [][]int) int {
	n := len(nilai)
	dp := make([]int, 1<<n)
	for m := 1; m < 1<<n; m++ {
		s := bits.OnesCount(uint(m)) - 1
		dp[m] = -1 << 62
		for p := 0; p < n; p++ {
			if m>>p&1 == 1 {
				dp[m] = max(dp[m], dp[m^1<<p]+nilai[p][s])
			}
		}
	}
	return dp[1<<n-1]
}

func TestSkorBenarBenarTerbaik(t *testing.T) {
	r := rand.New(rand.NewSource(80))
	for n := 1; n <= 9; n++ {
		for u := 0; u < 5; u++ {
			m := matriks(n)
			for p := range m {
				for s := range m[p] {
					m[p][s] = 40 + r.Intn(55)
				}
			}
			mau := optimalDP(m)
			for _, cara := range []Cara{Iteratif, Rekursif} {
				h := CariFormasi(cara, m)
				if h.Skor != mau || h.Dicoba != Faktorial(n) || SkorSusunan(m, h.Susunan) != mau {
					t.Fatalf("n=%d %s: skor %d, harusnya %d", n, cara, h.Skor, mau)
				}
			}
		}
	}
}

func TestSkenario(t *testing.T) {
	for n := 1; n <= 9; n++ {
		if h := CariFormasi(Iteratif, NilaiTerbaik(n)); h.Diperbarui != 1 {
			t.Errorf("n=%d terbaik: rekor pecah %d kali, harusnya 1", n, h.Diperbarui)
		}
		m := NilaiTerburuk(n)
		var akhir []int
		PermutasiIteratif(n, func(a []int) { akhir = append(akhir[:0], a...) })
		h := CariFormasi(Rekursif, m)
		if !reflect.DeepEqual(h.Susunan, akhir) {
			t.Errorf("n=%d terburuk: terbaik %v, harusnya susunan terakhir %v", n, h.Susunan, akhir)
		}
		t.Logf("n=%d terburuk: rekor pecah %d kali dari %d susunan", n, h.Diperbarui, h.Dicoba)
	}
}

func TestJejakSesuaiAlgoritma(t *testing.T) {
	for n := 1; n <= 6; n++ {
		asli := kumpulkan(PermutasiIteratif, n)
		it, re := JejakIteratif(n), JejakRekursif(n)
		if len(it) != len(asli) || len(re) != len(asli) {
			t.Fatalf("n=%d: panjang jejak salah", n)
		}
		putaran, panggilan := 0, 0
		for i := range asli {
			if fmt.Sprint(it[i].A) != asli[i] || fmt.Sprint(re[i].A) != asli[i] {
				t.Fatalf("n=%d: jejak ke-%d berbeda", n, i)
			}
			putaran += len(it[i].Langkah)
			for _, l := range re[i].Langkah {
				if l.Jenis == "panggil" {
					panggilan++
				}
			}
		}
		// reset setelah susunan terakhir (n-1 kali) tidak masuk adegan mana pun
		if putaran+n-1 != BanyakPutaran(n) || panggilan != BanyakPanggilan(n) {
			t.Fatalf("n=%d: putaran %d panggilan %d, rumus %d dan %d", n, putaran+n-1, panggilan, BanyakPutaran(n), BanyakPanggilan(n))
		}
	}
}

func TestUkur(t *testing.T) {
	b, err := Ukur(context.Background(), Terbaik, NilaiTerbaik(5))
	if err != nil || !b.Sama || b.Iteratif.Tercepat <= 0 || b.Rekursif.Tercepat <= 0 {
		t.Fatalf("hasil ukur tidak wajar: %+v %v", b, err)
	}
}

func BenchmarkIteratif(b *testing.B) { bandingkan(b, Iteratif) }
func BenchmarkRekursif(b *testing.B) { bandingkan(b, Rekursif) }

func bandingkan(b *testing.B, cara Cara) {
	for n := 2; n <= 10; n += 2 {
		m := NilaiTerbaik(n)
		b.Run(fmt.Sprintf("n=%d", n), func(b *testing.B) {
			for i := 0; i < b.N; i++ {
				CariFormasi(cara, m)
			}
		})
	}
}
