import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { faktorial, namaPendek } from './bantu.js'

export const WARNA_PEMAIN = ['#ffcf3f', '#17936a', '#ff8fc4', '#a884ff', '#eef6f2']
const KIRI = 84
const KANAN = 22

// Kepang: satu garis untuk satu pemain, satu kolom untuk satu susunan. Di
// bawahnya isi larik c dan tumpukan rekursi pada kolom yang sama.
export default function Kepang({ jejak, n, k, pindah, pemain, slot, ikuti, rapat }) {
  const JARAK = rapat ? 31 : 40 // tinggi satu posisi
  const PITA = rapat ? 21 : 26 // tinggi satu baris ingatan
  const ruang = useRef(null)
  const [lebar, setLebar] = useState(1000)
  useLayoutEffect(() => {
    const p = new ResizeObserver(([e]) => setLebar(e.contentRect.width))
    p.observe(ruang.current)
    return () => p.disconnect()
  }, [])

  const total = faktorial(n)
  const kol = Math.max(n === 5 ? 7 : 12, (lebar - KIRI - KANAN) / total)
  const W = KIRI + KANAN + kol * total
  const px = (i) => KIRI + (i + 0.5) * kol
  const py = (s) => 26 + s * JARAK
  const yC = py(n - 1) + 62
  const yR = yC + (n - 1) * PITA + 46
  const H = yR + n * PITA + 6

  const jalur = useMemo(() => {
    const it = jejak.iteratif
    return Array.from({ length: n }, (_, p) => {
      let y = py(it[0].a.indexOf(p))
      let d = `M${KIRI} ${y}H${px(0)}`
      for (let i = 1; i < total; i++) {
        const b = py(it[i].a.indexOf(p))
        const t = (px(i - 1) + px(i)) / 2
        d += b === y ? `H${px(i)}` : `C${t} ${y} ${t} ${b} ${px(i)} ${b}`
        y = b
      }
      return `${d}H${W - KANAN}`
    })
  }, [jejak, n, W, JARAK])

  // Isi c setelah susunan ke-i selesai: indeks loop pada tingkat yang sama di rekursi.
  const pitaC = useMemo(() => Array.from({ length: n - 1 }, (_, b) => {
    const e = n - 1 - b
    const nilai = jejak.iteratif.map((l, i) => l.c[e] + (i > 0 && l.i === e ? 1 : 0))
    const potong = []
    nilai.forEach((v, i) => { const u = potong.at(-1); if (u && u.v === v) u.akhir = i; else potong.push({ v, awal: i, akhir: i }) })
    return { e, potong }
  }), [jejak, n])
  const pitaR = useMemo(() => Array.from({ length: n }, (_, b) => {
    const besar = n - b
    const panjang = faktorial(besar)
    return { besar, potong: Array.from({ length: total / panjang }, (_, i) => ({ v: `heap(${besar})`, awal: i * panjang, akhir: (i + 1) * panjang - 1 })) }
  }), [n])

  useEffect(() => {
    const r = ruang.current
    if (r.scrollWidth > r.clientWidth) r.scrollTo({ left: px(k) - r.clientWidth / 2, behavior: 'auto' })
  }, [k, kol])

  const tarik = (e) => {
    if (e.type === 'pointermove' && !e.buttons) return
    const b = e.currentTarget.getBoundingClientRect()
    pindah(Math.round((e.clientX - b.left - KIRI) / kol - 0.5))
  }
  const a = jejak.iteratif[k].a
  const potongan = (daftar, y, kelas, awalan = '') => daftar.map((s, i) => {
    const w = (s.akhir - s.awal + 1) * kol
    const teks = `${awalan}${s.v}`
    return (
      <g key={i} className={`pita ${kelas}`} data-saat={k >= s.awal && k <= s.akhir ? 'kini' : k > s.akhir ? 'lewat' : 'nanti'}>
        <rect x={KIRI + s.awal * kol + 0.75} y={y} width={Math.max(1, w - 1.5)} height={PITA - 3} rx={Math.min(4, w / 4)} />
        {w > teks.length * 8.6 + 6 && <text x={KIRI + s.awal * kol + w / 2} y={y + PITA / 2 + 3}>{teks}</text>}
      </g>
    )
  })

  return (
    <div className="kepang" ref={ruang}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Diagram ${total} susunan untuk ${n} pemain. Sekarang susunan ke-${k + 1}.`} onPointerDown={tarik} onPointerMove={tarik}>
        <defs><clipPath id="sudah"><rect x="0" y="0" width={px(k)} height={H} style={{ transition: 'none' }} /></clipPath></defs>
        {Array.from({ length: n }, (_, s) => <g key={s}><line className="rel" x1={KIRI} x2={W - KANAN} y1={py(s)} y2={py(s)} /><text className="nama-rel" x="0" y={py(s) + 5}>{slot?.[s]?.posisi ?? `A[${s}]`}</text></g>)}
        {jalur.map((d, p) => <path key={p} d={d} className="benang redup" stroke={WARNA_PEMAIN[p]} data-lain={(ikuti !== null && ikuti !== p) || undefined} />)}
        <g clipPath="url(#sudah)">{jalur.map((d, p) => <path key={p} d={d} className="benang" stroke={WARNA_PEMAIN[p]} data-lain={(ikuti !== null && ikuti !== p) || undefined} />)}</g>

        <text className="nama-pita" x="0" y={yC - 14}>Iteratif, isi larik c</text>
        {pitaC.map((b, i) => <g key={b.e}><text className="nama-rel" x="0" y={yC + i * PITA + 16}>c[{b.e}]</text>{potongan(b.potong, yC + i * PITA, 'iteratif')}</g>)}
        <text className="nama-pita" x="0" y={yR - 14}>Rekursif, tumpukan pemanggilan</text>
        {pitaR.map((b, i) => <g key={b.besar}><text className="nama-rel" x="0" y={yR + i * PITA + 16}>heap({b.besar})</text>{potongan(b.potong, yR + i * PITA, 'rekursif')}</g>)}

        <line className="jarum" x1={px(k)} x2={px(k)} y1="4" y2={py(n - 1) + 24} />
        {a.map((p, s) => (
          <g key={p} className="bulatan" style={{ transform: `translate(${px(k)}px, ${py(s)}px)` }} data-lain={(ikuti !== null && ikuti !== p) || undefined}>
            <circle r="13" fill={WARNA_PEMAIN[p]} /><text y="4.5" className={p === 1 ? 'muda' : undefined}>{pemain?.[p]?.nomor || p + 1}</text>
            <title>{namaPendek(pemain?.[p]?.nama ?? '')}</title>
          </g>
        ))}
      </svg>
    </div>
  )
}
