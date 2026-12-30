// Stadion mini 3D. Bidak ke-p adalah pemain ke-p; susunan[s] = pemain di posisi s.
import * as THREE from 'three'
import gsap from 'gsap'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { gerakKurang, namaPendek } from './bantu.js'
import { bahanEmas, EMAS, MALAM, Olahan, pantulanStudio } from './cahaya3d.js'
import { Tribun } from './tribun3d.js'
import { Kota } from './kota3d.js'

// animasi mengikuti jam, jadi tetap selesai tepat waktu di laptop yang lambat
gsap.ticker.lagSmoothing(0)

const P = 105
const L = 68
const WARNA = { iteratif: '#2f62f5', rekursif: '#ee4a1e' }

const halus = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)
const tempat = (slot) => new THREE.Vector3((50 - slot.y) * 1.02, 0, (slot.x - 50) * 0.79)
// lampu stadion berkedip dua kali sebelum menyala penuh
const kedip = (u) => (u < 0.18 ? 0.75 : u < 0.32 ? 0.06 : u < 0.5 ? 0.9 : u < 0.62 ? 0.25 : 1)
const V = (...a) => new THREE.Vector3(...a)

function gambarCahaya() {
  const k = document.createElement('canvas')
  k.width = k.height = 256
  const c = k.getContext('2d')
  const g = c.createRadialGradient(128, 128, 0, 128, 128, 128)
  g.addColorStop(0, 'rgba(255,252,238,1)')
  g.addColorStop(0.12, 'rgba(255,246,214,.55)')
  g.addColorStop(0.4, 'rgba(255,232,190,.12)')
  g.addColorStop(1, 'rgba(255,220,160,0)')
  c.fillStyle = g
  c.fillRect(0, 0, 256, 256)
  return new THREE.CanvasTexture(k)
}

// Kanvas stadion dipakai bergantian oleh papan, kota, dan balapan di adu cepat.
export const panggung = { lap: null, mengukur: false, pendengar: new Set() }
export function pasangPanggung(lap) { panggung.lap = lap; panggung.pendengar.forEach((f) => f()) }

const R_LOMBA = 2.1
const FOV = 32
const MULAI_X = -46
const AKHIR_X = P / 2 + 1.4

// Bola sepak klasik: 12 segi lima berwarna dan 20 segi enam putih. Tiap piksel
// ikut bidang yang paling dekat, garis jahitan ada di antara dua bidang.
function teksturBola(warna) {
  const W = 768
  const T = 384
  const bidang = []
  const ico = new THREE.IcosahedronGeometry(1, 0).attributes.position
  const baru = (v, jarak, lima) => { if (!bidang.some((b) => b.lima === lima && b.v.dot(v) > 0.99)) bidang.push({ v, jarak, lima }) }
  for (let i = 0; i < ico.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map((j) => V().fromBufferAttribute(ico, i + j).normalize())
    for (const v of [a, b, c]) baru(v, 2.32744, true)
    baru(a.clone().add(b).add(c).normalize(), 2.26728, false)
  }
  const k = document.createElement('canvas')
  k.width = W
  k.height = T
  const c = k.getContext('2d')
  const g = c.createImageData(W, T)
  const w = new THREE.Color(warna).getRGB({}, THREE.SRGBColorSpace)
  for (let y = 0; y < T; y++) for (let x = 0; x < W; x++) {
    const phi = (x / W) * Math.PI * 2
    const th = (y / T) * Math.PI
    const p = [-Math.cos(phi) * Math.sin(th), Math.cos(th), Math.sin(phi) * Math.sin(th)]
    let satu = -9
    let dua = -9
    let lima = false
    for (const { v, jarak, lima: l } of bidang) {
      const d = (p[0] * v.x + p[1] * v.y + p[2] * v.z) / jarak
      if (d > satu) { dua = satu; satu = d; lima = l } else if (d > dua) dua = d
    }
    const jahit = Math.min(1, (satu - dua) / 0.0055)
    const isi = lima ? [w.r, w.g, w.b] : [1, 1, 1]
    for (let n = 0; n < 3; n++) g.data[(y * W + x) * 4 + n] = 255 * isi[n] * (0.45 + 0.55 * jahit)
    g.data[(y * W + x) * 4 + 3] = 255
  }
  c.putImageData(g, 0, 0)
  const t = new THREE.CanvasTexture(k)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

export class Lapangan {
  constructor(wadah, wadahLabel) {
    this.wadah = wadah
    this.wadahLabel = wadahLabel
    this.bidak = []
    this.gerak = new Map()
    this.kursor = { x: 0, y: 0 }
    this.geser = { x: 0, y: 0 }
    this.diam = gerakKurang()
    this.nyala = [0, 0, 0, 0]
    // buka: 0 = pandangan udara, 1 = pandangan siaran. dekat: maju saat hasil ditemukan.
    this.kam = { buka: this.diam ? 1 : 0, dekat: 0, putar: 0 }
    // naik: 0 = pandangan siaran, 1 = melihat stadion dari atas. Setelah itu
    // kamera menjauh mengikuti banyaknya stadion yang terisi.
    this.naik = 0
    this.isiKota = { stadion: 0.5, jauh: 0.5, alir: 0 }

    this.r = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    this.r.setPixelRatio(Math.min(devicePixelRatio, 1.75))
    this.r.shadowMap.enabled = true
    this.r.shadowMap.type = THREE.PCFShadowMap
    this.r.shadowMap.autoUpdate = false
    wadah.appendChild(this.r.domElement)

    this.adegan = new THREE.Scene()
    this.adegan.background = new THREE.Color(MALAM)
    this.adegan.fog = new THREE.Fog(MALAM, 260, 620)
    this.adegan.environment = pantulanStudio(this.r)
    this.kamera = new THREE.PerspectiveCamera(FOV, 1, 5, 900)
    this.olahan = new Olahan(this.r, this.adegan, this.kamera, { kuat: 0.3, jari: 0.62, batas: 1, pajan: 0.92 })
    this.langit = new THREE.HemisphereLight('#d8efe2', '#0d4a30', 0)
    this.adegan.add(this.langit)

    this.buatRumput()
    this.buatPapanIklan()
    this.buatGawang(-1)
    this.buatGawang(1)
    this.buatBendera()
    this.buatMenara()
    this.buatKota()
    this.buatBola()
    this.buatKertas()
    this.siapkanBentuk()
    this.tribun = new Tribun(this.adegan)
    this.buatLomba()
    this.rinci = this.adegan.children.filter((o) => !o.isLight && ![this.tanah, this.kertas, this.lampuKota, this.lomba].includes(o))
    this.kota = new Kota(this.adegan, MALAM)

    this.pengamat = new ResizeObserver(() => this.ukuran())
    this.pengamat.observe(wadah)
    this.pandang = new IntersectionObserver(([e]) => { this.terlihat = e.isIntersecting; this.minta() })
    this.pandang.observe(wadah)
    this.tetikus = (e) => {
      if (e.pointerType !== 'mouse' || this.diam) return
      this.kursor = { x: e.clientX / innerWidth - 0.5, y: e.clientY / innerHeight - 0.5 }
    }
    addEventListener('pointermove', this.tetikus)
    this.ukuran()
    if (this.diam) this.nyala.fill(1)
  }

  // Menyusun shader dan tekstur selagi layar pembuka masih menutup.
  hangatkan() {
    this.gambar(performance.now())
  }

  jatuhkan(tunda) {
    if (this.diam) return
    this.susunan.forEach((p, s) => {
      const ke = tempat(this.slot[s])
      const g = this.bidak[p].g
      g.position.set(ke.x, 46, ke.z)
      this.gerak.set(p, { mulai: performance.now() + tunda + s * 55, lama: 560, dari: g.position.clone(), ke, jatuh: true })
    })
  }

  // Lampu menyala satu per satu, kamera turun dari udara ke tribun.
  buka() {
    if (this.diam || this.dibuka) return
    this.dibuka = true
    if (this.susunan) this.jatuhkan(2300)
    const tl = gsap.timeline()
    this.nyala.forEach((_, i) => {
      const o = { v: 0 }
      tl.to(o, { v: 1, duration: 0.5, ease: 'none', onUpdate: () => { this.nyala[i] = kedip(o.v) } }, 0.25 + i * 0.22)
      tl.set({}, { onComplete: () => { this.nyala[i] = 1 } }, 0.8 + i * 0.22)
    })
    tl.to(this.kam, { buka: 1, duration: 3.4, ease: 'expo.inOut' }, 0)
    this.animasi = tl
  }

  buatRumput() {
    const S = 18
    const lebar = P + 16
    const tinggi = L + 12
    const k = document.createElement('canvas')
    k.width = lebar * S
    k.height = tinggi * S
    const c = k.getContext('2d')
    c.fillStyle = '#0c5a36'
    c.fillRect(0, 0, k.width, k.height)
    c.translate(8 * S, 6 * S)
    // pola potongan rumput kotak-kotak
    for (let i = 0; i < 14; i++) for (let j = 0; j < 8; j++) {
      c.fillStyle = i % 2 ? (j % 2 ? '#268c50' : '#218248') : (j % 2 ? '#166b3c' : '#115f34')
      c.fillRect((i * P * S) / 14, (j * L * S) / 8, (P * S) / 14 + 1, (L * S) / 8 + 1)
    }
    c.globalAlpha = 0.08
    for (let i = 0; i < 60000; i++) {
      c.fillStyle = i % 2 ? '#dfffd0' : '#03210f'
      c.fillRect(Math.random() * lebar * S - 8 * S, Math.random() * tinggi * S - 6 * S, 1.5, 2 + Math.random() * 7)
    }
    c.globalAlpha = 0.96
    c.strokeStyle = c.fillStyle = '#fff'
    c.lineWidth = 0.42 * S
    const kotak = (x, y, w, h) => c.strokeRect(x * S, y * S, w * S, h * S)
    const busur = (x, y, r, a = 0, b = Math.PI * 2) => { c.beginPath(); c.arc(x * S, y * S, r * S, a, b); c.stroke() }
    const titik = (x, y) => { c.beginPath(); c.arc(x * S, y * S, 0.5 * S, 0, 7); c.fill() }
    kotak(0, 0, P, L)
    c.beginPath(); c.moveTo((P / 2) * S, 0); c.lineTo((P / 2) * S, L * S); c.stroke()
    busur(P / 2, L / 2, 9.15); titik(P / 2, L / 2)
    for (const sisi of [0, 1]) {
      const x = (a) => (sisi ? P - a : a)
      kotak(Math.min(x(0), x(16.5)), 13.84, 16.5, 40.32)
      kotak(Math.min(x(0), x(5.5)), 24.84, 5.5, 18.32)
      titik(x(11), L / 2)
      const s = 0.925
      sisi ? busur(P - 11, L / 2, 9.15, Math.PI - s, Math.PI + s) : busur(11, L / 2, 9.15, -s, s)
    }
    const t = new THREE.CanvasTexture(k)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = this.r.capabilities.getMaxAnisotropy()
    const rumput = new THREE.Mesh(new THREE.PlaneGeometry(lebar, tinggi), new THREE.MeshStandardMaterial({ map: t, roughness: 0.82, envMapIntensity: 0.12 }))
    rumput.rotation.x = -Math.PI / 2
    rumput.receiveShadow = true
    this.adegan.add(rumput)
    const lintasan = new THREE.Mesh(new THREE.PlaneGeometry(150, 110), new THREE.MeshStandardMaterial({ color: '#0b3529', roughness: 0.7, envMapIntensity: 0.1 }))
    lintasan.rotation.x = -Math.PI / 2
    lintasan.position.y = -0.12
    this.adegan.add(lintasan)
  }

  // Papan LED di tepi lapangan, tulisannya berjalan.
  buatPapanIklan() {
    const k = document.createElement('canvas')
    k.width = 2048
    k.height = 64
    const c = k.getContext('2d')
    c.fillStyle = '#04150f'
    c.fillRect(0, 0, 2048, 64)
    c.font = '800 46px "Sofia Sans Extra Condensed Variable", sans-serif'
    c.textBaseline = 'middle'
    const isi = [['HEAP’S ALGORITHM', '#fff6e0'], ['ITERATIF', '#86a8ff'], ['O(N · N!)', '#ffd27a'], ['REKURSIF', '#ff8f6b'], ['11 PEMAIN', '#fff6e0'], ['O(N · N!)', '#ffd27a']]
    const lebar = isi.map(([s]) => c.measureText(s).width)
    const sela = (2048 - lebar.reduce((a, b) => a + b, 0)) / isi.length
    let x = sela / 2
    isi.forEach(([s, w], i) => { c.fillStyle = w; c.fillText(s, x, 35); x += lebar[i] + sela })
    const t = new THREE.CanvasTexture(k)
    t.colorSpace = THREE.SRGBColorSpace
    t.wrapS = THREE.RepeatWrapping
    t.anisotropy = 8
    this.iklan = []
    this.bahanIklan = []
    const bingkai = bahanEmas({ roughness: 0.32, envMapIntensity: 3 })
    for (const [w, x0, z, putar] of [[118, 0, -42.5, 0], [118, 0, 42.5, Math.PI], [80, 62.5, 0, -Math.PI / 2], [80, -62.5, 0, Math.PI / 2]]) {
      const peta = t.clone()
      peta.repeat.set(w / 92, 1)
      const bahan = new THREE.MeshBasicMaterial({ map: peta })
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 2.7, 0.5), [bingkai, bingkai, bingkai, bingkai, bahan, bahan])
      m.position.set(x0, 1.35, z)
      m.rotation.y = putar
      this.adegan.add(m)
      this.iklan.push(peta)
      this.bahanIklan.push(bahan)
    }
  }

  buatGawang(arah) {
    const g = new THREE.Group()
    const putih = new THREE.MeshStandardMaterial({ color: '#fff', roughness: 0.35 })
    const batang = (dari, ke, r = 0.34) => {
      const a = V(...dari)
      const b = V(...ke)
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 10), putih)
      m.position.copy(a).lerp(b, 0.5)
      m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize())
      m.castShadow = true
      g.add(m)
    }
    const l = 6.4
    const t = 6.4
    const d = 5
    batang([0, 0, -l], [0, t, -l]); batang([0, 0, l], [0, t, l]); batang([0, t, -l], [0, t, l])
    batang([d, 0, -l], [0, t, -l], 0.14); batang([d, 0, l], [0, t, l], 0.14); batang([d, 0, -l], [d, 0, l], 0.14)
    const garis = []
    for (let i = 0; i <= 18; i++) { const z = -l + (2 * l * i) / 18; garis.push(d, 0, z, 0, t, z) }
    for (let i = 1; i < 10; i++) { const u = i / 10; garis.push(d * (1 - u), t * u, -l, d * (1 - u), t * u, l) }
    for (const z of [-l, l]) for (let i = 1; i < 6; i++) { const u = i / 6; garis.push(d * u, 0, z, d * u, t * (1 - u), z, 0, t * u, z, d * (1 - u), t * u, z) }
    g.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(garis, 3)), new THREE.LineBasicMaterial({ color: '#fff', transparent: true, opacity: 0.45 })))
    g.position.x = (arah * P) / 2
    if (arah < 0) g.rotation.y = Math.PI
    this.adegan.add(g)
  }

  buatBendera() {
    const tiang = new THREE.CylinderGeometry(0.12, 0.12, 5, 8)
    const kain = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, -1.8, 0, 2.4, -0.9, 0], 3))
    kain.computeVertexNormals()
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      const a = new THREE.Mesh(tiang, new THREE.MeshStandardMaterial({ color: '#fff' }))
      a.position.set((x * P) / 2, 2.5, (z * L) / 2)
      const b = new THREE.Mesh(kain, new THREE.MeshStandardMaterial({ color: EMAS, side: THREE.DoubleSide }))
      b.position.set((x * P) / 2, 4.9, (z * L) / 2)
      a.castShadow = b.castShadow = true
      this.adegan.add(a, b)
    }
  }

  buatMenara() {
    const cahaya = gambarCahaya()
    const besi = new THREE.MeshStandardMaterial({ color: '#33584c', roughness: 0.5 })
    this.menara = []
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const g = new THREE.Group()
      g.position.set(x * 96, 0, z * 76)
      g.rotation.y = Math.atan2(-x * 96, -z * 76)
      const kaki = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.7, 58, 8), besi)
      kaki.position.y = 29
      const panel = new THREE.Mesh(new THREE.BoxGeometry(17, 11, 1), besi)
      panel.position.y = 61
      panel.rotation.x = 0.42
      g.add(kaki, panel)
      const lampu = new THREE.InstancedMesh(new THREE.CircleGeometry(1.12, 20), new THREE.MeshBasicMaterial({ color: '#fff', toneMapped: false }), 24)
      const m = new THREE.Matrix4()
      for (let i = 0; i < 24; i++) lampu.setMatrixAt(i, m.makeTranslation((i % 6) * 2.7 - 6.75, Math.floor(i / 6) * 2.6 - 3.9, 0.56))
      panel.add(lampu)
      const sinar = new THREE.Sprite(new THREE.SpriteMaterial({ map: cahaya, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, toneMapped: false }))
      sinar.position.set(0, 61, 2)
      sinar.scale.setScalar(74)
      g.add(sinar)

      // berkas cahaya ke tengah lapangan
      const pangkal = V(x * 96, 61, z * 76)
      const tuju = V(x * 14, 0, z * 9)
      const panjang = pangkal.distanceTo(tuju)
      const kerucut = new THREE.ConeGeometry(30, panjang, 40, 1, true)
      kerucut.translate(0, -panjang / 2, 0)
      const berkas = new THREE.Mesh(kerucut, new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        uniforms: { uKuat: { value: 0 } },
        vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vA; void main(){ vUv=uv; vN=normalMatrix*normal; vec4 p=modelViewMatrix*vec4(position,1.); vA=-p.xyz; gl_Position=projectionMatrix*p; }',
        fragmentShader: 'uniform float uKuat; varying vec2 vUv; varying vec3 vN; varying vec3 vA; void main(){ float t=pow(min(1.,abs(dot(normalize(vN+1e-5),normalize(vA)))),1.6); gl_FragColor=vec4(vec3(1.,.93,.78)*uKuat*pow(clamp(vUv.y,0.,1.),2.2)*t*.16,1.); }',
      }))
      berkas.position.copy(pangkal)
      berkas.quaternion.setFromUnitVectors(V(0, -1, 0), tuju.clone().sub(pangkal).normalize())
      this.adegan.add(g, berkas)

      const lampuArah = new THREE.DirectionalLight('#fff2d8', 0)
      lampuArah.position.set(x * 62, 58, z * 50)
      lampuArah.castShadow = true
      lampuArah.shadow.mapSize.set(1024, 1024)
      lampuArah.shadow.radius = 4
      lampuArah.shadow.bias = -0.0008
      lampuArah.shadow.normalBias = 0.12
      Object.assign(lampuArah.shadow.camera, { left: -66, right: 66, top: 50, bottom: -50, near: 10, far: 190 })
      this.adegan.add(lampuArah)
      this.menara.push({ lampu: lampu.material, sinar: sinar.material, berkas: berkas.material.uniforms.uKuat, arah: lampuArah, kuat: z < 0 ? 0.85 : 1.35 })
    }
  }

  buatKota() {
    const tanah = new THREE.Mesh(new THREE.CircleGeometry(900, 48), new THREE.MeshBasicMaterial({ color: '#010c0e', toneMapped: false, fog: false }))
    this.tanah = tanah
    tanah.rotation.x = -Math.PI / 2
    tanah.position.y = -4
    this.adegan.add(tanah)
    // lampu kota di sekitar stadion, terlihat waktu kamera masih di udara
    const n = 1500
    const p = new Float32Array(n * 3)
    const w = new Float32Array(n * 3)
    const c = new THREE.Color()
    for (let i = 0; i < n; i++) {
      const jauh = 150 + Math.random() ** 0.7 * 480
      const s = Math.random() * Math.PI * 2
      const petak = 17
      p[i * 3] = i % 2 ? Math.round((Math.cos(s) * jauh) / petak) * petak : Math.cos(s) * jauh
      p[i * 3 + 1] = Math.random() * 7 - 3
      p[i * 3 + 2] = i % 2 ? Math.sin(s) * jauh : Math.round((Math.sin(s) * jauh) / petak) * petak
      if (Math.abs(p[i * 3]) < 118 && Math.abs(p[i * 3 + 2]) < 98) p[i * 3] += 240
      c.set(['#ffcf7a', '#ffbf78', '#e6f0dc', '#fff0cc'][i % 4]).multiplyScalar(0.35 + Math.random() * 0.65).toArray(w, i * 3)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(p, 3))
    g.setAttribute('color', new THREE.BufferAttribute(w, 3))
    this.lampuKota = new THREE.Points(g, new THREE.PointsMaterial({ size: 2.4, vertexColors: true, transparent: true, opacity: 0.9, map: gambarCahaya(), blending: THREE.AdditiveBlending, depthWrite: false }))
    this.adegan.add(this.lampuKota)
  }

  bentukBola(r) {
    const g = new THREE.Group()
    const kulit = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 24), new THREE.MeshPhysicalMaterial({ color: '#fff', roughness: 0.35, clearcoat: 0.6 }))
    kulit.castShadow = true
    g.add(kulit)
    const hitam = new THREE.MeshStandardMaterial({ color: '#0c2527', roughness: 0.4, side: THREE.DoubleSide })
    const u = new THREE.IcosahedronGeometry(1, 0).attributes.position
    const sudah = new Set()
    for (let i = 0; i < u.count; i++) {
      const v = V().fromBufferAttribute(u, i)
      const kunci = v.toArray().map((a) => a.toFixed(2)).join()
      if (sudah.has(kunci)) continue
      sudah.add(kunci)
      const m = new THREE.Mesh(new THREE.CircleGeometry(r * 0.355, 5), hitam)
      m.position.copy(v).multiplyScalar(r * 0.965)
      m.lookAt(v.multiplyScalar(5))
      g.add(m)
    }
    return g
  }

  buatBola() {
    this.bola = this.bentukBola(1.35)
    this.bola.position.set(0, 1.35, 0)
    this.adegan.add(this.bola)
  }

  // Dua bola dan jejaknya untuk balapan iteratif lawan rekursif.
  buatLomba() {
    this.lomba = new THREE.Group()
    this.lomba.visible = false
    this.pelari = Object.fromEntries([['iteratif', -3.5], ['rekursif', 3.5]].map(([c, z]) => {
      const bola = new THREE.Mesh(new THREE.SphereGeometry(R_LOMBA, 48, 32), new THREE.MeshPhysicalMaterial({ map: teksturBola(WARNA[c]), roughness: 0.32, clearcoat: 0.7 }))
      bola.castShadow = true
      const jejak = new THREE.Mesh(new THREE.PlaneGeometry(1, 4.2).rotateX(-Math.PI / 2).translate(0.5, 0, 0), new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, uniforms: { uWarna: { value: new THREE.Color(WARNA[c]) } },
        vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: 'uniform vec3 uWarna; varying vec2 vUv; void main() { float s = abs(vUv.y - .5) * 2.; float inti = 1. - smoothstep(.0, .5, s); gl_FragColor = vec4(mix(uWarna * 1.15, vec3(1.), inti * inti * .55 * vUv.x), (1. - smoothstep(.72, 1., s)) * mix(.42, .96, vUv.x)); \n#include <colorspace_fragment>\n }',
      }))
      jejak.position.set(MULAI_X, 0.09, z)
      bola.position.set(MULAI_X, R_LOMBA, z)
      this.lomba.add(bola, jejak)
      return [c, { bola, jejak, z, u: 0 }]
    }))
    this.adegan.add(this.lomba)
  }

  // u: 0 = garis mulai, 1 = masuk gawang.
  setPelari(cara, u) {
    const p = this.pelari[cara]
    const x = MULAI_X + (AKHIR_X - MULAI_X) * u
    p.bola.rotateOnWorldAxis(V(0, 0, -1), (x - p.bola.position.x) / R_LOMBA)
    p.bola.position.x = x
    p.jejak.scale.x = Math.max(0.001, x - MULAI_X)
    p.u = u
    this.r.shadowMap.needsUpdate = true
    this.minta()
  }

  // Panel adu cepat meminjam kanvas. Papan dan kota mendapatkannya lagi lewat kembalikan().
  pinjam(wadah) {
    if (this.balap) return
    this.asal = this.wadah
    this.balap = { babak: 'siap', kam: null }
    this.tahan = panggung.mengukur
    for (const c of Object.keys(this.pelari)) this.setPelari(c, 0)
    this.hitungLomba(this.teksLomba ?? 'KICKOFF')
    this.lomba.visible = true
    for (const o of this.rinci) o.visible = true
    for (const b of this.bidak) b.g.visible = false
    this.bola.visible = this.lampuKota.visible = false
    for (const o of this.kota.semua) o.visible = false
    this.tanah.material.color.set('#010c0e')
    this.adegan.fog.near = 260
    this.adegan.fog.far = 620
    this.kamera.clearViewOffset()
    this.r.shadowMap.needsUpdate = true
    this.pindah(wadah, true)
  }

  kembalikan() {
    if (!this.balap) return
    this.balap = null
    this.tahan = false
    this.lomba.visible = this.kertas.visible = false
    this.tribun.sorak(0)
    this.kamera.fov = FOV
    this.pindah(this.asal, true)
    this.naikLama = null
    this.r.shadowMap.needsUpdate = true
    if (this.teksKoreo) this.koreo(this.teksKoreo[0], { ...this.teksKoreo[1], langsung: true })
  }

  // babak: siap (di garis mulai), lari, usai (pemenang tampil di tribun)
  setBabak(babak, juara) {
    if (!this.balap) return
    this.balap.babak = babak
    if (babak === 'usai') {
      this.tribun.koreo(juara ? juara.toUpperCase() : 'SERI', { latar: juara ? WARNA[juara] : EMAS, warna: juara ? '#ffffff' : '#0a2620', langsung: this.diam })
      if (!this.diam) this.pesta()
    } else {
      gsap.killTweensOf(this.uKertas)
      this.kertas.visible = false
      this.tribun.sorak(babak === 'lari' ? 0.35 : 0)
    }
    this.minta()
  }

  pesta() {
    this.kertas.visible = true
    this.tribun.sorak(1)
    gsap.fromTo(this.uKertas, { value: 0 }, { value: 6.4, duration: 6.4, ease: 'none', onComplete: () => { this.kertas.visible = false; this.tribun.sorak(0) } })
  }

  hitungLomba(teks) {
    this.teksLomba = teks
    if (!this.balap) return
    this.tribun.koreo(teks, { langsung: true })
    this.minta()
  }

  // Kamera balapan: rendah di belakang bola, ikut dari samping, lalu mundur
  // memperlihatkan gawang dan nama pemenang di tribun.
  kameraBalap(t) {
    const { babak } = this.balap
    const { iteratif: i, rekursif: r } = this.pelari
    const x = (i.bola.position.x + r.bola.position.x) / 2
    const beda = Math.abs(i.bola.position.x - r.bola.position.x)
    // panel sempit di HP: sudut pandang dilebarkan, kamera tetap di dalam stadion
    const s = Math.min(1, Math.max(0, 2.1 - this.kamera.aspect))
    const lebur = (a, b) => a + (b - a) * s
    const ayun = this.diam ? 0 : Math.sin(t / 2600)
    const jauh = 1 + beda / lebur(60, 110)
    const maju = Math.max(i.u, r.u)
    const [p, l] = babak === 'usai'
      ? [V(lebur(12, -1) + ayun * lebur(5, 0.6), lebur(25, 20), lebur(60, 53)), V(lebur(14, -1), lebur(6, 9), lebur(-20, -30))]
      : maju < 0.02
        ? [V(MULAI_X - 6, 5.5 + ayun, lebur(19, 17)), V(MULAI_X + 11, 4.2, -6)]
        : [V(x - lebur(17 + maju * 5, 8), (11 + maju * 3) * jauh, lebur(34, 27) * jauh), V(x + lebur(6 - maju * 13, 5 - maju * 3), lebur(5.4, 6), -4 - maju * 10)]
    this.kamera.fov = lebur(FOV, 58)
    this.olahan.pendar.strength = 0.3
    const k = this.balap.kam
    if (!k || this.diam) this.balap.kam = { p, l, t }
    else {
      const dt = Math.min(0.05, (t - k.t) / 1000)
      const ikut = 1 - Math.exp(-dt * (babak === 'usai' ? 1.9 : 3.4))
      k.p.lerp(p, ikut)
      k.l.lerp(l, ikut)
      k.t = t
    }
    this.kamera.near = 2
    this.kamera.far = 900
    this.kamera.position.copy(this.balap.kam.p)
    this.kamera.lookAt(this.balap.kam.l)
    this.kamera.updateProjectionMatrix()
  }

  // Kertas warna-warni saat formasi terbaik ditemukan.
  buatKertas() {
    const n = 420
    const g = new THREE.InstancedBufferGeometry()
    const dasar = new THREE.PlaneGeometry(1, 0.55)
    g.index = dasar.index
    g.setAttribute('position', dasar.attributes.position)
    const awal = new Float32Array(n * 3)
    const laju = new Float32Array(n * 4)
    const warna = new Float32Array(n * 3)
    const c = new THREE.Color()
    for (let i = 0; i < n; i++) {
      const sisi = i % 2 ? 1 : -1
      awal.set([sisi * (44 + Math.random() * 12), 1, (Math.random() - 0.5) * 30 - 20], i * 3)
      laju.set([-sisi * (6 + Math.random() * 34), 30 + Math.random() * 26, (Math.random() - 0.4) * 26, Math.random() * 6.28], i * 4)
      c.set(['#f2c260', '#fff3d6', '#f7dc9c', '#d99a3a', '#ffffff'][i % 5]).toArray(warna, i * 3)
    }
    g.setAttribute('aAwal', new THREE.InstancedBufferAttribute(awal, 3))
    g.setAttribute('aLaju', new THREE.InstancedBufferAttribute(laju, 4))
    g.setAttribute('aWarna', new THREE.InstancedBufferAttribute(warna, 3))
    g.instanceCount = n
    this.uKertas = { value: 99 }
    this.kertas = new THREE.Mesh(g, new THREE.ShaderMaterial({
      side: THREE.DoubleSide, uniforms: { uT: this.uKertas },
      vertexShader: `attribute vec3 aAwal; attribute vec4 aLaju; attribute vec3 aWarna; uniform float uT; varying vec3 vW;
        void main(){ float t=uT; float r=(1.-exp(-1.5*t))/1.5; vec3 p=aAwal+aLaju.xyz*r*1.6; p.y-=max(0.,t-.35)*7.5*(1.-exp(-t));
          p.x+=sin(t*2.4+aLaju.w)*1.6; p.y=max(p.y,.15);
          float a=t*7.+aLaju.w; float b=t*4.6+aLaju.w*2.; vec3 q=position; q.yz=mat2(cos(a),-sin(a),sin(a),cos(a))*q.yz; q.xz=mat2(cos(b),-sin(b),sin(b),cos(b))*q.xz;
          vW=aWarna*(.62+.38*abs(cos(a))); gl_Position=projectionMatrix*modelViewMatrix*vec4(p+q*smoothstep(6.4,5.2,t),1.); }`,
      fragmentShader: 'varying vec3 vW; void main(){ gl_FragColor=vec4(vW,1.); \n#include <colorspace_fragment>\n }',
    }))
    this.kertas.frustumCulled = false
    this.kertas.visible = false
    this.adegan.add(this.kertas)
  }

  siapkanBentuk() {
    const putar = (titik, n = 36) => new THREE.LatheGeometry(new THREE.SplineCurve(titik.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(30), n)
    const pasang = (g, [x, y, z] = [0, 0, 0], rz = 0, rx = 0) => g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz)), V(1, 1, 1)))
    const badan = putar([[0.01, 4.1], [1.02, 4.12], [1.12, 4.7], [1.3, 6.1], [1.36, 6.9], [1.05, 7.5], [0.45, 7.75], [0.01, 7.78]]).scale(1.12, 1, 0.72)
    const celana = putar([[0.01, 2.95], [1.16, 2.98], [1.18, 3.4], [1.06, 4.2], [0.01, 4.24]]).scale(1.1, 1, 0.76)
    const kapsul = (r, t) => new THREE.CapsuleGeometry(r, t, 6, 14)
    // Baju, celana, dan kaus kaki memakai satu tekstur: 3/4 kiri untuk badan,
    // sisanya lengan, celana, dan kaus kaki.
    badan.rotateY(Math.PI)
    const peta = (g, f) => { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, ...f(a.getX(i), a.getY(i))); return g }
    peta(badan, (x, y) => [0.004 + x * 0.742, y])
    const titik = (x, y) => (g) => peta(g, () => [x, y])
    const lengan = titik(0.81, 0.5)
    const kaki = titik(0.94, 0.25)
    titik(0.94, 0.75)(celana)
    this.bentuk = {
      alas: new THREE.LatheGeometry([[0, 0], [2.5, 0], [2.62, 0.18], [2.6, 0.42], [2.2, 0.85], [1.35, 1.12], [0, 1.18]].map(([x, y]) => new THREE.Vector2(x, y)), 48),
      cincin: new THREE.TorusGeometry(2.56, 0.13, 10, 56).rotateX(Math.PI / 2).translate(0, 0.32, 0),
      bawah: mergeGeometries([kaki(pasang(kapsul(0.42, 1.7), [-0.56, 2.1, 0], -0.05)), kaki(pasang(kapsul(0.42, 1.7), [0.56, 2.1, 0], 0.05)), celana]),
      baju: mergeGeometries([badan, lengan(pasang(kapsul(0.4, 0.75), [-1.62, 6.7, 0], -0.42)), lengan(pasang(kapsul(0.4, 0.75), [1.62, 6.7, 0], 0.42))]),
      kulit: mergeGeometries([pasang(kapsul(0.33, 1.75), [-1.98, 5.55, 0.12], -0.26), pasang(kapsul(0.33, 1.75), [1.98, 5.55, 0.12], 0.26), pasang(new THREE.SphereGeometry(0.92, 28, 20), [0, 8.75, 0])]),
      rambut: pasang(new THREE.SphereGeometry(0.98, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.46), [0, 8.84, -0.08], 0, -0.24),
      nomor: pasang(new THREE.CylinderGeometry(1.44, 1.3, 2.1, 20, 1, true, -0.62, 1.24).scale(1.12, 1, 0.76), [0, 6.05, 0.02]),
    }
    const cat = (color, roughness = 0.36) => new THREE.MeshPhysicalMaterial({ color, roughness, clearcoat: 0.55, clearcoatRoughness: 0.28, envMapIntensity: 0.55 })
    this.bahan = { baju: cat('#fff'), kiper: cat('#fff'), putih: cat('#f7f3e6', 0.22), kayu: cat('#e2b488', 0.5), rambut: cat('#35231a', 0.6), gelap: cat('#0c2a22', 0.2), emas: bahanEmas({ envMapIntensity: 3 }) }
  }

  // Tekstur baju: pola di badan, lalu petak lengan, celana, dan kaus kaki.
  gambarBaju({ baju, pola, kedua, celana }) {
    const k = document.createElement('canvas')
    k.width = 1024
    k.height = 256
    const c = k.getContext('2d')
    const W = 768
    const kotak = (w, x, y, a, b) => { c.fillStyle = w; c.fillRect(x, y, a, b) }
    kotak(baju, 0, 0, 1024, 256)
    // punggung ada di x = W / 2, dada di kedua ujungnya
    if (pola === 'garis') for (let i = 0; i < 6; i++) kotak(kedua, W / 24 + (i * W) / 6, 0, W / 12, 256)
    if (pola === 'datar') for (let i = 0; i < 5; i++) kotak(kedua, 0, 26 + i * 48, W, 24)
    if (pola === 'pita') kotak(kedua, 0, 96, W, 62)
    if (pola === 'belah') { kotak(kedua, W / 2, 0, W / 2, 256) }
    if (pola === 'tengah') { kotak(kedua, W / 2 - 62, 0, 124, 256); kotak(kedua, 0, 0, 62, 256); kotak(kedua, W - 62, 0, 62, 256) }
    if (pola.startsWith('miring')) {
      c.fillStyle = kedua
      for (const x of [0, W / 2]) {
        c.beginPath()
        if (pola === 'miring') { c.moveTo(x, 256); c.lineTo(x + W / 2, 256); c.lineTo(x + W / 2, 0) }
        else { c.moveTo(x + 40, 256); c.lineTo(x + 130, 256); c.lineTo(x + W / 2 - 40, 0); c.lineTo(x + W / 2 - 130, 0) }
        c.fill()
      }
    }
    kotak(pola === 'lengan' || pola === 'belah' ? kedua : baju, W, 0, 128, 256)
    kotak(celana, W + 128, 0, 128, 256)
    const t = new THREE.CanvasTexture(k)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    return t
  }

  // Warna jersey mengikuti klub.
  setKit(kit) {
    this.kit = kit
    for (const [nama, isi] of [['baju', kit], ['kiper', { baju: kit.kiper[0], pola: '', celana: '#0c2a22' }]]) {
      this.bahan[nama].map?.dispose()
      this.bahan[nama].map = this.gambarBaju(isi)
      this.bahan[nama].needsUpdate = true
    }
  }

  bahanNomor(nomor, warna, tepi) {
    const k = document.createElement('canvas')
    k.width = k.height = 128
    const c = k.getContext('2d')
    c.font = '900 88px "Sofia Sans Extra Condensed Variable", sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    if (tepi) { c.strokeStyle = tepi; c.lineWidth = 15; c.lineJoin = 'round'; c.strokeText(nomor, 64, 70, 106) }
    c.fillStyle = warna
    c.fillText(nomor, 64, 70, tepi ? 106 : 118)
    const t = new THREE.CanvasTexture(k)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    return new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 })
  }

  buatBidak(pemain) {
    const kiper = pemain.posisi === 'GK'
    const g = new THREE.Group()
    const orang = new THREE.Group()
    const pasang = (bentuk, bahan, induk = orang) => {
      const m = new THREE.Mesh(this.bentuk[bentuk], bahan)
      m.castShadow = true
      induk.add(m)
      return m
    }
    pasang('alas', kiper ? this.bahan.gelap : this.bahan.putih, g).receiveShadow = true
    pasang('cincin', this.bahan.emas, g).castShadow = false
    pasang('bawah', kiper ? this.bahan.kiper : this.bahan.baju)
    pasang('baju', kiper ? this.bahan.kiper : this.bahan.baju)
    pasang('kulit', this.bahan.kayu)
    pasang('rambut', this.bahan.rambut)
    pasang('nomor', this.bahanNomor(pemain.nomor || '–', kiper ? this.kit.kiper[1] : this.kit.nomor, kiper ? null : this.kit.tepi)).castShadow = false
    g.add(orang)
    g.userData.orang = orang
    g.scale.setScalar(1.26)
    return g
  }

  // Pasang tim baru. Bidak lama dibuang.
  setTim(pemain, slot, n, susunan) {
    this.gerak.clear()
    for (const b of this.bidak) {
      this.adegan.remove(b.g)
      b.g.traverse((o) => { if (o.material?.map && !Object.values(this.bahan).includes(o.material)) { o.material.map.dispose(); o.material.dispose() } })
      b.label.remove()
    }
    this.slot = slot
    this.pemain = pemain
    this.bidak = pemain.slice(0, n).map((p) => {
      const g = this.buatBidak(p)
      const label = document.createElement('div')
      label.className = 'label-bidak'
      label.style.opacity = 0
      label.innerHTML = '<b></b><span></span>'
      label.firstChild.textContent = namaPendek(p.nama)
      this.wadahLabel.appendChild(label)
      this.adegan.add(g)
      return { g, label }
    })
    this.susunan = susunan.slice()
    this.susunan.forEach((p, s) => this.bidak[p].g.position.copy(tempat(slot[s])))
    this.jatuhkan(this.dibuka && this.kam.buka < 0.5 ? 2300 : 0)
    this.taruhBola(0, 0)
    this.tulisLabel()
    this.hadap()
    this.minta()
  }

  taruhBola(x, z) {
    gsap.killTweensOf(this.bola.position)
    this.bola.position.set(x, 1.35, z)
  }

  // Pindahkan bidak ke susunan baru, hanya yang berubah tempat yang bergerak.
  setSusunan(susunan, lama = 900) {
    const kini = performance.now()
    let urut = 0
    susunan.forEach((p, s) => {
      const ke = tempat(this.slot[s])
      const g = this.bidak[p]?.g
      if (!g || (this.susunan[s] === p && !this.gerak.has(p))) return
      const dari = g.position.clone()
      dari.y = 0
      if (this.diam) { g.position.copy(ke); return }
      this.gerak.set(p, { mulai: kini + (lama > 500 ? urut++ * 40 : 0), lama, dari, ke })
    })
    this.susunan = susunan.slice()
    this.tulisLabel()
    this.minta()
  }

  mulaiCari() {
    this.taruhBola(0, 0)
    this.tribun.sorak(0.35)
    if (!this.diam) gsap.to(this.kam, { putar: 0.2, dekat: 0.45, duration: 1.6, ease: 'expo.out' })
  }

  // Bola ditendang ke gawang, kertas beterbangan, tribun bersorak.
  gol() {
    this.kam.putar = this.diam ? 0 : this.kam.putar
    if (this.diam || this.balap) return
    const b = this.bola.position
    const arah = Math.random() > 0.5 ? 1 : -1
    gsap.timeline()
      .to(b, { x: 33, z: arah * 5, duration: 0.55, ease: 'power1.inOut' })
      .to(b, { x: 55, z: -arah * 3.4, duration: 0.42, ease: 'power2.out' })
      .to(b, { y: 4.2, duration: 0.24, ease: 'power2.out' }, '<')
      .to(b, { y: 1.35, duration: 0.36, ease: 'bounce.out' }, '>')
      .call(() => { this.kertas.visible = true; this.tribun.sorak(1) }, null, 0.9)
      .fromTo(this.uKertas, { value: 0 }, { value: 6.4, duration: 6.4, ease: 'none' }, 0.9)
      .call(() => { this.kertas.visible = false; this.tribun.sorak(0) })
    gsap.to(this.kam, { putar: 0, dekat: 0, duration: 2.4, delay: 0.7, ease: 'expo.out' })
  }

  tenang() {
    if (!this.balap) this.tribun.sorak(0)
    gsap.to(this.kam, { putar: 0, dekat: 0, duration: 1.2, ease: 'expo.out' })
    this.taruhBola(0, 0)
  }

  koreo(teks, pilihan) {
    this.teksKoreo = [teks, pilihan]
    if (this.balap) return
    this.tribun.koreo(teks, { ...pilihan, tegak: this.tegak, langsung: pilihan?.langsung || this.diam })
    this.minta()
  }

  tulisLabel() {
    this.susunan?.forEach((p, s) => {
      const b = this.bidak[p]
      if (!b) return
      const potong = this.nilai?.[p] ? this.pemain[p].overall - this.nilai[p][s] : 0
      b.label.dataset.cocok = potong === 0 ? 'pas' : potong <= 5 ? 'selini' : 'salah'
      b.label.lastChild.textContent = potong ? `${this.slot[s].posisi} −${potong}` : this.slot[s].posisi
    })
  }

  hadap() {
    const sudut = this.tegak ? -Math.PI / 2 + 0.25 : 0.3
    for (const b of this.bidak) b.g.rotation.y = sudut
    this.r.shadowMap.needsUpdate = true
  }

  ukuran() {
    const { clientWidth: w, clientHeight: h } = this.wadah
    if (!w || !h) return
    this.r.setSize(w, h)
    this.olahan.ukuran(w, h)
    this.kamera.aspect = w / h
    const dulu = this.tegak
    this.tegak = !this.balap && w / h < 0.9
    const tan = Math.tan((this.kamera.fov * Math.PI) / 360)
    // bagian bawah layar yang tertutup judul dan kendali (di HP keduanya ada di bawah stadion)
    const bawah = this.wadah.closest('.papan')?.querySelector('.papan-bawah')
    const tutup = bawah && getComputedStyle(this.wadah.parentElement).position === 'absolute' ? Math.min(bawah.offsetHeight, h * 0.6) : 0
    const sisa = h - tutup
    // jarak kamera dipilih supaya seluruh lapangan masuk ke bagian yang terlihat
    this.jarak = this.tegak ? Math.max(76 / (tan * this.kamera.aspect * 2) + 40, 150) : Math.max(150 / (tan * this.kamera.aspect * 2) + 40, tutup ? 136 * (h / sisa) : 140)
    this.geserY = this.tegak ? 0 : tutup / 2 - sisa * 0.145
    this.naikLama = null
    this.hadap()
    if (!this.balap && dulu !== this.tegak && this.teksKoreo) this.koreo(...this.teksKoreo)
    this.minta()
  }

  setNaik(v, isiKota) {
    this.naik = v
    this.isiKota = isiKota
    this.minta()
  }

  // Memindahkan kanvas ke wadah lain (di HP, stadion pembuka dan kota stadion terpisah).
  pindah(wadah, paksa) {
    if (this.balap && !paksa) { this.asal = wadah; return }
    if (this.wadah === wadah) return
    this.pengamat.disconnect()
    this.pandang.disconnect()
    this.wadah = wadah
    wadah.appendChild(this.r.domElement)
    this.pengamat.observe(wadah)
    this.pandang.observe(wadah)
    this.ukuran()
  }

  minta() {
    if (!this.bingkai && !this.mati && this.terlihat !== false) this.bingkai = requestAnimationFrame((t) => this.gambar(t))
  }

  gambar(t) {
    this.bingkai = 0
    if (this.gerak.size) this.r.shadowMap.needsUpdate = true
    for (const [p, m] of this.gerak) {
      const g = this.bidak[p].g
      const u = Math.min(Math.max((t - m.mulai) / m.lama, 0), 1)
      const orang = g.userData.orang
      if (m.jatuh) {
        g.position.y = m.dari.y * (1 - u * u)
      } else {
        const e = halus(u)
        g.position.lerpVectors(m.dari, m.ke, e)
        g.position.y = Math.sin(e * Math.PI) * Math.min(5, m.dari.distanceTo(m.ke) * 0.12)
        orang.rotation.z = -Math.sin(u * Math.PI * 2) * 0.16 * Math.sign(m.ke.x - m.dari.x || 1)
      }
      if (u === 1) { g.position.copy(m.ke); orang.rotation.z = 0; this.gerak.delete(p) }
    }

    // bola menggelinding sejauh perpindahannya
    const b = this.bola
    if (this.bolaLama) {
      const dx = b.position.x - this.bolaLama.x
      const dz = b.position.z - this.bolaLama.z
      const d = Math.hypot(dx, dz)
      if (d > 0.001) { b.rotateOnWorldAxis(V(dz / d, 0, -dx / d), d / 1.35); this.r.shadowMap.needsUpdate = true }
    }
    this.bolaLama = b.position.clone()

    const rata = this.nyala.reduce((a, c) => a + c, 0) / 4
    this.menara.forEach((m, i) => {
      const v = this.nyala[i]
      m.lampu.color.setScalar(0.08 + v * 3.4)
      m.sinar.opacity = v
      m.berkas.value = v
      m.arah.intensity = v * m.kuat * 0.82
    })
    this.langit.intensity = 0.12 + rata * 0.6
    this.adegan.environmentIntensity = 0.03 + rata * 0.22
    this.bahanIklan.forEach((b2) => b2.color.setScalar(0.25 + rata * 1.05))
    if (!this.diam) this.iklan.forEach((p) => { p.offset.x = (t / 26000) % 1 })
    this.tribun.gambar(t / 1000, rata)

    if (this.balap) {
      this.kameraBalap(t)
      this.olahan.gambar(t)
      if (!this.diam && !this.tahan) this.minta()
      return
    }

    this.geser.x += (this.kursor.x - this.geser.x) * 0.06
    this.geser.y += (this.kursor.y - this.geser.y) * 0.06
    const { buka, dekat, putar } = this.kam
    const campur = (a, c) => a + (c - a) * buka
    const rad = Math.PI / 180
    const naik = this.naik
    const a = halus(naik)
    const lebur = (x, y, u) => x + (y - x) * u
    // u: 0 saat setengah stadion terisi, 1 saat 499 stadion terisi
    const u = Math.min(1, Math.max(0, Math.log(this.isiKota.jauh / 0.5) / Math.log(998)))
    const angkat0 = campur(64, this.tegak ? 47 : 29) * rad - this.geser.y * 0.07 - dekat * 0.02
    const angkat = lebur(angkat0, lebur(46, this.tegak ? 38 : 25, u) * rad - this.geser.y * 0.05, a)
    const kitar = (this.tegak ? -Math.PI / 2 : 0) + campur(-1.25, 0) + this.geser.x * lebur(0.18, 0.08, a) + putar * Math.sin(t / 1500) - a * lebur(0.5, 0.2, u) + (this.diam ? 0 : a * Math.sin(t / 7000) * 0.05)
    const jarak0 = campur(430, this.jarak) * (1 - dekat * 0.1)
    const jarak = Math.exp(lebur(Math.log(jarak0), Math.log((this.tegak ? 700 : 630) * (this.isiKota.jauh / 0.5) ** (this.tegak ? 0.355 : 0.337)), a))
    const pusat = (this.tegak ? [campur(0, 6), 0, 0] : [0, campur(0, 1), campur(0, -3)]).map((x) => x * (1 - a))
    if (this.kamera.view?.enabled !== true) this.naikLama = null
    this.kamera.position.set(pusat[0] + Math.sin(kitar) * Math.cos(angkat) * jarak, pusat[1] + Math.sin(angkat) * jarak, pusat[2] + Math.cos(kitar) * Math.cos(angkat) * jarak)
    this.kamera.lookAt(...pusat)
    const kunci = `${naik} ${this.isiKota.jauh}`
    if (kunci !== this.naikLama) {
      this.naikLama = kunci
      // tanah melebur ke warna langit supaya tepinya tidak terlihat dari jauh
      this.tanah.material.color.set('#010c0e').lerp(new THREE.Color(MALAM), Math.min(1, a * 1.4))
      const jauh = Math.max(0, jarak - 430)
      // ratusan stadion sudah terang, jadi pendarnya dikecilkan
      this.olahan.pendar.strength = lebur(0.3, this.tegak ? 0.1 : 0.2, a)
      this.kamera.near = Math.max(5, jarak * 0.12)
      this.kamera.far = 900 + jarak * 3
      this.adegan.fog.near = 260 + jauh * 1.2
      this.adegan.fog.far = 620 + jauh * 1.6
      const { clientWidth: w, clientHeight: h } = this.wadah
      this.kamera.setViewOffset(w, h, 0, lebur(this.geserY, -h * lebur(this.tegak ? 0.14 : 0.215, 0.17, u ** 3), a), w, h)
      this.wadahLabel.style.opacity = Math.max(0, 1 - naik * 7)
      // dari jauh stadion rinci diganti versi ringannya
      const dekatnya = jarak < 1500
      for (const o of this.rinci) o.visible = dekatnya
      for (const b2 of this.bidak) b2.g.visible = dekatnya
      this.lampuKota.material.opacity = 0.9 * Math.max(0, 1 - a * 1.6)
      this.lampuKota.visible = a < 0.62
      this.kota.atur({ tampak: a > 0.6, stadion: this.isiKota.stadion, alir: this.isiKota.alir, utama: !dekatnya, kabut: [jarak * 1.02, jarak * 1.62], titik: h * this.r.getPixelRatio() * 1.5, tanah: lebur(0, 1, Math.min(1, Math.max(0, (a - 0.6) / 0.36))), pesta: this.isiKota.pesta ?? 0, rasio: w / h })
      this.tanah.visible = a < 0.97
    }
    this.kota.u.uWaktu.value = this.diam ? 0 : t / 1000
    this.olahan.gambar(t)
    this.tempelLabel()

    if (!this.diam || this.gerak.size) this.minta()
  }

  tempelLabel() {
    const { clientWidth: w, clientHeight: h } = this.wadah
    const v = V()
    const tampak = this.kam.buka > 0.97
    for (const { g, label } of this.bidak) {
      v.copy(g.position)
      this.tegak ? (v.x -= 3.8) : (v.z += 3.8)
      v.project(this.kamera)
      label.style.transform = `translate(-50%, 0) translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px)`
      label.style.opacity = !tampak || g.position.y > 8 ? 0 : 1
    }
  }

  buang() {
    this.mati = true
    cancelAnimationFrame(this.bingkai)
    this.animasi?.kill()
    gsap.killTweensOf([this.kam, this.bola.position, this.uKertas])
    this.pengamat.disconnect()
    this.pandang.disconnect()
    removeEventListener('pointermove', this.tetikus)
    this.adegan.traverse((o) => { o.geometry?.dispose(); [o.material].flat().forEach((m) => { m?.map?.dispose(); m?.dispose?.() }) })
    this.olahan.buang()
    this.r.dispose()
    this.r.domElement.remove()
    for (const b of this.bidak) b.label.remove()
  }
}
