package server

import (
	"encoding/json"
	"net/http/httptest"
	"net/url"
	"strings"
	"testing"
	"testing/fstest"

	"tubes-aka/data"
)

func TestAPI(t *testing.T) {
	d, err := data.Baca()
	if err != nil {
		t.Fatal(err)
	}
	h := Baru(d, fstest.MapFS{"index.html": {Data: []byte("halo")}})
	minta := func(alamat string) (int, string) {
		w := httptest.NewRecorder()
		h.ServeHTTP(w, httptest.NewRequest("GET", alamat, nil))
		return w.Code, w.Body.String()
	}
	klub := url.QueryEscape(d.Klub[0].Nama)

	for alamat, kode := range map[string]int{
		"/":                                    200,
		"/api/info":                            200,
		"/api/tim?formasi=4-3-3&klub=" + klub:  200,
		"/api/tim?formasi=4-3-3&klub=tidakada": 400,
		"/api/tim?formasi=9-9-9&klub=" + klub:  400,
		"/api/cari?formasi=4-3-3&n=12&cara=iteratif&klub=" + klub: 400,
		"/api/cari?formasi=4-3-3&n=0&cara=iteratif&klub=" + klub:  400,
		"/api/cari?formasi=4-3-3&n=5&cara=acak&klub=" + klub:      400,
		"/api/jejak?n=4": 200,
		"/api/jejak?n=9": 400,
	} {
		if dapat, isi := minta(alamat); dapat != kode {
			t.Errorf("%s: %d, harusnya %d (%s)", alamat, dapat, kode, isi)
		}
	}

	_, isi := minta("/api/cari?formasi=4-4-2&n=7&cara=keduanya&klub=" + klub)
	var c struct {
		SkorAwal int
		Hasil    map[string]struct{ Skor, Dicoba int }
	}
	if err := json.Unmarshal([]byte(isi), &c); err != nil {
		t.Fatal(err)
	}
	it, re := c.Hasil["iteratif"], c.Hasil["rekursif"]
	if it != re || it.Dicoba != 5040 || it.Skor < c.SkorAwal {
		t.Errorf("hasil cari tidak wajar: %s", isi)
	}

	_, isi = minta("/api/ukur?formasi=4-3-3&n=3&klub=" + klub)
	if strings.Count(isi, "event: baris") != 9 || !strings.Contains(isi, "event: selesai") {
		t.Errorf("aliran ukur tidak lengkap: %s", isi)
	}
}
