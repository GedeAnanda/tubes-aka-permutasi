import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { gerakKurang } from './bantu.js'

gsap.registerPlugin(ScrollTrigger)
ScrollTrigger.config({ ignoreMobileResize: true })
gsap.ticker.lagSmoothing(0)

let lenis = null

// Scroll halus untuk seluruh halaman, sejalan dengan ScrollTrigger.
export function pasangGulir() {
  if (!gerakKurang()) {
    lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.95, anchors: { duration: 1.6, easing: (t) => 1 - (1 - t) ** 4 } })
    lenis.on('scroll', ScrollTrigger.update)
  }
  const raf = (t) => lenis?.raf(t * 1000)
  gsap.ticker.add(raf)
  // tinggi halaman berubah saat tabel dan grafik muncul
  let nanti
  const ukur = new ResizeObserver(() => { clearTimeout(nanti); nanti = setTimeout(() => ScrollTrigger.refresh(), 180) })
  ukur.observe(document.getElementById('root'))
  return () => { gsap.ticker.remove(raf); ukur.disconnect(); clearTimeout(nanti); lenis?.destroy(); lenis = null }
}

export const kunciGulir = (kunci) => { document.documentElement.classList.toggle('terkunci', kunci); kunci ? lenis?.stop() : lenis?.start() }

export function keGulir(tujuan, pilihan = {}) {
  if (lenis) return lenis.scrollTo(tujuan, { duration: 1.4, easing: (t) => 1 - (1 - t) ** 4, ...pilihan })
  const y = typeof tujuan === 'number' ? tujuan : document.querySelector(tujuan).getBoundingClientRect().top + scrollY
  scrollTo(0, y)
}

// Memanggil fn(kemajuan 0..1) selama bagian yang menempel (sticky) digulir.
// selalu: tetap memanggil di luar rentangnya, setiap kali halaman digulir.
export function useAdegan(ref, fn, { mulai = 'top top', akhir = 'bottom bottom', selalu = false } = {}) {
  const terbaru = useRef(fn)
  terbaru.current = fn
  const st = useRef(null)
  useEffect(() => {
    const jalan = (s) => terbaru.current(s.progress, s)
    st.current = ScrollTrigger.create({ trigger: ref.current, start: mulai, end: akhir, onUpdate: jalan, onRefresh: jalan })
    jalan(st.current)
    const luar = () => jalan(st.current)
    if (selalu) addEventListener('scroll', luar, { passive: true })
    return () => { removeEventListener('scroll', luar); st.current.kill() }
  }, [])
  return st
}

export const jepit = (x, a = 0, b = 1) => Math.min(Math.max(x, a), b)
export const lembut = (a, b, x) => { const t = jepit((x - a) / (b - a)); return t * t * (3 - 2 * t) }
export const campur = (a, b, t) => a + (b - a) * t
