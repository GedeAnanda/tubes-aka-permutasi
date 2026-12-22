// siapkan-data meringkas CSV asli dari Kaggle menjadi data/pemain.csv.
//
//	go run ./alat/siapkan-data ~/Downloads/archive/FIFA22_official_data.csv
//
// Kolom yang dibuang: foto, gaji, statistik detail. Baris yang dibuang: pemain
// tanpa klub, dan pemain sisa edisi lama (namanya diawali tahun, mis. "19 ...").
package main

import (
	"encoding/csv"
	"fmt"
	"log"
	"os"
	"regexp"
	"strconv"
	"strings"
)

var edisiLama = regexp.MustCompile(`^\d\d\s`)

func main() {
	if len(os.Args) < 2 {
		log.Fatal("pakai: go run ./alat/siapkan-data <FIFA22_official_data.csv>")
	}
	f, err := os.Open(os.Args[1])
	if err != nil {
		log.Fatal(err)
	}
	defer f.Close()
	r := csv.NewReader(f)
	r.FieldsPerRecord = -1
	baris, err := r.ReadAll()
	if err != nil {
		log.Fatal(err)
	}

	kolom := map[string]int{}
	for i, k := range baris[0] {
		kolom[strings.TrimPrefix(k, "\ufeff")] = i
	}
	for _, k := range []string{"Name", "Age", "Nationality", "Club", "Overall", "Best Position", "Jersey Number"} {
		if _, ada := kolom[k]; !ada {
			log.Fatalf("kolom %q tidak ada, pakai edisi FIFA22 (atau FIFA17-FIFA21)", k)
		}
	}

	keluar, err := os.Create("data/pemain.csv")
	if err != nil {
		log.Fatal(err)
	}
	defer keluar.Close()
	w := csv.NewWriter(keluar)
	w.Write([]string{"nama", "umur", "negara", "klub", "overall", "posisi", "nomor"})
	banyak := 0
	for _, b := range baris[1:] {
		ambil := func(k string) string {
			return strings.TrimSpace(strings.ReplaceAll(b[kolom[k]], "\u00a0", " "))
		}
		nama, klub, posisi := ambil("Name"), ambil("Club"), ambil("Best Position")
		if klub == "" || klub == "nan" || posisi == "" || posisi == "nan" || edisiLama.MatchString(nama) {
			continue
		}
		nomor, _ := strconv.ParseFloat(ambil("Jersey Number"), 64)
		if nomor != nomor { // NaN
			nomor = 0
		}
		w.Write([]string{nama, ambil("Age"), ambil("Nationality"), klub, ambil("Overall"), posisi, strconv.Itoa(int(nomor))})
		banyak++
	}
	w.Flush()
	if w.Error() != nil {
		log.Fatal(w.Error())
	}
	fmt.Printf("%d pemain ditulis ke data/pemain.csv\n", banyak)
}
