import { namaPendek, namaPosisi } from './bantu.js'
import { isiC } from './Kepang.jsx'

const Larik = ({ isi }) => <code>[{isi.join(', ')}]</code>

// Isi variabel sebelum dan sesudah satu susunan dibuat, untuk versi iteratif.
export function TelusurIteratif({ jejak, k, n, tukar, penuh, pemain, akhir }) {
  const nama = (a) => a.map((p) => namaPendek(pemain?.[p]?.nama ?? `${p + 1}`))
  const catatan = (j) => Array.from({ length: n }, (_, s) => isiC(jejak.iteratif[j], s, j))
  const kini = jejak.iteratif[k]
  if (!tukar) {
    return (
      <table className="telusur">
        <tbody>
          <tr><th scope="row">A awal</th><td><Larik isi={nama(kini.a)} /></td></tr>
          <tr><th scope="row">c awal</th><td><Larik isi={catatan(0)} /></td></tr>
          <tr><th scope="row">i awal</th><td><code>1</code></td></tr>
          <tr><th scope="row">Dijalankan</th><td>Susunan awal langsung dinilai. Tekan Maju untuk masuk ke <code>while</code>.</td></tr>
        </tbody>
      </table>
    )
  }
  const lalu = catatan(k - 1)
  const { x, y } = tukar
  return (
    <table className="telusur">
      <tbody>
        <tr><th scope="row">A sebelum</th><td><Larik isi={nama(jejak.iteratif[k - 1].a)} /></td></tr>
        <tr><th scope="row">c sebelum</th><td><Larik isi={lalu} /></td></tr>
        {penuh.map((e) => <tr key={e}><th scope="row">i = {e}</th><td><code>c[{e}]</code> sudah {lalu[e]}, penuh. Kembalikan ke 0, lanjut ke i = {e + 1}</td></tr>)}
        <tr className="tukar"><th scope="row">i = {y}</th><td><code>c[{y}]</code> baru {lalu[y]}, belum penuh. i {y % 2 ? 'ganjil' : 'genap'}, tukar <code>A[{x}]</code> dan <code>A[{y}]</code></td></tr>
        <tr><th scope="row">A sesudah</th><td><Larik isi={nama(kini.a)} /></td></tr>
        <tr><th scope="row">c sesudah</th><td><Larik isi={catatan(k)} /></td></tr>
        {akhir && <tr><th scope="row">Selesai</th><td>Semua <code>c</code> penuh, i sampai {n}, <code>while</code> berhenti</td></tr>}
      </tbody>
    </table>
  )
}

// Tumpukan pemanggilan heap saat satu susunan selesai dibuat.
export function TelusurRekursif({ re, tukar, pemain, slot }) {
  const nama = (p) => namaPendek(pemain?.[p]?.nama ?? `Pemain ${p + 1}`)
  const pos = (s) => namaPosisi(slot, s).toLowerCase()
  return (
    <div>
    <ol className="tumpukan">
      {re.tumpuk.map(({ k, i }, d) => {
        const baru = tukar?.y === k - 1
        return (
          <li key={k} style={{ '--d': d }} data-baru={baru || undefined}>
            <code>heap({k})</code>
            {k === 1
              ? <p>Susunan jadi, hitung skornya</p>
              : <p><b>{nama(re.a[k - 1])}</b> ditahan di {pos(k - 1)}{baru
                ? <span>k {k % 2 ? 'ganjil' : 'genap'}, barusan tukar <code>A[{tukar.x}]</code> dan <code>A[{tukar.y}]</code></span>
                : <span>{i < 0 ? 'belum menukar' : `sudah menukar ${i + 1} dari ${k - 1} kali`}</span>}</p>}
          </li>
        )
      })}
    </ol>
    <p className="mulai-heap">Dimulai dengan memanggil <code>heap(A, n)</code>, dan <code>maks</code> mulai dari −∞.</p>
    </div>
  )
}
