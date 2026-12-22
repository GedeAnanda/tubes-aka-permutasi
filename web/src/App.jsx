import { useEffect, useState } from 'react'
import { ambil, angka } from './bantu.js'
import Papan from './Papan.jsx'
import CaraKerja from './CaraKerja.jsx'
import AduCepat from './AduCepat.jsx'
import Analisis from './Analisis.jsx'

const MENU = [['papan', 'Papan'], ['cara-kerja', 'Cara kerja'], ['adu-cepat', 'Adu cepat'], ['analisis', 'Analisis']]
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
      <header className="atas">
        <a className="merek" href="#papan"><img src="/ikon.svg" alt="" width="32" height="32" />Papan Formasi</a>
        <nav aria-label="Bagian halaman">{MENU.map(([id, nama]) => <a key={id} href={`#${id}`}>{nama}</a>)}</nav>
      </header>
      <main>
        <Papan info={info} tim={tim} klub={klub} setKlub={setKlub} formasi={formasi} setFormasi={setFormasi} />
        <CaraKerja info={info} tim={tim} />
        <AduCepat info={info} klub={klub} formasi={formasi} hasil={hasil} setHasil={simpanHasil} />
        <Analisis info={info} hasil={hasil} />
      </main>
      <footer className="kaki">
        <p className="kaki-besar" aria-hidden="true">n · n!</p>
        <p><strong>Tugas Besar Analisis Kompleksitas Algoritma 2026/2027.</strong> Topik 80, Generate Permutasi/Kombinasi.</p>
        {info && <p>Data: {info.sumber} dari FIFA Player Stats Database (Kaggle, bryanb), {angka(info.banyakPemain)} pemain. Algoritma dan pengukuran memakai {info.mesin.go.replace('go', 'Go ')} di {info.mesin.os}/{info.mesin.arsitektur}.</p>}
      </footer>
    </>
  )
}
