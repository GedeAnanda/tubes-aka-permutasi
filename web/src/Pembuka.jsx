import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { angka, faktorial, gerakKurang } from './bantu.js'
import { kunciGulir } from './gulir.js'

// Layar pembuka: faktorial dihitung dari 1! sampai 11! selama data dan huruf
// dimuat, lalu layarnya terbelah dan stadion terlihat.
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
      .to(q('.pembuka-angka span'), { yPercent: -110, duration: 0.6, ease: 'power4.in' })
      .to(q('.pembuka-ket'), { opacity: 0, duration: 0.3 }, '<')
      .call(() => { buka(); kunciGulir(false) }, null, '>-0.05')
      .to(q('.daun.kiri'), { xPercent: -101, duration: 1.15, ease: 'expo.inOut' }, '<')
      .to(q('.daun.kanan'), { xPercent: 101, duration: 1.15, ease: 'expo.inOut' }, '<')
      .call(() => setSelesai(true))
    return () => tl.kill()
  }, [n, siap])

  if (selesai) return null
  return (
    <div className="pembuka" ref={ref} role="status" aria-label="Memuat stadion">
      <i className="daun kiri" /><i className="daun kanan" />
      <p className="pembuka-ket" aria-hidden="true">{n} pemain</p>
      <p className="pembuka-angka" aria-hidden="true"><span>{angka(faktorial(n))}</span></p>
    </div>
  )
}
