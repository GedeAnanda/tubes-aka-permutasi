import { angka, desimal, faktorial, waktu } from './bantu.js'
import { Judul, Muncul } from './Gerak.jsx'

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
          <h3>Skenario terbaik dan terburuk sama-sama n!</h3>
          <p>Pada n = {bk.n}, rekor pecah {angka(bk.diperbarui)} kali di skenario terbaik dan {angka(br.diperbarui)} kali di skenario terburuk. Waktunya cuma berbeda {desimal(beda('iteratif'), 1)}% (iteratif) dan {desimal(beda('rekursif'), 1)}% (rekursif), karena semua {angka(bk.faktorial)} susunan tetap harus dicoba.</p>
        </Muncul>
      </div>
      <Muncul className="kartu kira">
        <div className="kira-ket">
          <h3>Kalau pemainnya ditambah</h3>
          <p>Perkiraan dari kecepatan komputer yang mengukur, {waktu(akhir.iteratif.tercepat)} untuk n = {akhir.n}. Karena itu ukuran masukan tidak bisa dibuat 100 atau 10.000.</p>
        </div>
        <dl>{kira.map(([n, t]) => <div key={n}><dt>{n} pemain</dt><dd>{waktu(t)}</dd></div>)}</dl>
      </Muncul>
    </>
  )
}

function Turunan({ nama, kelas, isi, ke }) {
  return (
    <Muncul sebagai="article" className={`turunan ${kelas}`} ke={ke}>
      <h3>{nama}</h3>
      <dl>{isi.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
      <p>T(n) = n · n! + O(n!) = <strong>O(n · n!)</strong></p>
    </Muncul>
  )
}

export default function Analisis({ info, hasil }) {
  return (
    <section className="analisis" id="analisis">
      <div className="isi sesudah">
        <div className="kepala">
          <Judul teks={'Dua-duanya O(n\u00a0·\u00a0n!)'} />
          <Muncul sebagai="p" ke={2}>Ada n! susunan, dan menilai satu susunan butuh n penjumlahan. Membangkitkan susunannya saja O(n!), faktor n datang dari penilaiannya.</Muncul>
        </div>
        <div className="dua">
          <Turunan nama="Iteratif" kelas="iteratif" ke={0} isi={[
            ['Menilai susunan', 'n! susunan × n posisi = n · n!'],
            ['Putaran loop', '⌊(e − 1) · n!⌋ − 1, sekitar 1,718 · n!'],
            ['Memori tambahan', 'O(n), larik c'],
          ]} />
          <Turunan nama="Rekursif" kelas="rekursif" ke={1} isi={[
            ['Relasi rekurens', 'T(k) = k · T(k − 1) + O(k), T(1) = n'],
            ['Diuraikan', 'n · (n − 1) · … · 2 · T(1) + O(n!)'],
            ['Memori tambahan', 'O(n), tumpukan sedalam n'],
          ]} />
        </div>
      </div>

      <div className="terang"><div className="isi sesudah">
        <div className="kepala"><Judul teks="Artinya apa?" /></div>
        {hasil?.baris.length ? <Kesimpulan hasil={hasil} /> : <p className="kosong">Jalankan <a href="#adu-cepat">adu cepat</a> dulu, nanti kesimpulan dari hasil ukurmu muncul di sini.</p>}
        <div className="dua-kolom">
          {info && (
            <Muncul className="kartu">
              <div className="kepala-tabel"><h3 id="judul-langkah">Banyak langkah, dari rumus</h3></div>
              <div className="bungkus-tabel" tabIndex="0" role="region" aria-labelledby="judul-langkah">
                <table>
                  <thead><tr><th scope="col">n</th><th scope="col">Susunan (n!)</th><th scope="col">Putaran loop iteratif</th><th scope="col">Pemanggilan rekursif</th></tr></thead>
                  <tbody>{info.langkah.map((l) => <tr key={l.n}><th scope="row">{l.n}</th><td>{angka(l.faktorial)}</td><td>{angka(l.putaran)}</td><td>{angka(l.panggilan)}</td></tr>)}</tbody>
                </table>
              </div>
            </Muncul>
          )}
          <Muncul className="prosa" ke={1}>
            <h3>Kenapa selisihnya selalu satu?</h3>
            <p>Setiap putaran loop mewakili satu pemanggilan <code>heap</code>. Versi rekursif punya satu tambahan, yaitu pemanggilan pertama dari luar. Jadi perbandingannya adil: bedanya tinggal biaya satu putaran loop lawan biaya satu pemanggilan fungsi.</p>
            <h3>Apakah ini cara yang tepat?</h3>
            <p>Untuk 11 pemain, iya: semua kemungkinan pasti diperiksa dan selesai di bawah satu detik. Untuk skuad yang lebih besar, tidak. Masalah penempatan seperti ini bisa diselesaikan Hungarian algorithm dalam O(n³).</p>
          </Muncul>
        </div>
      </div></div>
    </section>
  )
}
