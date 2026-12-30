import { angka } from './bantu.js'
import { Judul, Muncul } from './Gerak.jsx'
import Menara from './Menara.jsx'
import { Sigma } from './TabelSkor.jsx'

const LANGKAH = [
  ['Berapa susunan yang dibuat?', <>P(n) = n!</>, 'Setiap urutan pemain dicoba tepat satu kali.', '3! = 6'],
  ['Berapa kerja untuk satu susunan?', <>E(n) = <Sigma /> 1 = n</>, 'Menghitung skor berarti menjumlahkan nilai n pemain.', '3'],
  ['Kalau semuanya dihitung?', <>C(n) = <Sigma dari="j = 1" sampai="n!" /> <Sigma /> 1 = n!{'\u00a0·\u00a0'}n</>, 'n penjumlahan, diulang untuk n! susunan.', '6 × 3 = 18'],
  ['Ditambah kerja membuat susunannya?', <>T(n) = O(n!) + O(n{'\u00a0·\u00a0'}n!)</>, 'Menukar pemain dan mengurus giliran totalnya O(n!). Itu kalah besar dari n · n!, jadi yang menentukan suku kedua.', 'O(n · n!)'],
]

const KASUS = [
  ['Terbaik', 'Susunan pertama sudah optimum', 'Sekali'],
  ['Rata-rata', 'Optimum ada di tengah-tengah', 'Beberapa kali'],
  ['Terburuk', 'Optimum di susunan terakhir', 'Paling sering'],
]

function Turunan({ nama, kelas, isi, ke, hasil }) {
  return (
    <Muncul sebagai="article" className={`turunan ${kelas}`} ke={ke}>
      <h3>{nama}</h3>
      <dl>{isi.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
      <p>{hasil} <strong>O(n · n!)</strong></p>
    </Muncul>
  )
}

export default function Analisis({ info, tim }) {
  return (
    <section className="analisis" id="analisis">
      <div className="isi sesudah">
        <div className="kepala">
          <Judul teks={'Dua-duanya O(n\u00a0·\u00a0n!)'} />
          <Muncul sebagai="p" ke={2}>Ada n! susunan, dan menghitung skor satu susunan butuh n penjumlahan. Penjumlahan skor inilah operasi dasar yang kami hitung.</Muncul>
        </div>
        <Menara tim={tim} />

        <ol className="langkah-rumus" aria-label="Penurunan rumus">
          {LANGKAH.map(([tanya, rumus, ket, contoh], i) => (
            <Muncul sebagai="li" key={i}>
              <h3>{tanya}</h3>
              <p className="rumus">{rumus}</p>
              <p>{ket}</p>
              <p className="contoh"><span>{i < 3 ? 'n = 3' : 'Hasil akhir'}</span><b>{contoh}</b></p>
            </Muncul>
          ))}
        </ol>

        <div className="dua">
          <Turunan nama="Iteratif" kelas="iteratif" ke={0} hasil="C(n) = n! · n, jadi" isi={[
            ['Skor dihitung', 'Sekali di awal dan sekali setiap habis menukar, total n! kali'],
            ['Setiap kali dihitung', 'n penjumlahan'],
            ['Memori tambahan', 'O(n), untuk larik c'],
          ]} />
          <Turunan nama="Rekursif" kelas="rekursif" ke={1} hasil="C(n) = n! · n, jadi" isi={[
            ['Relasi rekurens', 'C(k) = k · C(k − 1), dengan C(1) = n'],
            ['Diuraikan', 'C(n) = n · (n − 1) · … · 2 · C(1) = n! · n'],
            ['Memori tambahan', 'O(n), tumpukan pemanggilan sedalam n'],
          ]} />
        </div>

        <Muncul className="kasus">
          <div>
            <h3>Kasus terbaik dan terburuk sama saja</h3>
            <p>Program tidak tahu susunan mana yang terbaik sebelum semuanya dicoba, jadi tidak pernah berhenti lebih awal. Yang beda cuma seberapa sering rekor skor dicatat.</p>
          </div>
          <div className="bungkus-tabel" tabIndex="0" role="region" aria-label="Perbandingan kasus">
            <table>
              <thead><tr><th scope="col">Kasus</th><th scope="col">Kapan terjadi</th><th scope="col">Rekor dicatat</th><th scope="col">Susunan dicoba</th><th scope="col">Waktu</th></tr></thead>
              <tbody>{KASUS.map(([a, b, c]) => <tr key={a}><th scope="row">{a}</th><td>{b}</td><td>{c}</td><td>n!</td><td><b>Θ(n · n!)</b></td></tr>)}</tbody>
            </table>
          </div>
        </Muncul>

        <details className="buka-kode">
          <summary>Analisis matematis lanjutan</summary>
          <p>Berapa tepatnya banyak putaran <code>while</code> dan pemanggilan <code>heap</code>? Ini yang membuktikan kerja membuat susunan memang O(n!).</p>
          <div className="dua lanjutan">
            <ol className="uraian">
              <li><p>heap(k) memanggil heap(k − 1) sebanyak k kali, ditambah dirinya sendiri.</p><b>H(k) = k · H(k − 1) + 1, dengan H(1) = 1</b></li>
              <li><p>Kedua sisi dibagi k!, supaya tinggal menjumlahkan.</p><b>H(k)/k! = H(k − 1)/(k − 1)! + 1/k!</b></li>
              <li><p>Diuraikan sampai k = 1.</p><b>H(n) = n! · (1/1! + 1/2! + … + 1/n!)</b></li>
              <li><p>Kalau diteruskan tanpa akhir, isi kurungnya menuju e − 1 ≈ 1,718. Sisanya selalu kurang dari satu, jadi cukup dibulatkan ke bawah.</p><b>H(n) = ⌊(e − 1) · n!⌋, jadi O(n!)</b></li>
              <li><p>Setiap putaran <code>while</code> mewakili satu pemanggilan <code>heap</code>, kecuali pemanggilan pertama dari luar.</p><b>Putaran while = ⌊(e − 1) · n!⌋ − 1</b></li>
            </ol>
            {info && (
              <div className="bungkus-tabel" tabIndex="0" role="region" aria-label="Banyak putaran dan pemanggilan">
                <table>
                  <thead><tr><th scope="col">n</th><th scope="col">Susunan (n!)</th><th scope="col">Putaran while</th><th scope="col">Pemanggilan heap</th></tr></thead>
                  <tbody>{info.langkah.map((l) => <tr key={l.n}><th scope="row">{l.n}</th><td>{angka(l.faktorial)}</td><td>{angka(l.putaran)}</td><td>{angka(l.panggilan)}</td></tr>)}</tbody>
                </table>
              </div>
            )}
          </div>
        </details>
      </div>
    </section>
  )
}
