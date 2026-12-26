import { useEffect, useRef, useState } from 'react'
import { angka, faktorial, gerakKurang } from './bantu.js'
import { useTerlihat } from './Gerak.jsx'

const KURSI = 80000

// Setiap oval satu stadion berisi 80.000 kursi, setiap kursi satu susunan.
export default function Ledakan() {
  const [n, setN] = useState(11)
  const kanvas = useRef(null)
  const [ref, lihat] = useTerlihat(0.3)
  const [lebar, setLebar] = useState(0)
  useEffect(() => {
    const p = new ResizeObserver(([e]) => setLebar(Math.round(e.contentRect.width)))
    p.observe(kanvas.current.parentElement)
    return () => p.disconnect()
  }, [])
  const stadion = faktorial(n) / KURSI
  const banyak = Math.ceil(stadion)

  useEffect(() => {
    if (!lihat || !lebar) return
    const k = kanvas.current
    const rapat = Math.min(devicePixelRatio, 2)
    const tinggi = lebar < 600 ? 300 : 360
    k.width = lebar * rapat
    k.height = tinggi * rapat
    k.style.height = `${tinggi}px`
    const c = k.getContext('2d')
    c.scale(rapat, rapat)
    // sel 1,4 : 1 yang memenuhi bidang
    let kolom = Math.max(1, Math.ceil(Math.sqrt((banyak * lebar) / tinggi / 1.4)))
    while (Math.ceil(banyak / kolom) * (lebar / kolom / 1.4) > tinggi) kolom++
    const w = lebar / kolom
    const h = w / 1.4
    const satu = (i) => {
      const isi = Math.min(1, stadion - i)
      const x = (i % kolom) * w + w / 2
      const y = Math.floor(i / kolom) * h + h / 2
      if (w < 7) {
        c.fillStyle = '#ffcf3f'
        c.fillRect(x - w * 0.36, y - h * 0.34, w * 0.72, h * 0.68)
        return
      }
      const oval = (s) => { c.beginPath(); c.ellipse(x, y, (w / 2) * s, (h / 2) * s, 0, 0, 7) }
      oval(0.9); c.fillStyle = '#ffffff22'; c.fill()
      c.beginPath(); c.moveTo(x, y); c.ellipse(x, y, w * 0.45, h * 0.45, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * isi); c.closePath()
      c.fillStyle = '#ffcf3f'; c.fill()
      oval(0.5); c.fillStyle = '#1c9450'; c.fill()
    }
    if (gerakKurang()) { for (let i = 0; i < banyak; i++) satu(i); return }
    let sudah = 0
    let bingkai
    const mulai = performance.now()
    const langkah = (t) => {
      const u = Math.min(1, Math.max(0, (t - mulai) / 1100))
      const sampai = Math.max(1, Math.round(banyak * u ** 3))
      for (; sudah < sampai; sudah++) satu(sudah)
      if (u < 1) bingkai = requestAnimationFrame(langkah)
    }
    bingkai = requestAnimationFrame(langkah)
    return () => cancelAnimationFrame(bingkai)
  }, [n, lihat, lebar])

  return (
    <div className="ledakan" ref={ref}>
      <div className="ledakan-atas">
        <h3><b className="tab">{stadion < 1 ? angka(faktorial(n)) : angka(banyak)}</b> {stadion < 1 ? 'kursi' : 'stadion'} untuk {n} pemain</h3>
        <div className="geser">
          <label htmlFor="ledak">Banyak pemain, n = <b className="tab">{n}</b></label>
          <input id="ledak" type="range" min="7" max="13" value={n} onChange={(e) => setN(+e.target.value)} style={{ '--isi': (n - 7) / 6 }} />
        </div>
      </div>
      <div className="ledakan-bidang"><canvas ref={kanvas} role="img" aria-label={`${angka(banyak)} stadion berisi 80.000 kursi`} /></div>
      <p>Bayangkan satu susunan adalah satu penonton. {n}! = {angka(faktorial(n))}, dan satu oval adalah stadion berisi 80.000 kursi. Tambah satu pemain dan jumlah stadionnya naik {n + 1} kali.</p>
    </div>
  )
}
