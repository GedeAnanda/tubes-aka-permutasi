package data

import "testing"

func TestData(t *testing.T) {
	d, err := Baca()
	if err != nil {
		t.Fatal(err)
	}
	if len(d.Klub) < 400 {
		t.Fatalf("cuma %d klub", len(d.Klub))
	}
	for _, k := range d.Klub {
		tim, _ := d.Tim(k.Nama)
		if len(tim) != 11 || tim[3].Posisi != "GK" {
			t.Fatalf("%s: %d pemain, urutan ke-4 %s", k.Nama, len(tim), tim[3].Posisi)
		}
		for _, p := range tim {
			if lini[p.Posisi] == "" {
				t.Fatalf("%s: posisi %q tidak dikenal", p.Nama, p.Posisi)
			}
		}
	}
	for nama, slot := range Formasi {
		if len(slot) != 11 || slot[3].Posisi != "GK" {
			t.Fatalf("formasi %s salah", nama)
		}
	}
	t.Logf("%d pemain, %d klub, teratas %s", d.BanyakPemain, len(d.Klub), d.Klub[0].Nama)
}
