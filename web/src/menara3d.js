// n · n! dalam bentuk 3D. Satu menara = satu susunan, satu balok = satu
// penjumlahan. Letak menara mengikuti larik c, jadi kelompoknya sama dengan
// pemanggilan heap(k): lapangan n pemain adalah n buah lapangan n - 1 pemain.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import gsap from 'gsap'
import { faktorial, gerakKurang } from './bantu.js'
import { bahanEmas, MALAM, pantulanStudio } from './cahaya3d.js'
import { panggung } from './lapangan3d.js'

const V = (...a) => new THREE.Vector3(...a)
const SELA = 1.55 // jarak antar menara
const TINGGI = 0.74
const FOV = 24
const TUMBUH = 0.75 // lama satu balok jatuh, detik
// arah dan kemiringan kamera untuk setiap n
const PANDANG = { 3: [-0.3, 0.22], 4: [-0.5, 0.42], 5: [-0.24, 0.46], 6: [-0.5, 0.52], 7: [-0.3, 0.52] }

// Semua susunan n pemain, urutannya sama dengan versi iteratif di Go.
export function semuaSusunan(n) {
  const a = Array.from({ length: n }, (_, i) => i)
  const c = Array(n).fill(0)
  const hasil = [a.slice()]
  for (let i = 1; i < n;) {
    if (c[i] < i) {
      const j = i % 2 ? c[i] : 0
      ;[a[j], a[i]] = [a[i], a[j]]
      hasil.push(a.slice())
      c[i]++
      i = 1
    } else c[i++] = 0
  }
  return hasil
}

// Ukuran satu lapangan k pemain dan geseran ke-d di dalam lapangan k + 1 pemain.
const LEBAR = [[0, 0], [SELA, SELA]]
const GESER = []
for (let k = 2; k <= 7; k++) {
  const [x, z] = LEBAR[k - 1]
  const g = k > 3 ? 0.9 * (k - 3) : 0.35 * (k - 2)
  const kisi = (kolom) => Array.from({ length: k }, (_, d) => { const b = Math.floor(d / kolom); return [((d % kolom) + (b ? (kolom * 2 - k) / 2 : 0)) * (x + g), -b * (z + g)] })
  const cara = { 2: 2, 3: 3, 4: 1, 5: 5, 6: 1, 7: 4 }[k]
  const isi = cara === 1 ? Array.from({ length: k }, (_, d) => [0, -d * (z + g)]) : kisi(cara)
  GESER[k] = isi
  LEBAR[k] = [Math.max(...isi.map((p) => p[0])) + x, Math.max(...isi.map((p) => -p[1])) + z]
}
const letak = (i, n) => {
  let x = 0
  let z = 0
  for (let k = 2, f = 1; k <= n; f *= k, k++) { const [gx, gz] = GESER[k][Math.floor(i / f) % k]; x += gx; z += gz }
  return [x, z]
}

export class Menara3D {
  constructor(wadah, wadahLabel, warna) {
    this.wadah = wadah
    this.wadahLabel = wadahLabel
    this.warna = warna.map((w) => new THREE.Color(w))
    this.diam = gerakKurang()
    this.label = []
    this.kam = null
    this.putar = { kini: 0, tuju: 0 }
    this.r = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    this.r.setPixelRatio(Math.min(devicePixelRatio, 2))
    this.r.toneMapping = THREE.NeutralToneMapping
    this.r.toneMappingExposure = 0.95
    this.r.shadowMap.enabled = true
    this.r.shadowMap.type = THREE.PCFShadowMap
    this.r.shadowMap.autoUpdate = false
    this.r.domElement.setAttribute('aria-hidden', 'true')
    wadah.appendChild(this.r.domElement)

    this.adegan = new THREE.Scene()
    this.adegan.environment = pantulanStudio(this.r)
    this.adegan.environmentIntensity = 0.6
    this.kamera = new THREE.PerspectiveCamera(FOV, 1, 1, 1000)
    this.sinar = new THREE.DirectionalLight('#fff1d6', 2.6)
    this.sinar.castShadow = true
    this.sinar.shadow.mapSize.set(2048, 2048)
    this.sinar.shadow.radius = 5
    this.sinar.shadow.bias = -0.0006
    this.sinar.shadow.normalBias = 0.05
    const tepi = new THREE.DirectionalLight('#ffdf9f', 1.5)
    tepi.position.set(10, 6, -14)
    this.adegan.add(this.sinar, this.sinar.target, tepi)
    const lantai = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: '#010806', opacity: 0.6 }))
    lantai.position.y = -0.16
    lantai.receiveShadow = true
    this.adegan.add(lantai)

    this.u = { uT: { value: 0 } }
    this.bulat = new RoundedBoxGeometry(1.12, TINGGI - 0.05, 1.12, 2, 0.13)
    this.kotak = new THREE.BoxGeometry(1.12, TINGGI - 0.05, 1.12)
    const jatuh = (s) => {
      s.uniforms.uT = this.u.uT
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aMulai; uniform float uT;')
        .replace('#include <begin_vertex>', `float g=clamp((uT-aMulai)/${TUMBUH},0.,1.); float e=1.-pow(1.-g,3.); vec3 transformed=position*smoothstep(0.,.3,g); transformed.y+=(1.-e)*7.;`)
    }
    this.bahan = new THREE.MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 0.9 })
    this.bahan.onBeforeCompile = jatuh
    // pantulan di lantai: menara yang sama dibalik, makin ke bawah makin hilang
    this.bahanCermin = new THREE.MeshStandardMaterial({ roughness: 0.5, envMapIntensity: 0.5 })
    this.bahanCermin.onBeforeCompile = (s) => {
      jatuh(s)
      s.uniforms.uMalam = { value: new THREE.Color(MALAM) }
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vDalam;').replace('#include <project_vertex>', '#include <project_vertex>\nvDalam=(instanceMatrix*vec4(transformed,1.)).y;')
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vDalam; uniform vec3 uMalam;').replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb=mix(gl_FragColor.rgb*.42,uMalam,smoothstep(0.,1.9,vDalam));\n#include <tonemapping_fragment>')
    }
    this.bahanCermin.customProgramCacheKey = () => 'cermin'
    this.emas = bahanEmas({ envMapIntensity: 1.3 })
    // berkas cahaya emas di menara dengan skor tertinggi
    this.berkas = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.86, 1, 40, 1, true).translate(0, 0.5, 0), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uKuat: { value: 0 } },
      vertexShader: 'varying vec2 vUv; varying vec3 vN, vA; void main() { vUv = uv; vN = normalMatrix * normal; vec4 p = modelViewMatrix * vec4(position, 1.); vA = -p.xyz; gl_Position = projectionMatrix * p; }',
      fragmentShader: 'uniform float uKuat; varying vec2 vUv; varying vec3 vN, vA; void main() { float t = pow(abs(dot(normalize(vN), normalize(vA))), 1.4); float k = pow(clamp(1. - vUv.y, 0., 1.), 1.7) * t * uKuat; gl_FragColor = vec4(vec3(1., .74, .32) * k, k * .5); }',
    }))
    this.berkas.frustumCulled = false
    this.berkas.visible = false
    this.adegan.add(this.berkas)
    this.bahanBayang = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })
    this.bahanBayang.onBeforeCompile = jatuh
    this.bahanAlas = new THREE.MeshPhysicalMaterial({ color: '#0a2c22', roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 0.8, transparent: true, opacity: 0.86 })

    this.pengamat = new ResizeObserver(() => this.ukuran())
    this.pengamat.observe(wadah)
    this.pandang = new IntersectionObserver(([e]) => { this.terlihat = e.isIntersecting; this.minta() })
    this.pandang.observe(wadah)
    this.pasangTetikus()
  }

  // Shader disusun di belakang layar memakai menara contoh.
  async siapkan() {
    this.setN(3, semuaSusunan(3))
    this.n = 0
    this.pusat = null
    this.kam = null
    const bayang = new THREE.InstancedMesh(this.balok.geometry, this.bahanBayang, 1)
    // bayangan digambar ke tekstur, jadi shadernya disusun untuk tekstur
    const sasaran = new THREE.WebGLRenderTarget(4, 4)
    this.r.setRenderTarget(sasaran)
    const siapBayang = this.r.compileAsync(bayang, this.kamera, this.adegan)
    this.r.setRenderTarget(null)
    await Promise.all([siapBayang, this.r.compileAsync(this.adegan, this.kamera)])
    sasaran.dispose()
    bayang.dispose()
  }

  // Seret ke samping untuk memutar, arahkan kursor untuk melihat isi menara.
  pasangTetikus() {
    const k = this.r.domElement
    k.style.touchAction = 'pan-y'
    k.addEventListener('pointerdown', (e) => { this.seret = { x: e.clientX, awal: this.putar.tuju }; k.setPointerCapture(e.pointerId) })
    k.addEventListener('pointermove', (e) => {
      const r = k.getBoundingClientRect()
      this.kursor = e.pointerType === 'mouse' && !this.seret ? new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2) : null
      if (this.seret) this.putar.tuju = Math.max(-0.95, Math.min(1.25, this.seret.awal - ((e.clientX - this.seret.x) / r.width) * 2.4))
      this.minta()
    })
    const lepas = () => { this.seret = null }
    k.addEventListener('pointerup', lepas)
    k.addEventListener('pointercancel', lepas)
    k.addEventListener('pointerleave', () => { this.kursor = null; this.minta() })
  }

  // skor: jumlah nilai setiap susunan, nama: teks yang muncul saat menara ditunjuk
  setN(n, susunan, skor, nama) {
    const lama = this.n ?? 0
    const baru = n > lama && !this.diam
    this.n = n
    this.susunan = susunan
    this.skor = skor
    this.nama = nama
    this.buangBalok()
    const banyak = susunan.length
    const balok = new THREE.InstancedMesh((n < 6 ? this.bulat : this.kotak).clone(), this.bahan, banyak * n)
    balok.customDepthMaterial = this.bahanBayang
    balok.castShadow = balok.receiveShadow = true
    balok.frustumCulled = false
    const mulai = new Float32Array(banyak * n)
    const m = new THREE.Matrix4()
    this.tempat = susunan.map((_, i) => letak(i, n))
    const [lx, lz] = LEBAR[n]
    const dulu = lama ? faktorial(lama) : 0
    const jauh = Math.hypot(lx, lz)
    const gelombang = Math.min(1.5, 0.35 + jauh / 60)
    this.selesai = 0
    susunan.forEach((a, i) => {
      const [x, z] = this.tempat[i]
      a.forEach((p, s) => {
        const q = i * n + s
        balok.setMatrixAt(q, m.makeTranslation(x, TINGGI * (s + 0.5), z))
        balok.setColorAt(q, this.warna[p])
        mulai[q] = !baru || (i < dulu && s < lama) ? -9 : 0.15 + (Math.hypot(x, z) / jauh) * gelombang + s * 0.06
        this.selesai = Math.max(this.selesai, mulai[q] + TUMBUH)
      })
    })
    balok.geometry.setAttribute('aMulai', new THREE.InstancedBufferAttribute(mulai, 1))
    this.balok = balok
    // satu alas untuk setiap heap(n - 1)
    const [ax, az] = LEBAR[n - 1]
    const alas = new THREE.InstancedMesh(new RoundedBoxGeometry(ax + 0.1, 0.16, az + 0.1, 2, 0.08), this.bahanAlas, n)
    GESER[n].forEach(([x, z], d) => alas.setMatrixAt(d, m.makeTranslation(x + ax / 2 - SELA / 2, -0.08, z - az / 2 + SELA / 2)))
    alas.receiveShadow = true
    alas.frustumCulled = false
    this.alas = alas
    // bingkai emas tipis di sekeliling setiap alas
    const bingkai = new THREE.InstancedMesh(new RoundedBoxGeometry(ax + 0.26, 0.09, az + 0.26, 2, 0.04), this.emas, n)
    GESER[n].forEach(([x, z], d) => bingkai.setMatrixAt(d, m.makeTranslation(x + ax / 2 - SELA / 2, -0.135, z - az / 2 + SELA / 2)))
    bingkai.frustumCulled = false
    this.bingkaiEmas = bingkai
    this.adegan.add(balok, alas, bingkai)
    this.cermin = null
    if (n < 7) {
      const c = new THREE.InstancedMesh(balok.geometry, this.bahanCermin, banyak * n)
      c.instanceMatrix = balok.instanceMatrix
      c.instanceColor = balok.instanceColor
      c.scale.y = -1
      c.position.y = -0.32
      c.frustumCulled = false
      this.cermin = c
      this.adegan.add(c)
    }

    this.pusat = V(lx / 2 - SELA / 2, (TINGGI * n) / 2, -lz / 2 + SELA / 2)
    this.kotakIsi = V(lx / 2, (TINGGI * n) / 2 + 0.1, lz / 2)
    const jari = Math.hypot(lx, lz) / 2 + n
    this.sinar.position.copy(this.pusat).add(V(-0.55, 1.05, 0.62).multiplyScalar(jari * 1.6))
    this.sinar.target.position.copy(this.pusat)
    this.sinar.target.updateMatrixWorld()
    Object.assign(this.sinar.shadow.camera, { left: -jari, right: jari, top: jari, bottom: -jari, near: 0.1, far: jari * 4 })
    this.sinar.shadow.camera.updateProjectionMatrix()

    this.awal = performance.now()
    this.pasangLabel()
    this.arahkan(!this.kam || this.diam)
    this.r.shadowMap.needsUpdate = true
    this.minta()
  }

  // n = 3: skor di atas setiap menara. Lebih dari itu cukup yang tertinggi.
  pasangLabel() {
    const { skor, n } = this
    this.wadahLabel.replaceChildren()
    this.label = []
    if (!skor) return
    const tinggi = Math.max(...skor)
    const isi = n === 3 ? skor.map((_, i) => i) : [skor.indexOf(tinggi)]
    for (const i of isi) {
      const el = document.createElement('span')
      el.textContent = n === 3 ? skor[i] : `tertinggi ${skor[i]}`
      if (skor[i] === tinggi) el.dataset.tinggi = ''
      this.wadahLabel.append(el)
      this.label.push({ el, i })
    }
    this.tip = document.createElement('div')
    this.tip.className = 'menara-tip'
    this.tip.hidden = true
    this.wadahLabel.append(this.tip)
  }

  // Jarak kamera terdekat yang masih memuat semua menara.
  arahkan(langsung) {
    if (!this.pusat) return
    const sempit = this.kamera.aspect < 1.3
    const [arah, naik] = PANDANG[this.n]
    const az = arah * (sempit && this.n === 5 ? 3.4 : sempit && this.n === 7 ? 2.4 : 1)
    const el = naik + (sempit ? 0.14 : 0)
    const maju = V(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el))
    const kanan = V(Math.cos(az), 0, -Math.sin(az))
    const atas = maju.clone().cross(kanan)
    const tan = Math.tan((FOV * Math.PI) / 360)
    const { clientWidth: w, clientHeight: h } = this.wadah
    const mx = 1 - (sempit ? 34 : 80) / w
    const my = 1 - (this.n === 3 ? 90 : 60) / h
    let d = 0
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) {
      const p = V(x, y, z).multiply(this.kotakIsi)
      const dalam = p.dot(maju)
      d = Math.max(d, dalam + Math.abs(p.dot(kanan)) / (tan * this.kamera.aspect * mx), dalam + Math.abs(p.dot(atas)) / (tan * my))
    }
    const ke = { x: this.pusat.x, y: this.pusat.y, z: this.pusat.z, az, el, d: Math.log(d) }
    if (langsung) { gsap.killTweensOf(this.kam ?? {}); this.kam = ke } else gsap.to(this.kam, { ...ke, duration: 1.7, ease: 'power3.inOut', overwrite: true })
  }

  ukuran() {
    const { clientWidth: w, clientHeight: h } = this.wadah
    if (!w || !h) return
    this.r.setSize(w, h)
    this.kamera.aspect = w / h
    this.kamera.updateProjectionMatrix()
    this.arahkan(true)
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
    if (!this.kam || !this.balok) return
    const detik = (t - this.awal) / 1000
    if (this.u.uT.value < this.selesai || detik < this.selesai) this.r.shadowMap.needsUpdate = true
    this.u.uT.value = this.diam ? 99 : detik
    this.putar.kini += (this.putar.tuju - this.putar.kini) * 0.12
    const { x, y, z, az, el, d } = this.kam
    const arah = az + this.putar.kini + (this.diam ? 0 : Math.sin(t / 4200) * 0.07)
    const jarak = Math.exp(d)
    this.kamera.position.set(x + Math.sin(arah) * Math.cos(el) * jarak, y + Math.sin(el) * jarak, z + Math.cos(arah) * Math.cos(el) * jarak)
    this.kamera.near = Math.max(0.5, jarak * 0.1)
    this.kamera.far = jarak * 4
    this.kamera.updateProjectionMatrix()
    this.kamera.lookAt(x, y, z)
    this.r.render(this.adegan, this.kamera)
    this.tempel(detik)
    if (!this.diam || Math.abs(this.putar.tuju - this.putar.kini) > 0.001) this.minta()
  }

  tempel(detik) {
    const { clientWidth: w, clientHeight: h } = this.wadah
    const v = V()
    const taruh = (el, i) => {
      const [x, z] = this.tempat[i]
      v.set(x, TINGGI * this.n + 0.15, z).project(this.kamera)
      el.style.transform = `translate(-50%, -100%) translate(${(((v.x + 1) / 2) * w).toFixed(1)}px, ${(((1 - v.y) / 2) * h).toFixed(1)}px)`
    }
    const terang = this.label.find((l) => l.el.dataset.tinggi !== undefined)
    this.berkas.visible = !!terang
    if (terang) {
      const [x, z] = this.tempat[terang.i]
      this.berkas.position.set(x, TINGGI * this.n, z)
      this.berkas.scale.set(1, 1.5 + this.kotakIsi.y * 0.9 + this.kotakIsi.z * 0.14, 1)
      this.berkas.material.uniforms.uKuat.value = (this.diam ? 1 : Math.min(1, Math.max(0, (detik - this.selesai + 0.2) * 1.6)) * (0.9 + 0.1 * Math.sin(detik * 1.7))) * 0.75
    }
    for (const { el, i } of this.label) {
      taruh(el, i)
      el.style.opacity = this.diam ? 1 : Math.min(1, Math.max(0, (detik - this.selesai + 0.5) * 3))
    }
    if (!this.tip) return
    let kena = -1
    if (this.kursor && this.n < 7 && detik > this.selesai) {
      this.mata ??= new THREE.Raycaster()
      this.mata.setFromCamera(this.kursor, this.kamera)
      const k = this.mata.intersectObject(this.balok)[0]
      if (k) kena = Math.floor(k.instanceId / this.n)
    }
    this.tip.hidden = kena < 0
    if (kena >= 0) { this.tip.textContent = this.nama(kena); taruh(this.tip, kena) }
  }

  buangBalok() {
    for (const m of [this.balok, this.cermin, this.alas, this.bingkaiEmas]) if (m) { this.adegan.remove(m); m.geometry.dispose(); m.dispose() }
  }

  buang() {
    this.mati = true
    clearTimeout(this.tunggu)
    cancelAnimationFrame(this.bingkai)
    if (this.kam) gsap.killTweensOf(this.kam)
    this.pengamat.disconnect()
    this.pandang.disconnect()
    this.buangBalok()
    this.adegan.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.() })
    for (const b of [this.bulat, this.kotak, this.bahan, this.bahanCermin, this.emas, this.bahanBayang, this.bahanAlas]) b.dispose()
    this.r.dispose()
    this.r.domElement.remove()
  }
}
