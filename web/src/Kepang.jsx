import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { faktorial, namaPendek, namaPosisi } from './bantu.js'

export const WARNA_PEMAIN = ['#ecbb4e', '#1b946b', '#f191b1', '#a78ff2', '#f3f0e4']
// Isi c[e] setelah susunan ke-i selesai dibuat.
export const isiC = (l, e, i) => l.c[e] + (i > 0 && l.i === e ? 1 : 0)

const Label = ({ y, posisi, larik, kecil }) => <><text className="nama-rel" x="0" y={y}>{posisi}</text>{!kecil && <text className="nama-rel larik" x="40" y={y}>{larik}</text>}</>

// Kepang: satu garis untuk satu pemain, satu kolom untuk satu susunan. Di
// bawahnya skor setiap susunan, atau (ingatan) isi larik c dan tumpukan rekursi
// pada kolom yang sama. Di HP, lima pemain ditampilkan 24 susunan sekaligus.
export default function Kepang({ jejak, n, k, pindah, pemain, slot, ikuti, rapat, ingatan, skor }) {
  const pendek = ingatan && rapat && innerHeight < (n === 3 ? 1000 : 960) // supaya muat di layar laptop
  const JARAK = pendek ? (n === 5 ? 26 : 30) : rapat && n === 5 ? 34 : 40 // tinggi satu posisi
  const PITA = pendek ? (n === 5 ? 19 : 21) : rapat && n === 5 ? 23 : 26 // tinggi satu baris ingatan
  const ruang = useRef(null)
  const [lebar, setLebar] = useState(1000)
  useLayoutEffect(() => {
    const p = new ResizeObserver(([e]) => setLebar(e.contentRect.width))
    p.observe(ruang.current)
    return () => p.disconnect()
  }, [])

  const total = faktorial(n)
  const kecil = lebar < 600
  const KIRI = kecil ? (ingatan ? 56 : 34) : 84
  const KANAN = kecil ? 14 : 22
  const jendela = kecil && n === 5 ? 24 : total // banyak susunan yang terlihat
  const mulai = Math.floor(k / jendela) * jendela
  const kol = Math.max(kecil ? 4 : n === 5 ? 7 : 12, (lebar - KIRI - KANAN) / jendela)
  const W = KIRI + KANAN + kol * jendela
  const px = (i) => KIRI + (i - mulai + 0.5) * kol
  const py = (s) => 26 + s * JARAK
  const yC = py(n - 1) + (pendek ? 50 : 62)
  const yR = yC + (n - 1) * PITA + (pendek ? 40 : 46)
  const yS = py(n - 1) + 34
  const H = ingatan ? yR + n * PITA + 6 : yS + PITA + 6

  const jalur = useMemo(() => {
    const it = jejak.iteratif
    return Array.from({ length: n }, (_, p) => {
      let y = py(it[mulai].a.indexOf(p))
      let d = `M${KIRI} ${y}H${px(mulai)}`
      for (let i = mulai + 1; i < mulai + jendela; i++) {
        const b = py(it[i].a.indexOf(p))
        const t = (px(i - 1) + px(i)) / 2
        d += b === y ? `H${px(i)}` : `C${t} ${y} ${t} ${b} ${px(i)} ${b}`
        y = b
      }
      return `${d}H${W - KANAN}`
    })
  }, [jejak, n, W, JARAK, mulai])

  // Isi c sama dengan indeks loop pada tingkat yang sama di rekursi.
  const pitaC = useMemo(() => Array.from({ length: n - 1 }, (_, b) => {
    const e = n - 1 - b
    const nilai = jejak.iteratif.map((l, i) => isiC(l, e, i))
    const potong = []
    nilai.forEach((v, i) => { const u = potong.at(-1); if (u && u.v === v) u.akhir = i; else potong.push({ v, teks: [`${v} kali`, `${v}`], awal: i, akhir: i }) })
    return { e, potong }
  }), [jejak, n])
  const pitaR = useMemo(() => Array.from({ length: n }, (_, b) => {
    const besar = n - b
    const panjang = faktorial(besar)
    // selama heap(k) berjalan, posisi ke-k tidak ikut ditukar
    const ditahan = (i) => namaPendek(pemain?.[jejak.iteratif[i * panjang].a[besar]]?.nama ?? '')
    const arti = (i) => besar === n ? `susun ${n} pemain` : besar === 1 ? 'hitung skor' : `${namaPosisi(slot, besar).toLowerCase()} ${ditahan(i)} ditahan`
    return { besar, potong: Array.from({ length: total / panjang }, (_, i) => ({ teks: [`heap(${besar}), ${arti(i)}`, besar > 1 && besar < n && `heap(${besar}), ${ditahan(i)} ditahan`, `heap(${besar})`].filter(Boolean), awal: i * panjang, akhir: (i + 1) * panjang - 1 })) }
  }), [jejak, n, pemain, slot])
  const pitaSkor = useMemo(() => skor?.map((s, i) => ({ teks: [`${s.jumlah}`], awal: i, akhir: i, baru: s.baru })) ?? [], [skor])

  useEffect(() => {
    const r = ruang.current
    if (r.scrollWidth > r.clientWidth) r.scrollTo({ left: px(k) - r.clientWidth / 2, behavior: 'auto' })
  }, [k, kol])

  const tarik = (e) => {
    if (e.type === 'pointermove' && !e.buttons) return
    const b = e.currentTarget.getBoundingClientRect()
    pindah(mulai + Math.round((e.clientX - b.left - KIRI) / kol - 0.5))
  }
  const a = jejak.iteratif[k].a
  const potongan = (daftar, y, kelas) => daftar.map((s, i) => {
    const awal = Math.max(s.awal, mulai)
    const w = (Math.min(s.akhir, mulai + jendela - 1) - awal + 1) * kol
    if (w <= 0) return null
    const teks = s.teks.find((t) => w > t.length * 7.9 + 10)
    return (
      <g key={i} className={`pita ${kelas}`} data-saat={k >= s.awal && k <= s.akhir ? 'kini' : k > s.akhir ? 'lewat' : 'nanti'} data-rekor={s.baru || undefined}>
        <rect x={px(awal) - kol / 2 + 0.75} y={y} width={Math.max(1, w - 1.5)} height={PITA - 3} rx={Math.min(4, w / 4)} />
        {teks && <text x={px(awal) - kol / 2 + w / 2} y={y + PITA / 2 + 3}>{teks}</text>}
      </g>
    )
  })

  return (
    <div className="kepang" ref={ruang}>
      {jendela < total && <p className="kepang-bagian">Susunan {mulai + 1} sampai {mulai + jendela} dari {total}</p>}
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Diagram ${total} susunan untuk ${n} pemain. Sekarang susunan ke-${k + 1}.`} onPointerDown={tarik} onPointerMove={tarik}>
        <defs><clipPath id="sudah"><rect x="0" y="0" width={px(k)} height={H} style={{ transition: 'none' }} /></clipPath></defs>
        {Array.from({ length: n }, (_, s) => <g key={s}><line className="rel" x1={KIRI} x2={W - KANAN} y1={py(s)} y2={py(s)} /><Label y={py(s) + 5} posisi={slot?.[s]?.posisi} larik={`A[${s}]`} kecil={kecil} /></g>)}
        {jalur.map((d, p) => <path key={p} d={d} className="benang redup" stroke={WARNA_PEMAIN[p]} data-lain={(ikuti !== null && ikuti !== p) || undefined} />)}
        <g clipPath="url(#sudah)">{jalur.map((d, p) => <path key={p} d={d} className="benang" stroke={WARNA_PEMAIN[p]} data-lain={(ikuti !== null && ikuti !== p) || undefined} />)}</g>

        {!ingatan && <g className="pita-skor"><text className="nama-rel" x="0" y={yS + PITA / 2 + 3}>Skor</text>{potongan(pitaSkor, yS, 'skor')}</g>}
        {ingatan && <>
        <text className="nama-pita" x="0" y={yC - 14}>{kecil ? 'Iteratif: catatan c' : 'Iteratif: catatan c, sudah ditukar berapa kali'}</text>
        {pitaC.map((b, i) => <g key={b.e}><Label y={yC + i * PITA + 16} posisi={kecil ? `c[${b.e}]` : slot?.[b.e]?.posisi} larik={`c[${b.e}]`} kecil={kecil} />{potongan(b.potong, yC + i * PITA, 'iteratif')}</g>)}
        <text className="nama-pita" x="0" y={yR - 14}>{kecil ? 'Rekursif: pemanggilan heap' : 'Rekursif: fungsi memanggil dirinya sendiri, dari atas ke bawah'}</text>
        {pitaR.map((b, i) => <g key={b.besar}><text className="nama-rel" x="0" y={yR + i * PITA + 16}>heap({b.besar})</text>{potongan(b.potong, yR + i * PITA, 'rekursif')}</g>)}
        </>}

        <line className="jarum" x1={px(k)} x2={px(k)} y1="4" y2={py(n - 1) + (ingatan ? 24 : 20)} />
        {a.map((p, s) => (
          <g key={p} className="bulatan" style={{ transform: `translate(${px(k)}px, ${py(s)}px)` }} data-lain={(ikuti !== null && ikuti !== p) || undefined}>
            <circle r={Math.min(13, JARAK / 2 - 1)} fill={WARNA_PEMAIN[p]} /><text y="4.5" className={p === 1 ? 'muda' : undefined}>{pemain?.[p]?.nomor || p + 1}</text>
            <title>{namaPendek(pemain?.[p]?.nama ?? '')}</title>
          </g>
        ))}
      </svg>
    </div>
  )
}
