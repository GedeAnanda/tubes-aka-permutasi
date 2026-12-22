// Tugas Besar Analisis Kompleksitas Algoritma, topik 80:
// membangkitkan permutasi formasi tim sepak bola, iteratif vs rekursif.
//
//	go run .
package main

import (
	"embed"
	"fmt"
	"io/fs"
	"log"
	"net/http"
	"os"

	"tubes-aka/data"
	"tubes-aka/server"
)

//go:embed all:web/dist
var berkasWeb embed.FS

func main() {
	d, err := data.Baca()
	if err != nil {
		log.Fatal(err)
	}
	web, err := fs.Sub(berkasWeb, "web/dist")
	if err != nil {
		log.Fatal(err)
	}

	// Di laptop hanya bisa dibuka dari laptop itu sendiri. Di layanan hosting,
	// variabel PORT diisi otomatis dan server terbuka untuk umum.
	host, port := "127.0.0.1", "8080"
	if p := os.Getenv("PORT"); p != "" {
		host, port = "", p
	}
	alamat := host + ":" + port
	fmt.Printf("%d pemain, %d klub dimuat.\nBuka http://localhost:%s\n", d.BanyakPemain, len(d.Klub), port)
	log.Fatal(http.ListenAndServe(alamat, server.Baru(d, web)))
}
