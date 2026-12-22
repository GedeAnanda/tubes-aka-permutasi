// Package server menyediakan API untuk website.
package server

import (
	"encoding/json"
	"io/fs"
	"net/http"
	"runtime"
	"strconv"
	"sync"

	"tubes-aka/algoritma"
	"tubes-aka/data"
)

// NMaks adalah input terbesar: satu tim sepak bola punya 11 posisi.
const NMaks = 11

type server struct {
	data *data.Data
	// Hanya satu pengukuran berjalan dalam satu waktu, supaya waktunya tidak
	// terganggu pengukuran lain.
	antre sync.Mutex
}

// Baru merangkai semua alamat API dan berkas website.
func Baru(d *data.Data, web fs.FS) http.Handler {
	s := &server{data: d}
	m := http.NewServeMux()
	m.HandleFunc("GET /api/info", s.info)
	m.HandleFunc("GET /api/tim", s.tim)
	m.HandleFunc("GET /api/cari", s.cari)
	m.HandleFunc("GET /api/jejak", s.jejak)
	m.HandleFunc("GET /api/ukur", s.ukur)
	m.Handle("GET /", http.FileServerFS(web))
	return m
}

func (s *server) info(w http.ResponseWriter, r *http.Request) {
	langkah := []map[string]int{}
	for n := 1; n <= NMaks; n++ {
		langkah = append(langkah, map[string]int{
			"n": n, "faktorial": algoritma.Faktorial(n),
			"putaran": algoritma.BanyakPutaran(n), "panggilan": algoritma.BanyakPanggilan(n),
		})
	}
	kirim(w, map[string]any{
		"sumber": data.Sumber, "banyakPemain": s.data.BanyakPemain, "klub": s.data.Klub,
		"formasi": data.UrutanFormasi, "nMaks": NMaks, "kode": algoritma.Kode(), "langkah": langkah,
		"mesin": map[string]any{"go": runtime.Version(), "os": runtime.GOOS, "arsitektur": runtime.GOARCH, "inti": runtime.NumCPU()},
	})
}

// masukan membaca klub, formasi, dan n dari alamat, lalu membuat matriks nilai.
func (s *server) masukan(w http.ResponseWriter, r *http.Request) (tim []data.Pemain, slot []data.Slot, n int, ok bool) {
	q := r.URL.Query()
	tim, ada := s.data.Tim(q.Get("klub"))
	if !ada {
		galat(w, "Klub tidak ada di dataset.")
		return
	}
	slot, ada = data.Formasi[q.Get("formasi")]
	if !ada {
		galat(w, "Formasi tidak dikenal.")
		return
	}
	n = NMaks
	if q.Has("n") {
		var err error
		if n, err = strconv.Atoi(q.Get("n")); err != nil || n < 1 || n > NMaks {
			galat(w, "n harus 1 sampai 11.")
			return
		}
	}
	return tim, slot, n, true
}

func (s *server) tim(w http.ResponseWriter, r *http.Request) {
	tim, slot, n, ok := s.masukan(w, r)
	if ok {
		kirim(w, map[string]any{"pemain": tim, "slot": slot, "nilai": data.MatriksNilai(tim, slot, n)})
	}
}

type hasilCari struct {
	algoritma.Hasil
	Waktu algoritma.Waktu `json:"waktu"`
}

func (s *server) cari(w http.ResponseWriter, r *http.Request) {
	tim, slot, n, ok := s.masukan(w, r)
	if !ok {
		return
	}
	cara := []algoritma.Cara{algoritma.Iteratif, algoritma.Rekursif}
	switch pilihan := algoritma.Cara(r.URL.Query().Get("cara")); pilihan {
	case "keduanya":
	case algoritma.Iteratif, algoritma.Rekursif:
		cara = []algoritma.Cara{pilihan}
	default:
		galat(w, "Algoritma harus iteratif, rekursif, atau keduanya.")
		return
	}
	nilai := data.MatriksNilai(tim, slot, n)
	hasil := map[algoritma.Cara]hasilCari{}
	s.antre.Lock()
	defer s.antre.Unlock()
	h, t := algoritma.Jalankan(cara, nilai)
	for _, c := range cara {
		hasil[c] = hasilCari{h[c], t[c]}
	}
	awal := make([]int, n)
	for i := range awal {
		awal[i] = i
	}
	kirim(w, map[string]any{"n": n, "faktorial": algoritma.Faktorial(n), "skorAwal": algoritma.SkorSusunan(nilai, awal), "hasil": hasil})
}

func (s *server) jejak(w http.ResponseWriter, r *http.Request) {
	n, err := strconv.Atoi(r.URL.Query().Get("n"))
	if err != nil || n < 2 || n > 5 {
		galat(w, "n untuk cara kerja harus 2 sampai 5.")
		return
	}
	kirim(w, map[string]any{"iteratif": algoritma.JejakIteratif(n), "rekursif": algoritma.JejakRekursif(n)})
}

// ukur mengirim satu baris hasil tiap kali selesai (server-sent events),
// jadi tabel dan grafik di website terisi sambil jalan.
func (s *server) ukur(w http.ResponseWriter, r *http.Request) {
	tim, slot, nMaks, ok := s.masukan(w, r)
	if !ok {
		return
	}
	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("Cache-Control", "no-cache")
	acara := func(nama string, isi any) {
		b, _ := json.Marshal(isi)
		w.Write([]byte("event: " + nama + "\ndata: " + string(b) + "\n\n"))
		http.NewResponseController(w).Flush()
	}
	acara("mulai", nil)

	s.antre.Lock()
	defer s.antre.Unlock()
	for n := 1; n <= nMaks; n++ {
		for _, u := range []struct {
			skenario algoritma.Skenario
			nilai    [][]int
		}{
			{algoritma.Klub, data.MatriksNilai(tim, slot, n)},
			{algoritma.Terbaik, algoritma.NilaiTerbaik(n)},
			{algoritma.Terburuk, algoritma.NilaiTerburuk(n)},
		} {
			b, err := algoritma.Ukur(r.Context(), u.skenario, u.nilai)
			if err != nil {
				return // halaman ditutup atau pengujian dihentikan
			}
			acara("baris", b)
		}
	}
	acara("selesai", nil)
}

func kirim(w http.ResponseWriter, isi any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	json.NewEncoder(w).Encode(isi)
}

func galat(w http.ResponseWriter, pesan string) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(http.StatusBadRequest)
	json.NewEncoder(w).Encode(map[string]string{"galat": pesan})
}
