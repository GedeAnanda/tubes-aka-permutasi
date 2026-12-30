import { namaPendek } from './bantu.js'

const Larik = ({ isi }) => <code>[{isi.join(', ')}]</code>

// Isi semua variabel sesudah satu baris dijalankan, untuk versi iteratif.
// Baris yang nilainya baru saja berubah menyala.
export default function Telusur({ l, lalu, pemain }) {
  const nama = (a) => a && <Larik isi={a.map((p) => namaPendek(pemain?.[p]?.nama ?? `${p + 1}`))} />
  const isi = [
    ['A', 'susunan pemain', nama(l.a), lalu && lalu.a !== l.a],
    ['i', 'posisi yang dicek', l.i, lalu && lalu.i !== l.i],
    ['c', 'catatan giliran', l.c && <Larik isi={l.c} />, lalu && String(lalu.c) !== String(l.c)],
    ['skor', 'skor susunan ini', l.skor?.jumlah, l.jenis === 'skor'],
    ['maks', 'skor tertinggi', l.maks, l.jenis === 'simpan'],
    ['terbaik', 'susunan tertinggi', nama(l.terbaik), l.jenis === 'simpan'],
  ]
  return (
    <table className="telusur">
      <tbody>
        {isi.map(([v, arti, nilai, ubah]) => (
          <tr key={v} data-ubah={ubah || undefined}>
            <th scope="row"><code>{v}</code> <span>{arti}</span></th>
            <td>{nilai === null || nilai === undefined ? <span className="belum">belum ada</span> : typeof nilai === 'number' ? <code>{nilai}</code> : nilai}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
