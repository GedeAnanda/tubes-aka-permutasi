import { useEffect, useRef } from 'react'
import { angka, namaPendek, namaPosisi } from './bantu.js'
import { Tombol } from './Gerak.jsx'
import { kunciGulir } from './gulir.js'

const SEBAB = { 0: 'posisi asli', 5: 'satu lini', 15: 'beda lini', 40: 'urusan kiper' }

// Jumlah dari i = 0 sampai n − 1.
export const Sigma = ({ sampai = 'n − 1', dari = 'i = 0' }) => <span className="sigma" aria-label={`jumlah dari ${dari} sampai ${sampai}`}><small aria-hidden="true">{sampai}</small><b aria-hidden="true">Σ</b><small aria-hidden="true">{dari}</small></span>

// Dari mana total skor satu susunan: rating dikurangi potongan, lalu dijumlahkan.
// ringkas: satu baris per pemain, supaya sebelas pemain muat di satu layar.
export function TabelSkor({ tim, susunan, warna, ringkas }) {
  const baris = susunan.map((p, s) => {
    const { nama, overall, posisi } = tim.pemain[p]
    const nilai = tim.nilai[p][s]
    return { p, nama: namaPendek(nama), asli: posisi, main: tim.slot[s].posisi, posisi: namaPosisi(tim.slot, s), rating: overall, potong: overall - nilai, nilai }
  })
  const jumlah = (k) => baris.reduce((j, b) => j + b[k], 0)
  return (
    <table className="tabel-skor">
      <thead><tr><th scope="col">Pemain</th>{ringkas && <th scope="col">Asli</th>}<th scope="col">Main di</th><th scope="col">Rating</th><th scope="col">{ringkas ? 'Potong' : 'Potongan'}</th><th scope="col">Nilai</th></tr></thead>
      <tbody>{baris.map((b) => (
        <tr key={b.p}>
          <th scope="row">{warna && <i style={{ background: warna[b.p] }} />}<span>{b.nama}{!ringkas && <small>aslinya {b.asli}</small>}</span></th>
          {ringkas && <td>{b.asli}</td>}
          <td>{b.main}</td><td>{b.rating}</td>
          <td>{b.potong ? `−${b.potong}` : '0'}{!ringkas && <small>{SEBAB[b.potong]}</small>}</td>
          <td><b>{b.nilai}</b></td>
        </tr>
      ))}</tbody>
      <tfoot><tr><th scope="row">Total</th>{ringkas && <td />}<td /><td>{angka(jumlah('rating'))}</td><td>−{jumlah('potong')}</td><td><b>{jumlah('nilai')}</b></td></tr></tfoot>
    </table>
  )
}

export function DialogSkor({ buka, tutup, tim, susunan, awal }) {
  const ref = useRef(null)
  useEffect(() => {
    const d = ref.current
    if (!buka) return
    d.showModal()
    kunciGulir(true)
    return () => { kunciGulir(false); d.close() }
  }, [buka])
  const skor = buka ? susunan.reduce((j, p, s) => j + tim.nilai[p][s], 0) : 0
  return (
    <dialog className="dialog-skor" ref={ref} onClose={tutup} onClick={(e) => { if (e.target === ref.current) tutup() }} aria-labelledby="judul-dialog">
      {buka && (
        <div data-lenis-prevent>
          <h2 id="judul-dialog">Dari mana skor {skor}?</h2>
          <p>{awal ? 'Ini susunan awal, belum dicari yang terbaik.' : 'Ini susunan terbaik yang ditemukan.'} Rating dari dataset FIFA 22. Potongannya aturan kami sendiri: posisi asli 0, satu lini −5, beda lini −15, menyangkut kiper −40.</p>
          <TabelSkor tim={tim} susunan={susunan} ringkas />
          <p className="rumus-skor">Skor tim = <Sigma /> (rating<sub>i</sub> − potongan<sub>i</sub>)</p>
          <p>Formasinya kamu yang pilih. Program hanya mencari siapa main di posisi mana, tidak membandingkan antarformasi.</p>
          <Tombol kelas="gelap" type="button" onClick={tutup}>Tutup</Tombol>
        </div>
      )}
    </dialog>
  )
}
