import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ambil, angka, faktorial, gerakKurang, namaPendek, namaPosisi } from './bantu.js'
import { Judul, Muncul, sebelumTerlihat, Tombol, useTerlihat } from './Gerak.jsx'
import { jepit, keGulir, useAdegan } from './gulir.js'
import Kepang, { WARNA_PEMAIN } from './Kepang.jsx'
import { kalimat, langkahIteratif, langkahRekursif } from './langkah.js'
import { Balok, Hasil, Lembar } from './Lembar.jsx'
import { Segmen } from './Pilihan.jsx'
import Pseudo from './Pseudo.jsx'
import Telusur from './Telusur.jsx'
import { Tukar3D } from './tukar3d.js'

const KATA = /(\/\/.*)|\b(func|return|for|if|else|int|make)\b|\b(PermutasiIteratif|PermutasiRekursif|heap)\b(?=\()|\b(\d+)\b/g

function Warnai({ teks }) {
  const hasil = []
  let akhir = 0
  for (const m of teks.matchAll(KATA)) {
    hasil.push(teks.slice(akhir, m.index), <span key={m.index} className={m[1] ? 'k-komen' : m[2] ? 'k-kunci' : m[3] ? 'k-fungsi' : 'k-angka'}>{m[0]}</span>)
    akhir = m.index + m[0].length
  }
  return <>{hasil}{teks.slice(akhir)}</>
}

function Kode({ nama, teks, berkas }) {
  const baris = teks.split('\n')
  return (
    <figure className="kode">
      <figcaption><h3>{nama}</h3><span>algoritma/{berkas}</span></figcaption>
      <pre tabIndex="0" aria-label={`Kode ${berkas}`}><code>
        {baris.slice(baris.findIndex((x) => x.startsWith('func'))).map((b, i) => <span key={i} className="baris"><Warnai teks={b.replaceAll('\t', '  ') || ' '} />{'\n'}</span>)}
      </code></pre>
    </figure>
  )
}

// Pemain bergeser ke tempat barunya. Papan posisinya (Kursi) tidak ikut pindah.
// Tanpa WebGL yang bergeser adalah gambar kausnya.
function Kaus({ a, pemain, ikuti, setIkuti, lama: durasi, rekor, sorak }) {
  const ruang = useRef(null)
  const wadah = useRef(null)
  const lama = useRef({})
  const tiga = useRef(null)
  const [ada3d, setAda3d] = useState(false)
  useEffect(() => {
    let buang = false
    const batal = sebelumTerlihat(wadah.current, 6500, () => {
      try {
        const t = new Tukar3D(wadah.current, ruang.current)
        tiga.current = t
        t.siapkan(a.length, pemain, WARNA_PEMAIN).then(() => { if (!buang) setAda3d(true) })
      } catch { /* tanpa WebGL */ }
    })
    return () => { buang = true; batal(); tiga.current?.buang(); tiga.current = null }
  }, [])
  useLayoutEffect(() => {
    const t = ada3d && tiga.current
    if (!t) return
    t.setTim(a.length, pemain, WARNA_PEMAIN)
    t.setSusunan(a, { lama: durasi, rekor })
  }, [a, ada3d, pemain])
  useEffect(() => { tiga.current?.setIkuti(ikuti) }, [ikuti, ada3d])
  useEffect(() => { if (sorak) tiga.current?.sorak() }, [sorak])
  useLayoutEffect(() => {
    if (ada3d) return
    if (Object.keys(lama.current).length !== a.length) lama.current = {}
    const baru = {}
    for (const el of ruang.current.querySelectorAll('[data-p]')) {
      const x = el.offsetLeft
      const p = el.dataset.p
      baru[p] = x
      const beda = (lama.current[p] ?? x) - x
      if (beda && !gerakKurang()) {
        el.animate([{ transform: `translateX(${beda}px)` }, { transform: `translate(${beda / 2}px, ${beda > 0 ? -18 : 18}px)` }, { transform: 'none' }], { duration: durasi, easing: 'cubic-bezier(.3,0,.2,1)' })
      }
    }
    lama.current = baru
  }, [a])
  return (
    <div className="arena-tukar" data-3d={ada3d || undefined}>
      <div className="kanvas-tukar" ref={wadah} />
      <ol className="kaus" ref={ruang}>
      {a.map((p) => (
        <li key={p} data-p={p} data-lain={(ikuti !== null && ikuti !== p) || undefined}>
          <button onClick={() => setIkuti(ikuti === p ? null : p)} aria-pressed={ikuti === p} title="Ikuti garis pemain ini">
            {!ada3d && <svg viewBox="0 0 64 60" aria-hidden="true"><path d="M22 4 4 13l7 15 7-3v31h28V25l7 3 7-15-18-9c-2 5-6 7-10 7S24 9 22 4Z" fill={WARNA_PEMAIN[p]} /><text x="32" y="42" className={p === 1 ? 'muda' : undefined}>{pemain?.[p]?.nomor || p + 1}</text></svg>}
            <b>{namaPendek(pemain?.[p]?.nama ?? `Pemain ${p + 1}`)}</b>
          </button>
        </li>
      ))}
      </ol>
    </div>
  )
}

// Papan posisi yang diam: nama posisi dan nomornya di larik A. Versi iteratif
// menambah catatan c dan penunjuk i, versi rekursif menambah siapa yang menahan.
function Kursi({ n, slot, tukar, c, i, lembar }) {
  const catatan = c !== undefined
  return (
    <ol className="kursi">
      {Array.from({ length: n }, (_, s) => {
        const tahan = lembar?.some((l) => l.k === s + 1 && l.saat === 'tunggu')
        return (
          <li key={s} data-tukar={tukar?.includes(s) || undefined} data-giliran={i === s || undefined} data-tahan={tahan || undefined} style={tahan ? { '--w': `var(--heap-${s + 1})` } : undefined}>
            <p className="kursi-nama"><b><span className="nama-penuh">{namaPosisi(slot, s)}</span><span className="nama-kode">{slot?.[s]?.posisi}</span></b> <code>A[{s}]</code></p>
            {catatan && <p className="kursi-c">
              <code>c[{s}]</code>
              {s === 0 ? <><span className="lebar">tidak dipakai</span><span className="sempit">–</span></> : c ? (
                <>
                  <b key={c[s]}>{c[s]}</b>
                  <i aria-hidden="true">{Array.from({ length: s }, (_, j) => <u key={j} data-isi={j < c[s] || undefined} />)}</i>
                  <span className="lebar">{c[s] === s ? 'penuh' : `menukar ${c[s]} dari ${s} kali`}</span>
                </>
              ) : <span>–</span>}
            </p>}
            {lembar && <p className="kursi-tahan">{tahan && `ditahan heap(${s + 1})`}</p>}
            {i === s && <code className="penunjuk">i = {i}</code>}
          </li>
        )
      })}
    </ol>
  )
}

const TAMPILAN = [['simulasi', 'Simulasi'], ['iteratif', 'Iteratif'], ['rekursif', 'Rekursif'], ['banding', 'Bandingkan']]

// Satu kalimat untuk setiap susunan, di tampilan Simulasi dan Bandingkan.
// Iteratif dan Rekursif berjalan per baris, kalimatnya ada di langkah.js.
function narasi({ tampilan, it, tukar, akhir, pemain, n }) {
  const nama = (s) => namaPendek(pemain?.[it.a[s]]?.nama ?? `Pemain ${it.a[s] + 1}`)
  if (!tukar) return tampilan === 'banding'
    ? 'Dua-duanya mulai dari susunan yang sama. Yang beda cuma cara mengingat gilirannya.'
    : 'Ini susunan awal, sesuai urutan daftar pemain. Tekan Putar atau Maju untuk menukar pemainnya.'
  const siapa = `${nama(tukar.x)} dan ${nama(tukar.y)} bertukar tempat`
  if (tampilan === 'banding') return `Iteratif membaca c[${tukar.y}], rekursif sedang di heap(${tukar.y + 1}). Hasilnya sama: ${siapa}.`
  return `${siapa}, jadi satu susunan baru.${akhir ? ` Semua ${angka(faktorial(n))} susunan sudah dicoba.` : ''}`
}

// Di layar besar diagramnya menempel dan gulir halaman menjadi jarumnya.
const MENEMPEL = '(min-width: 1121px) and (min-height: 760px) and (prefers-reduced-motion: no-preference)'
const TEMPO = { 3: 2400, 4: 1000, 5: 190 } // milidetik untuk satu susunan saat diputar
const TEMPO_BARIS = { 3: 1900, 4: 650, 5: 130 } // dan untuk satu baris
const AWAL = 0.05
const AKHIR = 0.93

export default function CaraKerja({ info, tim }) {
  const [n, setN] = useState(3)
  const [tampilan, setTampilan] = useState('simulasi')
  const [jejak, setJejak] = useState(null)
  const [k, setK] = useState(0)
  const [main, setMain] = useState(false)
  const [ikuti, setIkuti] = useState(null)
  const [ref, lihat] = useTerlihat(0.3)
  const luar = useRef(null)
  const pernah = useRef(false)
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
    ambil('jejak', { n }).then((j) => {
      if (batal) return
      if (pernah.current && adegan.current && matchMedia(MENEMPEL).matches) tahan(0, 1e4)
      pernah.current = true
      setJejak(j)
      setK(0)
    }).catch(() => {})
    return () => { batal = true }
  }, [n])

  // skor setiap susunan, supaya terlihat untuk apa semua susunan ini dicoba
  const semuaSkor = useMemo(() => {
    if (!jejak || !tim?.nilai) return null
    let terbaik = -Infinity
    return jejak.iteratif.map(({ a }) => {
      const nilai = a.map((p, s) => tim.nilai[p][s])
      const jumlah = nilai.reduce((x, y) => x + y, 0)
      const baru = jumlah > terbaik
      terbaik = Math.max(terbaik, jumlah)
      return { nilai, jumlah, baru, terbaik }
    })
  }, [jejak, tim])
  // Iteratif dan Rekursif maju per baris, tampilan lain per susunan
  const langkah = useMemo(() => semuaSkor && { iteratif: langkahIteratif(jejak.iteratif, semuaSkor), rekursif: langkahRekursif(jejak.rekursif, semuaSkor) }, [jejak, semuaSkor])
  const baris = langkah?.[tampilan]
  const urutan = baris ?? jejak?.iteratif
  const total = urutan?.length ?? 1
  const tempo = (baris ? TEMPO_BARIS : TEMPO)[n]

  // Setelah tombol ditekan, langkahnya dikunci sampai halaman benar-benar digulir.
  const kunci = useRef(null)
  const dariGulir = (P) => {
    if (kunci.current && Math.abs(scrollY - kunci.current.y) < 2) return kunci.current.k
    kunci.current = null
    return jepit(Math.floor(((P - AWAL) / (AKHIR - AWAL)) * total), 0, total - 1)
  }
  const adegan = useAdegan(luar, (P, s) => {
    document.documentElement.toggleAttribute('data-peraga', tempel && !!s?.isActive)
    if (tempel) setK(dariGulir(P))
  })
  const tujuan = (x, jumlah = total) => { const { start, end } = adegan.current; return start + (AWAL + ((x + 0.5) / jumlah) * (AKHIR - AWAL)) * (end - start) }
  function tahan(x, jumlah) {
    kunci.current = { y: tujuan(x, jumlah), k: x }
    keGulir(kunci.current.y, { immediate: true })
  }
  useEffect(() => { if (tempel && adegan.current) setK(dariGulir(adegan.current.progress)) }, [tempel, jejak])

  // tombol putar menggulir halaman; sentuhan pengguna menghentikannya
  useEffect(() => {
    if (!main || !tempel) return
    keGulir(tujuan(total - 1), { duration: ((total - 1 - k) * tempo) / 1000 + 0.2, easing: (t) => t, onComplete: () => setMain(false) })
    const berhenti = () => setMain(false)
    addEventListener('wheel', berhenti, { passive: true })
    addEventListener('touchstart', berhenti, { passive: true })
    return () => { removeEventListener('wheel', berhenti); removeEventListener('touchstart', berhenti) }
  }, [main, tempel])

  useEffect(() => {
    if (!main || tempel) return
    if (k >= total - 1) { setMain(false); return }
    const t = setTimeout(() => setK(k + 1), tempo)
    return () => clearTimeout(t)
  }, [main, k, total, tempel])

  // diputar sendiri sekali, begitu diagramnya terlihat
  const siap = !!jejak
  useEffect(() => { if (lihat && siap && !tempel && !gerakKurang()) setMain(true) }, [lihat, siap])

  const l = baris?.[k]
  const ke = l ? l.ke : jepit(k, 0, (jejak?.iteratif.length ?? 1) - 1)
  const it = jejak?.iteratif[ke]
  const tukar = l ? (l.jenis === 'tukar' ? l : undefined) : it?.langkah?.find((x) => x.jenis === 'tukar')
  const skor = l ? l.skor : semuaSkor?.[ke]
  const tertinggi = l ? l.maks : skor?.terbaik
  const pindah = (x, jumlah = total) => {
    const y = jepit(x, 0, jumlah - 1)
    setMain(false)
    setK(y)
    if (tempel) tahan(y, jumlah)
  }
  // ke baris hitung skor berikutnya atau sebelumnya: satu susunan sekali tekan
  const lompat = (arah) => {
    if (!baris) return pindah(k + arah)
    const y = arah > 0 ? baris.findIndex((x, j) => j > k && x.jenis === 'skor') : baris.findLastIndex((x, j) => j < k && x.jenis === 'skor')
    pindah(y < 0 ? (arah > 0 ? total - 1 : 0) : y)
  }
  // susunan yang sedang dilihat tetap sama waktu tampilannya diganti
  const gantiTampilan = (v) => {
    const baru = langkah?.[v]
    setTampilan(v)
    pindah(baru ? (ke ? baru.findIndex((x) => x.ke === ke) : 0) : ke, baru?.length ?? jejak?.iteratif.length ?? 1)
  }

  // panah kiri dan kanan selama simulasinya di layar; Shift melompat satu susunan
  const tekan = useRef(null)
  tekan.current = (e) => {
    const arah = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
    if (!arah || e.ctrlKey || e.metaKey || e.altKey || !jejak) return
    const di = e.target
    if (di !== document.body && !luar.current.contains(di)) return
    if (di.type === 'radio' || (di.tagName === 'PRE' && di.scrollWidth > di.clientWidth + 1)) return
    const { top, bottom } = luar.current.getBoundingClientRect()
    if (top > innerHeight / 2 || bottom < innerHeight / 2) return
    e.preventDefault()
    if (e.shiftKey) lompat(arah)
    else pindah(k + arah)
  }
  useEffect(() => {
    const dengar = (e) => tekan.current(e)
    addEventListener('keydown', dengar)
    return () => removeEventListener('keydown', dengar)
  }, [])
  // sesudah pilihan diklik, panah kembali menggerakkan simulasi, bukan pilihannya
  const lepas = () => setTimeout(() => { if (document.activeElement?.type === 'radio') document.activeElement.blur() }, 60)

  function putar() {
    if (main) { if (tempel) keGulir(scrollY, { immediate: true }); setMain(false); return }
    if (k >= total - 1) pindah(0)
    setMain(true)
  }

  const akhir = k === total - 1

  return (
    <section className="cara-kerja" id="cara-kerja">
      <div className="isi">
        <div className="kepala">
          <Judul teks="Satu kali tukar, satu susunan baru" />
          <Muncul sebagai="p" ke={2}>Itulah Heap’s algorithm: tukar dua pemain, jadi susunan baru. Lihat Simulasi dulu sampai paham, baru buka Iteratif dan Rekursif untuk melihat kodenya jalan baris demi baris. Dua-duanya membuat susunan yang sama, bedanya cuma cara mengingat gilirannya.</Muncul>
        </div>
      </div>

      <div className="peraga-luar" ref={luar}>
        <div className="peraga" data-tampilan={tampilan} ref={ref}>
          <div className="pemutar" onPointerUp={lepas}>
            <Segmen judul="Tampilan" kelas="tampilan" nilai={tampilan} ubah={gantiTampilan} pilihan={TAMPILAN} />
            <Segmen judul="Banyak pemain" nilai={n} ubah={setN} pilihan={[[3, '3'], [4, '4'], [5, '5']]} />
            <div className="pengendali">
              <div className="tombol-putar">
                <Tombol onClick={() => pindah(k - 1)} disabled={k === 0}>Mundur</Tombol>
                <Tombol kelas="gelap" onClick={putar}>{main ? 'Jeda' : akhir ? 'Putar ulang' : 'Putar'}</Tombol>
                <Tombol onClick={() => pindah(k + 1)} disabled={akhir}>Maju</Tombol>
                {baris && <Tombol onClick={() => lompat(1)} disabled={akhir}>Lompat<span className="lebar-saja"> susunan</span></Tombol>}
              </div>
              <div className="geser">
                <label htmlFor="ke"><span>{baris ? <>Langkah ke-<b className="tab">{k + 1}</b> dari {angka(total)}</> : <>Susunan ke-<b className="tab">{k + 1}</b> dari {angka(faktorial(n))}</>}</span><span className="pintas" title="Pakai panah di keyboard. Shift dan panah melompat satu susunan."><kbd>←</kbd> <kbd>→</kbd></span></label>
                <input id="ke" type="range" min="0" max={total - 1} value={k} onChange={(e) => pindah(+e.target.value)} style={{ '--isi': total > 1 ? k / (total - 1) : 0 }} />
              </div>
            </div>
          </div>
          {it && it.a.length === n && (
            <>
              <div className="narasi" aria-live={main ? 'off' : 'polite'}>
                <p>{l ? kalimat(l, { cara: tampilan, n, pemain: tim?.pemain, slot: tim?.slot }) : narasi({ tampilan, it, tukar, akhir, pemain: tim?.pemain, n })}</p>
                {semuaSkor && l?.jenis !== 'pola' && (
                  <p className="narasi-skor">
                    {skor ? <><span className="tab">{skor.nilai.join(' + ')} =</span> <b className="tab" data-baru={(skor.baru && tertinggi === skor.jumlah) || undefined}>{skor.jumlah}</b></> : <span className="tunggu-skor">skor belum dihitung</span>}
                    {' '}<span className="rapat">tertinggi sejauh ini <span className="tab">{tertinggi ?? 'belum ada'}</span></span>
                  </p>
                )}
              </div>
              <div className="bangku" style={{ '--n': n }}>
                <span className="bangku-ket">Pemain</span>
                <Kaus a={it.a} pemain={tim?.pemain} ikuti={ikuti} setIkuti={setIkuti} lama={n === 3 ? 1000 : n === 4 ? 720 : 380} rekor={!l && skor?.baru && k > 0} sorak={l?.jenis === 'simpan' && l.ke > 0} />
                <span className="bangku-ket dua-baris">Posisi{tampilan === 'iteratif' && <><br />Catatan</>}</span>
                <Kursi n={n} slot={tim?.slot} tukar={tukar && [tukar.x, tukar.y]} c={l && tampilan === 'iteratif' ? l.c : undefined} i={tampilan === 'iteratif' ? l?.i : undefined} lembar={l?.lembar} />
              </div>
              {l && tampilan === 'iteratif' && <div className="meja iteratif"><Pseudo nama="iteratif" sorot={l.baris} /><Telusur l={l} lalu={baris[k - 1]} pemain={tim?.pemain} /></div>}
              {l && tampilan === 'rekursif' && (
                <>
                  <div className="bidang-heap">{l.jenis === 'pola' ? <Balok sampai={l.pola} n={n} /> : <Lembar l={l} n={n} />}</div>
                  <Hasil l={l} n={n} jejak={jejak.rekursif} skor={semuaSkor} pemain={tim?.pemain} slot={tim?.slot} />
                </>
              )}
              {(tampilan === 'simulasi' || tampilan === 'banding') && <Kepang jejak={jejak} n={n} k={ke} pindah={pindah} pemain={tim?.pemain} slot={tim?.slot} ikuti={ikuti} rapat={tempel} ingatan={tampilan === 'banding'} skor={semuaSkor} />}
            </>
          )}
        </div>
      </div>

      <div className="isi sesudah">
        <div className="dua bekal">
          <Muncul className="bekal-kotak">
            <h3>Kenapa ada genap dan ganjil?</h3>
            <p>Supaya posisi paling belakang selalu kebagian pemain baru. Kalau kelompoknya ganjil, pemain paling depan sudah berganti sendiri, jadi cukup tukar <code>A[0]</code>. Kalau genap, penukarnya harus maju satu-satu.</p>
            <table>
              <thead><tr><th scope="col">Yang ditukar</th><th scope="col">Iteratif</th><th scope="col">Rekursif</th><th scope="col">Aturan</th></tr></thead>
              <tbody>
                {[1, 2, 3].map((s) => <tr key={s}><th scope="row">{namaPosisi(tim?.slot, s)}</th><td><code>i = {s}</code></td><td><code>k = {s + 1}</code></td><td>{s % 2 ? 'maju satu-satu' : <>selalu <code>A[0]</code></>}</td></tr>)}
              </tbody>
            </table>
            <p>Kodenya kelihatan terbalik karena <code>i</code> adalah nomor posisi (mulai dari 0) dan <code>k</code> banyaknya pemain. Jadi <code>k = i + 1</code>: kalau i genap, k ganjil. Aturannya tetap sama.</p>
            <p>Kalau aturannya kami balik, 3 pemain hanya menghasilkan 4 susunan berbeda dari 6, dan 4 pemain hanya 12 dari 24. Sisanya terulang.</p>
          </Muncul>
          <Muncul className="bekal-kotak" ke={1}>
            <h3>Setiap susunan dihitung skornya</h3>
            <p>Bagian ini ada di kedua versi dan dijalankan setiap kali susunan baru jadi. <code>A[j]</code> adalah pemain di posisi j, dan <code>N[p][j]</code> nilai pemain p kalau main di posisi j.</p>
            <Pseudo nama="skor" sorot={[2]} />
            <p>Baris yang menyala dijalankan n kali, satu kali untuk setiap pemain. Karena bagian ini dijalankan n! kali, totalnya <strong>n! × n</strong> penjumlahan. Dari sinilah huruf n di depan n! berasal.</p>
          </Muncul>
        </div>
        {info && (
          <details className="buka-kode">
            <summary>Lihat kode Go aslinya</summary>
            <p>Ini isi berkas yang benar-benar dijalankan dan diukur server. Langkahnya sama dengan pseudocode: hitungan skornya ditulis langsung, tanpa memanggil fungsi lain. Yang ditambahkan hanya dua penghitung, banyak susunan yang dicoba dan berapa kali rekor pecah.</p>
            <div className="dua">
              <Kode nama="Iteratif" teks={info.kode.iteratif} berkas="iteratif.go" />
              <Kode nama="Rekursif" teks={info.kode.rekursif} berkas="rekursif.go" />
            </div>
          </details>
        )}
      </div>
    </section>
  )
}
