import { useState } from 'react'
import { angka, faktorial, namaPendek, namaPosisi } from './bantu.js'
import { Judul, Muncul } from './Gerak.jsx'
import { WARNA_PEMAIN } from './Kepang.jsx'
import { semuaSusunan } from './menara3d.js'
import { Sigma, TabelSkor } from './TabelSkor.jsx'

const SUSUNAN = semuaSusunan(3)
const PILIHAN = ['Bebas pilih siapa saja', 'Satu pemain sudah dipakai', 'Tinggal yang tersisa']

// Sebelum algoritmanya: kenapa ini permutasi, dan dari mana skornya.
export default function Soal({ tim }) {
  const [pilih, setPilih] = useState(0)
  const skor = (a) => a.reduce((j, p, s) => j + tim.nilai[p][s], 0)
  const semua = tim ? SUSUNAN.map(skor) : []
  const tertinggi = Math.max(...semua)
  return (
    <section className="soal terang" id="permutasi">
      <div className="isi sesudah">
        <div className="kepala">
          <Judul teks="Pemain sama, urutan beda" />
          <Muncul sebagai="p" ke={2}>Formasinya tetap, yang diacak cuma siapa main di posisi mana. Ganti urutan, skornya bisa ikut berubah. Karena urutan berpengaruh, ini permutasi.</Muncul>
        </div>

        <div className="kali">
          {[3, 2, 1].map((x, s) => (
            <Muncul key={s} ke={s} className="kali-satu">
              <p>{namaPosisi(tim?.slot, s)}</p><b>{x}</b><span>{PILIHAN[s]}</span>
            </Muncul>
          ))}
          <Muncul ke={3} className="kali-satu hasil"><p>Banyak susunan</p><b>6</b><span>3! = 3 × 2 × 1. Untuk 11 pemain, 11!&nbsp;=&nbsp;{angka(faktorial(11))}</span></Muncul>
        </div>

        {tim && (
          <div className="dua-kolom soal-skor">
            <Muncul className="kartu">
              <h3>Ini keenam susunannya</h3>
              <p>Pilih salah satu untuk melihat hitungan skornya.</p>
              <div className="enam" role="radiogroup" aria-label="Enam susunan">
                <div className="enam-kepala" aria-hidden="true">{[0, 1, 2].map((s) => <span key={s}>{namaPosisi(tim.slot, s)}</span>)}<span>Skor</span></div>
                {SUSUNAN.map((a, i) => (
                  <button key={i} role="radio" aria-checked={i === pilih} onClick={() => setPilih(i)}>
                    {a.map((p) => <span key={p}><i style={{ background: WARNA_PEMAIN[p] }} />{namaPendek(tim.pemain[p].nama)}</span>)}
                    <b data-tinggi={semua[i] === tertinggi || undefined}>{semua[i]}</b>
                  </button>
                ))}
              </div>
            </Muncul>
            <Muncul className="kartu" ke={1}>
              <h3>Skornya dari mana?</h3>
              <p>Rating dari dataset, dipotong kalau pemain tidak di posisi aslinya. Besar potongannya aturan kami sendiri.</p>
              <TabelSkor tim={tim} susunan={SUSUNAN[pilih]} warna={WARNA_PEMAIN} />
              <p className="rumus-skor">Skor tim = <Sigma /> (rating<sub>i</sub> − potongan<sub>i</sub>)</p>
              <p>Ada 3 pemain, jadi 3 nilai yang dijumlahkan. Kalau n pemain, ada n. Ingat angka ini, nanti dipakai di analisis.</p>
            </Muncul>
          </div>
        )}
        <Muncul sebagai="p" className="sambung">Enam susunan masih bisa ditulis tangan. Untuk 39 juta susunan, perlu cara yang teratur supaya tidak ada yang terlewat atau terulang. Itu tugas Heap’s algorithm.</Muncul>
      </div>
    </section>
  )
}
