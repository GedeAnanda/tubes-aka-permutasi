export const angka = (x) => x.toLocaleString('id-ID')
export const desimal = (x, d = 2) => x.toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d })

const TAHUN = 365.25 * 864e11 * 1000
const SATUAN = [
  [1e3, 1, 'ns'], [1e6, 1e3, 'µs'], [1e9, 1e6, 'ms'], [6e10, 1e9, 'detik'], [36e11, 6e10, 'menit'],
  [864e11, 36e11, 'jam'], [TAHUN / 1000, 864e11, 'hari'], [TAHUN, TAHUN / 1000, 'tahun'],
]

// Nanodetik menjadi teks yang enak dibaca, mis. 20800000 -> "20,8 ms".
export function waktu(ns) {
  for (const [batas, bagi, nama] of SATUAN) {
    if (ns < batas) {
      const v = ns / bagi
      return `${v.toLocaleString('id-ID', { maximumFractionDigits: v < 10 ? 2 : v < 100 ? 1 : 0 })} ${nama}`
    }
  }
  const v = ns / (TAHUN / 1000)
  if (v >= 1e9) return `${angka(Math.round(v / 1e9))} miliar tahun`
  if (v >= 1e6) return `${angka(Math.round(v / 1e6))} juta tahun`
  return `${angka(Math.round(v / 1e3))} ribu tahun`
}

export const faktorial = (n) => (n <= 1 ? 1 : n * faktorial(n - 1))

export async function ambil(alamat, parameter = {}) {
  let r
  try {
    r = await fetch(`/api/${alamat}?${new URLSearchParams(parameter)}`)
  } catch {
    throw new Error('Server Go tidak menjawab. Jalankan "go run ." lalu muat ulang halaman ini.')
  }
  const isi = await r.json().catch(() => null)
  if (!r.ok || !isi) throw new Error(isi?.galat ?? 'Server Go tidak menjawab. Jalankan "go run ." lalu muat ulang halaman ini.')
  return isi
}

export function unduh(nama, isi, tipe) {
  const a = document.createElement('a')
  a.href = isi instanceof Blob ? URL.createObjectURL(isi) : URL.createObjectURL(new Blob([isi], { type: tipe }))
  a.download = nama
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

// "Neymar Jr" -> "Neymar Jr", "K. De Bruyne" -> "De Bruyne"
export function namaPendek(nama) {
  const n = nama.replace(/^(\p{Lu}\p{Ll}?\.\s*)+/u, '')
  return n.length > 14 ? n.split(' ').pop() : n
}

const POSISI = { GK: 'Kiper', CB: 'Bek', LB: 'Bek kiri', RB: 'Bek kanan', LWB: 'Bek sayap kiri', RWB: 'Bek sayap kanan', CDM: 'Gelandang bertahan', CM: 'Gelandang', CAM: 'Gelandang serang', LM: 'Gelandang kiri', RM: 'Gelandang kanan', LW: 'Sayap kiri', RW: 'Sayap kanan', ST: 'Striker' }
export const namaPosisi = (slot, s) => POSISI[slot?.[s]?.posisi] ?? `Posisi ${s}`

export const gerakKurang = () => matchMedia('(prefers-reduced-motion: reduce)').matches
