import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import gsap from 'gsap'
import { angka, faktorial, gerakKurang, waktu } from './bantu.js'
import { Hitung, Tombol, useTerlihat } from './Gerak.jsx'
import { panggung } from './lapangan3d.js'

const LAMA = 5 // detik, untuk yang paling lambat
const NAMA = { iteratif: 'Iteratif', rekursif: 'Rekursif' }
const bulat = (v) => `${Math.round(v)}`
const dengar = (f) => { panggung.pendengar.add(f); return () => panggung.pendengar.delete(f) }
const SERI = 0.02 // beda di bawah 2% dihitung seri, sama dengan papan skor

const Bola = () => (
  <svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19" fill="#fff" /><g fill="#062f33"><path d="m20 12 7.6 5.5-2.9 8.9h-9.4l-2.9-8.9Z" /><path d="M14 2.200 20 6l6-3.800A19 19 0 0 0 14 2.200ZM1.700 15.300 7 20l-4 6.500a19 19 0 0 1-1.300-11.200ZM38.300 15.300 33 20l4 6.500a19 19 0 0 0 1.300-11.200ZM9.500 35.800 13 30.500l5 8.400a19 19 0 0 1-8.500-3.100ZM30.500 35.800 27 30.500l-5 8.400a19 19 0 0 0 8.500-3.100Z" /></g></svg>
)

// Papan skor: berapa ukuran n yang dimenangkan tiap cara, lalu tayangan ulang
// ukuran terbesar. Lama kedua bola sebanding dengan waktu hasil ukur. Balapannya
// berlangsung di stadion 3D; tanpa WebGL, bola menggelinding di dua lintasan datar.
export default function PapanSkor({ baris, menang, berjalan }) {
  const [ref, lihat] = useTerlihat(0.45)
  const [main, setMain] = useState(false)
  const bagian = useRef({})
  const b = baris.at(-1)
  const lap = useSyncExternalStore(dengar, () => panggung.lap)
  const arena = useRef(null)
  const lambat = b && Math.max(b.iteratif.tercepat, b.rekursif.tercepat)
  const pasang = (n) => (el) => { bagian.current[n] = el }

  // kanvas stadion dipinjam selama panel ini dekat dengan layar
  useEffect(() => {
    if (!lap) return
    const p = new IntersectionObserver(([e]) => (e.isIntersecting ? lap.pinjam(arena.current) : lap.kembalikan()), { rootMargin: '70% 0px' })
    p.observe(arena.current)
    return () => { p.disconnect(); lap.kembalikan() }
  }, [lap])

  function putar3d() {
    const juara = Math.abs(b.rekursif.tercepat / b.iteratif.tercepat - 1) < SERI ? null : b.iteratif.tercepat < b.rekursif.tercepat ? 'iteratif' : 'rekursif'
    const total = faktorial(b.n)
    lap.tahan = false
    if (gerakKurang()) {
      for (const c of ['iteratif', 'rekursif']) lap.setPelari(c, 1)
      return lap.setBabak('usai', juara)
    }
    setMain(true)
    const tl = gsap.timeline({ onComplete: () => setMain(false) })
    tl.call(() => { for (const c of ['iteratif', 'rekursif']) { lap.setPelari(c, 0); bagian.current[`waktu-${c}`].textContent = waktu(0) } lap.setBabak('siap'); lap.hitungLomba(`N ${b.n}`) }, null, 0)
    tl.call(() => lap.setBabak('lari'), null, 1.1)
    let lalu = 0
    for (const c of ['iteratif', 'rekursif']) {
      const o = { u: 0 }
      const jam = bagian.current[`waktu-${c}`]
      tl.to(o, {
        u: 1, duration: LAMA * (b[c].tercepat / lambat), ease: 'none',
        onUpdate: () => {
          lap.setPelari(c, o.u)
          jam.textContent = waktu(o.u * b[c].tercepat)
          // tribun menghitung susunan yang sudah dicoba oleh yang terdepan
          if (c === (juara ?? 'iteratif') && performance.now() - lalu > 70) { lalu = performance.now(); lap.hitungLomba(angka(Math.floor(o.u * total))) }
        },
        onComplete: () => { jam.textContent = waktu(b[c].tercepat) },
      }, 1.2)
    }
    tl.call(() => lap.setBabak('usai', juara), null, 1.2 + LAMA + 0.05)
    tl.to({}, { duration: 1.6 })
    return tl
  }

  function putar() {
    if (!b) return
    if (lap) return putar3d()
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
          jejak.style.transform = `translateX(${(o.u - 1) * jauh}px)`
          jam.textContent = waktu(o.u * b[c].tercepat)
        },
        onComplete: () => { jam.textContent = waktu(b[c].tercepat); lintas.dataset.sampai = 'ya' },
      }, 0.3)
    }
    return tl
  }
  useEffect(() => {
    // stadion berhenti digambar selama Go mengukur, supaya hasilnya tidak terganggu
    panggung.mengukur = berjalan
    if (lap) lap.tahan = berjalan
    if (berjalan && lap) {
      for (const c of ['iteratif', 'rekursif']) lap.setPelari(c, 0)
      lap.setBabak('siap')
      lap.hitungLomba('KICKOFF')
    }
    if (!lihat || berjalan) return
    if (!b) { lap?.hitungLomba('KICKOFF'); return }
    const tl = putar()
    return () => { tl?.kill?.(); setMain(false) }
  }, [lihat, b, berjalan, lap])

  const kali = b && (LAMA * 1e9) / lambat
  return (
    <figure className="skor-papan" ref={ref}>
      <div className="skor-atas" role="img" aria-label={b ? `Iteratif lebih cepat di ${menang.iteratif} ukuran, rekursif di ${menang.rekursif}, seri ${menang.seri}` : 'Belum ada pengukuran'}>
        <span className="iteratif">Iteratif</span>
        <b><Hitung nilai={menang.iteratif} format={bulat} lama={0.6} /><i>–</i><Hitung nilai={menang.rekursif} format={bulat} lama={0.6} /></b>
        <span className="rekursif">Rekursif</span>
      </div>
      {lap && <>
        <div className="arena" ref={arena} role="img" aria-label="Balapan dua bola di stadion 3D, lamanya sebanding dengan waktu hasil ukur." />
        <div className="jam-adu">
          {['iteratif', 'rekursif'].map((c) => <p key={c} className={c}><span>{NAMA[c]}{b ? `, n = ${b.n}` : ''}</span><b ref={pasang(`waktu-${c}`)}>{b ? waktu(b[c].tercepat) : '–'}</b></p>)}
        </div>
      </>}
      {!lap && <div className="lapangan-adu">
        {['iteratif', 'rekursif'].map((c) => (
          <div key={c} className={`jalur ${c}`}>
            <div className="lintasan" ref={pasang(`lintas-${c}`)} data-sampai={b ? 'ya' : ''}><i className="jejak" ref={pasang(`jejak-${c}`)} /><span className="bola" ref={pasang(`bola-${c}`)}><Bola /></span></div>
            <p><span>{NAMA[c]}</span><b className="tab" ref={pasang(`waktu-${c}`)}>{b ? waktu(b[c].tercepat) : '–'}</b></p>
          </div>
        ))}
      </div>}
      <figcaption>
        <p>{b
          ? `Skor dihitung dari ukuran n yang lebih cepat${menang.seri ? `, ${menang.seri} seri karena bedanya di bawah 2%` : ''}. Bola memutar ulang n = ${b.n}, ${kali >= 1 ? `diperlambat ${angka(kali > 100 ? Math.round(kali / 10) * 10 : Math.round(kali))} kali` : 'dipercepat'}.`
          : berjalan ? 'Kickoff. Skor masuk begitu satu ukuran n selesai diukur.' : 'Belum ada pertandingan. Tekan “Mulai adu cepat”, skor dan grafiknya terisi sambil jalan.'}</p>
        {b && !berjalan && <Tombol type="button" onClick={putar} disabled={main}>Putar lagi</Tombol>}
      </figcaption>
    </figure>
  )
}
