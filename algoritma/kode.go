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
func Kode() map[string]string {
	return map[string]string{
		"iteratif": isi(berkasIteratif),
		"rekursif": isi(berkasRekursif),
	}
}

func isi(berkas string) string {
	return strings.TrimSpace(strings.TrimPrefix(berkas, "package algoritma"))
}
