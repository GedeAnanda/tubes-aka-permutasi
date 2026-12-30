// Pseudocode dengan gaya slide kuliah, sama dengan yang ada di poster.
// Satu baris satu perintah. Skor dihitung langsung, tanpa memanggil prosedur lain.
export const PSEUDO = {
  iteratif: `procedure PermutasiIteratif(A, n)
  comment N[p][j] = nilai pemain p di posisi j
  skor ← 0
  for j ← 0 to n-1 do
    skor ← skor + N[A[j]][j]
  maks ← skor
  terbaik ← A
  c[0..n-1] ← 0
  i ← 1
  while i < n do
    if c[i] < i then
      if i genap then tukar A[0], A[i]
      else tukar A[c[i]], A[i]
      skor ← 0
      for j ← 0 to n-1 do
        skor ← skor + N[A[j]][j]
      if skor > maks then
        maks ← skor
        terbaik ← A
      c[i] ← c[i] + 1
      i ← 1
    else
      c[i] ← 0
      i ← i + 1`,
  rekursif: `procedure heap(A, k)
  comment N[p][j] = nilai pemain p di posisi j
  if k = 1 then
    skor ← 0
    for j ← 0 to n-1 do
      skor ← skor + N[A[j]][j]
    if skor > maks then
      maks ← skor
      terbaik ← A
  else
    heap(A, k-1)
    for i ← 0 to k-2 do
      if k genap then tukar A[i], A[k-1]
      else tukar A[0], A[k-1]
      heap(A, k-1)`,
  skor: `skor ← 0
for j ← 0 to n-1 do
  skor ← skor + N[A[j]][j]
if skor > maks then
  maks ← skor
  terbaik ← A`,
}
const KUNCI = /\b(procedure|while|do|if|then|else|for|to)\b/g

export function Baris({ teks }) {
  if (teks.trim().startsWith('comment')) return <span className="p-komen">{teks.split('comment')[0]}<b>comment</b>{teks.split('comment')[1]}</span>
  return teks.split(KUNCI).map((t, i) => (i % 2 ? <b key={i}>{t}</b> : t))
}

// sorot: nomor baris yang sedang dijalankan
export default function Pseudo({ nama, sorot = [], kelas = '' }) {
  return (
    <pre className={`pseudo ${kelas}`} tabIndex="0" aria-label={`Pseudocode ${nama}`}><code>
      {PSEUDO[nama].split('\n').map((b, i) => <span key={i} className="baris" style={{ '--m': b.search(/\S/) }} data-sorot={sorot.includes(i) || undefined}><Baris teks={b + '\n'} /></span>)}
    </code></pre>
  )
}
