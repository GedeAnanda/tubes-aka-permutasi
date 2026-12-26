// Stadion mini 3D. Bidak ke-p adalah pemain ke-p; susunan[s] = pemain di posisi s.
import * as THREE from 'three'
import gsap from 'gsap'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { gerakKurang, namaPendek } from './bantu.js'
import { Tribun } from './tribun3d.js'

// animasi mengikuti jam, jadi tetap selesai tepat waktu di laptop yang lambat
gsap.ticker.lagSmoothing(0)

const P = 105
const L = 68
const WARNA = { iteratif: '#1d4fe0', rekursif: '#ee4a1e', kiper: '#ffcf3f' }
const MALAM = '#04282b'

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
  g.addColorStop(0.4, 'rgba(190,235,225,.13)')
  g.addColorStop(1, 'rgba(120,220,210,0)')
  c.fillStyle = g
  c.fillRect(0, 0, 256, 256)
  return new THREE.CanvasTexture(k)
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
    // naik: 0 = pandangan siaran, 1 = kamera sejauh stadion tinggal satu titik
    this.naik = 0

    this.r = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    this.r.setPixelRatio(Math.min(devicePixelRatio, 1.75))
    this.r.shadowMap.enabled = true
    this.r.shadowMap.type = THREE.PCFShadowMap
    this.r.shadowMap.autoUpdate = false
    this.r.toneMapping = THREE.ACESFilmicToneMapping
    this.r.toneMappingExposure = 1.05
    this.r.setClearColor(MALAM)
    wadah.appendChild(this.r.domElement)

    this.adegan = new THREE.Scene()
    this.adegan.fog = new THREE.Fog(MALAM, 260, 620)
    const pm = new THREE.PMREMGenerator(this.r)
    this.adegan.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture
    pm.dispose()
    this.kamera = new THREE.PerspectiveCamera(32, 1, 5, 900)
    this.langit = new THREE.HemisphereLight('#bfeee6', '#0d5a38', 0)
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
    this.r.compile(this.adegan, this.kamera)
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
    c.fillStyle = '#0e7a41'
    c.fillRect(0, 0, k.width, k.height)
    c.translate(8 * S, 6 * S)
    // pola potongan rumput kotak-kotak
    for (let i = 0; i < 14; i++) for (let j = 0; j < 8; j++) {
      c.fillStyle = i % 2 ? (j % 2 ? '#2fae63' : '#28a359') : (j % 2 ? '#1c8f4c' : '#178545')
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
    const rumput = new THREE.Mesh(new THREE.PlaneGeometry(lebar, tinggi), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, envMapIntensity: 0.1 }))
    rumput.rotation.x = -Math.PI / 2
    rumput.receiveShadow = true
    this.adegan.add(rumput)
    const lintasan = new THREE.Mesh(new THREE.PlaneGeometry(150, 110), new THREE.MeshStandardMaterial({ color: '#0b4a45', roughness: 1, envMapIntensity: 0.1 }))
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
    c.fillStyle = '#062f33'
    c.fillRect(0, 0, 2048, 64)
    c.font = '800 46px "Sofia Sans Extra Condensed Variable", sans-serif'
    c.textBaseline = 'middle'
    const isi = [['HEAP’S ALGORITHM', '#fff'], ['ITERATIF', '#86a8ff'], ['O(N · N!)', '#ffcf3f'], ['REKURSIF', '#ff8f6b'], ['11 PEMAIN', '#fff'], ['O(N · N!)', '#ffcf3f']]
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
    for (const [w, x0, z, putar] of [[118, 0, -42.5, 0], [118, 0, 42.5, Math.PI], [80, 62.5, 0, -Math.PI / 2], [80, -62.5, 0, Math.PI / 2]]) {
      const peta = t.clone()
      peta.repeat.set(w / 92, 1)
      const bahan = new THREE.MeshBasicMaterial({ map: peta, toneMapped: false })
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 2.7, 0.5), [bahan, bahan, bahan, bahan, bahan, bahan])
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
      const b = new THREE.Mesh(kain, new THREE.MeshStandardMaterial({ color: WARNA.kiper, side: THREE.DoubleSide }))
      b.position.set((x * P) / 2, 4.9, (z * L) / 2)
      a.castShadow = b.castShadow = true
      this.adegan.add(a, b)
    }
  }

  buatMenara() {
    const cahaya = gambarCahaya()
    const besi = new THREE.MeshStandardMaterial({ color: '#3a6664', roughness: 0.6 })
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
        fragmentShader: 'uniform float uKuat; varying vec2 vUv; varying vec3 vN; varying vec3 vA; void main(){ float t=pow(abs(dot(normalize(vN),normalize(vA))),1.6); gl_FragColor=vec4(vec3(.78,1.,.93)*uKuat*pow(vUv.y,2.2)*t*.24,1.); }',
      }))
      berkas.position.copy(pangkal)
      berkas.quaternion.setFromUnitVectors(V(0, -1, 0), tuju.clone().sub(pangkal).normalize())
      this.adegan.add(g, berkas)

      const lampuArah = new THREE.DirectionalLight('#fff6e0', 0)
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
    this.tanah = tanah.material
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
      c.set(['#ffd98a', '#ffcf9a', '#bff3ea', '#fff4d6'][i % 4]).multiplyScalar(0.35 + Math.random() * 0.65).toArray(w, i * 3)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(p, 3))
    g.setAttribute('color', new THREE.BufferAttribute(w, 3))
    this.adegan.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 2.4, vertexColors: true, transparent: true, opacity: 0.9, map: gambarCahaya(), blending: THREE.AdditiveBlending, depthWrite: false })))
  }

  buatBola() {
    const g = new THREE.Group()
    const r = 1.35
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
      const m = new THREE.Mesh(new THREE.CircleGeometry(0.48, 5), hitam)
      m.position.copy(v).multiplyScalar(r * 0.965)
      m.lookAt(v.multiplyScalar(5))
      g.add(m)
    }
    g.position.set(0, r, 0)
    this.bola = g
    this.adegan.add(g)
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
      c.set(['#ffcf3f', '#ffffff', '#5d8bff', '#ff6a3d', '#5fe0a8'][i % 5]).toArray(warna, i * 3)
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
    this.bentuk = {
      alas: new THREE.LatheGeometry([[0, 0], [2.5, 0], [2.62, 0.18], [2.6, 0.42], [2.2, 0.85], [1.35, 1.12], [0, 1.18]].map(([x, y]) => new THREE.Vector2(x, y)), 48),
      bawah: mergeGeometries([pasang(kapsul(0.42, 1.7), [-0.56, 2.1, 0], -0.05), pasang(kapsul(0.42, 1.7), [0.56, 2.1, 0], 0.05), celana]),
      baju: mergeGeometries([badan, pasang(kapsul(0.4, 0.75), [-1.62, 6.7, 0], -0.42), pasang(kapsul(0.4, 0.75), [1.62, 6.7, 0], 0.42)]),
      kulit: mergeGeometries([pasang(kapsul(0.33, 1.75), [-1.98, 5.55, 0.12], -0.26), pasang(kapsul(0.33, 1.75), [1.98, 5.55, 0.12], 0.26), pasang(new THREE.SphereGeometry(0.92, 28, 20), [0, 8.75, 0])]),
      rambut: pasang(new THREE.SphereGeometry(0.98, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.46), [0, 8.84, -0.08], 0, -0.24),
      nomor: pasang(new THREE.CylinderGeometry(1.44, 1.3, 2.1, 20, 1, true, -0.62, 1.24).scale(1.12, 1, 0.76), [0, 6.05, 0.02]),
    }
    const cat = (color, roughness = 0.36) => new THREE.MeshPhysicalMaterial({ color, roughness, clearcoat: 0.55, clearcoatRoughness: 0.28, envMapIntensity: 0.55 })
    this.bahan = { baju: cat(WARNA.iteratif), kiper: cat(WARNA.kiper), putih: cat('#fbfbf7'), kayu: cat('#e2b488', 0.5), rambut: cat('#35231a', 0.6), gelap: cat('#0c2f33') }
  }

  bahanNomor(nomor, gelap) {
    const k = document.createElement('canvas')
    k.width = k.height = 128
    const c = k.getContext('2d')
    c.fillStyle = gelap ? '#0c2f33' : '#fff'
    c.font = '900 88px "Sofia Sans Extra Condensed Variable", sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(nomor, 64, 70, 118)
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
    pasang('bawah', kiper ? this.bahan.gelap : this.bahan.putih)
    pasang('baju', kiper ? this.bahan.kiper : this.bahan.baju)
    pasang('kulit', this.bahan.kayu)
    pasang('rambut', this.bahan.rambut)
    pasang('nomor', this.bahanNomor(pemain.nomor || '–', kiper)).castShadow = false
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
      b.g.traverse((o) => { if (o.material?.map) { o.material.map.dispose(); o.material.dispose() } })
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
    if (this.diam) return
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
    this.tribun.sorak(0)
    gsap.to(this.kam, { putar: 0, dekat: 0, duration: 1.2, ease: 'expo.out' })
    this.taruhBola(0, 0)
  }

  koreo(teks, pilihan) {
    this.teksKoreo = [teks, pilihan]
    this.tribun.koreo(teks, { ...pilihan, tegak: this.tegak, langsung: pilihan?.langsung || this.diam })
    this.minta()
  }

  setWarna(cara) {
    this.bahan.baju.color.set(WARNA[cara] ?? WARNA.iteratif)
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
    this.kamera.aspect = w / h
    const dulu = this.tegak
    this.tegak = w / h < 0.9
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
    if (dulu !== this.tegak && this.teksKoreo) this.koreo(...this.teksKoreo)
    this.minta()
  }

  setNaik(v) {
    this.naik = v
    this.minta()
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
      m.lampu.color.setScalar(0.08 + v)
      m.sinar.opacity = v
      m.berkas.value = v
      m.arah.intensity = v * m.kuat
    })
    this.langit.intensity = 0.12 + rata * 0.6
    this.adegan.environmentIntensity = 0.03 + rata * 0.22
    this.bahanIklan.forEach((b2) => b2.color.setScalar(0.25 + rata * 0.75))
    if (!this.diam) this.iklan.forEach((p) => { p.offset.x = (t / 26000) % 1 })
    this.tribun.gambar(t / 1000, rata)

    this.geser.x += (this.kursor.x - this.geser.x) * 0.06
    this.geser.y += (this.kursor.y - this.geser.y) * 0.06
    const { buka, dekat, putar } = this.kam
    const campur = (a, c) => a + (c - a) * buka
    const rad = Math.PI / 180
    const naik = this.naik
    const tegakLurus = halus(Math.min(1, naik * 1.5))
    const angkat0 = campur(64, this.tegak ? 47 : 29) * rad - this.geser.y * 0.07 - dekat * 0.02
    const angkat = angkat0 + (89.5 * rad - angkat0) * tegakLurus
    const kitar = (this.tegak ? -Math.PI / 2 : 0) + campur(-1.25, 0) + this.geser.x * 0.18 + putar * Math.sin(t / 1500) - tegakLurus * 0.55
    const jarak = campur(430, this.jarak) * (1 - dekat * 0.1) * 46 ** (naik * naik)
    const pusat = this.tegak ? [campur(0, 6), 0, 0] : [0, campur(0, 1), campur(0, -3)]
    this.kamera.position.set(pusat[0] + Math.sin(kitar) * Math.cos(angkat) * jarak, pusat[1] + Math.sin(angkat) * jarak, pusat[2] + Math.cos(kitar) * Math.cos(angkat) * jarak)
    this.kamera.lookAt(...pusat)
    if (naik !== this.naikLama) {
      this.naikLama = naik
      // tanah melebur ke warna langit supaya tepinya tidak terlihat dari jauh
      this.tanah.color.set('#010c0e').lerp(new THREE.Color(MALAM), Math.min(1, naik / 0.42))
      const jauh = Math.max(0, jarak - 430)
      this.kamera.near = Math.max(5, jarak * 0.15)
      this.kamera.far = 900 + jarak * 1.6
      this.adegan.fog.near = 260 + jauh * 1.2
      this.adegan.fog.far = 620 + jauh * 1.6
      const { clientWidth: w, clientHeight: h } = this.wadah
      this.kamera.setViewOffset(w, h, 0, this.geserY * (1 - tegakLurus), w, h)
      this.wadahLabel.style.opacity = Math.max(0, 1 - naik * 7)
    }
    this.r.render(this.adegan, this.kamera)
    this.tempelLabel()

    // saat stadion sudah tertutup adegan berikutnya, berhenti menggambar
    if ((!this.diam || this.gerak.size) && naik < 0.999) this.minta()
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
    this.r.dispose()
    this.r.domElement.remove()
    for (const b of this.bidak) b.label.remove()
  }
}
