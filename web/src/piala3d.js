// Piala emas di penutup halaman. Bentuknya dibuat sendiri: bola emas di atas
// cawan, dengan banyak susunan 11 pemain terukir di alasnya.
import * as THREE from 'three'
import { angka, faktorial, gerakKurang } from './bantu.js'
import { bahanEmas, MALAM, Olahan, pantulanStudio } from './cahaya3d.js'
import { panggung } from './lapangan3d.js'

const V = (...a) => new THREE.Vector3(...a)
const putar = (titik, n = 96) => new THREE.LatheGeometry(new THREE.CatmullRomCurve3(titik.map(([x, y]) => V(x, y, 0)), false, 'centripetal').getPoints(120).map((p) => new THREE.Vector2(Math.max(0.001, p.x), p.y)), n)
const siku = (titik, n = 96) => new THREE.LatheGeometry(titik.map(([x, y]) => new THREE.Vector2(x, y)), n)

// tulisan emas yang melingkari alas piala
function ukiran() {
  const k = document.createElement('canvas')
  k.width = 4096
  k.height = 256
  const c = k.getContext('2d')
  c.fillStyle = '#000'
  c.fillRect(0, 0, 4096, 256)
  c.fillStyle = '#fff'
  c.textBaseline = 'middle'
  c.textAlign = 'center'
  c.font = '800 176px "Sofia Sans Extra Condensed Variable", sans-serif'
  c.letterSpacing = '6px'
  // bergantian: banyak susunan 11 pemain, lalu kompleksitasnya
  for (let i = 0; i <= 6; i++) c.fillText(i % 2 ? 'O(N · N!)' : angka(faktorial(11)), (i * 4096) / 6, 138)
  const t = new THREE.CanvasTexture(k)
  t.wrapS = THREE.RepeatWrapping
  t.anisotropy = 8
  return t
}

// alur segi lima dan segi enam bola sepak sebagai peta kasar-halus dan cekungan
function alurBola() {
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
    const jahit = Math.min(1, (satu - dua) / 0.008)
    const i = (y * W + x) * 4
    g.data[i] = 255 * jahit * (lima ? 0.8 : 1)
    g.data[i + 1] = lima ? 235 : 105
    g.data[i + 2] = 255
    g.data[i + 3] = 255
  }
  c.putImageData(g, 0, 0)
  const t = new THREE.CanvasTexture(k)
  t.anisotropy = 8
  return t
}

export class Piala3D {
  constructor(wadah) {
    this.wadah = wadah
    this.diam = gerakKurang()
    this.kursor = { x: 0, y: 0 }
    this.geser = { x: 0, y: 0 }
    this.muncul = this.diam ? 1 : 0
    this.r = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
    this.r.setPixelRatio(Math.min(devicePixelRatio, 1.75))
    this.r.domElement.setAttribute('aria-hidden', 'true')
    wadah.appendChild(this.r.domElement)
    this.adegan = new THREE.Scene()
    this.adegan.background = new THREE.Color(MALAM)
    this.adegan.environment = pantulanStudio(this.r)
    this.kamera = new THREE.PerspectiveCamera(26, 1, 1, 200)
    this.olahan = new Olahan(this.r, this.adegan, this.kamera, { kuat: 0.2, jari: 0.6, batas: 1.5, pajan: 0.95, tepi: 0 })

    const hangat = new THREE.SpotLight('#fff0d0', 0, 60, 0.5, 0.8, 2)
    hangat.position.set(-9, 15, 9)
    const dingin = new THREE.SpotLight('#d5f5e6', 0, 60, 0.6, 0.9, 2)
    dingin.position.set(11, 9, -7)
    hangat.target.position.set(0, 4, 0)
    dingin.target.position.set(0, 4, 0)
    this.lampu = [hangat, dingin]
    this.adegan.add(hangat, hangat.target, dingin, dingin.target)

    this.piala = new THREE.Group()
    this.buatPiala()
    this.adegan.add(this.piala)
    // bayangan di lantai yang mengilap: piala yang sama, dibalik
    this.cermin = this.piala.clone()
    this.cermin.scale.y = -1
    this.adegan.add(this.cermin)
    this.buatLantai()
    this.buatLatar()
    this.buatSerbuk()

    this.pengamat = new ResizeObserver(() => this.ukuran())
    this.pengamat.observe(wadah)
    this.pandang = new IntersectionObserver(([e]) => { this.terlihat = e.isIntersecting; if (e.isIntersecting) this.mulai ??= performance.now(); this.minta() }, { threshold: 0.02 })
    this.pandang.observe(wadah)
    this.tetikus = (e) => { if (e.pointerType === 'mouse' && !this.diam) this.kursor = { x: e.clientX / innerWidth - 0.5, y: e.clientY / innerHeight - 0.5 } }
    addEventListener('pointermove', this.tetikus)
    this.ukuran()
  }

  buatPiala() {
    const emas = bahanEmas({ envMapIntensity: 0.82, side: THREE.DoubleSide })
    const kusam = bahanEmas({ roughness: 0.4, envMapIntensity: 0.7, clearcoat: 0 })
    const zamrud = new THREE.MeshPhysicalMaterial({ color: '#0d5a40', roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.2, envMapIntensity: 0.32 })
    const pasang = (g, m, y = 0) => { const o = new THREE.Mesh(g, m); o.position.y = y; this.piala.add(o); return o }
    // alas zamrud bertingkat dengan pita emas
    pasang(siku([[0, 0], [2.02, 0], [2.08, 0.06], [2.08, 0.42], [2.02, 0.48], [0, 0.48]]), emas)
    pasang(siku([[1.86, 0.48], [1.86, 1.62], [1.8, 1.68], [0, 1.68]]), zamrud)
    pasang(siku([[0, 1.68], [1.6, 1.68], [1.64, 1.72], [1.64, 1.84], [1.6, 1.88], [0, 1.88]]), emas)
    const t = ukiran()
    const tulisan = new THREE.MeshPhysicalMaterial({ color: '#f2bd58', metalness: 1, roughness: 0.24, alphaMap: t, transparent: true, envMapIntensity: 1.7, emissive: '#d89a3c', emissiveIntensity: 0.62, polygonOffset: true, polygonOffsetFactor: -2 })
    pasang(new THREE.CylinderGeometry(1.875, 1.875, 0.92, 96, 1, true), tulisan, 1.06)
    // kaki, simpul, dan cawan
    pasang(putar([[1.42, 1.88], [1.3, 2.02], [0.72, 2.26], [0.4, 2.62], [0.3, 3.05], [0.32, 3.3]]), emas)
    pasang(putar([[0.32, 3.3], [0.5, 3.38], [0.62, 3.56], [0.5, 3.74], [0.32, 3.82]]), kusam)
    pasang(putar([[0.32, 3.82], [0.36, 4.0], [0.72, 4.2], [1.24, 4.56], [1.6, 5.16], [1.74, 5.9], [1.8, 6.66], [1.94, 7.12]]), emas)
    pasang(new THREE.TorusGeometry(1.95, 0.075, 16, 96).rotateX(Math.PI / 2), emas, 7.12)
    pasang(putar([[1.88, 7.1], [1.72, 6.6], [1.62, 5.9], [1.46, 5.2], [1.1, 4.7], [0.5, 4.42], [0.001, 4.36]]), kusam)
    // relung di badan cawan
    const rusuk = new THREE.SphereGeometry(0.5, 20, 14).scale(0.24, 1, 0.12)
    for (let i = 0; i < 16; i++) {
      const s = (i / 16) * Math.PI * 2
      const m = pasang(rusuk, emas, 5.02)
      m.position.set(Math.sin(s) * 1.5, 5.02, Math.cos(s) * 1.5)
      m.rotation.set(0.42, s, 0, 'YXZ')
    }
    pasang(new THREE.TorusGeometry(1.755, 0.05, 12, 96).rotateX(Math.PI / 2), kusam, 5.98)
    // dua gagang
    for (const x of [-1, 1]) {
      const kurva = new THREE.CatmullRomCurve3([[1.78, 6.72], [2.3, 7.0], [2.86, 6.72], [2.96, 6.0], [2.5, 5.16], [1.9, 4.66], [1.36, 4.62]].map(([a, b]) => V(a * x, b, 0)))
      pasang(new THREE.TubeGeometry(kurva, 64, 0.125, 14), emas)
      pasang(new THREE.SphereGeometry(0.2, 20, 14), kusam).position.set(2.98 * x, 6.24, 0)
    }
    // bola emas di atas cawan
    const alur = alurBola()
    const bola = new THREE.MeshPhysicalMaterial({ color: '#f4c467', metalness: 1, roughness: 0.5, roughnessMap: alur, bumpMap: alur, bumpScale: 2.4, clearcoat: 0.3, envMapIntensity: 0.8 })
    this.bola = pasang(new THREE.SphereGeometry(1.5, 64, 44), bola, 7.86)
  }

  // Lantai gelap yang setengah tembus, jadi piala terbalik di bawahnya terlihat samar.
  buatLantai() {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(120, 120).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      transparent: true, uniforms: { uMalam: { value: new THREE.Color(MALAM) }, uNyala: { value: 0 } },
      vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform vec3 uMalam; uniform float uNyala; varying vec3 vP;
        void main() { float r = length(vP.xz * vec2(1., 1.25)); float a = .8 + .2 * smoothstep(1.5, 9., r);
          vec3 w = uMalam * .55 + vec3(.115, .085, .038) * exp(-r * r / 22.) * uNyala; w = mix(w, uMalam, smoothstep(5., 26., r)); gl_FragColor = vec4(w, a * (1. - smoothstep(6., 13., -vP.z)) * (1. - smoothstep(9., 24., abs(vP.x)))); }`,
    }))
    m.renderOrder = 2
    this.lantai = m
    this.adegan.add(m)
  }

  // Latar: cahaya lembut di belakang piala dan dua berkas lampu sorot.
  buatLatar() {
    this.latar = new THREE.Mesh(new THREE.PlaneGeometry(90, 50), new THREE.ShaderMaterial({
      depthWrite: false, uniforms: { uMalam: { value: new THREE.Color(MALAM) }, uNyala: { value: 0 }, uT: { value: 0 }, uSorot: { value: 1 } },
      vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform vec3 uMalam; uniform float uNyala, uT, uSorot; varying vec2 vP;
        float berkas(vec2 p, vec2 dari, float arah, float lebar) { vec2 q = p - dari; float c = cos(arah), s = sin(arah); q = vec2(c * q.x + s * q.y, -s * q.x + c * q.y);
          float jauh = max(-q.y, 0.); return exp(-pow(q.x / (lebar + jauh * .16), 2.)) * smoothstep(0., 3., jauh) * exp(-jauh * .045); }
        void main() { float r = length(vP * vec2(.62, 1.) - vec2(0., -1.));
          vec3 w = uMalam + vec3(.018, .082, .056) * exp(-r * r / 90.) * uNyala;
          w *= mix(1., smoothstep(-7.5, 3., vP.y), .72); w += vec3(.10, .078, .038) * (berkas(vP, vec2(-15., 21.), .56 + sin(uT * .23) * .06, .5) + berkas(vP, vec2(15., 21.), -.56 + sin(uT * .19 + 2.) * .06, .5)) * uNyala * uSorot;
          gl_FragColor = vec4(w, 1.); }`,
    }))
    this.latar.position.set(0, 5, -13)
    this.latar.renderOrder = -1
    this.adegan.add(this.latar)
  }

  // Serbuk emas yang turun pelan di sekitar piala.
  buatSerbuk() {
    const n = 150
    const a = new Float32Array(n * 4)
    for (let i = 0; i < n; i++) a.set([(Math.random() - 0.5) * 26, Math.random() * 13, (Math.random() - 0.5) * 14, Math.random()], i * 4)
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
    g.setAttribute('aSerbuk', new THREE.BufferAttribute(a, 4))
    this.serbuk = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: this.latar.material.uniforms.uT, uNyala: this.latar.material.uniforms.uNyala, uTitik: { value: 1 } },
      vertexShader: `attribute vec4 aSerbuk; uniform float uT, uNyala, uTitik; varying float vK;
        void main() { vec3 p = aSerbuk.xyz; float s = aSerbuk.w * 6.283; p.y = mod(p.y - uT * (.18 + aSerbuk.w * .22), 13.); p.x += sin(uT * .5 + s) * .5; p.z += cos(uT * .4 + s) * .4;
          vK = pow(.5 + .5 * sin(uT * (1.4 + aSerbuk.w * 2.) + s * 7.), 5.) * smoothstep(0., 1.2, p.y) * smoothstep(13., 10., p.y) * uNyala;
          vec4 m = modelViewMatrix * vec4(p, 1.); gl_PointSize = uTitik * (.05 + .06 * aSerbuk.w) / -m.z; gl_Position = projectionMatrix * m; }`,
      fragmentShader: 'varying float vK; void main() { float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(1.6, 1.12, .5) * smoothstep(1., .2, d) * vK, 1.); }',
    }))
    this.serbuk.frustumCulled = false
    this.adegan.add(this.serbuk)
  }

  ukuran() {
    const { clientWidth: w, clientHeight: h } = this.wadah
    if (!w || !h) return
    this.r.setSize(w, h)
    this.olahan.ukuran(w, h)
    this.kamera.aspect = w / h
    this.kamera.updateProjectionMatrix()
    this.tegak = w / h < 0.9
    this.latar.material.uniforms.uSorot.value = this.tegak ? 0.35 : 1
    // di layar lebar piala berdiri di kanan, di HP di atas tulisan
    if (this.tegak) this.kamera.setViewOffset(w, h, 0, h * 0.2, w, h)
    else this.kamera.setViewOffset(w, h, -w * 0.2, 0, w, h)
    this.serbuk.material.uniforms.uTitik.value = (h * this.r.getPixelRatio()) / (2 * Math.tan((this.kamera.fov * Math.PI) / 360))
    this.minta()
  }

  minta() {
    if (this.bingkai || this.mati || !this.terlihat) return
    // selama Go mengukur waktu, gambar 3D berhenti dulu
    if (panggung.mengukur) { clearTimeout(this.tunggu); this.tunggu = setTimeout(() => this.minta(), 400); return }
    this.bingkai = requestAnimationFrame((t) => this.gambar(t))
  }

  gambar(t) {
    this.bingkai = 0
    const u = this.diam ? 1 : Math.min(1, (t - (this.mulai ?? t)) / 2200)
    const e = 1 - (1 - u) ** 4
    this.geser.x += (this.kursor.x - this.geser.x) * 0.05
    this.geser.y += (this.kursor.y - this.geser.y) * 0.05
    const arah = (this.diam ? 0.3 : Math.sin(t / 5200) * 0.5) + this.geser.x * 1.1 - (1 - e) * 2.4
    this.piala.rotation.y = this.cermin.rotation.y = arah
    this.latar.material.uniforms.uNyala.value = this.lantai.material.uniforms.uNyala.value = e
    this.latar.material.uniforms.uT.value = this.diam ? 2 : t / 1000
    this.lampu[0].intensity = 260 * e
    this.lampu[1].intensity = 220 * e
    this.adegan.environmentIntensity = 0.12 + 0.88 * e
    const jarak = (this.tegak ? 42 : 27) + (1 - e) * 5
    this.kamera.position.set(this.geser.x * 1.6, 5.6 - this.geser.y * 1.4, jarak)
    this.kamera.lookAt(0, 4.5, 0)
    this.olahan.gambar(t)
    if (!this.diam) this.minta()
  }

  buang() {
    this.mati = true
    clearTimeout(this.tunggu)
    cancelAnimationFrame(this.bingkai)
    this.pengamat.disconnect()
    this.pandang.disconnect()
    removeEventListener('pointermove', this.tetikus)
    this.adegan.traverse((o) => { o.geometry?.dispose(); for (const p of ['alphaMap', 'bumpMap', 'roughnessMap']) o.material?.[p]?.dispose(); o.material?.dispose?.() })
    this.adegan.environment.dispose()
    this.olahan.buang()
    this.r.dispose()
    this.r.domElement.remove()
  }
}
