// Tribun dan penontonnya. Empat sisi lurus memegang kartu koreo; warna setiap
// kartu dibaca dari kanvas kecil, satu piksel untuk satu penonton.
import * as THREE from 'three'
import { gerakKurang } from './bantu.js'

const BARIS = 24
const PANJANG = 112 // penonton per baris di sisi panjang
const PENDEK = 72
const LEBAR = (PANJANG + PENDEK) * 2
const SISI = { jauh: [0, PANJANG], kanan: [PANJANG, PENDEK], dekat: [PANJANG + PENDEK, PANJANG], kiri: [PANJANG * 2 + PENDEK, PENDEK] }
const HX = 66
const HZ = 46
const SUDUT = 10
const tinggi = (r) => 2.6 + r * 1.06
const mundur = (r) => r * 1.42

// huruf 5 x 7, satu angka biner per baris
const HURUF = {
  0: '0e11131519110e', 1: '040c040404040e', 2: '0e11010204081f', 3: '1f02040201110e', 4: '02060a121f0202', 5: '1f101e0101110e', 6: '0608101e11110e', 7: '1f010204080808', 8: '0e11110e11110e', 9: '0e11110f01020c',
  A: '0e11111f111111', C: '0e11101010110e', E: '1f10101e10101f', F: '1f10101e101010', G: '0e11101713110f', I: '0e04040404040e', K: '11121418141211', L: '1010101010101f', M: '111b1515111111', N: '11191513111111', O: '0e11111111110e', R: '1e11111e141211', S: '0f10100e01011e', T: '1f040404040404', U: '1111111111110e', ' ': '00000000000000', '.': '00000000000303',
}
const lebarHuruf = (h) => (h === '.' ? 2 : h === ' ' ? 3 : 5)

export class Tribun {
  constructor(adegan) {
    this.kanvas = [0, 1].map(() => {
      const k = document.createElement('canvas')
      k.width = LEBAR
      k.height = BARIS
      const t = new THREE.CanvasTexture(k)
      t.colorSpace = THREE.SRGBColorSpace
      t.minFilter = t.magFilter = THREE.NearestFilter
      t.generateMipmaps = false
      return { k, c: k.getContext('2d'), t }
    })
    this.u = {
      uWaktu: { value: 0 }, uTerang: { value: 0 }, uSorak: { value: 0 }, uGanti: { value: 2 },
      uLama: { value: this.kanvas[0].t }, uBaru: { value: this.kanvas[1].t },
    }
    this.tujuanSorak = 0
    this.buatBeton(adegan)
    this.buatPenonton(adegan)
    for (const x of [0, 1]) this.lukis(this.kanvas[x].c, '', {})
  }

  buatBeton(adegan) {
    // undakan: cincin persegi bersudut tumpul, satu untuk setiap baris
    const titik = []
    const indeks = []
    const N = 96
    const cincin = (d, y) => {
      const rr = SUDUT + d
      for (let i = 0; i < N; i++) {
        const s = (i / N) * Math.PI * 2
        const c = Math.cos(s)
        const n = Math.sin(s)
        titik.push(Math.sign(c) * (HX - SUDUT) + c * rr, y, Math.sign(n) * (HZ - SUDUT) + n * rr)
      }
    }
    cincin(-1.4, 0)
    for (let r = 0; r <= BARIS; r++) { cincin(mundur(r) - 1.2, tinggi(r) - 0.9); cincin(mundur(r) + 0.2, tinggi(r) - 0.9) }
    cincin(mundur(BARIS) + 3, tinggi(BARIS) - 0.9)
    cincin(mundur(BARIS) + 5, -4)
    const cincinnya = titik.length / 3 / N
    for (let j = 0; j < cincinnya - 1; j++) for (let i = 0; i < N; i++) {
      const a = j * N + i
      const b = j * N + ((i + 1) % N)
      indeks.push(a, a + N, b, b, a + N, b + N)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(titik, 3))
    g.setIndex(indeks)
    const datar = g.toNonIndexed()
    datar.computeVertexNormals()
    adegan.add(new THREE.Mesh(datar, new THREE.MeshStandardMaterial({ color: '#0d3128', roughness: 0.9, side: THREE.DoubleSide, envMapIntensity: 0.3 })))
  }

  buatPenonton(adegan) {
    const tempat = []
    const peta = []
    const acak = []
    const taruh = (x, y, z, putar, u, v) => { tempat.push(x, y, z, putar); peta.push(u, v); acak.push(Math.random(), Math.random(), Math.random()) }
    for (let r = 0; r < BARIS; r++) {
      const y = tinggi(r)
      const d = mundur(r)
      const v = (r + 0.5) / BARIS
      const u = (sisi, i) => (SISI[sisi][0] + i + 0.5) / LEBAR
      for (let i = 0; i < PANJANG; i++) {
        const x = i - (PANJANG - 1) / 2
        taruh(x, y, -HZ - d, 0, u('jauh', i), v)
        taruh(-x, y, HZ + d, Math.PI, u('dekat', i), v)
      }
      for (let i = 0; i < PENDEK; i++) {
        const z = i - (PENDEK - 1) / 2
        taruh(HX + d, y, z, -Math.PI / 2, u('kanan', i), v)
        taruh(-HX - d, y, -z, Math.PI / 2, u('kiri', i), v)
      }
      const jari = SUDUT + d
      const banyak = Math.floor((jari * Math.PI) / 2 / 1.02)
      for (let i = 1; i < banyak; i++) for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        if (Math.random() < 0.06) continue
        const s = (i / banyak) * (Math.PI / 2)
        const x = sx * (HX - SUDUT + Math.cos(s) * jari)
        const z = sz * (HZ - SUDUT + Math.sin(s) * jari)
        taruh(x, y, z, Math.atan2(-sx * Math.cos(s), -sz * Math.sin(s)), -1, 0)
      }
    }
    const g = new THREE.InstancedBufferGeometry()
    const dasar = new THREE.PlaneGeometry(1, 1.34)
    g.index = dasar.index
    g.setAttribute('position', dasar.attributes.position)
    g.setAttribute('uv', dasar.attributes.uv)
    g.setAttribute('aTempat', new THREE.InstancedBufferAttribute(new Float32Array(tempat), 4))
    g.setAttribute('aPeta', new THREE.InstancedBufferAttribute(new Float32Array(peta), 2))
    g.setAttribute('aAcak', new THREE.InstancedBufferAttribute(new Float32Array(acak), 3))
    g.instanceCount = acak.length / 3
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      side: THREE.DoubleSide, uniforms: this.u,
      vertexShader: `
        attribute vec4 aTempat; attribute vec2 aPeta; attribute vec3 aAcak;
        uniform float uWaktu, uSorak, uGanti; uniform sampler2D uLama, uBaru;
        varying vec2 vUv; varying vec3 vKartu; varying float vLebar; varying vec3 vAcak; varying float vGelap;
        void main() {
          vUv = uv; vAcak = aAcak;
          vec3 p = position;
          p.y += abs(sin(uWaktu * (5. + aAcak.x * 3.) + aAcak.y * 6.28)) * uSorak * (aPeta.x >= 0. ? .22 : .9) + sin(uWaktu * 1.3 + aAcak.x * 6.28) * .06;
          p.x += sin(uWaktu * 1.1 + aAcak.y * 6.28) * .05;
          vLebar = 0.;
          if (aPeta.x >= 0.) {
            // kartu dibalik bergelombang dari kiri ke kanan
            float kolom = fract(aPeta.x * ${LEBAR.toFixed(1)} / 112.);
            float f = clamp((uGanti * 1.7 - kolom - aAcak.z * .16) / .32, 0., 1.);
            vec4 k = f < .5 ? texture2D(uLama, aPeta) : texture2D(uBaru, aPeta);
            vKartu = k.rgb; vLebar = k.a > .5 ? abs(cos(f * 3.14159)) : 0.;
          }
          float c = cos(aTempat.w), s = sin(aTempat.w);
          vec3 w = vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z) + aTempat.xyz;
          vGelap = .72 + .28 * smoothstep(0., 24., aTempat.y);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(w, 1.);
        }`,
      fragmentShader: `
        uniform float uTerang, uWaktu; varying vec2 vUv; varying vec3 vKartu; varying float vLebar; varying vec3 vAcak; varying float vGelap;
        void main() {
          vec2 q = vUv - .5;
          vec3 w;
          if (abs(q.x) < .475 * vLebar && abs(q.y) < .485) {
            w = vKartu * (.94 + .16 * vAcak.y) * mix(.72, 1., vLebar);
          } else {
            float kepala = length((q - vec2(0., .27)) * vec2(1., 1.25)) - .17;
            float badan = max(abs(q.x) - .34 + max(0., q.y + .05) * .7, q.y - .1);
            if (kepala > 0. && badan > 0.) discard;
            vec3 baju = vAcak.x < .3 ? vec3(.012,.075,.052) : vAcak.x < .56 ? vec3(.03,.19,.13) : vAcak.x < .7 ? vec3(.66,.6,.46) : vAcak.x < .78 ? vec3(.72,.43,.1) : vAcak.x < .9 ? vec3(.04,.12,.62) : vec3(.72,.1,.03);
            w = kepala < 0. ? mix(vec3(.2,.09,.05), vec3(.72,.46,.3), vAcak.y) : baju;
            w *= .55;
          }
          w *= vGelap * mix(.07, 1., uTerang);
          // kilat kamera ponsel sesekali
          float kilat = step(.9985, fract(vAcak.z * 91.7 + floor(uWaktu * 9. + vAcak.x * 50.) * .1373 * (vAcak.y + .3)));
          w = mix(w, vec3(5., 4.6, 3.8), kilat * step(length(q - vec2(0., .1)), .22) * .9);
          gl_FragColor = vec4(w, 1.);
          #include <colorspace_fragment>
        }`,
    }))
    m.frustumCulled = false
    adegan.add(m)
    this.banyak = g.instanceCount
  }

  tulis(c, sisi, teks, warna) {
    const [x0, lebar] = SISI[sisi]
    const satu = [...teks].reduce((j, h) => j + lebarHuruf(h) + 1, -1)
    const sx = Math.max(1, Math.min(3, Math.floor((lebar - 6) / satu)))
    const sy = Math.max(2, sx)
    let x = x0 + Math.round((lebar - satu * sx) / 2)
    const y = Math.round((BARIS - 7 * sy) / 2)
    c.fillStyle = warna
    for (const h of teks) {
      const w = lebarHuruf(h)
      const pola = HURUF[h] ?? HURUF[' ']
      for (let b = 0; b < 7; b++) {
        const bit = parseInt(pola.slice(b * 2, b * 2 + 2), 16)
        for (let i = 0; i < w; i++) if (bit & (1 << (w - 1 - i))) c.fillRect(x + i * sx, y + b * sy, sx, sy)
      }
      x += (w + 1) * sx
    }
  }

  lukis(c, teks, { latar = '#0c4a37', warna = '#ffe9bd', tegak } = {}) {
    c.clearRect(0, 0, LEBAR, BARIS)
    const isi = (sisi, w) => { c.fillStyle = w; c.fillRect(SISI[sisi][0], 0, SISI[sisi][1], BARIS) }
    // sudut serong di sisi yang memegang angka
    const utama = tegak ? 'kanan' : 'jauh'
    isi('kiri', '#1d4fe0')
    this.tulis(c, 'kiri', 'ITERATIF', '#ffffff')
    if (!tegak) { isi('kanan', '#d83c14'); this.tulis(c, 'kanan', 'REKURSIF', '#ffffff') }
    if (tegak) for (const [i, w] of [[0, '#1d4fe0'], [1, '#d83c14']]) { c.fillStyle = w; c.fillRect(SISI.jauh[0] + i * 56, 0, 56, BARIS) }
    if (teks) { isi(utama, latar); this.tulis(c, utama, teks, warna) }
  }

  koreo(teks, pilihan = {}) {
    const [lama, baru] = this.kanvas
    if (pilihan.langsung) {
      this.lukis(baru.c, teks, pilihan)
      baru.t.needsUpdate = true
      this.u.uGanti.value = 2
      return
    }
    lama.c.clearRect(0, 0, LEBAR, BARIS)
    lama.c.drawImage(baru.k, 0, 0)
    this.lukis(baru.c, teks, pilihan)
    lama.t.needsUpdate = baru.t.needsUpdate = true
    this.u.uGanti.value = 0
  }

  sorak(v) { this.tujuanSorak = gerakKurang() ? 0 : v }

  gambar(t, terang) {
    const dt = Math.min(0.05, t - (this.lalu ?? t))
    this.lalu = t
    this.u.uWaktu.value = gerakKurang() ? 0 : t
    this.u.uTerang.value = terang
    this.u.uSorak.value += (this.tujuanSorak - this.u.uSorak.value) * Math.min(1, dt * 4)
    if (this.u.uGanti.value < 2) this.u.uGanti.value += dt / 1.1
  }
}
