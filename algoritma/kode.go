package algoritma

import (
	_ "embed"
	"strings"
)

//go:embed iteratif.go
var berkasIteratif string

//go:embed rekursif.go
var berkasRekursif string

// Kode mengembalikan isi berkas algoritma yang benar-benar dipakai program,
// untuk ditampilkan di website.
func Kode() map[Cara]string {
	return map[Cara]string{
		Iteratif: isi(berkasIteratif),
		Rekursif: isi(berkasRekursif),
	}
}

func isi(berkas string) string {
	return strings.TrimSpace(strings.TrimPrefix(berkas, "package algoritma"))
}
