// Package data membaca dataset FIFA dan mengubahnya menjadi matriks nilai
// yang dipakai algoritma.
package data

import (
	_ "embed"
	"encoding/csv"
	"fmt"
	"sort"
	"strconv"
	"strings"
)

//go:embed pemain.csv
var isiCSV string

// Sumber dataset, ditampilkan di website.
const Sumber = "FIFA22_official_data.csv"

type Pemain struct {
	Nama    string `json:"nama"`
	Umur    int    `json:"umur"`
	Negara  string `json:"negara"`
	Klub    string `json:"-"`
	Overall int    `json:"overall"`
	Posisi  string `json:"posisi"`
	Nomor   int    `json:"nomor"`
}

type Klub struct {
	Nama string  `json:"nama"`
	Rata float64 `json:"rata"` // rata-rata overall sebelas pemain terpilih
}

// Slot adalah satu tempat di formasi. X dari kiri ke kanan (0-100),
// Y dari gawang lawan (0) ke gawang sendiri (100).
type Slot struct {
	Posisi string  `json:"posisi"`
	X      float64 `json:"x"`
	Y      float64 `json:"y"`
}

// Data menyimpan klub yang bisa dipilih beserta sebelas pemainnya.
type Data struct {
	BanyakPemain int
	Klub         []Klub
	sebelas      map[string][]Pemain
}

// Formasi yang tersedia. Urutan slot = urutan yang dipakai saat n < 11.
var Formasi = map[string][]Slot{
	"4-3-3": {
		{"ST", 50, 13}, {"CM", 31, 46}, {"CB", 34, 78}, {"GK", 50, 94}, {"LW", 15, 21}, {"RW", 85, 21},
		{"CB", 66, 78}, {"CM", 69, 46}, {"LB", 12, 69}, {"RB", 88, 69}, {"CDM", 50, 59},
	},
	"4-4-2": {
		{"ST", 38, 14}, {"CM", 37, 47}, {"CB", 34, 78}, {"GK", 50, 94}, {"ST", 62, 14}, {"CM", 63, 47},
		{"CB", 66, 78}, {"LM", 11, 40}, {"RM", 89, 40}, {"LB", 12, 70}, {"RB", 88, 70},
	},
	"4-2-3-1": {
		{"ST", 50, 12}, {"CAM", 50, 33}, {"CB", 34, 78}, {"GK", 50, 94}, {"CDM", 36, 56}, {"CDM", 64, 56},
		{"CB", 66, 78}, {"LM", 13, 30}, {"RM", 87, 30}, {"LB", 12, 70}, {"RB", 88, 70},
	},
	"3-5-2": {
		{"ST", 38, 14}, {"CM", 31, 43}, {"CB", 50, 79}, {"GK", 50, 94}, {"ST", 62, 14}, {"CM", 69, 43},
		{"CB", 25, 74}, {"CB", 75, 74}, {"LWB", 9, 49}, {"RWB", 91, 49}, {"CDM", 50, 60},
	},
}

// UrutanFormasi menentukan urutan pilihan di website.
var UrutanFormasi = []string{"4-3-3", "4-4-2", "4-2-3-1", "3-5-2"}

// Baca memuat dataset yang tertanam di program.
func Baca() (*Data, error) {
	baris, err := csv.NewReader(strings.NewReader(isiCSV)).ReadAll()
	if err != nil {
		return nil, fmt.Errorf("data/pemain.csv: %w", err)
	}
	d := &Data{sebelas: map[string][]Pemain{}}
	perKlub := map[string][]Pemain{}
	for _, b := range baris[1:] {
		umur, _ := strconv.Atoi(b[1])
		overall, _ := strconv.Atoi(b[4])
		nomor, _ := strconv.Atoi(b[6])
		p := Pemain{Nama: b[0], Umur: umur, Negara: b[2], Klub: b[3], Overall: overall, Posisi: b[5], Nomor: nomor}
		perKlub[p.Klub] = append(perKlub[p.Klub], p)
		d.BanyakPemain++
	}
	for nama, skuad := range perKlub {
		pilihan := pilihSebelas(skuad)
		if pilihan == nil {
			continue
		}
		jumlah := 0
		for _, p := range pilihan {
			jumlah += p.Overall
		}
		d.sebelas[nama] = pilihan
		d.Klub = append(d.Klub, Klub{Nama: nama, Rata: float64(jumlah) / 11})
	}
	sort.Slice(d.Klub, func(i, j int) bool {
		if d.Klub[i].Rata != d.Klub[j].Rata {
			return d.Klub[i].Rata > d.Klub[j].Rata
		}
		return d.Klub[i].Nama < d.Klub[j].Nama
	})
	return d, nil
}

// pilihSebelas mengambil satu kiper terbaik dan sepuluh pemain lain dengan
// overall tertinggi. Kiper ditaruh di urutan ke-4, sama dengan slot GK.
func pilihSebelas(skuad []Pemain) []Pemain {
	sort.SliceStable(skuad, func(i, j int) bool { return skuad[i].Overall > skuad[j].Overall })
	var kiper *Pemain
	var lain []Pemain
	for i := range skuad {
		if skuad[i].Posisi == "GK" {
			if kiper == nil {
				kiper = &skuad[i]
			}
		} else if len(lain) < 10 {
			lain = append(lain, skuad[i])
		}
	}
	if kiper == nil || len(lain) < 10 {
		return nil
	}
	sebelas := append([]Pemain{}, lain[:3]...)
	sebelas = append(sebelas, *kiper)
	return append(sebelas, lain[3:]...)
}

// Tim mengembalikan sebelas pemain dari satu klub.
func (d *Data) Tim(klub string) ([]Pemain, bool) {
	t, ada := d.sebelas[klub]
	return t, ada
}

var lini = map[string]string{
	"GK": "kiper",
	"CB": "belakang", "LB": "belakang", "RB": "belakang", "LWB": "belakang", "RWB": "belakang",
	"CDM": "tengah", "CM": "tengah", "CAM": "tengah", "LM": "tengah", "RM": "tengah",
	"ST": "depan", "CF": "depan", "LW": "depan", "RW": "depan",
}

// Potongan skor kalau pemain tidak di posisi aslinya.
const (
	PotonganSelini = 5
	PotonganBeda   = 15
	PotonganKiper  = 40
)

// Skor pemain kalau ditaruh di posisi tertentu.
func Skor(p Pemain, posisi string) int {
	switch {
	case p.Posisi == posisi:
		return p.Overall
	case p.Posisi == "GK" || posisi == "GK":
		return p.Overall - PotonganKiper
	case lini[p.Posisi] == lini[posisi]:
		return p.Overall - PotonganSelini
	default:
		return p.Overall - PotonganBeda
	}
}

// MatriksNilai mengisi nilai[p][s] untuk n pemain dan n posisi pertama.
func MatriksNilai(tim []Pemain, slot []Slot, n int) [][]int {
	m := make([][]int, n)
	for p := range m {
		m[p] = make([]int, n)
		for s := range m[p] {
			m[p][s] = Skor(tim[p], slot[s].Posisi)
		}
	}
	return m
}
