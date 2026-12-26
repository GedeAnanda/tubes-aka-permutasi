import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { angka, faktorial, gerakKurang } from './bantu.js'
import { kunciGulir } from './gulir.js'

// Layar pembuka: faktorial dihitung dari 1! sampai 11! selama data dan huruf
// dimuat, lalu layarnya terangkat dan stadion terlihat.
export default function Pembuka({ siap, buka }) {
  const ref = useRef(null)
  const [n, setN] = useState(1)
  const [selesai, setSelesai] = useState(false)

  useEffect(() => {
    if (gerakKurang()) { setN(11); return }
    kunciGulir(true)
    scrollTo(0, 0)
    const t = setInterval(() => setN((x) => { if (x >= 11) { clearInterval(t); return x } return x + 1 }), 105)
    return () => { clearInterval(t); kunciGulir(false) }
  }, [])

  useEffect(() => {
    if (n < 11 || !siap) return
    if (gerakKurang()) { buka(); setSelesai(true); return }
    const q = gsap.utils.selector(ref)
    const tl = gsap.timeline({ delay: 0.25 })
      .to(q('p'), { y: -40, opacity: 0, duration: 0.45, stagger: 0.05, ease: 'power3.in' })
      .call(() => { buka(); kunciGulir(false) }, null, '>-0.1')
      .to(ref.current, { clipPath: 'inset(0% 0% 100% 0% round 0px 0px 48px 48px)', duration: 1.2, ease: 'expo.inOut' }, '<')
      .call(() => setSelesai(true))
    return () => tl.kill()
  }, [n, siap])

  if (selesai) return null
  return (
    <div className="pembuka" ref={ref} role="status" aria-label="Memuat stadion">
      <p className="pembuka-angka tab" aria-hidden="true">{angka(faktorial(n))}</p>
      <p className="pembuka-ket" aria-hidden="true">susunan untuk {n} pemain</p>
    </div>
  )
}
