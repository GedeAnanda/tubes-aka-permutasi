import { angka, desimal, faktorial, waktu } from './bantu.js'
import { Judul, Muncul } from './Gerak.jsx'

const rata = (d) => d.reduce((a, b) => a + b, 0) / d.length

function Temuan({ hasil }) {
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
          <h3>{cepat ? `Di pengujian ini, versi ${cepat === 'iteratif' ? 'rekursif' : 'iteratif'} ${desimal((cepat === 'iteratif' ? r - 1 : 1 / r - 1) * 100, 0)}% lebih lama` : 'Di pengujian ini kecepatannya hampir sama'}</h3>
          <p>Rata-rata untuk n ≥ 6. {cepat === 'iteratif'
            ? 'Kemungkinan penyebabnya biaya memanggil fungsi: setiap pemanggilan menyiapkan tempat di tumpukan lalu kembali lagi, sedangkan versi iteratif cukup membaca dan menulis larik c.'
            : cepat === 'rekursif'
              ? 'Kemungkinan penyebabnya larik c yang dibaca dan ditulis berulang kali, di komputer ini lebih mahal daripada memanggil fungsi.'
              : 'Banyak operasinya hampir sama dan biaya per operasinya juga mirip.'} Di komputer lain angkanya bisa berbeda. Yang tidak berubah: dua-duanya O(n · n!).</p>
        </Muncul>
        <Muncul sebagai="article" ke={2}>
          <h3>Optimum di awal atau di akhir, waktunya mirip</h3>
          <p>Pada n = {bk.n}, rekor skor dicatat {angka(bk.diperbarui)} kali di kasus terbaik dan {angka(br.diperbarui)} kali di kasus terburuk. Waktunya berbeda {desimal(beda('iteratif'), 1)}% (iteratif) dan {desimal(beda('rekursif'), 1)}% (rekursif), karena semua {angka(bk.faktorial)} susunan tetap harus dicoba.</p>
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

export default function Kesimpulan({ hasil }) {
  return (
    <div className="isi sesudah kesimpulan" id="kesimpulan">
      <div className="kepala"><Judul teks="Artinya apa?" /></div>
      {hasil?.baris.length ? <Temuan hasil={hasil} /> : <p className="kosong">Jalankan <a href="#adu-cepat">adu cepat</a> dulu, nanti kesimpulan dari hasil ukurmu muncul di sini.</p>}
      <Muncul className="temuan tepat">
        <h3>Apakah ini cara yang tepat?</h3>
        <p>Untuk 11 pemain masih masuk akal: semua kemungkinan pasti diperiksa dan waktunya masih bisa ditunggu. Untuk skuad yang lebih besar, tidak. Masalah penempatan seperti ini bisa diselesaikan Hungarian algorithm dalam O(n³).</p>
      </Muncul>
    </div>
  )
}
