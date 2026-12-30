import { useEffect, useMemo, useRef, useState } from 'react'
import { angka, faktorial, gerakKurang, namaPendek } from './bantu.js'
import { Hitung, Muncul, sebelumTerlihat, useTerlihat } from './Gerak.jsx'
import { WARNA_PEMAIN } from './Kepang.jsx'
import { Menara3D, semuaSusunan } from './menara3d.js'
import { Segmen } from './Pilihan.jsx'

const WARNA = [...WARNA_PEMAIN, '#4cc3d9', '#b9dc3f']

// n! menara setinggi n: gambar dari n · n!.
export default function Menara({ tim }) {
  const [n, setN] = useState(3)
  const [ruang, lihat] = useTerlihat(0.5)
  const wadah = useRef(null)
  const label = useRef(null)
  const tiga = useRef(null)
  const [siap, setSiap] = useState(false)
  const dipilih = useRef(false)

  useEffect(() => {
    let buang = false
    const batal = sebelumTerlihat(wadah.current, 8500, () => {
      try {
        const t = new Menara3D(wadah.current, label.current, WARNA)
        tiga.current = t
        t.siapkan().then(() => { if (!buang) setSiap(true) })
      } catch { setSiap('tanpa3d') }
    })
    return () => { buang = true; batal(); tiga.current?.buang(); tiga.current = null }
  }, [])

  const isi = useMemo(() => {
    const susunan = semuaSusunan(n)
    const skor = tim?.nilai && susunan.map((a) => a.reduce((j, p, s) => j + tim.nilai[p][s], 0))
    const nama = (i) => `Susunan ke-${angka(i + 1)}: ${susunan[i].map((p) => (tim ? namaPendek(tim.pemain[p].nama) : p + 1)).join(', ')}${skor ? ` = ${skor[i]}` : ''}`
    return { susunan, skor, nama }
  }, [n, tim])
  useEffect(() => { if (siap && lihat) tiga.current?.setN(n, isi.susunan, isi.skor, isi.nama) }, [siap, lihat, isi])

  // sekali saja: bertambah dari 3 sampai 5 pemain, kecuali sudah dipilih sendiri
  useEffect(() => {
    if (!siap || !lihat || gerakKurang()) return
    const t = [4, 5].map((k, i) => setTimeout(() => { if (!dipilih.current) setN(k) }, 4200 + i * 3400))
    return () => t.forEach(clearTimeout)
  }, [siap, lihat])

  return (
    <div className="menara" ref={ruang} data-datar={siap === 'tanpa3d' || undefined}>
      <Muncul className="menara-atas">
        <Segmen judul="Banyak pemain" nilai={n} ubah={(k) => { dipilih.current = true; setN(k) }} pilihan={[3, 4, 5, 6, 7].map((k) => [k, `${k}`])} />
        <p className="menara-rumus">
          <span><b className="tab">{angka(faktorial(n))}</b> susunan</span><i>×</i>
          <span><b className="tab">{n}</b> penjumlahan</span>
          <span><i>=</i> <b><Hitung nilai={n * faktorial(n)} format={(v) => angka(Math.round(v))} lama={1.6} /></b> operasi</span>
        </p>
      </Muncul>
      <div className="menara-kanvas"><div ref={wadah} /><div className="menara-label" ref={label} aria-hidden="true" /></div>
      <div className="menara-ket">
        <p>Satu menara adalah satu susunan, satu balok adalah satu operasi penjumlahan skor. Tambah satu pemain, banyak menaranya jadi {n + 1} kali lipat dan semuanya naik satu balok.</p>
        <ul aria-label="Warna balok">{tim?.pemain.slice(0, n).map((p, i) => <li key={i}><i style={{ background: WARNA[i] }} />{namaPendek(p.nama)}</li>)}</ul>
      </div>
    </div>
  )
}
