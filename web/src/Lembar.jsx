import { useEffect, useState } from 'react'
import { faktorial, namaPendek, namaPosisi } from './bantu.js'
import { WARNA_PEMAIN } from './Kepang.jsx'
import { Baris, PSEUDO } from './Pseudo.jsx'

// Isi prosedur heap tanpa baris judul dan komentarnya: judulnya jadi kepala lembar.
const LEWAT = 2
const ISI = PSEUDO.rekursif.split('\n').slice(LEWAT).map((b) => b.slice(2))
const warna = (k) => ({ '--w': `var(--heap-${k})` })

// banyak lembar yang muat berdampingan
const LEBAR = '(min-width: 1121px)'
const SEDANG = '(min-width: 720px)'
function useMuat() {
  const hitung = () => (matchMedia(LEBAR).matches ? 3 : matchMedia(SEDANG).matches ? 2 : 1)
  const [muat, setMuat] = useState(hitung)
  useEffect(() => {
    const ubah = () => setMuat(hitung())
    const m = [LEBAR, SEDANG].map((x) => matchMedia(x))
    m.forEach((x) => x.addEventListener('change', ubah))
    return () => m.forEach((x) => x.removeEventListener('change', ubah))
  }, [])
  return muat
}

// Setiap pemanggilan heap punya lembar sendiri. Yang memanggil menunggu di
// barisnya, dan dilanjutkan dari baris itu begitu yang dipanggil selesai.
export function Lembar({ l, n }) {
  const muat = Math.min(useMuat(), n)
  const lipat = Math.max(0, l.lembar.length - muat)
  return (
    <div className="lembar-luar" style={{ '--muat': muat }}>
      {n > muat && (
        <ol className="lembar-lipat" aria-label="Lembar yang masih menunggu">
          {l.lembar.slice(0, lipat).map((f) => <li key={f.id} style={warna(f.k)}><code>heap({f.k})</code> <span>menunggu heap({f.k - 1})</span></li>)}
        </ol>
      )}
      <ol className="lembar-jajar">
        {Array.from({ length: muat }, (_, d) => {
          const f = l.lembar[lipat + d]
          if (!f) return <li key={`kosong-${d}`} className="lembar sepi" aria-hidden="true"><code>heap({(l.lembar.at(-1)?.k ?? n + 1) - (d - l.lembar.length + 1 + lipat)})</code></li>
          const baris = f.baris[0] - LEWAT
          return (
            <li key={f.id} className="lembar" data-saat={f.saat} style={{ ...warna(f.k), '--b': baris }}>
              <p className="lembar-kepala"><b>heap({f.k})</b><span>k = {f.k}{f.i >= 0 && `, i = ${f.i}`}</span></p>
              <pre><code>
                {ISI.map((b, j) => {
                  const nyala = f.baris.includes(j + LEWAT)
                  return (
                    <span key={j} className="baris" data-sorot={nyala || undefined}>
                      <span><Baris teks={b} /></span>
                      {nyala && f.saat === 'tunggu' && <em>menunggu heap({f.k - 1})</em>}
                      {nyala && f.saat === 'balik' && <em>balik ke sini</em>}
                      {nyala && f.saat === 'jalan' && l.jenis === 'panggil' && <em>panggil heap({f.k - 1})</em>}
                    </span>
                  )
                })}
              </code></pre>
              {f.saat === 'tunggu' && d < muat - 1 && <svg className="garis-lembar" viewBox="0 0 24 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 100C14 100 10 0 24 0" style={warna(f.k - 1)} /></svg>}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

const Isi = ({ k }) => (k === 1 ? <span className="blok hitung">hitung skor</span> : (
  Array.from({ length: k }, (_, j) => (
    <span key={j} className="blok-pasang">
      {j > 0 && <span className="blok tukar">tukar</span>}
      <span className="blok" style={warna(k - 1)}>
        <code>heap({k - 1})</code>
        {k === 3 && <span className="blok-dalam" aria-hidden="true"><i>heap(1)</i><i>heap(1)</i></span>}
      </span>
    </span>
  ))
))

// Pola heap dari yang paling kecil, muncul satu per satu sebelum dijalankan.
export function Balok({ sampai, n }) {
  return (
    <ol className="balok" style={{ '--n': n }}>
      {Array.from({ length: n }, (_, j) => j + 1).map((k) => (
        <li key={k} data-ada={k <= sampai || undefined} data-kini={k === sampai || undefined} aria-hidden={k > sampai || undefined}>
          <code className="blok" style={warna(k)}>heap({k})</code>
          <div className="blok-isi"><Isi k={k} /></div>
          <b>{faktorial(k)} susunan</b>
        </li>
      ))}
    </ol>
  )
}

// Susunan yang sudah jadi, dikelompokkan menurut pemain yang ditahan heap(n).
export function Hasil({ l, n, jejak, skor, pemain, slot }) {
  const per = faktorial(n - 1)
  return (
    <div className="hasil-heap" data-n={n}>
      <p><b className="tab">{l.jadi}</b> dari {faktorial(n)} susunan sudah jadi</p>
      <ol>
        {Array.from({ length: n }, (_, g) => {
          const mulai = l.jadi > g * per || (l.lembar.length > 0 && l.ke >= g * per)
          const p = jejak[g * per].a[n - 1]
          return (
            <li key={g} data-mulai={mulai || undefined}>
              <span>{mulai ? <>{namaPendek(pemain?.[p]?.nama ?? `Pemain ${p + 1}`)} <i>di {namaPosisi(slot, n - 1).toLowerCase()}</i></> : `Kelompok ${g + 1}`}</span>
              <div>
                {jejak.slice(g * per, (g + 1) * per).map(({ a }, j) => {
                  const r = g * per + j
                  const jadi = r < l.jadi
                  return (
                    <span key={r} className="sel" data-jadi={jadi || undefined} data-kini={(jadi && r === l.ke) || undefined} data-tinggi={(jadi && skor[r].jumlah === l.maks) || undefined}>
                      {n === 3 && jadi && <span className="sel-titik" aria-label={a.map((q) => namaPendek(pemain?.[q]?.nama ?? `Pemain ${q + 1}`)).join(', ')}>{a.map((q) => <i key={q} style={{ background: WARNA_PEMAIN[q], color: q === 1 ? '#fff' : undefined }}>{pemain?.[q]?.nomor || q + 1}</i>)}</span>}
                      {n < 5 && <b className="tab">{jadi ? skor[r].jumlah : r + 1}</b>}
                    </span>
                  )
                })}
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
