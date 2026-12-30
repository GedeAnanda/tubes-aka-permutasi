// Memecah jejak dari server Go menjadi langkah per baris pseudocode.
// Algoritmanya sendiri tetap berjalan di Go. Di sini satu susunan hanya
// diuraikan: baris mana yang dijalankan, dan isi variabelnya sesudah itu.
// Nomor baris mengikuti PSEUDO di Pseudo.jsx, mulai dari 0.
import { faktorial, namaPendek, namaPosisi } from './bantu.js'

// skor: [{ nilai, jumlah, baru, terbaik }] untuk setiap susunan
export function langkahIteratif(jejak, skor) {
  const n = jejak[0].a.length
  const hasil = []
  const c = Array(n).fill(0)
  let s = { ke: 0, a: jejak[0].a, i: null, c: null, skor: null, maks: null, terbaik: null, jadi: 0 }
  const catat = (jenis, baris, ubah = {}, info = {}) => { s = { ...s, ...ubah }; hasil.push({ ...s, jenis, baris, ...info }) }
  const nilai = (r) => ({ skor: skor[r], jadi: r + 1 })
  const simpan = (r) => ({ maks: skor[r].jumlah, terbaik: jejak[r].a })
  const cek = (i) => {
    catat('while', [9])
    catat('cek', [10], {}, { boleh: c[i] < i })
  }
  const kosongkan = (i) => {
    cek(i)
    c[i] = 0
    catat('kosong', [22], { c: c.slice() })
    catat('naik', [23], { i: i + 1 })
  }
  catat('mulai', [0])
  catat('skor', [2, 3, 4], nilai(0))
  catat('simpan', [5, 6], simpan(0), { pertama: true })
  catat('c-awal', [7], { c: c.slice() })
  catat('i-awal', [8], { i: 1 })
  jejak.slice(1).forEach(({ a, langkah }, r) => {
    const ke = r + 1
    for (const { jenis, x, y } of langkah) {
      if (jenis === 'reset') { kosongkan(x); continue }
      cek(y)
      catat('tukar', [y % 2 ? 12 : 11], { ke, a, skor: null }, { x, y, lalu: jejak[r].a })
      catat('skor', [13, 14, 15], nilai(ke))
      catat('banding', [16], {}, { rekor: skor[ke].baru })
      if (skor[ke].baru) catat('simpan', [17, 18], simpan(ke))
      c[y]++
      catat('tambah', [19], { c: c.slice() })
      catat('ulang', [20], { i: 1 })
    }
  })
  for (let i = 1; i < n; i++) kosongkan(i)
  catat('selesai', [9])
  return hasil
}

// Setiap pemanggilan heap adalah satu lembar: { id, k, i, baris, saat }.
// saat: 'jalan' sedang dikerjakan, 'tunggu' menunggu lembar di sebelahnya,
// 'balik' baru saja dilanjutkan lagi.
export function langkahRekursif(jejak, skor) {
  const n = jejak[0].a.length
  const hasil = []
  const tumpuk = []
  let id = 0
  let s = { ke: 0, a: jejak[0].a, skor: null, maks: null, terbaik: null, jadi: 0 }
  const catat = (jenis, baris, ubah = {}, info = {}, saat = 'jalan') => {
    s = { ...s, ...ubah }
    if (tumpuk.length) Object.assign(tumpuk.at(-1), { baris, saat })
    hasil.push({ ...s, jenis, baris, k: tumpuk.at(-1)?.k, i: tumpuk.at(-1)?.i, lembar: tumpuk.map((l) => ({ ...l })), ...info })
  }
  const panggil = (k) => {
    if (tumpuk.length) {
      catat('panggil', [tumpuk.at(-1).i < 0 ? 10 : 14])
      tumpuk.at(-1).saat = 'tunggu'
    }
    tumpuk.push({ id: id++, k, i: -1 })
    catat('cek-k', [2])
  }
  const kembali = (k) => {
    if (k > 1) catat('habis', [11])
    tumpuk.pop()
    if (tumpuk.length) catat('balik', tumpuk.at(-1).baris, {}, { dari: k }, 'balik')
  }
  // sebelum dijalankan: pola heap(1), heap(2), sampai heap(n)
  for (let k = 1; k <= n; k++) catat('pola', [], {}, { pola: k })
  jejak.forEach(({ a, langkah }, ke) => {
    for (const { jenis, x, y } of langkah) {
      if (jenis === 'panggil') panggil(x)
      else if (jenis === 'kembali') kembali(x)
      else {
        tumpuk.at(-1).i++
        catat('for', [11])
        catat('tukar', [y % 2 ? 12 : 13], { ke, a, skor: null }, { x, y, lalu: jejak[ke - 1].a })
      }
    }
    catat('skor', [3, 4, 5], { skor: skor[ke], jadi: ke + 1 })
    catat('banding', [6], {}, { rekor: skor[ke].baru })
    if (skor[ke].baru) catat('simpan', [7, 8], { maks: skor[ke].jumlah, terbaik: a })
  })
  for (let k = 1; k <= n; k++) kembali(k)
  catat('selesai', [])
  return hasil
}

// Satu kalimat biasa untuk setiap langkah.
export function kalimat(l, { cara, n, pemain, slot }) {
  const nama = (p) => namaPendek(pemain?.[p]?.nama ?? `Pemain ${p + 1}`)
  const pos = (s) => namaPosisi(slot, s).toLowerCase()
  const { i, k } = l
  switch (l.jenis) {
    case 'mulai': return `Susunan awal: ${l.a.map((p, s) => `${nama(p)} di ${pos(s)}`).join(', ')}.`
    case 'skor': return `Hitung skornya: ${l.skor.nilai.join(' + ')} = ${l.skor.jumlah}.${l.jadi === 1 ? ` Penjumlahannya diulang ${n} kali, sekali untuk tiap pemain.` : ''}`
    case 'banding':
      if (l.maks === null) return `Belum ada skor lain, jadi ${l.skor.jumlah} otomatis yang tertinggi.`
      return l.rekor ? `${l.skor.jumlah} lebih tinggi dari ${l.maks}. Rekor baru!` : `${l.skor.jumlah} tidak lebih tinggi dari ${l.maks}, jadi dilewati.`
    case 'simpan': return `${l.pertama ? 'Baru ada satu susunan, jadi ini yang tertinggi. ' : ''}Simpan skornya, ${l.maks}, dan susunannya.`
    case 'tukar': {
      const siapa = `${nama(l.lalu[l.x])} dan ${nama(l.lalu[l.y])} bertukar tempat.`
      const besar = cara === 'iteratif' ? `i = ${l.y}` : `k = ${k}`
      const ganjil = (cara === 'iteratif' ? l.y : k) % 2
      const maju = l.y % 2 ? (cara === 'iteratif' ? ` dan c[${l.y}] = ${l.x}` : ` dan i = ${l.x}`) : ''
      return `${besar} ${ganjil ? 'ganjil' : 'genap'}${maju}, jadi tukar A[${l.x}] dengan A[${l.y}]. ${siapa}`
    }
    // iteratif
    case 'c-awal': return 'Semua catatan c mulai dari 0, karena belum ada posisi yang menukar.'
    case 'i-awal': return `Mulai mengecek dari i = 1, yaitu ${pos(1)}.`
    case 'while': return `i = ${i}, masih kurang dari ${n}, jadi lanjut.`
    case 'cek': return l.boleh
      ? `Giliran ${pos(i)}. c[${i}] = ${l.c[i]}, masih kurang dari ${i}, jadi boleh menukar.`
      : `Giliran ${pos(i)}. c[${i}] = ${l.c[i]}, sudah penuh, jadi lewat ke else.`
    case 'tambah': return `Catat: ${pos(i)} sudah menukar ${l.c[i]} kali, jadi c[${i}] = ${l.c[i]}.`
    case 'ulang': return `Kembali ke i = 1, dicek lagi dari ${pos(1)}.`
    case 'kosong': return `Kosongkan catatan ${pos(i)}: c[${i}] kembali ke 0.`
    case 'naik': return i < n ? `Pindah ke posisi berikutnya, i = ${i}, yaitu ${pos(i)}.` : `i jadi ${i}. Posisinya sudah habis.`
    // rekursif
    case 'pola':
      if (l.pola === 1) return 'heap(1) paling gampang: langsung hitung skor. Dapat 1 susunan.'
      if (l.pola === 2) return 'heap(2) isinya heap(1), tukar, lalu heap(1) lagi. Dapat 2 susunan.'
      return `heap(${l.pola}) isinya heap(${l.pola - 1}) sebanyak ${l.pola} kali, diselingi tukar. ${l.pola} × ${faktorial(l.pola - 1)} = ${faktorial(l.pola)} susunan.`
    case 'cek-k': {
      const buka = l.lembar.length === 1 ? `Mulai dari heap(${k}).` : `Lembar baru, heap(${k}).`
      return k === 1 ? `${buka} k = 1, jadi berhenti memanggil dan hitung skor.` : `${buka} k = ${k}, bukan 1, jadi lewat ke else.`
    }
    case 'panggil': return `heap(${k}) memanggil heap(${k - 1}), lalu menunggu. ${nama(l.a[k - 1])} ditahan di ${pos(k - 1)}.`
    case 'balik': return `heap(${l.dari}) selesai, lembarnya dibuang. Balik ke heap(${k}), ke baris yang tadi menunggu.`
    case 'for': return `heap(${k}) lanjut ke baris berikutnya. i = ${i}, jadi masih ada giliran menukar.`
    case 'habis': return `heap(${k}) sudah menukar ${k - 1} kali, gilirannya habis. heap(${k}) selesai.`
    case 'selesai': return cara === 'iteratif'
      ? `i = ${i}, tidak kurang dari ${n} lagi. Selesai, ${faktorial(n)} susunan sudah dicoba dan skor tertingginya ${l.maks}.`
      : `heap(${n}) selesai. ${faktorial(n)} susunan sudah dicoba dan skor tertingginya ${l.maks}.`
  }
}
