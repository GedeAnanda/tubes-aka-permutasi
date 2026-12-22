import { useEffect, useMemo, useRef, useState } from 'react'
import { ambil, angka, faktorial, gerakKurang, waktu } from './bantu.js'
import { Lapangan } from './lapangan3d.js'
import { Hitung } from './Gerak.jsx'
import { PilihKlub, Segmen } from './Pilihan.jsx'

const urut = (n) => Array.from({ length: n }, (_, i) => i)
const jeda = (ms) => new Promise((r) => setTimeout(r, ms))

// Heap's algorithm, dipakai hanya untuk memutar beberapa pertukaran pertama di
// lapangan selama server Go bekerja.
function* tukarHeap(n) {
  const a = urut(n)
  const c = a.map(() => 0)
  let i = 1
  while (i < n) {
    if (c[i] < i) {
      const x = i % 2 ? c[i] : 0
      ;[a[x], a[i]] = [a[i], a[x]]
      yield a.slice()
      c[i]++
      i = 1
    } else c[i++] = 0
  }
}

export default function Papan({ info, tim, klub, setKlub, formasi, setFormasi }) {
  const [n, setN] = useState(11)
  const [cara, setCara] = useState('keduanya')
  const [sibuk, setSibuk] = useState(false)
  const [hasil, setHasil] = useState(null)
  const [galat, setGalat] = useState('')
  const wadah = useRef(null)
  const label = useRef(null)
  const lap = useRef(null)
  const [tanpa3d, setTanpa3d] = useState(false)
  const pertama = useRef(true)

  useEffect(() => {
    try {
      lap.current = new Lapangan(wadah.current, label.current)
    } catch (e) {
      console.error(e)
      setTanpa3d(true)
    }
    return () => { lap.current?.buang(); lap.current = null }
  }, [])

  useEffect(() => {
    setHasil(null)
    setGalat('')
    if (!tim) return
    let batal = false
    let nanti
    // nomor punggung digambar dengan Anybody, jadi tunggu hurufnya siap
    document.fonts.load('900 88px "Anybody Variable"').finally(() => {
      const l = lap.current
      if (batal || !l) return
      l.buka()
      l.nilai = tim.nilai
      l.setTim(tim.pemain, tim.slot, n, urut(n))
      // koreo pertama menunggu lampu menyala dan kamera turun
      nanti = setTimeout(() => { pertama.current = false; l.koreo(angka(faktorial(n))) }, pertama.current && !gerakKurang() ? 2100 : 0)
    })
    return () => { batal = true; clearTimeout(nanti) }
  }, [tim, n])

  useEffect(() => { lap.current?.setWarna(cara) }, [cara])

  const skorAwal = useMemo(() => tim && urut(n).reduce((j, i) => j + tim.nilai[i][i], 0), [tim, n])
  const terbaik = hasil && (hasil.hasil.iteratif ?? hasil.hasil.rekursif)

  const { iteratif, rekursif } = hasil?.hasil ?? {}
  const samaPersis = iteratif && rekursif && iteratif.susunan.join() === rekursif.susunan.join()

  async function cari() {
    setSibuk(true)
    setHasil(null)
    setGalat('')
    let jalan = true
    lap.current?.mulaiCari()
    // di HP tombolnya ada di bawah stadion, jadi layarnya dibawa naik dulu
    if (wadah.current.getBoundingClientRect().bottom < innerHeight * 0.5) wadah.current.scrollIntoView({ behavior: gerakKurang() ? 'auto' : 'smooth' })
    // penonton menghitung susunan selama pencarian berlangsung
    const mulai = performance.now()
    const total = faktorial(n)
    const hitung = setInterval(() => lap.current?.koreo(angka(Math.floor(total * Math.min(0.999, 1 - Math.exp((mulai - performance.now()) / 700)))), { langsung: true }), 70)
    const putar = (async () => {
      if (gerakKurang()) return
      let k = 0
      for (const a of tukarHeap(n)) {
        if (!jalan && k >= 7) break
        lap.current?.setSusunan(a, 170)
        k++
        await jeda(150)
      }
    })()
    try {
      const h = await ambil('cari', { klub, formasi, n, cara })
      jalan = false
      await putar
      clearInterval(hitung)
      setHasil(h)
      const juara = h.hasil.iteratif ?? h.hasil.rekursif
      lap.current?.setSusunan(juara.susunan)
      lap.current?.koreo(`SKOR ${juara.skor}`, { latar: '#ffcf3f', warna: '#062f33' })
      lap.current?.gol()
    } catch (e) {
      jalan = false
      clearInterval(hitung)
      lap.current?.tenang()
      lap.current?.koreo(angka(total))
      setGalat(e.message)
    }
    setSibuk(false)
  }

  function ulangi() {
    setHasil(null)
    lap.current?.setSusunan(urut(n))
    lap.current?.koreo(angka(faktorial(n)))
    lap.current?.tenang()
  }

  const skor = terbaik?.skor ?? skorAwal ?? 0
  return (
    <section className="papan" id="papan">
      <div className="panggung">
        <div className="kanvas" ref={wadah} role="img" aria-label={`Stadion 3D dengan ${n} pemain ${klub} dalam formasi ${formasi}. Penonton membentuk angka ${angka(faktorial(n))}.`} />
        <div className="label" ref={label} aria-hidden="true" />
        {tanpa3d && <p className="tanpa-3d">Browser ini tidak bisa menampilkan stadion 3D. Pencarian dan pengukurannya tetap jalan.</p>}
      </div>

      <div className="papan-bawah">
        <div className="papan-judul">
          <h1><span className="baris-judul"><span>Siapa main <br />di mana?</span></span></h1>
          <div className="papan-kanan">
            <div className="siaran">
              <div className="siaran-skor" data-naik={(terbaik && terbaik.skor > hasil.skorAwal) || undefined}>
                <span>{klub || 'Memuat klub'}</span>
                <b><Hitung nilai={skor} format={(v) => `${Math.round(v)}`} /></b>
              </div>
              {terbaik && ['iteratif', 'rekursif'].filter((c) => hasil.hasil[c]).map((c) => (
                <div key={c} className={`siaran-waktu ${c}`}><span>{c === 'iteratif' ? 'Iteratif' : 'Rekursif'}</span><b>{waktu(hasil.hasil[c].waktu.tercepat)}</b></div>
              ))}
            </div>
            <div className="papan-ket" aria-live="polite">
              {terbaik ? (
                <p>{terbaik.skor > hasil.skorAwal ? `Skor tim naik dari ${hasil.skorAwal} menjadi ${terbaik.skor}.` : 'Susunan awal sudah yang terbaik.'}{samaPersis && ' Keduanya menemukan susunan yang sama.'} <button className="tautan" onClick={ulangi}>Kembalikan ke awal</button></p>
              ) : <p>{galat || (sibuk ? `Mencoba ${angka(faktorial(n))} susunan…` : `Ada ${angka(faktorial(n))} susunan untuk ${n} pemain. Semuanya dicoba, iteratif dan rekursif, lalu diambil yang skornya tertinggi.`)}</p>}
            </div>
          </div>
          <ul className="keterangan" aria-label="Arti warna posisi">
            <li><i data-cocok="pas" />Posisi asli</li><li><i data-cocok="selini" />Satu lini, −5</li><li><i data-cocok="salah" />Beda lini −15, kiper −40</li>
          </ul>
        </div>
        <form className="kendali" onSubmit={(e) => { e.preventDefault(); cari() }}>
        <PilihKlub klub={klub} daftar={info?.klub ?? []} ubah={setKlub} mati={sibuk || !info} />
        <Segmen judul="Formasi" nilai={formasi} ubah={setFormasi} mati={sibuk} pilihan={(info?.formasi ?? ['4-3-3']).map((f) => [f, f])} />
        <div className="geser">
          <label htmlFor="n">Jumlah pemain, n = <b className="tab">{n}</b></label>
          <input id="n" type="range" min="1" max="11" value={n} disabled={sibuk} onChange={(e) => setN(+e.target.value)} style={{ '--isi': (n - 1) / 10 }} />
        </div>
        <Segmen judul="Algoritma" kelas="cara" nilai={cara} mati={sibuk} ubah={(c) => { setCara(c); if (hasil) ulangi() }}
          pilihan={[['iteratif', 'Iteratif'], ['rekursif', 'Rekursif'], ['keduanya', 'Keduanya']]} />
        <button className="tombol utama" disabled={sibuk || !tim}>{sibuk ? 'Mencari…' : 'Cari formasi terbaik'}</button>
        </form>
      </div>
    </section>
  )
}
