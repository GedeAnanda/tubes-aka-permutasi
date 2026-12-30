import { useEffect, useRef, useState } from 'react'
import { ambil, angka } from './bantu.js'
import { pasangGulir } from './gulir.js'
import { Judul } from './Gerak.jsx'
import Pembuka from './Pembuka.jsx'
import Papan from './Papan.jsx'
import Soal from './Soal.jsx'
import CaraKerja from './CaraKerja.jsx'
import Analisis from './Analisis.jsx'
import AduCepat from './AduCepat.jsx'
import Kesimpulan from './Kesimpulan.jsx'

const MENU = [['papan', 'Papan'], ['permutasi', 'Permutasi'], ['cara-kerja', 'Cara kerja'], ['analisis', 'Analisis'], ['adu-cepat', 'Adu cepat']]
const KUNCI = 'papan-formasi.hasil.v2'

function bacaSimpanan() {
  try { return JSON.parse(localStorage.getItem(KUNCI)) } catch { return null }
}

export default function App() {
  const [info, setInfo] = useState(null)
  const [galat, setGalat] = useState('')
  const [klub, setKlub] = useState('')
  const [formasi, setFormasi] = useState('4-3-3')
  const [tim, setTim] = useState(null)
  const [hasil, setHasil] = useState(bacaSimpanan)
  const [siap, setSiap] = useState(false)
  const [mulai, setMulai] = useState(false)
  const atas = useRef(null)

  useEffect(pasangGulir, [])

  // menu menyingkir saat turun, kembali saat naik
  useEffect(() => {
    let lama = scrollY
    const gulir = () => {
      const y = scrollY
      const a = atas.current
      if (!a || Math.abs(y - lama) < 6) return
      a.toggleAttribute('data-sembunyi', y > lama && y > 120)
      a.toggleAttribute('data-padat', y > innerHeight * 0.6)
      lama = y
    }
    addEventListener('scroll', gulir, { passive: true })
    return () => removeEventListener('scroll', gulir)
  }, [])

  useEffect(() => {
    ambil('info').then((i) => { setInfo(i); setKlub(i.klub[0].nama) }).catch((e) => setGalat(e.message))
  }, [])

  useEffect(() => {
    if (!klub) return
    let batal = false
    ambil('tim', { klub, formasi }).then((t) => { if (!batal) setTim({ ...t, klub, formasi }) }).catch((e) => setGalat(e.message))
    return () => { batal = true }
  }, [klub, formasi])

  const simpanHasil = (h) => {
    setHasil(h)
    try { localStorage.setItem(KUNCI, JSON.stringify(h)) } catch { /* penyimpanan penuh: hasil tetap tampil */ }
  }

  if (galat) return <main className="galat-penuh"><h1>Website belum tersambung</h1><p>{galat}</p><button className="tombol" onClick={() => location.reload()}>Muat ulang</button></main>

  return (
    <>
      <a className="lompat" href="#cara-kerja">Lewati ke cara kerja</a>
      <Pembuka siap={siap} buka={() => setMulai(true)} />
      <header className="atas" ref={atas}>
        <a className="merek" href="#papan"><img src="/ikon.svg" alt="" width="32" height="32" />Papan Formasi</a>
        <nav aria-label="Bagian halaman">{MENU.map(([id, nama]) => <a key={id} href={`#${id}`}>{nama}</a>)}</nav>
      </header>
      <main>
        <Papan info={info} tim={tim} klub={klub} setKlub={setKlub} formasi={formasi} setFormasi={setFormasi} mulai={mulai} siap={() => setSiap(true)} />
        <Soal tim={tim} />
        <CaraKerja info={info} tim={tim} />
        <Analisis info={info} tim={tim} />
        <AduCepat info={info} klub={klub} formasi={formasi} hasil={hasil} setHasil={simpanHasil}>
          <Kesimpulan hasil={hasil} />
        </AduCepat>
      </main>
      <footer className="kaki">
        <a className="kaki-ajak" href="#papan"><Judul sebagai="span" teks="Coba klub lain" /></a>
        <div className="kaki-ket">
          <p>Tugas Besar Analisis Kompleksitas Algoritma 2026/2027. Topik 80, Generate Permutasi/Kombinasi.</p>
          {info && <p>Data {info.sumber} dari FIFA Player Stats Database (Kaggle, bryanb), {angka(info.banyakPemain)} pemain. Algoritma dan pengukuran memakai {info.mesin.go.replace('go', 'Go ')} di {info.mesin.os}/{info.mesin.arsitektur}.</p>}
        </div>
      </footer>
    </>
  )
}
