import { useEffect, useMemo, useRef, useState } from 'react'
import { angka, desimal, unduh, waktu } from './bantu.js'
import Grafik from './Grafik.jsx'
import { Hitung, Judul, Muncul, Tombol, useTerlihat } from './Gerak.jsx'
import { Segmen } from './Pilihan.jsx'
import Ulangan from './Ulangan.jsx'

const SKENARIO = { klub: 'Data klub', terbaik: 'Skenario terbaik', terburuk: 'Skenario terburuk' }
const SERI = 0.02 // beda di bawah 2% dianggap seri, masih dalam batas gangguan pengukuran

const pemenang = (b) => {
  const r = b.rekursif.tercepat / b.iteratif.tercepat
  return Math.abs(r - 1) < SERI ? 'seri' : r > 1 ? 'iteratif' : 'rekursif'
}

const PENJELASAN = {
  klub: 'Pemain asli dari klub yang dipilih di papan.',
  terbaik: 'Susunan pertama langsung yang terbaik, jadi rekor skor hanya dicatat sekali.',
  terburuk: 'Susunan terbaik baru muncul di percobaan terakhir dan rekor skor pecah berkali-kali.',
}

export default function AduCepat({ info, klub, formasi, hasil, setHasil }) {
  const [nMaks, setNMaks] = useState(10)
  const [skenario, setSkenario] = useState('klub')
  const [log, setLog] = useState(true)
  const [jalan, setJalan] = useState(null) // { baris, nMaks }
  const [galat, setGalat] = useState('')
  const sumber = useRef(null)
  useEffect(() => () => sumber.current?.close(), [])
  const [papan, papanLihat] = useTerlihat(0.25)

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

  function csv() {
    const kepala = 'skenario,n,n_faktorial,iteratif_ns,rekursif_ns,iteratif_median_ns,rekursif_median_ns,rekursif_per_iteratif,rekor_pecah,hasil_sama'
    const isi = tampil.baris.map((b) => [b.skenario, b.n, b.faktorial, b.iteratif.tercepat.toFixed(1), b.rekursif.tercepat.toFixed(1), b.iteratif.median.toFixed(1), b.rekursif.median.toFixed(1), (b.rekursif.tercepat / b.iteratif.tercepat).toFixed(3), b.diperbarui, b.sama ? 'ya' : 'tidak'].join(','))
    unduh('running-time.csv', [kepala, ...isi].join('\n'), 'text/csv')
  }

  const total = nMaks * 3
  // median jauh di atas waktu tercepat berarti laptop sedang mengerjakan hal lain
  const sibuk = tampil?.baris.filter((b) => b.n >= 6 && Math.max(b.iteratif.median / b.iteratif.tercepat, b.rekursif.median / b.rekursif.tercepat) > 1.25).length ?? 0
  const ada = baris.length > 0
  const akhir = baris.at(-1)
  const bulat = (v) => `${Math.round(v)}`
  return (
    <section className="adu" id="adu-cepat">
      <div className="isi">
        <div className="kepala">
          <Judul baris={['Iteratif lawan', 'rekursif']} />
          <Muncul sebagai="p" ke={2}>Kedua algoritma dijalankan di Go pada data yang sama, dari 1 pemain sampai batas yang kamu pilih, dalam tiga skenario. Setiap pengujian diulang beberapa kali dan diambil waktu tercepatnya, supaya gangguan program lain tidak ikut terhitung.</Muncul>
        </div>

        <Muncul className="pemutar">
          <Segmen judul="Sampai n =" nilai={nMaks} ubah={setNMaks} mati={!!jalan} pilihan={[7, 8, 9, 10, 11].map((x) => [x, `${x}`])} />
          {jalan
            ? <Tombol onClick={henti}>Hentikan</Tombol>
            : <Tombol kelas="gelap" onClick={mulai} disabled={!info || !klub}>{hasil ? 'Ukur ulang' : 'Mulai adu cepat'}</Tombol>}
          <Segmen judul="Skenario" kelas="tab-skenario" nilai={skenario} ubah={setSkenario} pilihan={[['klub', 'Data klub'], ['terbaik', 'Terbaik'], ['terburuk', 'Terburuk']]} />
          {jalan && <div className="kemajuan" role="progressbar" aria-valuenow={jalan.baris.length} aria-valuemax={total} aria-label="Kemajuan pengujian"><i style={{ transform: `scaleX(${jalan.baris.length / total})` }} /><span>{jalan.baris.length} dari {total} pengujian</span></div>}
        </Muncul>
        <div className="catatan-adu">
          <p>{skenario === 'klub' ? (tampil ? `Pemain asli ${tampil.klub}, formasi ${tampil.formasi}.` : PENJELASAN.klub) : PENJELASAN[skenario]}</p>
          {!jalan && nMaks === 11 && <p>39.916.800 susunan per percobaan, bisa sampai setengah menit.</p>}
          {!jalan && sibuk > 0 && <p>Laptop sedang sibuk saat {sibuk} pengujian. Tutup program lain lalu ukur ulang supaya hasilnya lebih rapi.</p>}
          {galat && <p className="salah" role="alert">{galat}</p>}
        </div>
      </div>

      <div className="versus" ref={papan} data-lihat={papanLihat || undefined} role="img" aria-label={ada ? `Iteratif lebih cepat di ${menang.iteratif} ukuran, rekursif di ${menang.rekursif}, seri ${menang.seri}` : 'Belum ada pengukuran'}>
        {['iteratif', 'rekursif'].map((c) => (
          <div key={c} className={c}>
            <span>{c === 'iteratif' ? 'Iteratif' : 'Rekursif'}</span>
            <b><Hitung nilai={menang[c]} format={bulat} lama={0.6} /></b>
            <p>{ada ? `${waktu(akhir[c].tercepat)} untuk ${akhir.n} pemain` : 'Menunggu peluit'}</p>
          </div>
        ))}
      </div>
      <p className="ket-skor">{ada ? `Satu angka untuk setiap ukuran n yang lebih cepat${menang.seri ? `. ${menang.seri} ukuran seri karena bedanya di bawah 2%` : ''}.` : 'Belum ada pertandingan. Tekan “Mulai adu cepat” dan tabel serta grafiknya terisi sambil jalan.'}</p>

      {ada && (
        <div className="isi sesudah">
          {!jalan && <Ulangan baris={baris} />}

          <div className="grafik-utama">
            <Grafik judul={`Running time, ${SKENARIO[skenario].toLowerCase()}`} seri={seriWaktu} log={log} format={waktu} sumbuY="Waktu" xMaks={tampil.nMaks} berkas={`running-time-${skenario}.png`}
              kendali={<Segmen judul="Skala waktu" nilai={log} ubah={setLog} pilihan={[[true, 'Logaritmik'], [false, 'Linear']]} />} />
          </div>

          <div className="dua-kolom">
            <Muncul className="bungkus-tabel" tabIndex="0" role="region" aria-label="Tabel running time">
              <table>
                <caption>Tabel running time<button className="tautan" onClick={csv}>Unduh CSV</button></caption>
                <thead><tr><th scope="col">n</th><th scope="col">Susunan (n!)</th><th scope="col">Iteratif</th><th scope="col">Rekursif</th><th scope="col">Rekursif ÷ iteratif</th><th scope="col">Rekor pecah</th></tr></thead>
                <tbody>{baris.map((b) => {
                  const m = pemenang(b)
                  return <tr key={b.n}><th scope="row">{b.n}</th><td>{angka(b.faktorial)}</td><td data-menang={m === 'iteratif' || undefined} className="iteratif">{waktu(b.iteratif.tercepat)}</td><td data-menang={m === 'rekursif' || undefined} className="rekursif">{waktu(b.rekursif.tercepat)}</td><td>{desimal(b.rekursif.tercepat / b.iteratif.tercepat)}×</td><td>{angka(b.diperbarui)}</td></tr>
                })}</tbody>
              </table>
            </Muncul>
            {baris.length > 4 && <Grafik judul="Waktu naik berapa kali saat n tambah satu" seri={seriTumbuh} format={(v) => `${desimal(v, v % 1 ? 1 : 0)}×`} sumbuY="Kali lipat" xMin={4} xMaks={tampil.nMaks} berkas={`pertumbuhan-${skenario}.png`} />}
          </div>
        </div>
      )}
    </section>
  )
}
