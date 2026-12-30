import { useEffect, useRef } from 'react'
import { angka } from './bantu.js'
import { Judul, sebelumTerlihat } from './Gerak.jsx'
import { Piala3D } from './piala3d.js'

// Penutup: piala emas di stadion yang sudah gelap.
export default function Kaki({ info }) {
  const wadah = useRef(null)
  useEffect(() => {
    let piala
    const batal = sebelumTerlihat(wadah.current, 11000, async () => {
      await document.fonts.load('800 176px "Sofia Sans Extra Condensed Variable"', 'O(N · !)0123456789.')
      if (piala === false) return
      try { piala = new Piala3D(wadah.current) } catch { /* tanpa 3D: latarnya tetap gelap */ }
    })
    return () => { batal(); piala?.buang(); piala = false }
  }, [])
  return (
    <footer className="kaki">
      <div className="kaki-piala" ref={wadah} />
      <a className="kaki-ajak" href="#papan"><Judul sebagai="span" teks="Coba klub lain" /></a>
      <div className="kaki-ket">
        <p>Tugas Besar Analisis Kompleksitas Algoritma 2026/2027. Topik 80, Generate Permutasi/Kombinasi.</p>
        {info && <p>Data {info.sumber} dari FIFA Player Stats Database (Kaggle, bryanb), {angka(info.banyakPemain)} pemain. Algoritma dan pengukuran memakai {info.mesin.go.replace('go', 'Go ')} di {info.mesin.os}/{info.mesin.arsitektur}.</p>}
      </div>
    </footer>
  )
}
