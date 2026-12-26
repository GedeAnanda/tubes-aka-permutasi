import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { desimal } from './bantu.js'
import { adaWarna, warnaKlub } from './warnaKlub.js'

const Kaos = ({ klub }) => {
  const { baju, kedua, celana, pola } = warnaKlub(klub)
  return <i className="kaos-klub" aria-hidden="true" style={adaWarna(klub) ? { background: `linear-gradient(90deg, ${baju} 50%, ${pola ? kedua : celana} 50%)` } : undefined} />
}

// Sekelompok pilihan yang hanya boleh satu aktif.
export function Segmen({ judul, nilai, ubah, pilihan, mati, kelas = '' }) {
  const id = useId()
  const ruang = useRef(null)
  const tanda = useRef(null)
  // penanda pilihan bergeser ke pilihan yang aktif
  useLayoutEffect(() => {
    const taruh = () => {
      const el = ruang.current?.querySelector('input:checked')?.parentElement
      if (!el) return
      tanda.current.style.transform = `translateX(${el.offsetLeft}px)`
      tanda.current.style.width = `${el.offsetWidth}px`
    }
    taruh()
    const p = new ResizeObserver(taruh)
    p.observe(ruang.current)
    return () => p.disconnect()
  }, [nilai, pilihan.length])
  return (
    <fieldset className={`segmen ${kelas}`} disabled={mati}>
      <legend>{judul}</legend>
      <div ref={ruang} data-nilai={nilai}>
        <i className="penanda" ref={tanda} aria-hidden="true" />
        {pilihan.map(([v, teks]) => (
          <label key={v} data-nilai={v}>
            <input type="radio" name={id} checked={nilai === v} onChange={() => ubah(v)} />
            <span>{teks}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

const polos = (t) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export function PilihKlub({ klub, daftar, ubah, mati }) {
  const id = useId()
  const [buka, setBuka] = useState(false)
  const [cari, setCari] = useState('')
  const [aktif, setAktif] = useState(0)
  const ruang = useRef(null)
  const list = useRef(null)
  const cocok = useMemo(() => daftar.filter((k) => polos(k.nama).includes(polos(cari))), [daftar, cari])

  useEffect(() => {
    if (!buka) return
    const tutup = (e) => { if (!ruang.current.contains(e.target)) setBuka(false) }
    document.addEventListener('pointerdown', tutup)
    return () => document.removeEventListener('pointerdown', tutup)
  }, [buka])
  useEffect(() => { list.current?.children[aktif]?.scrollIntoView({ block: 'nearest' }) }, [aktif, buka])

  const mulai = () => { if (!buka) { setCari(''); setAktif(Math.max(0, daftar.findIndex((k) => k.nama === klub))); setBuka(true) } }
  const pilih = (k) => { ubah(k.nama); setBuka(false) }
  const tombol = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!buka) return mulai()
      setAktif((a) => Math.min(Math.max(a + (e.key === 'ArrowDown' ? 1 : -1), 0), cocok.length - 1))
    } else if (e.key === 'Enter' && buka) {
      e.preventDefault()
      if (cocok[aktif]) pilih(cocok[aktif])
    } else if (e.key === 'Escape' || e.key === 'Tab') setBuka(false)
  }

  return (
    <div className="klub" ref={ruang}>
      <label htmlFor={id}>Klub</label>
      <input
        id={id} role="combobox" aria-expanded={buka} aria-controls={`${id}-daftar`} aria-autocomplete="list"
        aria-activedescendant={buka && cocok[aktif] ? `${id}-${aktif}` : undefined}
        autoComplete="off" spellCheck="false" disabled={mati}
        value={buka ? cari : klub} placeholder={buka ? `Cari di ${daftar.length} klub` : 'Memuat klub'}
        onClick={mulai} onKeyDown={tombol}
        onChange={(e) => { setBuka(true); setCari(e.target.value); setAktif(0) }}
      />
      {buka && (
        <ul id={`${id}-daftar`} role="listbox" ref={list} data-lenis-prevent aria-label="Daftar klub">
          {cocok.map((k, i) => (
            <li key={k.nama} id={`${id}-${i}`} role="option" aria-selected={k.nama === klub} data-aktif={i === aktif || undefined}
              onPointerMove={() => i !== aktif && setAktif(i)} onClick={() => pilih(k)}>
              <Kaos klub={k.nama} /><span>{k.nama}</span><span title="Rata-rata overall sebelas pemain">{desimal(k.rata, 1)}</span>
            </li>
          ))}
          {!cocok.length && <li className="kosong">Tidak ada klub bernama “{cari}”.</li>}
        </ul>
      )}
    </div>
  )
}
