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

// Judul bagian: tiap baris naik dari balik garisnya sambil hurufnya melebar.
export function Judul({ baris }) {
  const [ref, lihat] = useTerlihat(0.5)
  return <h2 ref={ref} className="judul" data-lihat={lihat || undefined}>{baris.map((b, i) => <span key={b} className="baris-judul"><span style={{ '--i': i }}>{b}{i < baris.length - 1 && ' '}</span></span>)}</h2>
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
