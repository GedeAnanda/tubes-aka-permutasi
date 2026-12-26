import { useRef } from 'react'
import { angka, faktorial, gerakKurang } from './bantu.js'
import { jepit, lembut } from './gulir.js'
import { KURSI } from './kota3d.js'

const CERITA = {
  8: 'Satu kursi untuk satu susunan. Baru setengah stadion ini yang terisi.',
  9: 'Tambah satu pemain, butuh 5 stadion.',
  10: 'Tambah satu lagi, jadi 46 stadion.',
  11: '499 stadion penuh, dan program ini mencoba semuanya.',
}

// Kemajuan gulir 0..1 menjadi keadaan adegan. stadion = yang terisi, jauh =
// ukuran kota untuk jarak kamera, alir = seberapa ramai stadion baru menyala.
export function perjalanan(P) {
  const naik = jepit((P - 0.015) / 0.27)
  const v = jepit((P - 0.27) / 0.63) * 3
  const n = Math.min(Math.floor(v), 2) + 8
  const u = v - (n - 8)
  // kamera terus bergerak pelan, angkanya berhenti sebentar di setiap n!
  const naikKe = (x) => faktorial(n) * (n + 1) ** x
  const f = lembut(0.28, 0.76, u)
  return { naik, susunan: naikKe(f), stadion: naikKe(f) / KURSI, alir: 4 * f * (1 - f), jauh: naikKe(0.35 * u + 0.65 * lembut(0.12, 0.88, u)) / KURSI, n: u > 0.52 ? n + 1 : n, muncul: lembut(0.15, 0.24, P), pesta: gerakKurang() ? 0 : lembut(0.835, 0.875, P) }
}

// Tulisan di atas adegan kota stadion. Diisi langsung lewat ref karena berubah
// di setiap bingkai gulir.
export function useKota() {
  const isi = useRef({})
  const p = (n) => (el) => { isi.current[n] = el }
  const lukis = (j) => {
    const { luar, n, angka: a, ket, langkah } = isi.current
    if (!luar) return
    luar.style.opacity = j.muncul
    luar.style.transform = `translate3d(0, ${(1 - j.muncul) * 48}px, 0)`
    a.textContent = angka(Math.round(j.susunan))
    if (n.textContent !== `${j.n} pemain`) {
      n.textContent = `${j.n} pemain`
      ket.textContent = CERITA[j.n]
      ;[...langkah.children].forEach((el, i) => el.toggleAttribute('data-kini', i + 8 === j.n))
    }
  }
  const tulisan = (
    <div className="kota-teks" ref={p('luar')} role="img" aria-label="Dari 8 sampai 11 pemain, banyak susunannya naik dari 40.320 menjadi 39.916.800, setara 499 stadion penuh.">
      <p className="kota-n" ref={p('n')} />
      <p className="kota-angka" ref={p('angka')} />
      <p className="kota-ket" ref={p('ket')} />
      <ol className="kota-langkah" ref={p('langkah')} aria-hidden="true">{[8, 9, 10, 11].map((x) => <li key={x}>{x}</li>)}</ol>
    </div>
  )
  return [tulisan, lukis]
}
