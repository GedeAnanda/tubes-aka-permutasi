import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ambil, angka, faktorial, gerakKurang, namaPendek } from './bantu.js'
import { Judul, Muncul, Tombol, useTerlihat } from './Gerak.jsx'
import { jepit, keGulir, useAdegan } from './gulir.js'
import Kepang, { WARNA_PEMAIN } from './Kepang.jsx'
import { Segmen } from './Pilihan.jsx'

const KATA = /(\/\/.*)|\b(func|return|for|if|else|int|make)\b|\b(PermutasiIteratif|PermutasiRekursif|heap|kunjungi)\b(?=\()|\b(\d+)\b/g

function Warnai({ teks }) {
  const hasil = []
  let akhir = 0
  for (const m of teks.matchAll(KATA)) {
    hasil.push(teks.slice(akhir, m.index), <span key={m.index} className={m[1] ? 'k-komen' : m[2] ? 'k-kunci' : m[3] ? 'k-fungsi' : 'k-angka'}>{m[0]}</span>)
    akhir = m.index + m[0].length
  }
  return <>{hasil}{teks.slice(akhir)}</>
}

function Kode({ teks, sorot, berkas }) {
  const baris = useMemo(() => {
    const b = teks.split('\n')
    return b.slice(b.findIndex((x) => x.startsWith('func')))
  }, [teks])
  return (
    <figure className="kode">
      <figcaption>algoritma/{berkas}</figcaption>
      <pre tabIndex="0" aria-label={`Kode ${berkas}`}><code>
        {baris.map((b, i) => <span key={i} className="baris" data-sorot={sorot.some((s) => (s.startsWith('\t') ? b === s : b.includes(s))) || undefined}><Warnai teks={b.replaceAll('\t', '  ') || ' '} />{'\n'}</span>)}
      </code></pre>
    </figure>
  )
}

// Kaus yang bergeser ke tempat barunya setiap kali susunan berubah.
function Kaus({ a, pemain, slot, tukar, ikuti, setIkuti }) {
  const ruang = useRef(null)
  const lama = useRef({})
  useLayoutEffect(() => {
    const baru = {}
    for (const el of ruang.current.querySelectorAll('[data-p]')) {
      const x = el.offsetLeft
      const p = el.dataset.p
      baru[p] = x
      const beda = (lama.current[p] ?? x) - x
      if (beda && !gerakKurang()) {
        el.animate([{ transform: `translateX(${beda}px)` }, { transform: `translate(${beda / 2}px, ${beda > 0 ? -18 : 18}px)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.3,0,.2,1)' })
      }
    }
    lama.current = baru
  }, [a])
  return (
    <ol className="kaus" ref={ruang}>
      {a.map((p, s) => (
        <li key={p} data-p={p} data-tukar={tukar?.includes(s) || undefined} data-lain={(ikuti !== null && ikuti !== p) || undefined}>
          <button onClick={() => setIkuti(ikuti === p ? null : p)} aria-pressed={ikuti === p} title="Ikuti garis pemain ini">
            <svg viewBox="0 0 64 60" aria-hidden="true"><path d="M22 4 4 13l7 15 7-3v31h28V25l7 3 7-15-18-9c-2 5-6 7-10 7S24 9 22 4Z" fill={WARNA_PEMAIN[p]} /><text x="32" y="42" className={p === 1 ? 'muda' : undefined}>{pemain?.[p]?.nomor || p + 1}</text></svg>
            <b>{namaPendek(pemain?.[p]?.nama ?? `Pemain ${p + 1}`)}</b>
            <span>di {slot?.[s]?.posisi ?? '…'} <code>A[{s}]</code></span>
          </button>
        </li>
      ))}
    </ol>
  )
}

function cerita(l, i) {
  switch (l.jenis) {
    case 'tukar': return <li key={i} className="tukar">Tukar <code>A[{l.x}]</code> dengan <code>A[{l.y}]</code></li>
    case 'reset': return <li key={i}><code>c[{l.x}]</code> sudah {l.y}, kembali ke 0, lanjut ke i = {l.x + 1}</li>
    case 'panggil': return <li key={i}>Panggil <code>heap({l.x})</code></li>
    default: return <li key={i}><code>heap({l.x})</code> selesai</li>
  }
}

// Di layar besar diagramnya menempel dan gulir halaman menjadi jarumnya.
const MENEMPEL = '(min-width: 901px) and (min-height: 740px) and (prefers-reduced-motion: no-preference)'
const AWAL = 0.05
const AKHIR = 0.93

export default function CaraKerja({ info, tim }) {
  const [n, setN] = useState(4)
  const [jejak, setJejak] = useState(null)
  const [k, setK] = useState(0)
  const [main, setMain] = useState(false)
  const [ikuti, setIkuti] = useState(null)
  const [ref, lihat] = useTerlihat(0.4)
  const luar = useRef(null)
  const [tempel, setTempel] = useState(() => matchMedia(MENEMPEL).matches)
  useEffect(() => {
    const m = matchMedia(MENEMPEL)
    const ubah = () => { setMain(false); setTempel(m.matches) }
    m.addEventListener('change', ubah)
    return () => m.removeEventListener('change', ubah)
  }, [])

  useEffect(() => {
    let batal = false
    setMain(false)
    setIkuti(null)
    ambil('jejak', { n }).then((j) => { if (!batal) { setJejak(j); setK(0) } }).catch(() => {})
    return () => { batal = true }
  }, [n])

  const total = jejak?.iteratif.length ?? 1
  const dariGulir = (P) => jepit(Math.floor(((P - AWAL) / (AKHIR - AWAL)) * total), 0, total - 1)
  const adegan = useAdegan(luar, (P) => { if (tempel) setK(dariGulir(P)) })
  const tujuan = (x) => { const { start, end } = adegan.current; return start + (AWAL + ((x + 0.5) / total) * (AKHIR - AWAL)) * (end - start) }
  useEffect(() => { if (tempel && adegan.current) setK(dariGulir(adegan.current.progress)) }, [tempel, total])

  // tombol putar menggulir halaman; sentuhan pengguna menghentikannya
  useEffect(() => {
    if (!main || !tempel) return
    keGulir(tujuan(total - 1), { duration: ((total - 1 - k) * { 3: 900, 4: 520, 5: 170 }[n]) / 1000 + 0.2, easing: (t) => t, onComplete: () => setMain(false) })
    const berhenti = () => setMain(false)
    addEventListener('wheel', berhenti, { passive: true })
    addEventListener('touchstart', berhenti, { passive: true })
    return () => { removeEventListener('wheel', berhenti); removeEventListener('touchstart', berhenti) }
  }, [main, tempel])

  useEffect(() => {
    if (!main || tempel) return
    if (k >= total - 1) { setMain(false); return }
    const t = setTimeout(() => setK(k + 1), { 3: 900, 4: 620, 5: 190 }[n])
    return () => clearTimeout(t)
  }, [main, k, total, tempel])

  // diputar sendiri sekali, begitu diagramnya terlihat
  const siap = !!jejak
  useEffect(() => { if (lihat && siap && !tempel && !gerakKurang()) setMain(true) }, [lihat, siap])

  const it = jejak?.iteratif[k]
  const re = jejak?.rekursif[k]
  const tukar = it?.langkah?.find((l) => l.jenis === 'tukar')
  const pindah = (x) => {
    const y = jepit(x, 0, total - 1)
    setMain(false)
    if (tempel) keGulir(tujuan(y), { immediate: true })
    else setK(y)
  }
  function putar() {
    if (main) { if (tempel) keGulir(scrollY, { immediate: true }); setMain(false); return }
    if (k >= total - 1) pindah(0)
    setMain(true)
  }

  const sorotIt = [k === 0 ? '\tkunjungi(a)' : '\t\t\tkunjungi(a)']
  const sorotRe = ['\t\tkunjungi(a)', 'return']
  if (tukar) {
    sorotIt.push(tukar.y % 2 ? 'a[c[i]], a[i] =' : 'a[0], a[i] =')
    sorotRe.push((tukar.y + 1) % 2 ? 'a[0], a[k-1] =' : 'a[i], a[k-1] =')
  }
  if (it?.langkah?.some((l) => l.jenis === 'reset')) sorotIt.push('c[i] = 0')

  return (
    <section className="cara-kerja" id="cara-kerja">
      <div className="isi">
        <div className="kepala">
          <Judul baris={['Satu kali tukar,', 'satu susunan baru']} />
          <Muncul sebagai="p" ke={2}>Itulah Heap’s algorithm. Setiap garis di bawah adalah satu pemain, dan setiap persilangan adalah satu pertukaran. Versi iteratif mengingat posisinya lewat larik <code>c</code>, versi rekursif lewat tumpukan pemanggilan fungsi. Lihat kolomnya: potongannya sama persis.</Muncul>
        </div>
      </div>

      <div className="peraga-luar" ref={luar}>
        <div className="peraga">
          <div className="pemutar" ref={ref}>
            <Segmen judul="Banyak pemain" nilai={n} ubah={setN} pilihan={[[3, '3'], [4, '4'], [5, '5']]} />
            <div className="tombol-putar">
              <Tombol onClick={() => pindah(k - 1)} disabled={k === 0}>Mundur</Tombol>
              <Tombol kelas="gelap" onClick={putar}>{main ? 'Jeda' : k >= total - 1 ? 'Putar ulang' : 'Putar'}</Tombol>
              <Tombol onClick={() => pindah(k + 1)} disabled={k >= total - 1}>Maju</Tombol>
            </div>
            <div className="geser">
              <label htmlFor="ke">Susunan ke-<b className="tab">{k + 1}</b> dari {angka(faktorial(n))}</label>
              <input id="ke" type="range" min="0" max={total - 1} value={k} onChange={(e) => pindah(+e.target.value)} style={{ '--isi': total > 1 ? k / (total - 1) : 0 }} />
            </div>
          </div>
          {it && re && (
            <>
              <Kaus key={n} a={it.a} pemain={tim?.pemain} slot={tim?.slot} tukar={tukar && [tukar.x, tukar.y]} ikuti={ikuti} setIkuti={setIkuti} />
              {total === faktorial(n) && <Kepang jejak={jejak} n={n} k={k} pindah={pindah} pemain={tim?.pemain} slot={tim?.slot} ikuti={ikuti} rapat={tempel && n === 5} />}
            </>
          )}
        </div>
      </div>

      {it && re && (
        <div className="isi sesudah">
          <div className="dua">
            <Muncul sebagai="article" className="sisi iteratif">
              <h3>Iteratif</h3>
              <ol className="cerita" data-lenis-prevent>{it.langkah?.map(cerita) ?? <li>Mulai dari urutan awal, belum ada yang ditukar</li>}</ol>
              {info && <Kode teks={info.kode.iteratif} berkas="iteratif.go" sorot={sorotIt} />}
            </Muncul>
            <Muncul sebagai="article" className="sisi rekursif" ke={2}>
              <h3>Rekursif</h3>
              <ol className="cerita" data-lenis-prevent>{re.langkah?.map(cerita)}</ol>
              {info && <Kode teks={info.kode.rekursif} berkas="rekursif.go" sorot={sorotRe} />}
            </Muncul>
          </div>
        </div>
      )}
    </section>
  )
}
