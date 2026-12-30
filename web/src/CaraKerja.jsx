import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ambil, angka, faktorial, gerakKurang, namaPendek, namaPosisi } from './bantu.js'
import { Judul, Muncul, sebelumTerlihat, Tombol, useTerlihat } from './Gerak.jsx'
import { jepit, keGulir, useAdegan } from './gulir.js'
import Kepang, { isiC, WARNA_PEMAIN } from './Kepang.jsx'
import { Segmen } from './Pilihan.jsx'
import Pseudo, { sorotan } from './Pseudo.jsx'
import { TelusurIteratif, TelusurRekursif } from './Telusur.jsx'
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
function Kaus({ a, pemain, ikuti, setIkuti, lama: durasi, rekor }) {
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

// Papan posisi yang diam: nama posisi, nomornya di larik a, dan (untuk versi
// iteratif) catatan c miliknya.
function Kursi({ n, slot, isi, tukar, penuh, catatan }) {
  return (
    <ol className="kursi">
      {Array.from({ length: n }, (_, s) => (
        <li key={s} data-tukar={tukar?.includes(s) || undefined}>
          <p className="kursi-nama"><b><span className="nama-penuh">{namaPosisi(slot, s)}</span><span className="nama-kode">{slot?.[s]?.posisi}</span></b> <code>A[{s}]</code></p>
          {catatan && <p className="kursi-c">
            <code>c[{s}]</code>
            {s === 0 ? <><span className="lebar">tidak dipakai</span><span className="sempit">–</span></> : (
              <>
                <b key={isi[s]}>{isi[s]}</b>
                <i aria-hidden="true">{Array.from({ length: s }, (_, j) => <u key={j} data-isi={j < isi[s] || undefined} />)}</i>
                <span className="lebar">{penuh.includes(s) ? 'penuh, kembali ke 0' : `ditukar ${isi[s]} dari ${s} kali`}</span>
              </>
            )}
          </p>}
        </li>
      ))}
    </ol>
  )
}

const gabung = (d) => (d.length < 2 ? d.join('') : `${d.slice(0, -1).join(', ')} dan ${d.at(-1)}`)

const TAMPILAN = [['simulasi', 'Simulasi'], ['iteratif', 'Iteratif'], ['rekursif', 'Rekursif'], ['banding', 'Bandingkan']]

// Satu kalimat biasa untuk setiap susunan, sesuai tampilan yang dipilih.
function narasi({ tampilan, it, tukar, penuh, akhir, pemain, slot, n }) {
  const pos = (s) => namaPosisi(slot, s).toLowerCase()
  const nama = (s) => namaPendek(pemain?.[it.a[s]]?.nama ?? `Pemain ${it.a[s] + 1}`)
  if (!tukar) {
    if (tampilan === 'iteratif') return 'Ini susunan awal. Belum ada yang ditukar, jadi semua catatan c masih 0.'
    if (tampilan === 'banding') return 'Dua-duanya mulai dari susunan yang sama. Yang beda cuma cara mengingat gilirannya.'
    if (tampilan === 'rekursif') return `heap(${n}) memanggil heap(${n - 1}), terus mengecil sampai heap(1). Di heap(1) susunannya jadi.`
    return 'Ini susunan awal, sesuai urutan daftar pemain. Tekan Putar atau Maju untuk menukar pemainnya.'
  }
  const siapa = `${nama(tukar.x)} dan ${nama(tukar.y)} bertukar tempat`
  if (tampilan === 'simulasi') return `${siapa}, jadi satu susunan baru.${akhir ? ` Semua ${angka(faktorial(n))} susunan sudah dicoba.` : ''}`
  if (tampilan === 'banding') return `Iteratif membaca c[${tukar.y}], rekursif sedang di heap(${tukar.y + 1}). Hasilnya sama: ${siapa}.`
  if (tampilan === 'rekursif') return `heap(${tukar.y + 1}) menukar: ${siapa}. Sekarang ${nama(tukar.y)} ditahan di ${pos(tukar.y)}${tukar.y > 1 ? `, lalu heap(${tukar.y}) menyusun sisanya lagi` : ''}.${akhir ? ' Ini susunan terakhir.' : ''}`
  const c = (s) => `${pos(s)} (c[${s}])`
  const sebab = penuh.length ? `Catatan ${gabung(penuh.map(c))} sudah penuh, jadi dikosongkan. Sekarang giliran ${c(tukar.y)}` : `Catatan ${c(tukar.y)} belum penuh`
  return `${sebab}: ${siapa}.${akhir ? ' Sekarang semua catatan penuh, jadi selesai.' : ''}`
}

// Di layar besar diagramnya menempel dan gulir halaman menjadi jarumnya.
const MENEMPEL = '(min-width: 1121px) and (min-height: 760px) and (prefers-reduced-motion: no-preference)'
const TEMPO = { 3: 2400, 4: 1000, 5: 190 } // milidetik untuk satu susunan saat diputar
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
  const adegan = useAdegan(luar, (P, s) => {
    document.documentElement.toggleAttribute('data-peraga', tempel && !!s?.isActive)
    if (tempel) setK(dariGulir(P))
  })
  const tujuan = (x) => { const { start, end } = adegan.current; return start + (AWAL + ((x + 0.5) / total) * (AKHIR - AWAL)) * (end - start) }
  useEffect(() => { if (tempel && adegan.current) setK(dariGulir(adegan.current.progress)) }, [tempel, total])

  // tombol putar menggulir halaman; sentuhan pengguna menghentikannya
  useEffect(() => {
    if (!main || !tempel) return
    keGulir(tujuan(total - 1), { duration: ((total - 1 - k) * TEMPO[n]) / 1000 + 0.2, easing: (t) => t, onComplete: () => setMain(false) })
    const berhenti = () => setMain(false)
    addEventListener('wheel', berhenti, { passive: true })
    addEventListener('touchstart', berhenti, { passive: true })
    return () => { removeEventListener('wheel', berhenti); removeEventListener('touchstart', berhenti) }
  }, [main, tempel])

  useEffect(() => {
    if (!main || tempel) return
    if (k >= total - 1) { setMain(false); return }
    const t = setTimeout(() => setK(k + 1), TEMPO[n])
    return () => clearTimeout(t)
  }, [main, k, total, tempel])

  // diputar sendiri sekali, begitu diagramnya terlihat
  const siap = !!jejak
  useEffect(() => { if (lihat && siap && !tempel && !gerakKurang()) setMain(true) }, [lihat, siap])

  const it = jejak?.iteratif[k]
  const re = jejak?.rekursif[k]
  const tukar = it?.langkah?.find((l) => l.jenis === 'tukar')
  const penuh = it?.langkah?.filter((l) => l.jenis === 'reset').map((l) => l.x) ?? []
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
  const skor = semuaSkor?.[k]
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

  const akhir = k === total - 1
  const pakaiC = tampilan === 'iteratif' // di Bandingkan, isi c sudah ada di diagramnya

  return (
    <section className="cara-kerja" id="cara-kerja">
      <div className="isi">
        <div className="kepala">
          <Judul teks="Satu kali tukar, satu susunan baru" />
          <Muncul sebagai="p" ke={2}>Itulah Heap’s algorithm: tukar dua pemain, jadi susunan baru. Lihat Simulasi dulu sampai paham, baru buka Iteratif dan Rekursif. Dua-duanya membuat susunan yang sama, bedanya cuma cara mengingat gilirannya.</Muncul>
        </div>
      </div>

      <div className="peraga-luar" ref={luar}>
        <div className="peraga" data-tampilan={tampilan} ref={ref}>
          <div className="pemutar">
            <Segmen judul="Tampilan" kelas="tampilan" nilai={tampilan} ubah={setTampilan} pilihan={TAMPILAN} />
            <Segmen judul="Banyak pemain" nilai={n} ubah={setN} pilihan={[[3, '3'], [4, '4'], [5, '5']]} />
            <div className="pengendali">
              <div className="tombol-putar">
                <Tombol onClick={() => pindah(k - 1)} disabled={k === 0}>Mundur</Tombol>
                <Tombol kelas="gelap" onClick={putar}>{main ? 'Jeda' : akhir ? 'Putar ulang' : 'Putar'}</Tombol>
                <Tombol onClick={() => pindah(k + 1)} disabled={akhir}>Maju</Tombol>
              </div>
              <div className="geser">
                <label htmlFor="ke">Susunan ke-<b className="tab">{k + 1}</b> dari {angka(faktorial(n))}</label>
                <input id="ke" type="range" min="0" max={total - 1} value={k} onChange={(e) => pindah(+e.target.value)} style={{ '--isi': total > 1 ? k / (total - 1) : 0 }} />
              </div>
            </div>
          </div>
          {it && re && (
            <>
              <div className="narasi">
                <p>{narasi({ tampilan, it, tukar, penuh, akhir, pemain: tim?.pemain, slot: tim?.slot, n })}</p>
                {skor && <p className="narasi-skor"><span className="tab">{skor.nilai.join(' + ')} =</span> <b className="tab" data-baru={skor.baru || undefined}>{skor.jumlah}</b> <span className="rapat">tertinggi sejauh ini <span className="tab">{skor.terbaik}</span></span></p>}
              </div>
              {it.a.length === n && (
                <div className="bangku" style={{ '--n': n }}>
                  <span className="bangku-ket">Pemain</span>
                  <Kaus a={it.a} pemain={tim?.pemain} ikuti={ikuti} setIkuti={setIkuti} lama={n === 3 ? 1000 : n === 4 ? 720 : 380} rekor={skor?.baru && k > 0} />
                  <span className="bangku-ket dua-baris">Posisi{pakaiC && <><br />Catatan</>}</span>
                  <Kursi n={n} slot={tim?.slot} isi={Array.from({ length: n }, (_, s) => isiC(it, s, k))} tukar={tukar && [tukar.x, tukar.y]} penuh={penuh} catatan={pakaiC} />
                </div>
              )}
              {total === faktorial(n) && (tampilan === 'iteratif' ? (
                <div className="meja iteratif"><Pseudo nama="iteratif" sorot={sorotan('iteratif', tukar, penuh, skor?.baru)} /><TelusurIteratif jejak={jejak} k={k} n={n} tukar={tukar} penuh={penuh} pemain={tim?.pemain} akhir={akhir} /></div>
              ) : tampilan === 'rekursif' ? (
                <div className="meja rekursif"><Pseudo nama="rekursif" sorot={sorotan('rekursif', tukar, penuh, skor?.baru)} /><TelusurRekursif re={re} tukar={tukar} pemain={tim?.pemain} slot={tim?.slot} /></div>
              ) : <Kepang jejak={jejak} n={n} k={k} pindah={pindah} pemain={tim?.pemain} slot={tim?.slot} ikuti={ikuti} rapat={tempel} ingatan={tampilan === 'banding'} skor={semuaSkor} />)}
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
