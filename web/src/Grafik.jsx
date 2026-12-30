import { useEffect, useId, useRef, useState } from 'react'
import { unduh } from './bantu.js'
import { useTerlihat } from './Gerak.jsx'

const H = 400
const T = { atas: 34, kanan: 92, bawah: 46, kiri: 74 }

function tandaLinear(maks, min) {
  const kasar = (maks - min) / 4
  const pangkat = 10 ** Math.floor(Math.log10(kasar))
  const langkah = [1, 2, 2.5, 5, 10].find((m) => m * pangkat >= kasar) * pangkat
  const t = []
  for (let i = Math.ceil(min / langkah); i * langkah <= maks * 1.001; i++) t.push(i * langkah)
  return t
}

// seri: [{ nama, warna, bentuk: 'bulat'|'kotak'|null, putus, titik: [[x, y], ...] }]
export default function Grafik({ judul, seri, log, format, sumbuY, berkas, xMaks, xMin = 1, kendali }) {
  const id = useId()
  const svg = useRef(null)
  const [x, setX] = useState(null)
  const [ref, lihat] = useTerlihat(0.3)
  // bidang gambar mengikuti ruangnya supaya tulisannya tetap terbaca di HP
  const [W, setW] = useState(720)
  useEffect(() => {
    const p = new ResizeObserver(([e]) => { const l = e.contentRect.width; setW(l > 900 ? 1060 : l < 480 ? 460 : 720) })
    p.observe(ref.current)
    return () => p.disconnect()
  }, [])
  const semua = seri.flatMap((s) => s.titik.map((p) => p[1]))
  const bawah = log ? Math.floor(Math.log10(Math.min(...semua))) : Math.min(0, ...semua) * 1.06
  const maks = Math.max(...semua, log ? -Infinity : 0)
  const atas = log ? Math.max(Math.ceil(Math.log10(maks)), bawah + 1) : maks * 1.06
  const sx = (v) => T.kiri + ((v - xMin) / Math.max(1, xMaks - xMin)) * (W - T.kiri - T.kanan)
  const sy = (v) => H - T.bawah - (((log ? Math.log10(v) : v) - bawah) / (atas - bawah)) * (H - T.atas - T.bawah)
  const tanda = log ? Array.from({ length: atas - bawah + 1 }, (_, i) => 10 ** (bawah + i)).filter((_, i) => (atas - bawah > 7 ? i % 2 === 0 : true)) : tandaLinear(maks, bawah)
  const xs = Array.from({ length: xMaks - xMin + 1 }, (_, i) => i + xMin)

  const cari = (e) => {
    const k = svg.current.getBoundingClientRect()
    const v = Math.round(xMin + ((((e.clientX - k.left) / k.width) * W - T.kiri) / (W - T.kiri - T.kanan)) * (xMaks - xMin))
    setX(Math.min(Math.max(v, xMin), xMaks))
  }
  const tombol = (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    setX((v) => Math.min(Math.max((v ?? xMin) + (v === null ? 0 : e.key === 'ArrowRight' ? 1 : -1), xMin), xMaks))
  }
  const isiTip = x === null ? [] : seri.map((s) => [s, s.titik.find((p) => p[0] === x)]).filter(([, p]) => p)

  // label di ujung garis, digeser kalau terlalu rapat
  const ujung = seri.filter((s) => s.titik.length).map((s) => ({ s, x: sx(s.titik.at(-1)[0]), y: sy(s.titik.at(-1)[1]) })).sort((a, b) => a.y - b.y)
  for (let i = 1; i < ujung.length; i++) ujung[i].ly = Math.max(ujung[i].y, (ujung[i - 1].ly ?? ujung[i - 1].y) + 20)
  const lebih = ujung.length ? Math.max(0, (ujung.at(-1).ly ?? ujung.at(-1).y) - (H - T.bawah - 4)) : 0

  async function simpan() {
    const salinan = svg.current.cloneNode(true)
    salinan.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
    salinan.setAttribute('width', W * 2)
    salinan.setAttribute('height', (H + 40) * 2)
    salinan.setAttribute('viewBox', `0 -40 ${W} ${H + 40}`)
    const asli = [...svg.current.querySelectorAll('*')]
    ;[...salinan.querySelectorAll('*')].forEach((el, i) => {
      const g = asli[i] && getComputedStyle(asli[i])
      if (g) for (const p of ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'font-size', 'font-weight', 'text-anchor']) el.style.setProperty(p, g.getPropertyValue(p))
      if (el.tagName === 'text') el.style.fontFamily = 'Arial, sans-serif'
    })
    salinan.querySelector('.arah').remove() // garis bantu kursor, dibuang setelah gaya tersalin
    const teks = document.createElementNS('http://www.w3.org/2000/svg', 'text')
    teks.textContent = judul
    teks.setAttribute('x', 12)
    teks.setAttribute('y', -14)
    teks.setAttribute('style', 'font:700 17px Arial,sans-serif;fill:#10261a')
    salinan.append(teks)
    const g = new Image()
    g.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(salinan))}`
    await g.decode()
    const k = document.createElement('canvas')
    k.width = W * 2
    k.height = (H + 40) * 2
    const c = k.getContext('2d')
    c.fillStyle = '#fff'
    c.fillRect(0, 0, k.width, k.height)
    c.drawImage(g, 0, 0)
    k.toBlob((b) => unduh(berkas, b))
  }

  return (
    <figure className="grafik" ref={ref} data-lihat={lihat || undefined}>
      <figcaption><h3 id={id}>{judul}</h3><button className="tautan" onClick={simpan}>Unduh PNG</button></figcaption>
      <div className="grafik-atas">{kendali}{seri.length > 1 && <ul className="legenda">{seri.map((s) => (
        <li key={s.nama}><svg width="30" height="12" aria-hidden="true"><path d="M0 6h30" className={`garis ${s.kelas}`} strokeDasharray={s.putus} />{s.bentuk === 'bulat' && <circle cx="15" cy="6" r="4.5" className={`titik ${s.kelas}`} />}{s.bentuk === 'kotak' && <rect x="10.5" y="1.5" width="9" height="9" className={`titik ${s.kelas}`} />}</svg>{s.nama}</li>
      ))}</ul>}</div>
      <div className="bidang">
        <svg ref={svg} viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby={id} tabIndex="0" onPointerMove={cari} onPointerDown={cari} onPointerLeave={() => setX(null)} onKeyDown={tombol} onBlur={() => setX(null)}>
          {tanda.map((v) => <g key={v}><line className={v === 0 && bawah < 0 ? 'kisi nol' : 'kisi'} x1={T.kiri} x2={W - T.kanan} y1={sy(v)} y2={sy(v)} /><text className="tanda" x={T.kiri - 10} y={sy(v) + 4} textAnchor="end">{format(v)}</text></g>)}
          {xs.map((v) => <text key={v} className="tanda" x={sx(v)} y={H - T.bawah + 20} textAnchor="middle">{v}</text>)}
          <text className="nama-sumbu" x={(T.kiri + W - T.kanan) / 2} y={H - 6} textAnchor="middle">Jumlah pemain (n)</text>
          <text className="nama-sumbu" x={4} y={14}>{sumbuY}</text>
          <line className="arah" x1={sx(x ?? xMin)} x2={sx(x ?? xMin)} y1={T.atas} y2={H - T.bawah} style={{ opacity: x === null ? 0 : 1 }} />
          {seri.map((s) => <g key={s.nama} className="gambar-garis">
            <polyline className={`garis ${s.kelas}`} strokeDasharray={s.putus} points={s.titik.map(([a, b]) => `${sx(a)},${sy(b)}`).join(' ')} />
            {s.bentuk && s.titik.map(([a, b]) => s.bentuk === 'bulat'
              ? <circle key={a} className={`titik ${s.kelas}`} cx={sx(a)} cy={sy(b)} r={a === x ? 6.5 : 4.5} />
              : <rect key={a} className={`titik ${s.kelas}`} x={sx(a) - (a === x ? 6 : 4.2)} y={sy(b) - (a === x ? 6 : 4.2)} width={a === x ? 12 : 8.4} height={a === x ? 12 : 8.4} />)}
          </g>)}
          {ujung.map((u) => <text key={u.s.nama} className="ujung" x={u.x + 12} y={(u.ly ?? u.y) - lebih + 4}>{u.s.pendek ?? u.s.nama}</text>)}
        </svg>
        {isiTip.length > 0 && (
          <div className="tip" style={{ left: `${(sx(x) / W) * 100}%`, transform: `translateX(${x > (xMin + xMaks) / 2 ? 'calc(-100% - 14px)' : '14px'})` }}>
            <b>n = {x}</b>
            {isiTip.map(([s, p]) => <div key={s.nama}><i className={s.kelas} />{s.nama}<span className="tab">{format(p[1])}</span></div>)}
          </div>
        )}
      </div>
    </figure>
  )
}
