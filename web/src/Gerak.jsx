import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { gerakKurang } from './bantu.js'

// true sekali elemen masuk layar.
export function useTerlihat(batas = 0.35) {
  const ref = useRef(null)
  const [lihat, setLihat] = useState(false)
  useEffect(() => {
    const p = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setLihat(true); p.disconnect() } }, { threshold: batas })
    p.observe(ref.current)
    return () => p.disconnect()
  }, [batas])
  return [ref, lihat]
}

// true selama elemen ada di layar.
export function useDiLayar(batas = 0.35) {
  const ref = useRef(null)
  const [ada, setAda] = useState(false)
  useEffect(() => {
    const p = new IntersectionObserver(([e]) => setAda(e.isIntersecting), { threshold: batas })
    p.observe(ref.current)
    return () => p.disconnect()
  }, [batas])
  return [ref, ada]
}

// Judul: huruf naik satu per satu dari balik garisnya. Bagian {teks, asli:true}
// tidak dikapitalkan, dipakai untuk rumus.
export function Judul({ baris, sebagai: T = 'h2', buka, kelas = '' }) {
  const [ref, lihat] = useTerlihat(0.4)
  let ke = 0
  const rapi = baris.map((b) => [b].flat().map((x) => (typeof x === 'string' ? { teks: x } : x)))
  return (
    <T ref={ref} className={`judul ${kelas}`} data-lihat={(buka ?? lihat) || undefined} aria-label={rapi.map((b) => b.map((x) => x.teks).join(' ')).join(' ')}>
      {rapi.map((b, i) => (
        <span key={i} className="baris-judul" aria-hidden="true">
          {b.flatMap((x, j) => x.teks.split(' ').map((kata, m) => (
            <span key={`${j}-${m}`} className={x.asli ? 'kata asli' : 'kata'}>{[...kata].map((h, l) => <i key={l} style={{ '--i': ke++ }}>{h}</i>)}</span>
          )))}
        </span>
      ))}
    </T>
  )
}

// Judul kecil ditulis kapital, tetapi variabel n tetap huruf kecil.
export const HurufN = ({ teks }) => teks.split(/\b(n)\b/).map((x, i) => (i % 2 ? <span key={i} className="asli">{x}</span> : x))

// Isi yang masuk bergiliran. Urutannya lewat ke.
export function Muncul({ sebagai: T = 'div', ke = 0, className = '', ...sisa }) {
  const [ref, lihat] = useTerlihat(0.15)
  return <T ref={ref} className={`muncul ${className}`} data-lihat={lihat || undefined} style={{ '--i': ke }} {...sisa} />
}

// Tombol dengan tulisan yang berganti dari bawah saat disentuh kursor.
export function Tombol({ children, kelas = '', ...sisa }) {
  return <button className={`tombol ${kelas}`} {...sisa}><span data-teks={children}><b>{children}</b></span></button>
}

// Angka yang menghitung naik ke nilainya.
export function Hitung({ nilai, format, lama = 1 }) {
  const ref = useRef(null)
  const dari = useRef(0)
  useEffect(() => {
    if (gerakKurang()) { ref.current.textContent = format(nilai); return }
    const o = { v: dari.current }
    const g = gsap.to(o, { v: nilai, duration: lama, ease: 'power3.out', onUpdate: () => { dari.current = o.v; ref.current.textContent = format(o.v) }, onComplete: () => { ref.current.textContent = format(nilai) } })
    return () => g.kill()
  }, [nilai])
  return <span ref={ref} className="tab">{format(nilai)}</span>
}
