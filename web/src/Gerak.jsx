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

// Menjalankan f sekali: saat browser senggang setelah halaman terbuka, atau
// begitu elemennya mendekati layar. Dipakai untuk menyiapkan adegan 3D.
export function sebelumTerlihat(el, tunda, f) {
  let sudah = false
  let id = 0
  const jalan = () => { if (sudah) return; batal(); f() }
  const p = new IntersectionObserver(([e]) => { if (e.isIntersecting) jalan() }, { rootMargin: '160% 0px' })
  const t = setTimeout(() => { if (window.requestIdleCallback) id = requestIdleCallback(jalan, { timeout: 1500 }); else jalan() }, tunda)
  const batal = () => { sudah = true; p.disconnect(); clearTimeout(t); if (id) cancelIdleCallback(id) }
  p.observe(el)
  return batal
}

// Judul: kata naik satu per satu dari balik garisnya.
export function Judul({ teks, sebagai: T = 'h2', buka, kelas = '' }) {
  const [ref, lihat] = useTerlihat(0.4)
  return (
    <T ref={ref} className={`judul ${kelas}`} data-lihat={(buka ?? lihat) || undefined} aria-label={teks}>
      {teks.split(' ').map((kata, i) => <span key={i} className="kata" aria-hidden="true"><i style={{ '--i': i }}>{kata}</i>{' '}</span>)}
    </T>
  )
}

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
