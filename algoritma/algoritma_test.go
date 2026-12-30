package algoritma

import (
	"context"
	"fmt"
	"math/bits"
	"math/rand"
	"reflect"
	"testing"
)

// hanya membuat data yang nilainya 1 kalau pemain ada di posisi menurut salah
// satu susunan yang diberikan, dan 0 di tempat lain. Skor n hanya bisa dicapai
// oleh susunan-susunan itu.
func hanya(susunan ...[]int) [][]int {
	m := matriks(len(susunan[0]))
	for _, a := range susunan {
		for j, p := range a {
			m[p][j] = 1
		}
	}
	return m
}

// Setiap susunan dijadikan satu-satunya yang skornya n. Kalau algoritma selalu
// menemukannya dan banyak percobaannya tepat n!, berarti semua n! susunan
// dicoba dan tidak ada yang terulang.
func TestSemuaSusunanDicobaSekali(t *testing.T) {
	for n := 1; n <= 7; n++ {
		unik := map[string]bool{}
		for _, d := range JejakIteratif(n) {
			unik[fmt.Sprint(d.A)] = true
			for _, cara := range []Cara{Iteratif, Rekursif} {
				h := CariFormasi(cara, hanya(d.A))
				if h.Skor != n || !reflect.DeepEqual(h.Susunan, d.A) || h.Dicoba != Faktorial(n) {
					t.Fatalf("n=%d %s: susunan %v tidak ditemukan, hasil %+v", n, cara, d.A, h)
				}
			}
		}
		if len(unik) != Faktorial(n) {
			t.Fatalf("n=%d: %d susunan unik, harusnya %d", n, len(unik), Faktorial(n))
		}
	}
}

// Dua susunan berurutan hanya beda satu pertukaran, jadi kalau keduanya bernilai
// n, tidak ada susunan lain yang bernilai n. Yang disimpan adalah yang dicoba
// lebih dulu. Kalau itu benar untuk semua pasangan, urutannya terbukti sama.
func TestUrutanKeduaCaraSama(t *testing.T) {
	for n := 2; n <= 6; n++ {
		urut := JejakIteratif(n)
		for i := 1; i < len(urut); i++ {
			m := hanya(urut[i-1].A, urut[i].A)
			for _, cara := range []Cara{Iteratif, Rekursif} {
				if h := CariFormasi(cara, m); !reflect.DeepEqual(h.Susunan, urut[i-1].A) {
					t.Fatalf("n=%d %s: %v dicoba sebelum %v", n, cara, h.Susunan, urut[i-1].A)
				}
			}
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
		jejak := JejakIteratif(n)
		akhir := jejak[len(jejak)-1].A
		h := CariFormasi(Rekursif, m)
		if !reflect.DeepEqual(h.Susunan, akhir) {
			t.Errorf("n=%d terburuk: terbaik %v, harusnya susunan terakhir %v", n, h.Susunan, akhir)
		}
		t.Logf("n=%d terburuk: rekor pecah %d kali dari %d susunan", n, h.Diperbarui, h.Dicoba)
	}
}

func TestJejakSesuaiAlgoritma(t *testing.T) {
	for n := 1; n <= 6; n++ {
		it, re := JejakIteratif(n), JejakRekursif(n)
		if len(it) != Faktorial(n) || len(re) != Faktorial(n) {
			t.Fatalf("n=%d: panjang jejak salah", n)
		}
		putaran, panggilan := 0, 0
		for i := range it {
			if !reflect.DeepEqual(it[i].A, re[i].A) {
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
