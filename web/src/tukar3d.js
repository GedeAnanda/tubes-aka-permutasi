// Potongan lapangan 3D untuk halaman Cara kerja. Lingkaran putih adalah posisi
// dan tidak pernah pindah; pemainnya yang berjalan saling bertukar tempat.
// Letak setiap lingkaran mengikuti kolom papan posisi di bawahnya.
import * as THREE from 'three'
import { gerakKurang } from './bantu.js'
import { pantulanStudio } from './cahaya3d.js'
import { Lapangan, panggung } from './lapangan3d.js'

const FOV = 18
const TUNDUK = 0.25 // kamera sedikit melihat ke bawah
const TINGGI = 15 // satuan dunia yang harus muat dari atas ke bawah
const DALAM = 7.2 // setengah lebar potongan lapangan ke arah kamera
const TEBAL = 1.3
const MAKS = 5
const V = (...a) => new THREE.Vector3(...a)
const halus = (t) => t * t * (3 - 2 * t)

const RUMPUT = `
  uniform vec4 uPad[5]; uniform vec4 uKaki[5]; uniform vec3 uWarna[5];
  uniform vec4 uJejak[2]; uniform vec4 uJejakW[2]; uniform vec2 uSetengah;
  float kapsul(vec2 p, vec2 a, vec2 b){ vec2 q=p-a, d=b-a; return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.)); }
  float kotak(vec2 p, vec2 h, float r){ vec2 q=abs(p)-h+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
  vec3 rumput(vec2 p){
    vec3 w=mix(vec3(.016,.185,.075),vec3(.032,.275,.115),mod(floor((p.x+120.)/5.5),2.));
    w=mix(w,vec3(.86),smoothstep(.24,.1,abs(kotak(p,uSetengah-1.1,1.6)))*.8);
    for(int i=0;i<2;i++){
      float e=(p.x-uJejak[i].x)/(uJejak[i].y-uJejak[i].x+1e-4);
      float t=3.14159*e; float miring=uJejak[i].z*3.14159*cos(t)/(uJejak[i].y-uJejak[i].x+1e-4);
      float d=abs(p.y-uJejak[i].z*sin(t))/sqrt(1.+miring*miring);
      w=mix(w,uJejakW[i].rgb,smoothstep(.42,.24,d)*step(0.,e)*step(e,uJejak[i].w)*uJejakW[i].a);
    }
    for(int i=0;i<5;i++){
      float r=length(p-vec2(uPad[i].x,0.));
      w=mix(w,vec3(.13,.62,.27),smoothstep(3.3,3.1,r)*uPad[i].y*.75);
      w=mix(w,vec3(.95),smoothstep(.3,.16,abs(r-3.3))*uPad[i].z);
      vec2 k=uKaki[i].xy; float ada=uPad[i].z;
      w=mix(w,uWarna[i],smoothstep(.3,.14,abs(length(p-k)-2.95))*uKaki[i].w);
      float s=kapsul(p,k,k+vec2(4.6,-3.4));
      float jauh=clamp(dot(p-k,vec2(.804,-.594))/5.7,0.,1.);
      w*=1.-ada*.62*(1.-smoothstep(1.35-jauh*.5,2.5+jauh*.9,s))*(1.-jauh*.55)*(1.-clamp(uKaki[i].z*.12,0.,.6));
    }
    return w;
  }`

function bentukKotak(x, z, r) {
  const s = new THREE.Shape()
  s.moveTo(-x + r, -z); s.lineTo(x - r, -z); s.absarc(x - r, -z + r, r, -Math.PI / 2, 0)
  s.lineTo(x, z - r); s.absarc(x - r, z - r, r, 0, Math.PI / 2)
  s.lineTo(-x + r, z); s.absarc(-x + r, z - r, r, Math.PI / 2, Math.PI)
  s.lineTo(-x, -z + r); s.absarc(-x + r, -z + r, r, Math.PI, Math.PI * 1.5)
  return s
}

export class Tukar3D {
  // daftar: <ol> nama pemain. Kolomnya menentukan letak posisi di lapangan.
  constructor(wadah, daftar) {
    this.wadah = wadah
    this.daftar = daftar
    this.diam = gerakKurang()
    this.orang = []
    this.gerak = new Map()
    this.r = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    this.r.setPixelRatio(Math.min(devicePixelRatio, 2))
    // warna baju harus sama dengan warna garis di bawahnya
    this.r.toneMapping = THREE.NeutralToneMapping
    this.r.toneMappingExposure = 0.92
    this.r.domElement.setAttribute('aria-hidden', 'true')
    wadah.appendChild(this.r.domElement)

    this.adegan = new THREE.Scene()
    this.adegan.environment = pantulanStudio(this.r)
    this.adegan.environmentIntensity = 0.62
    this.kamera = new THREE.PerspectiveCamera(FOV, 1)
    const utama = new THREE.DirectionalLight('#fff3da', 2.5)
    utama.position.set(-30, 34, 30)
    const tepi = new THREE.DirectionalLight('#ffe3ab', 2.6)
    tepi.position.set(26, 20, -34)
    this.adegan.add(utama, tepi, new THREE.HemisphereLight('#eef7ea', '#175c3a', 0.45))

    const isi = (n, f) => ({ value: Array.from({ length: n }, f) })
    this.u = {
      uT: { value: 0 }, uSetengah: { value: new THREE.Vector2(40, DALAM) },
      uPad: isi(MAKS, () => new THREE.Vector4(999, 0, 0, 0)), uKaki: isi(MAKS, () => new THREE.Vector4(999, 0, 0, 0)), uWarna: isi(MAKS, () => new THREE.Color()),
      uJejak: isi(2, () => new THREE.Vector4(0, 1, 0, 0)), uJejakW: isi(2, () => new THREE.Vector4(1, 1, 1, 0)),
    }
    this.siapkanBentuk()
    this.buatLapangan()

    this.pengamat = new ResizeObserver(() => this.ukuran())
    this.pengamat.observe(wadah)
    this.pandang = new IntersectionObserver(([e]) => { this.terlihat = e.isIntersecting; this.minta() })
    this.pandang.observe(wadah)
  }

  // Semua shader disusun di belakang layar, dengan pemain sungguhan di adegannya.
  async siapkan(n, pemain, warna) {
    await document.fonts.load('900 88px "Sofia Sans Extra Condensed Variable"', '0123456789')
    if (this.mati) return
    this.setTim(n, pemain, warna)
    this.potong(20)
    await this.r.compileAsync(this.adegan, this.kamera)
  }

  buatLapangan() {
    const akhir = '\n#include <colorspace_fragment>\n'
    this.atas = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({
      uniforms: this.u,
      vertexShader: 'varying vec2 vP; void main(){ vP=vec2(position.x,-position.y); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 vP; ${RUMPUT} void main(){ gl_FragColor=vec4(rumput(vP)*.6,1.);${akhir}}`,
    }))
    this.atas.rotation.x = -Math.PI / 2
    // sisi potongan: rumput di tepi atas, lalu tanah
    this.sisi = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({
      vertexShader: 'varying float vY; varying vec3 vN; varying float vX; void main(){ vX=position.x; vY=position.z; vN=normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying float vY; varying vec3 vN; varying float vX;
        // alas zamrud yang dipoles dengan satu pita emas
        void main(){ float t=vY/${TEBAL.toFixed(2)}; float kilap=pow(.5+.5*sin(vX*.21+1.1),6.); float kecil=pow(.5+.5*sin(vX*.47-.6),10.);
          vec3 w=mix(vec3(.006,.026,.020),vec3(.016,.066,.048),smoothstep(0.,.6,t))+vec3(.05,.11,.08)*kilap*smoothstep(.05,.5,t)*.55;
          vec3 e=mix(vec3(.36,.19,.045),vec3(1.,.74,.32),.25+.6*kilap+.25*kecil)*(.7+.5*smoothstep(.6,.76,t));
          w=mix(w,e,smoothstep(.58,.61,t)*(1.-smoothstep(.77,.80,t))); w=mix(w,vec3(.026,.20,.08),smoothstep(.80,.88,t)); gl_FragColor=vec4(w*(.72+.28*abs(vN.y)),1.);${akhir}}`,
    }))
    this.sisi.rotation.x = -Math.PI / 2
    this.sisi.position.y = -TEBAL
    const daun = new THREE.InstancedBufferGeometry()
    daun.setAttribute('position', new THREE.Float32BufferAttribute([-0.075, 0, 0, 0.075, 0, 0, 0, 1, 0], 3))
    daun.setIndex([0, 1, 2])
    this.daun = new THREE.Mesh(daun, new THREE.ShaderMaterial({
      uniforms: this.u, side: THREE.DoubleSide,
      vertexShader: `attribute vec4 aDaun; uniform float uT; varying vec3 vW; ${RUMPUT}
        void main(){ float a=aDaun.w*6.283; vec3 q=vec3(position.x*cos(a),position.y*aDaun.z,position.x*sin(a));
          float ayun=sin(uT*1.5+aDaun.x*.33+aDaun.y*.5)*.12+(aDaun.w-.5)*.34; q.x+=ayun*position.y*aDaun.z; q.z+=(fract(aDaun.w*7.)-.5)*.3*position.y;
          vW=rumput(aDaun.xy)*mix(.5,1.22+(fract(aDaun.w*13.)-.5)*.3,position.y);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(aDaun.x+q.x,q.y,aDaun.y+q.z,1.); }`,
      fragmentShader: `varying vec3 vW; void main(){ gl_FragColor=vec4(vW,1.);${akhir}}`,
    }))
    this.daun.frustumCulled = false
    this.adegan.add(this.atas, this.sisi, this.daun)
  }

  // Ukuran potongan lapangan mengikuti lebar papan posisi.
  potong(setengah) {
    if (Math.abs(setengah - (this.setengah ?? 0)) < 0.05) return
    this.setengah = setengah
    this.u.uSetengah.value.set(setengah, DALAM)
    for (const m of [this.atas, this.sisi]) m.geometry.dispose()
    const s = bentukKotak(setengah, DALAM, 2.4)
    this.atas.geometry = new THREE.ShapeGeometry(s, 10)
    this.sisi.geometry = new THREE.ExtrudeGeometry(s, { depth: TEBAL - 0.02, bevelEnabled: false, curveSegments: 10 })
    const n = Math.round(setengah * DALAM * 4 * (innerWidth < 700 ? 14 : 20))
    const d = new Float32Array(n * 4)
    for (let i = 0; i < n; i++) {
      let x, z
      do { x = (Math.random() * 2 - 1) * setengah; z = (Math.random() * 2 - 1) * DALAM } while (Math.hypot(Math.max(Math.abs(x) - setengah + 2.4, 0), Math.max(Math.abs(z) - DALAM + 2.4, 0)) > 2.35)
      d.set([x, z, 0.24 + Math.random() * 0.28, Math.random()], i * 4)
    }
    this.daun.geometry.setAttribute('aDaun', new THREE.InstancedBufferAttribute(d, 4))
    this.daun.geometry.instanceCount = n
  }

  setTim(n, pemain, warna) {
    const kunci = JSON.stringify([n, pemain?.slice(0, n).map((p) => p.nomor)])
    if (kunci === this.kunci) return
    this.kunci = kunci
    this.gerak.clear()
    for (const o of this.orang) {
      this.adegan.remove(o.g)
      o.milik.forEach((m) => { m.map?.dispose(); m.dispose() })
    }
    this.orang = Array.from({ length: n }, (_, p) => {
      const g = new THREE.Group()
      const badan = new THREE.Group()
      const baju = this.bahan.putih.clone()
      baju.color.set(warna[p])
      baju.roughness = 0.26
      baju.clearcoat = 0.9
      const nomor = this.bahanNomor(pemain?.[p]?.nomor || p + 1, p === 1 ? '#ffffff' : '#0a2620')
      for (const [bentuk, bahan, induk] of [['alas', baju, g], ['cincin', this.bahan.emas, g], ['bawah', this.bahan.putih, badan], ['baju', baju, badan], ['kulit', this.bahan.kayu, badan], ['rambut', this.bahan.rambut, badan], ['nomor', nomor, badan]]) induk.add(new THREE.Mesh(this.bentuk[bentuk], bahan))
      g.add(badan)
      this.adegan.add(g)
      this.u.uWarna.value[p].set(warna[p])
      return { g, badan, milik: [baju, nomor] }
    })
    this.susunan = null
  }

  ukuran() {
    const { clientWidth: w, clientHeight: h } = this.wadah
    const li = [...this.daftar.children]
    if (!w || !h || !li.length || !this.orang.length) return
    this.r.setSize(w, h)
    const geser = this.daftar.getBoundingClientRect().left - this.wadah.getBoundingClientRect().left
    this.pusat = li.map((e) => e.offsetLeft + e.offsetWidth / 2)
    const sela = li.length > 1 ? this.pusat[1] - this.pusat[0] : w
    const skala = Math.min(h / TINGGI, sela / 6.9)
    const H = h / skala
    // di kanvas yang lebar sudut pandangnya dipersempit, supaya pemain di pinggir tidak miring
    const tan = Math.min(Math.tan((FOV * Math.PI) / 360), (0.4 * h) / w)
    const d = H / (2 * tan)
    const s = Math.sin(TUNDUK)
    const c = Math.cos(TUNDUK)
    // tepi depan potongan lapangan menempel di dasar kanvas
    const y = (H / 2 - 0.35 - DALAM * s) / c - TEBAL
    this.kamera.aspect = w / h
    this.kamera.fov = (Math.atan(tan) * 360) / Math.PI
    this.kamera.position.set(0, y + d * s, d * c)
    this.kamera.near = d - 40
    this.kamera.far = d + 60
    this.kamera.lookAt(0, y, 0)
    this.kamera.updateProjectionMatrix()
    this.kamera.updateMatrixWorld()
    const dunia = (px) => ((px + geser - w / 2) / skala) * ((d + y * s) / d)
    this.x = this.pusat.map(dunia)
    const depan = (d + y * s) / (d + y * s - DALAM * c)
    this.potong(((this.daftar.offsetWidth / 2) / skala) / depan)
    this.geser = geser
    this.u.uPad.value.forEach((v, i) => { v.x = this.x[i] ?? 999; v.z = i < li.length ? 1 : 0; v.y = 0 })
    if (this.susunan) { this.gerak.clear(); this.taruh() }
    this.minta()
  }

  taruh() { this.susunan.forEach((p, s) => this.orang[p].g.position.set(this.x[s], 0, 0)) }

  // Pindahkan pemain ke susunan baru. Yang ke kanan lewat depan, yang ke kiri lewat belakang.
  setSusunan(a, { lama = 800, rekor = false } = {}) {
    const dulu = this.susunan
    this.susunan = a.slice()
    const baru = !dulu || dulu.length !== a.length
    if (baru || !this.x || this.x.length !== a.length) this.ukuran()
    if (!this.x) return
    this.nama = a.map((_, s) => this.daftar.children[s])
    this.lebarNama = this.nama.map((li) => li.querySelector('b').offsetWidth)
    if (baru || this.diam) { this.gerak.clear(); this.taruh() } else {
      const kini = performance.now()
      const pindah = a.map((p, s) => [p, s]).filter(([p, s]) => dulu[s] !== p)
      pindah.forEach(([p, s]) => {
        const dari = this.orang[p].g.position.clone()
        const jarak = this.x[s] - dari.x
        this.gerak.set(p, { mulai: kini, lama, dari, ke: this.x[s], lebar: Math.sign(jarak) * Math.min(3.9, Math.abs(jarak) * 0.3), lompat: Math.max(1, Math.round(Math.abs(jarak) / 8)) })
      })
      // jejak di rumput hanya untuk satu pertukaran, bukan untuk loncatan penggeser
      this.jejak = pindah.length === 2 ? pindah.map(([p]) => p) : []
      this.u.uJejakW.value.forEach((v, i) => { v.w = 0; const p = this.jejak[i]; if (p === undefined) return; const g = this.gerak.get(p); const w = this.u.uWarna.value[p]; v.set(w.r, w.g, w.b, 1); this.u.uJejak.value[i].set(g.dari.x, g.ke, g.lebar, 0) })
      if (rekor && lama > 500) this.senang = kini + lama
    }
    this.nyala = dulu && !baru ? a.map((p, s) => dulu[s] !== p) : []
    this.padam = performance.now() + Math.max(lama * 2.2, 700)
    this.atur(performance.now())
    this.minta()
  }

  setIkuti(p) { this.ikuti = p; this.minta() }

  // Semua pemain melompat, dipakai waktu skor tertinggi yang baru disimpan.
  sorak() { if (!this.diam) { this.senang = performance.now(); this.minta() } }

  minta() {
    if (this.bingkai || this.mati || !this.terlihat) return
    // selama Go mengukur waktu, gambar 3D berhenti dulu
    if (panggung.mengukur) { clearTimeout(this.tunggu); this.tunggu = setTimeout(() => this.minta(), 400); return }
    this.bingkai = requestAnimationFrame((t) => this.gambar(t))
  }

  // Letak semua pemain dan namanya pada saat t.
  atur(t) {
    const v = V()
    this.orang.forEach(({ g, badan }, p) => {
      const m = this.gerak.get(p)
      const k = this.u.uKaki.value[p]
      badan.rotation.set(0, 0, this.diam ? 0 : Math.sin(t / 950 + p * 1.7) * 0.014)
      if (m) {
        const u = Math.min(Math.max((t - m.mulai) / m.lama, 0), 1)
        const e = halus(u)
        g.position.set(m.dari.x + (m.ke - m.dari.x) * e, Math.abs(Math.sin(e * Math.PI * m.lompat)) * 0.75, m.dari.z * (1 - e) + Math.sin(e * Math.PI) * m.lebar)
        badan.rotation.y = Math.sin(u * Math.PI) * Math.sign(m.ke - m.dari.x) * 0.7
        badan.rotation.z -= Math.sin(u * Math.PI) * Math.sign(m.ke - m.dari.x) * 0.1
        const i = this.jejak?.indexOf(p) ?? -1
        if (i >= 0) this.u.uJejak.value[i].w = e
        if (u === 1) { g.position.set(m.ke, 0, 0); this.gerak.delete(p) }
      }
      const loncat = this.senang ? (t - this.senang - p * 70) / 620 : -1
      badan.position.y = loncat > 0 && loncat < 1 ? Math.abs(Math.sin(loncat * Math.PI * 2)) * 1.5 * (1 - loncat * 0.5) : 0
      k.set(g.position.x, g.position.z, g.position.y + badan.position.y, this.ikuti === p ? 1 : 0)
    })
    const letak = this.nama?.map((li, s) => {
      const g = this.orang[this.susunan[s]].g
      v.set(g.position.x, 10.35 + g.position.y, g.position.z).project(this.kamera)
      const x = ((v.x + 1) / 2) * this.wadah.clientWidth
      li.style.transform = `translate3d(${(x - this.geser - this.pusat[s]).toFixed(1)}px, ${(((1 - v.y) / 2) * this.wadah.clientHeight).toFixed(1)}px, 0)`
      return { x, z: g.position.z, lebar: this.lebarNama[s] }
    })
    // waktu berpapasan, nama yang di belakang memudar supaya tidak bertumpuk
    letak?.forEach((a, s) => {
      const sela = Math.min(...letak.map((b, i) => (i === s || b.z < a.z || (b.z === a.z && i > s) ? 99 : Math.abs(a.x - b.x) - (a.lebar + b.lebar) / 2)))
      this.nama[s].style.opacity = (Math.min(1, Math.max(0, (sela + 2) / 14)) * (this.ikuti == null || this.ikuti === this.susunan[s] ? 1 : 0.4)).toFixed(2)
    })
    const pudar = Math.min(1, Math.max(0, (this.padam - t) / 420))
    this.u.uPad.value.forEach((w, s) => { w.y = this.nyala?.[s] ? pudar : 0 })
    this.u.uJejakW.value.forEach((w, i) => { if (this.jejak?.[i] !== undefined) w.w = pudar * 0.9 })
  }

  gambar(t) {
    this.bingkai = 0
    if (this.susunan && this.x) this.atur(t)
    this.u.uT.value = this.diam ? 0 : t / 1000
    this.r.render(this.adegan, this.kamera)
    if (!this.diam) this.minta()
  }

  buang() {
    this.mati = true
    clearTimeout(this.tunggu)
    cancelAnimationFrame(this.bingkai)
    this.pengamat.disconnect()
    this.pandang.disconnect()
    this.adegan.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose?.() })
    this.r.dispose()
    this.r.domElement.remove()
  }
}

// bidaknya sama dengan bidak di stadion
for (const cara of ['siapkanBentuk', 'bahanNomor']) Tukar3D.prototype[cara] = Lapangan.prototype[cara]
