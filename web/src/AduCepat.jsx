import { useEffect, useMemo, useRef, useState } from 'react'
import { angka, desimal, unduh, waktu } from './bantu.js'
import Grafik from './Grafik.jsx'
import { Judul, Muncul, Tombol } from './Gerak.jsx'
import { Segmen } from './Pilihan.jsx'
import PapanSkor from './PapanSkor.jsx'

const SKENARIO = { klub: 'Data aktual', terbaik: 'Optimum di awal', terburuk: 'Optimum di akhir' }
const SERI = 0.02 // beda di bawah 2% dianggap seri, masih dalam batas gangguan pengukuran

const pemenang = (b) => {
  const r = b.rekursif.tercepat / b.iteratif.tercepat
  return Math.abs(r - 1) < SERI ? 'seri' : r > 1 ? 'iteratif' : 'rekursif'
}

// Berapa persen waktu rekursif di atas waktu iteratif.
const selisih = (b) => (b.rekursif.tercepat / b.iteratif.tercepat - 1) * 100
const persen = (v, d = 1) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${desimal(Math.abs(v), d)}%`

const PENJELASAN = {
  klub: 'Pemain asli dari klub yang dipilih di papan.',
  terbaik: 'Ini kasus terbaik: susunan pertama langsung optimum, rekor skor dicatat sekali. Semua susunan tetap dicoba.',
  terburuk: 'Ini kasus terburuk: optimum baru ketemu di susunan terakhir, rekor skor dicatat berkali-kali.',
}

// Isinya mengikuti algoritma/ukur.go.
const Metodologi = ({ mesin }) => (
  <Muncul className="kartu metodologi">
    <h3>Cara kami mengukur</h3>
    <dl>
      <div><dt>Di mana diukurnya</dt><dd>Di server Go, bukan di browser. Kalau dibuka online, itu server Vercel. Kalau dijalankan sendiri, itu laptopmu. {mesin && <>Sekarang {mesin.go.replace('go', 'Go ')} di {mesin.os}/{mesin.arsitektur}.</>}</dd></div>
      <div><dt>Pemanasan dulu</dt><dd>Kedua versi dijalankan sekali tanpa dihitung, sekaligus dicek hasilnya sama.</dd></div>
      <div><dt>Berapa kali</dt><dd>9 kali untuk setiap n, dan 5 kali untuk n = 11 karena lama. Urutannya bergantian supaya adil.</dd></div>
      <div><dt>Kalau n kecil</dt><dd>Satu kali jalan terlalu singkat untuk diukur, jadi diulang sampai minimal 10 ms lalu dibagi banyaknya ulangan.</dd></div>
      <div><dt>Kenapa waktu tercepat</dt><dd>Program lain di komputer cuma bisa memperlambat. Jadi yang tercepat paling dekat dengan kerja algoritmanya. Mediannya ikut ditampilkan di tabel sebagai pembanding.</dd></div>
      <div><dt>Yang ikut dihitung</dt><dd>Membuat semua susunan, menghitung skornya, dan menyiapkan lariknya di memori. Membaca dataset dan menggambar website tidak ikut.</dd></div>
    </dl>
  </Muncul>
)

export default function AduCepat({ info, klub, formasi, hasil, setHasil, children }) {
  const [nMaks, setNMaks] = useState(10)
  const [skenario, setSkenario] = useState('klub')
  const [log, setLog] = useState(true)
  const [jalan, setJalan] = useState(null) // { baris, nMaks }
  const [galat, setGalat] = useState('')
  const sumber = useRef(null)
  useEffect(() => () => sumber.current?.close(), [])

  const tampil = jalan ?? hasil
  const baris = useMemo(() => tampil?.baris.filter((b) => b.skenario === skenario) ?? [], [tampil, skenario])

  function mulai() {
    setGalat('')
    const kumpul = { klub, formasi, nMaks, mesin: info.mesin, baris: [] }
    setJalan(kumpul)
    const es = new EventSource(`/api/ukur?${new URLSearchParams({ klub, formasi, n: nMaks })}`)
    sumber.current = es
    es.addEventListener('baris', (e) => {
      kumpul.baris = [...kumpul.baris, JSON.parse(e.data)]
      setJalan({ ...kumpul })
    })
    es.addEventListener('selesai', () => { es.close(); setHasil(kumpul); setJalan(null) })
    es.onerror = () => { es.close(); setJalan(null); setGalat('Pengujian terputus. Pastikan server Go masih jalan, lalu mulai lagi.') }
  }
  function henti() { sumber.current?.close(); setJalan(null) }

  const menang = { iteratif: 0, rekursif: 0, seri: 0 }
  baris.forEach((b) => menang[pemenang(b)]++)
  const seriWaktu = [
    { nama: 'Iteratif', kelas: 'iteratif', bentuk: 'bulat', titik: baris.map((b) => [b.n, b.iteratif.tercepat]) },
    { nama: 'Rekursif', kelas: 'rekursif', bentuk: 'kotak', putus: '7 5', titik: baris.map((b) => [b.n, b.rekursif.tercepat]) },
  ]
  const tumbuh = (c) => baris.slice(1).map((b, i) => [b.n, b[c].tercepat / baris[i][c].tercepat]).filter(([n]) => n >= 4)
  const seriTumbuh = [
    { nama: 'Iteratif', kelas: 'iteratif', bentuk: 'bulat', titik: tumbuh('iteratif') },
    { nama: 'Rekursif', kelas: 'rekursif', bentuk: 'kotak', putus: '7 5', titik: tumbuh('rekursif') },
    { nama: 'Teori n·n!', pendek: 'Teori', kelas: 'teori', titik: baris.filter((b) => b.n >= 4).map((b) => [b.n, b.n ** 2 / (b.n - 1)]) },
  ]

  const ada = baris.length > 0
  const seriSelisih = [{ nama: 'Selisih', pendek: ada ? persen(selisih(baris.at(-1))) : '', kelas: 'selisih', bentuk: 'bulat', titik: baris.map((b) => [b.n, selisih(b)]) }]

  function csv() {
    const kepala = 'skenario,n,n_faktorial,iteratif_ns,rekursif_ns,iteratif_median_ns,rekursif_median_ns,rekursif_per_iteratif,rekor_pecah,hasil_sama'
    const isi = tampil.baris.map((b) => [b.skenario, b.n, b.faktorial, b.iteratif.tercepat.toFixed(1), b.rekursif.tercepat.toFixed(1), b.iteratif.median.toFixed(1), b.rekursif.median.toFixed(1), (b.rekursif.tercepat / b.iteratif.tercepat).toFixed(3), b.diperbarui, b.sama ? 'ya' : 'tidak'].join(','))
    unduh('running-time.csv', [kepala, ...isi].join('\n'), 'text/csv')
  }

  const total = nMaks * 3
  // median jauh di atas waktu tercepat berarti laptop sedang mengerjakan hal lain
  const sibuk = tampil?.baris.filter((b) => b.n >= 6 && Math.max(b.iteratif.median / b.iteratif.tercepat, b.rekursif.median / b.rekursif.tercepat) > 1.25).length ?? 0
  return (
    <section className="adu" id="adu-cepat">
      <div className="isi sesudah">
        <div className="kepala">
          <Judul teks="Iteratif lawan rekursif" />
          <Muncul sebagai="p" ke={2}>Menurut rumus, dua-duanya O(n · n!). Sekarang dicek: keduanya dijalankan di Go pada data yang sama, dari 1 pemain sampai batas yang kamu pilih.</Muncul>
        </div>

        <Muncul className="pemutar">
          <Segmen judul="Sampai n =" nilai={nMaks} ubah={setNMaks} mati={!!jalan} pilihan={[7, 8, 9, 10, 11].map((x) => [x, `${x}`])} />
          {jalan
            ? <Tombol onClick={henti}>Hentikan</Tombol>
            : <Tombol kelas="gelap" onClick={mulai} disabled={!info || !klub}>{hasil ? 'Ukur ulang' : 'Mulai adu cepat'}</Tombol>}
          <Segmen judul="Skenario" kelas="tab-skenario" nilai={skenario} ubah={setSkenario} pilihan={Object.entries(SKENARIO)} />
          {jalan && <div className="kemajuan" role="progressbar" aria-valuenow={jalan.baris.length} aria-valuemax={total} aria-label="Kemajuan pengujian"><i style={{ transform: `scaleX(${jalan.baris.length / total})` }} /><span>{jalan.baris.length} dari {total} pengujian</span></div>}
        </Muncul>
        <div className="catatan-adu">
          <p>{skenario === 'klub' ? (tampil ? <>Pemain asli {tampil.klub}, <span className="rapat">formasi {tampil.formasi}.</span></> : PENJELASAN.klub) : PENJELASAN[skenario]}</p>
          {!jalan && nMaks === 11 && <p>39.916.800 susunan per percobaan, bisa sampai setengah menit.</p>}
          {!jalan && sibuk > 0 && <p>Laptop sedang sibuk saat {sibuk} pengujian. Tutup program lain lalu ukur ulang supaya hasilnya lebih rapi.</p>}
          {galat && <p className="salah" role="alert">{galat}</p>}
        </div>
        <PapanSkor baris={baris} menang={menang} berjalan={!!jalan} />

        {ada && (
          <>
          <div className="kartu"><Grafik judul={`Running time, ${SKENARIO[skenario].toLowerCase()}`} seri={seriWaktu} log={log} format={waktu} sumbuY="Waktu" xMaks={tampil.nMaks} berkas={`running-time-${skenario}.png`}
            kendali={<Segmen judul="Skala waktu" nilai={log} ubah={setLog} pilihan={[[true, 'Logaritmik'], [false, 'Linear']]} />} /></div>

            <Muncul className="kartu">
              <div className="kepala-tabel"><h3 id="judul-tabel">Tabel running time</h3><button className="tautan" onClick={csv}>Unduh CSV</button></div>
              <div className="bungkus-tabel" tabIndex="0" role="region" aria-labelledby="judul-tabel">
                <table>
                  <thead><tr><th scope="col">n</th><th scope="col">Susunan (n!)</th><th scope="col">Iteratif</th><th scope="col">Rekursif</th><th scope="col">Selisih rekursif</th><th scope="col">Rekor pecah</th></tr></thead>
                  <tbody>{baris.map((b) => {
                    const m = pemenang(b)
                    return <tr key={b.n}><th scope="row">{b.n}</th><td>{angka(b.faktorial)}</td><td data-menang={m === 'iteratif' || undefined} className="iteratif">{waktu(b.iteratif.tercepat)}<small>median {waktu(b.iteratif.median)}</small></td><td data-menang={m === 'rekursif' || undefined} className="rekursif">{waktu(b.rekursif.tercepat)}<small>median {waktu(b.rekursif.median)}</small></td><td>{persen(selisih(b))}</td><td>{angka(b.diperbarui)}</td></tr>
                  })}</tbody>
                </table>
              </div>
            </Muncul>
          {baris.length > 4 && <div className="dua-kolom">
            <Muncul className="kartu"><Grafik judul="Selisih waktu rekursif terhadap iteratif" seri={seriSelisih} format={(v) => persen(v, v % 1 ? 1 : 0)} sumbuY="Selisih" xMaks={tampil.nMaks} berkas={`selisih-${skenario}.png`} />
              <p className="rumus-selisih">(waktu rekursif − waktu iteratif) ÷ waktu iteratif × 100%. Di atas 0% berarti rekursif lebih lama.</p></Muncul>
            <Muncul className="kartu" ke={1}><Grafik judul="Waktu naik berapa kali saat n tambah satu" seri={seriTumbuh} format={(v) => `${desimal(v, v % 1 ? 1 : 0)}×`} sumbuY="Kali lipat" xMin={4} xMaks={tampil.nMaks} berkas={`pertumbuhan-${skenario}.png`} /></Muncul>
          </div>}
          </>
        )}
        <Metodologi mesin={tampil?.mesin ?? info?.mesin} />
      </div>
      {children}
    </section>
  )
}
