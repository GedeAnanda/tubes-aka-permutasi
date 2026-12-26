import { angka, desimal, faktorial, waktu } from './bantu.js'
import { Judul, Muncul } from './Gerak.jsx'
import Ledakan from './Ledakan.jsx'

const rata = (d) => d.reduce((a, b) => a + b, 0) / d.length

function Kesimpulan({ hasil }) {
  const per = (s) => hasil.baris.filter((b) => b.skenario === s)
  const klub = per('klub')
  const besar = klub.filter((b) => b.n >= 6)
  if (besar.length < 2) return null
  const r = rata(besar.map((b) => b.rekursif.tercepat / b.iteratif.tercepat))
  const cepat = Math.abs(r - 1) < 0.02 ? null : r > 1 ? 'iteratif' : 'rekursif'
  const akhir = klub.at(-1)
  const bk = per('terbaik').at(-1)
  const br = per('terburuk').at(-1)
  const beda = (c) => Math.abs(br[c].tercepat / bk[c].tercepat - 1) * 100
  // kecepatan terukur dipakai untuk memperkirakan n yang lebih besar
  const cepatnya = Math.min(akhir.iteratif.tercepat, akhir.rekursif.tercepat) / (akhir.n * akhir.faktorial)
  const kira = [11, 12, 13, 15, 18, 20, 23].filter((n) => n > akhir.n).map((n) => [n, cepatnya * n * faktorial(n)])

  return (
    <>
      <div className="temuan">
        <Muncul sebagai="article">
          <h3>{cepat ? `Versi ${cepat === 'iteratif' ? 'rekursif' : 'iteratif'} ${desimal((cepat === 'iteratif' ? r - 1 : 1 / r - 1) * 100, 0)}% lebih lama` : 'Kecepatannya praktis sama'}</h3>
          <p>Rata-rata untuk n ≥ 6, waktu rekursif adalah {desimal(r)}× waktu iteratif. {cepat === 'iteratif'
            ? 'Banyak langkahnya hampir sama, tetapi setiap pemanggilan fungsi harus menyiapkan bingkai di tumpukan dan kembali lagi, sedangkan versi iteratif cukup membaca dan menulis larik c.'
            : cepat === 'rekursif'
              ? 'Banyak langkahnya hampir sama. Di pengukuran ini membaca dan menulis larik c berulang kali ternyata lebih mahal daripada memanggil fungsi.'
              : 'Banyak langkahnya hampir sama dan biaya per langkahnya juga hampir sama.'} Bedanya hanya konstanta, bukan kelas kompleksitas.</p>
        </Muncul>
        <Muncul sebagai="article" ke={2}>
          <h3>Terbaik dan terburuk tetap <span className="asli">n!</span></h3>
          <p>Pada n = {bk.n}, rekor pecah {angka(bk.diperbarui)} kali di skenario terbaik dan {angka(br.diperbarui)} kali di skenario terburuk. Waktunya cuma berbeda {desimal(beda('iteratif'), 1)}% (iteratif) dan {desimal(beda('rekursif'), 1)}% (rekursif), karena semua {angka(bk.faktorial)} susunan tetap harus dicoba.</p>
        </Muncul>
      </div>
      <div className="kira">
        <Muncul><h3>Kalau pemainnya ditambah</h3>
          <p>Perkiraan dari kecepatan komputer yang mengukur, {waktu(akhir.iteratif.tercepat)} untuk n = {akhir.n}. Karena itu ukuran masukan tidak bisa dibuat 100 atau 10.000.</p></Muncul>
        <dl>{kira.map(([n, t], i) => <Muncul key={n} className="kira-baris" ke={i % 3}><dt>{n} pemain</dt><dd>{waktu(t)}</dd></Muncul>)}</dl>
      </div>
    </>
  )
}

export default function Analisis({ info, hasil }) {
  return (
    <section className="analisis" id="analisis">
      <div className="isi">
        <div className="kepala">
          <Judul baris={['Dua-duanya', { teks: 'O(n · n!)', asli: true }]} />
          <Muncul sebagai="p" ke={2}>Ada n! susunan dan menilai satu susunan butuh n penjumlahan. Membangkitkan susunannya saja O(n!), faktor n datang dari penilaiannya. Ini berlaku untuk kedua cara.</Muncul>
        </div>
      </div>

      <div className="turunan-dua">
        <Muncul sebagai="article" className="turunan iteratif">
          <h3>Iteratif</h3>
          <dl>
            <dt>Menilai susunan</dt><dd>n! susunan × n posisi = n · n!</dd>
            <dt>Putaran loop</dt><dd>⌊(e − 1) · n!⌋ − 1, sekitar 1,718 · n!</dd>
            <dt>Memori tambahan</dt><dd>O(n), larik c</dd>
            <dt>Total waktu</dt><dd><strong>T(n) = n · n! + O(n!) = O(n · n!)</strong></dd>
          </dl>
        </Muncul>
        <Muncul sebagai="article" className="turunan rekursif" ke={2}>
          <h3>Rekursif</h3>
          <dl>
            <dt>Relasi rekurens</dt><dd>T(k) = k · T(k − 1) + O(k), T(1) = n</dd>
            <dt>Diuraikan</dt><dd>n · (n − 1) · … · 2 · T(1) + O(n!)</dd>
            <dt>Memori tambahan</dt><dd>O(n), tumpukan sedalam n</dd>
            <dt>Total waktu</dt><dd><strong>T(n) = n · n! + O(n!) = O(n · n!)</strong></dd>
          </dl>
        </Muncul>
      </div>

      <div className="isi"><Ledakan /></div>

      <div className="kuning"><div className="isi">
        {hasil?.baris.length ? <Kesimpulan hasil={hasil} /> : <p className="kosong-kuning">Jalankan <a href="#adu-cepat">adu cepat</a> dulu, nanti kesimpulan dari hasil ukurmu muncul di sini.</p>}
      </div></div>

      <div className="putih"><div className="isi">
        <div className="dua-kolom bawah">
          {info && (
            <Muncul className="bungkus-tabel" tabIndex="0" role="region" aria-label="Tabel banyak langkah">
              <table>
                <caption>Banyak langkah, dari rumus</caption>
                <thead><tr><th scope="col">n</th><th scope="col">Susunan (n!)</th><th scope="col">Putaran loop iteratif</th><th scope="col">Pemanggilan rekursif</th></tr></thead>
                <tbody>{info.langkah.map((l) => <tr key={l.n}><th scope="row">{l.n}</th><td>{angka(l.faktorial)}</td><td>{angka(l.putaran)}</td><td>{angka(l.panggilan)}</td></tr>)}</tbody>
              </table>
            </Muncul>
          )}
          <Muncul className="prosa" ke={2}>
            <h3>Kenapa selisihnya selalu satu</h3>
            <p>Setiap putaran loop mewakili satu pemanggilan <code>heap</code>. Versi rekursif punya satu tambahan, yaitu pemanggilan pertama dari luar. Jadi perbandingannya adil: bedanya tinggal biaya satu putaran loop lawan biaya satu pemanggilan fungsi.</p>
            <h3>Apakah ini cara yang tepat?</h3>
            <p>Untuk 11 pemain, iya: semua kemungkinan pasti diperiksa dan selesai di bawah satu detik. Untuk skuad yang lebih besar, tidak. Masalah penempatan seperti ini bisa diselesaikan Hungarian algorithm dalam O(n³).</p>
          </Muncul>
        </div>
      </div></div>
    </section>
  )
}
