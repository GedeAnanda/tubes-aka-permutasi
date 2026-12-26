import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { angka, gerakKurang, waktu } from './bantu.js'
import { HurufN, useTerlihat } from './Gerak.jsx'

const LAMA = 3.6 // detik, untuk yang paling lambat

const Bola = () => (
  <svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19" fill="#fff" /><g fill="#062f33"><path d="m20 12 7.6 5.5-2.9 8.9h-9.4l-2.9-8.9Z" /><path d="M14 2.200 20 6l6-3.800A19 19 0 0 0 14 2.200ZM1.700 15.300 7 20l-4 6.500a19 19 0 0 1-1.300-11.200ZM38.300 15.300 33 20l4 6.500a19 19 0 0 0 1.300-11.200ZM9.500 35.800 13 30.500l5 8.400a19 19 0 0 1-8.500-3.100ZM30.500 35.800 27 30.500l-5 8.400a19 19 0 0 0 8.500-3.100Z" /></g></svg>
)

// Tayangan ulang: lama kedua bola sebanding dengan waktu hasil ukur.
export default function Ulangan({ baris }) {
  const [ref, lihat] = useTerlihat(0.6)
  const [main, setMain] = useState(false)
  const bagian = useRef({})
  const b = baris.at(-1)
  const { iteratif, rekursif } = b
  const lambat = Math.max(iteratif.tercepat, rekursif.tercepat)
  const pasang = (n) => (el) => { bagian.current[n] = el }

  function putar() {
    if (gerakKurang()) return
    setMain(true)
    const tl = gsap.timeline({ onComplete: () => setMain(false) })
    for (const c of ['iteratif', 'rekursif']) {
      const lama = LAMA * (b[c].tercepat / lambat)
      const o = { u: 0 }
      const { [`lintas-${c}`]: lintas, [`bola-${c}`]: bola, [`waktu-${c}`]: jam, [`jejak-${c}`]: jejak } = bagian.current
      const jauh = lintas.clientWidth - bola.clientWidth
      const keliling = Math.PI * bola.clientWidth
      lintas.dataset.sampai = ''
      tl.to(o, {
        u: 1, duration: lama, ease: 'none',
        onUpdate: () => {
          bola.style.transform = `translateX(${o.u * jauh}px) rotate(${((o.u * jauh) / keliling) * 360}deg)`
          jejak.style.transform = `scaleX(${o.u})`
          jam.textContent = waktu(o.u * b[c].tercepat)
        },
        onComplete: () => { jam.textContent = waktu(b[c].tercepat); lintas.dataset.sampai = 'ya' },
      }, 0.3)
    }
    return tl
  }
  useEffect(() => {
    if (!lihat) return
    const tl = putar()
    return () => { tl?.kill(); setMain(false) }
  }, [lihat, b])

  const kali = (LAMA * 1e9) / lambat
  return (
    <figure className="ulangan" ref={ref}>
      <figcaption>
        <h3><HurufN teks={`Tayangan ulang, n = ${b.n}`} /></h3>
        <p>{kali >= 1 ? `Diperlambat ${angka(kali > 100 ? Math.round(kali / 10) * 10 : Math.round(kali))} kali` : 'Dipercepat'}, perbandingan waktunya asli dari hasil ukur.</p>
        <button className="tautan" onClick={putar} disabled={main}>Putar lagi</button>
      </figcaption>
      {['iteratif', 'rekursif'].map((c) => (
        <div key={c} className={`jalur ${c}`}>
          <b>{c === 'iteratif' ? 'Iteratif' : 'Rekursif'}</b>
          <div className="lintasan" ref={pasang(`lintas-${c}`)} data-sampai="ya"><i className="jejak" ref={pasang(`jejak-${c}`)} /><span className="bola" ref={pasang(`bola-${c}`)}><Bola /></span></div>
          <span className="jam tab" ref={pasang(`waktu-${c}`)}>{waktu(b[c].tercepat)}</span>
        </div>
      ))}
    </figure>
  )
}
