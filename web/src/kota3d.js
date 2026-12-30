// Kota stadion: satu kursi untuk satu susunan, 80.000 kursi per stadion. Semua
// stadion digambar sekali jalan (instancing); shader menyalakan stadion ke-i
// begitu banyaknya susunan sudah sampai ke sana.
import * as THREE from 'three'

export const KURSI = 80000
const BANYAK = 499 // 11! / 80.000, dibulatkan ke atas
const SELA = [250, 206]
const PETAK = 24 // denah kota: -24..24 petak ke dua arah
const HX = 66
const HZ = 46
const SUDUT = 10

// Stadion ke-0 di tengah, sisanya melingkar keluar.
function denah() {
  const jauh = ([x, z]) => Math.hypot(x / 1.3, z) + (x || z ? z * 0.04 : 0) // yang belakang dulu
  const t = []
  for (let i = -PETAK; i <= PETAK; i++) for (let j = -PETAK; j <= PETAK; j++) t.push([i * SELA[0], j * SELA[1]])
  return t.sort((a, b) => jauh(a) - jauh(b)).slice(0, BANYAK)
}

function bentukStadion() {
  const posisi = []
  const jenis = [] // 0 rumput, 1 lintasan, 2 tribun, 3 dinding luar, 4 menara lampu
  const peta = []
  const indeks = []
  const taruh = (x, y, z, j, u, v) => { posisi.push(x, y, z); jenis.push(j); peta.push(u, v); return posisi.length / 3 - 1 }
  const datar = (w, h, y, j) => {
    const [a, b, c, d] = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => taruh((x * w) / 2, y, (z * h) / 2, j, (x * w) / 2, (z * h) / 2))
    indeks.push(a, c, b, a, d, c)
  }
  datar(150, 110, -0.1, 1)
  datar(121, 80, 0.4, 0)
  const N = 48
  const cincin = [[-1.4, 1.7, 2, 0], [34, 27, 2, 1], [37, 27, 3, 0], [39, -4, 3, 1]].map(([d, y, j, v]) => Array.from({ length: N }, (_, i) => {
    const s = (i / N) * Math.PI * 2
    const c = Math.cos(s)
    const n = Math.sin(s)
    return taruh(Math.sign(c) * (HX - SUDUT) + c * (SUDUT + d), y, Math.sign(n) * (HZ - SUDUT) + n * (SUDUT + d), j, i / N, v)
  }))
  for (let k = 0; k < cincin.length - 1; k++) for (let i = 0; i < N; i++) {
    const [a, b, c, d] = [cincin[k][i], cincin[k][(i + 1) % N], cincin[k + 1][(i + 1) % N], cincin[k + 1][i]]
    indeks.push(a, c, b, a, d, c)
  }
  // menara lampu: tiang dan panel tipis, selalu tegak
  for (const [x, z] of [[-96, -76], [96, -76], [96, 76], [-96, 76]]) for (const [w, bawah, atas] of [[1.3, -4, 54], [6, 54, 61]]) {
    for (const [a, b] of [[[-w, 0], [w, 0]], [[0, -w], [0, w]]]) {
      const [p, q, r, s] = [[a, bawah], [b, bawah], [b, atas], [a, atas]].map(([k, y]) => taruh(x + k[0], y, z + k[1], 4, 0, 0))
      indeks.push(p, q, r, p, r, s)
    }
  }
  const g = new THREE.InstancedBufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(posisi, 3))
  g.setAttribute('aJenis', new THREE.Float32BufferAttribute(jenis, 1))
  g.setAttribute('aPeta', new THREE.Float32BufferAttribute(peta, 2))
  g.setIndex(indeks)
  return g
}

const NYALA = `
  uniform float uStadion, uUtama, uAlir, uWaktu, uJari;
  float nyala(float ke) {
    if (ke < .5) return uUtama;
    return clamp((uStadion - ke) / max(1., uStadion * .16 * uAlir), 0., 1.);
  }
  // sorak yang merambat dari tengah kota ke tepi
  float ombak(vec2 t) { float d = length(t / vec2(1.3, 1.)) - fract(uWaktu / 5.5) * uJari * 1.35; return exp(-pow(d / (uJari * .075 + 50.), 2.)); }`

export class Kota {
  constructor(adegan, malam) {
    const tempat = denah()
    this.u = { uStadion: { value: 0 }, uUtama: { value: 0 }, uAlir: { value: 0 }, uWaktu: { value: 0 }, uJari: { value: 1 }, uTanah: { value: 0 }, uPesta: { value: 0 }, uRasio: { value: 1 }, uKabut: { value: new THREE.Vector2(1, 2) }, uMalam: { value: new THREE.Color(malam) }, uTitik: { value: 1 } }
    const g = bentukStadion()
    g.setAttribute('aTempat', new THREE.InstancedBufferAttribute(new Float32Array(tempat.flatMap(([x, z], i) => [x, z, i])), 3))
    g.instanceCount = BANYAK
    this.stadion = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: this.u, side: THREE.DoubleSide,
      vertexShader: `
        attribute vec3 aTempat; attribute float aJenis; attribute vec2 aPeta;
        varying vec3 vP; varying vec2 vPeta; varying float vJenis, vNyala, vJauh, vAcak, vRamai;
        ${NYALA}
        void main() {
          vNyala = nyala(aTempat.z); vP = position; vPeta = aPeta; vJenis = aJenis;
          // stadion yang baru menyala lebih terang sesaat
          vRamai = exp(-pow((vNyala - .55) / .24, 2.)) * step(.02, uAlir) * step(.5, aTempat.z) + .55 * ombak(aTempat.xy);
          vAcak = fract(sin(aTempat.z * 12.9898) * 43758.5453);
          vec3 p = position * vec3(1., min(1., vNyala * 2.5), 1.) * step(.001, vNyala);
          p.xz += aTempat.xy;
          vec4 m = modelViewMatrix * vec4(p, 1.);
          vJauh = -m.z;
          gl_Position = projectionMatrix * m;
        }`,
      fragmentShader: `
        varying vec3 vP; varying vec2 vPeta; varying float vJenis, vNyala, vJauh, vAcak, vRamai;
        uniform vec2 uKabut; uniform vec3 uMalam; uniform float uWaktu;
        float acak(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float garis(float d, float w) { float a = fwidth(d) + .0001; return (1. - smoothstep(.42 - .5 * a, .42 + a, abs(d))) * min(1., .42 / a) * w; }
        float kotak(vec2 p, vec2 b) { vec2 q = abs(p) - b; return max(q.x, q.y); }
        void main() {
          if (vNyala < .001) discard;
          vec3 w;
          if (vJenis < .5) {
            vec2 p = vPeta;
            // potongan rumput sama dengan stadion utama: lajur tegak, sedikit kotak
            float petak = mod(floor((p.x + 52.5) / 7.5), 2.) * .86 + mod(floor((p.y + 34.) / 8.5), 2.) * .14;
            float halus = 1. - smoothstep(4., 11., fwidth(p.x));
            w = mix(vec3(.028, .24, .095), vec3(.075, .42, .18), mix(.5, petak, halus));
            w *= 1.22 - .5 * smoothstep(12., 66., length(p * vec2(.8, 1.)));
            float g = garis(kotak(p, vec2(52.5, 34.)), 1.) + garis(length(p) - 9.15, 1.);
            if (abs(p.y) < 34.) g += garis(p.x, 1.);
            vec2 q = vec2(52.5 - abs(p.x), p.y);
            if (q.x > 0.) g += garis(kotak(q, vec2(16.5, 20.16)), 1.);
            w = mix(w, vec3(.92), min(1., g) * .85);
          } else if (vJenis < 1.5) {
            w = vec3(.010, .068, .046);
          } else if (vJenis > 3.5) {
            w = vec3(.05, .13, .10);
          } else if (vJenis < 2.5) {
            // penonton: satu petak kecil per orang, dirata-ratakan kalau terlalu jauh
            float lurus = 1. - smoothstep(34., 38., abs(vP.z));
            float kiri = smoothstep(${HX - 4}., ${HX + 1}., -vP.x) * lurus, kanan = smoothstep(${HX - 4}., ${HX + 1}., vP.x) * lurus;
            vec2 sel = floor(vec2(abs(vP.x) > ${HX}. ? vP.z : vP.x, vPeta.y * 24.) + .5);
            float r = acak(sel + vAcak * 91.);
            float rapat = 1. - smoothstep(.9, 3.2, fwidth(vP.x) + fwidth(vP.z));
            vec3 biasa = mix(vec3(.030, .105, .070), r < .35 ? vec3(.008, .045, .032) : r < .7 ? vec3(.035, .17, .115) : vec3(.30, .24, .14), rapat * .85);
            w = biasa;
            w = mix(w, vec3(.022, .075, .42) * mix(1., .7 + .6 * r, rapat), kiri);
            w = mix(w, vec3(.42, .048, .016) * mix(1., .7 + .6 * r, rapat), kanan);
            w *= .62 + .55 * vPeta.y;
            w += vec3(.02, .085, .045) * pow(clamp(1. - vPeta.y, 0., 1.), 3.); // pantulan rumput
            float kilat = step(.9965, acak(sel + floor(uWaktu * 8. + r * 40.) * .173 + vAcak * 17.)) * rapat;
            w = mix(w, vec3(3.2, 2.9, 2.3), kilat * .9);
            w *= 1. + vRamai * .8;
            // pita lampu di bibir stadion
            w = mix(w, vec3(1.35, .98, .50), smoothstep(2.12, 2.4, vJenis));
          } else {
            // dinding luar diterangi dari atas, bersirip
            float sisi = abs(vP.x) / 105. > abs(vP.z) / 85. ? vP.z : vP.x;
            float sirip = mix(.78, step(.42, fract(sisi / 7.)) * .5 + .5, 1. - smoothstep(1.5, 5., fwidth(sisi)));
            w = mix(vec3(.30, .20, .085) * sirip, vec3(.006, .032, .024), pow(clamp(vPeta.y, 0., 1.), .6));
            w = mix(w, vec3(1.35, .98, .50), smoothstep(2.9, 2.6, vJenis));
          }
          w *= .25 + .95 * vNyala + vRamai * .3;
          gl_FragColor = vec4(mix(w, uMalam, smoothstep(uKabut.x, uKabut.y, vJauh)), 1.);
          #include <colorspace_fragment>
        }`,
    }))

    this.buatPita()
    this.buatTanah(tempat)
    this.buatKembangApi()
    this.buatSorot(tempat)

    // empat menara lampu per stadion
    const p = []
    const ke = []
    tempat.forEach(([x, z], i) => { for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(x + a * 96, 58, z + b * 76); ke.push(i) } })
    const t = new THREE.BufferGeometry()
    t.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
    t.setAttribute('aKe', new THREE.Float32BufferAttribute(ke, 1))
    this.lampu = new THREE.Points(t, new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute float aKe; varying float vK; uniform vec2 uKabut; uniform float uTitik;
        ${NYALA}
        void main() {
          float n = nyala(aKe);
          vec4 m = modelViewMatrix * vec4(position.x, position.y * min(1., n * 2.5), position.z, 1.);
          vK = n * (1. - smoothstep(uKabut.x, uKabut.y, -m.z));
          float r = ombak(position.xz);
          vK *= 1. + r * .35;
          gl_PointSize = n > .001 ? max(4.5, 60. * uTitik / -m.z) * (1. + r * .5) : 0.;
          gl_Position = projectionMatrix * m;
        }`,
      fragmentShader: `
        varying float vK;
        void main() {
          float d = length(gl_PointCoord - .5) * 2.;
          float v = exp(-d * d * 22.) + .22 * exp(-d * d * 4.) * (1. - d);
          gl_FragColor = vec4(vec3(1., .95, .80) * max(v, 0.) * vK, 1.);
        }`,
    }))
    this.semua = [this.pita, this.tanah, this.stadion, this.lampu, this.sorot, this.api]
    for (const o of this.semua) o.frustumCulled = o.visible = false
    adegan.add(...this.semua)
  }

  // Pita lampu di bibir stadion utama, hanya menyala saat kota terlihat.
  buatPita() {
    const titik = []
    const indeks = []
    const N = 96
    for (let i = 0; i < N; i++) for (const d of [35.6, 37.4]) {
      const s = (i / N) * Math.PI * 2
      titik.push(Math.sign(Math.cos(s)) * (HX - SUDUT) + Math.cos(s) * (SUDUT + d), 27.6, Math.sign(Math.sin(s)) * (HZ - SUDUT) + Math.sin(s) * (SUDUT + d))
    }
    for (let i = 0; i < N; i++) { const a = i * 2, b = ((i + 1) % N) * 2; indeks.push(a, a + 1, b, b, a + 1, b + 1) }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(titik, 3))
    g.setIndex(indeks)
    this.pita = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffdc96').multiplyScalar(1.3), side: THREE.DoubleSide, transparent: true, fog: false }))
  }

  // Tanah kota: jalan dengan lampu mobil yang berjalan, blok rumah, dan cahaya
  // yang tumpah dari setiap stadion yang sudah menyala.
  buatTanah(tempat) {
    const N = PETAK * 2 + 1
    const ke = new Float32Array(N * N).fill(1e6)
    tempat.forEach(([x, z], i) => { ke[(Math.round(z / SELA[1]) + PETAK) * N + Math.round(x / SELA[0]) + PETAK] = i })
    const denahnya = new THREE.DataTexture(ke, N, N, THREE.RedFormat, THREE.FloatType)
    denahnya.needsUpdate = true
    this.tanah = new THREE.Mesh(new THREE.PlaneGeometry(44000, 44000).rotateX(-Math.PI / 2).translate(0, -3.9, 0), new THREE.ShaderMaterial({
      uniforms: { ...this.u, uDenah: { value: denahnya } }, transparent: true, depthWrite: false,
      vertexShader: 'varying vec2 vP; varying float vJauh; void main() { vP = position.xz; vec4 m = modelViewMatrix * vec4(position, 1.); vJauh = -m.z; gl_Position = projectionMatrix * m; }',
      fragmentShader: `
        varying vec2 vP; varying float vJauh;
        uniform sampler2D uDenah; uniform vec2 uKabut; uniform vec3 uMalam; uniform float uTanah;
        ${NYALA}
        float acak(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float derau(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(acak(i), acak(i + vec2(1., 0.)), f.x), mix(acak(i + vec2(0., 1.)), acak(i + 1.), f.x), f.y); }
        // satu jalan: d = jarak dari as jalan, s = posisi sepanjang jalan, no = nomor jalan
        vec3 jalan(float d, float s, float no, float px) {
          float arah = d < 0. ? -1. : 1.;
          vec3 w = vec3(0.);
          float lebar = max(1.3, px * .75);
          float lajur = exp(-pow((abs(d) - 3.2) / lebar, 2.)) * min(1., 1.5 / lebar + .25);
          for (int i = 0; i < 2; i++) {
            float pj = i == 0 ? 150. : 236.;
            float a = s * arah / pj + uWaktu * (i == 0 ? .42 : .21) + no * .37;
            float r = acak(vec2(floor(a), no * 3. + arah + float(i) * 9.));
            float u = fract(a);
            float ekor = smoothstep(.0, .5, u) * (1. - smoothstep(.5, .5 + .02 + px / pj, u));
            w += (arah > 0. ? vec3(1., .86, .58) : vec3(1., .13, .05)) * ekor * lajur * step(.42, r);
          }
          // lampu jalan
          float t = (fract(s / 34.) - .5) * 34.;
          float l = length(vec2(t, abs(d) - 9.)) / max(1.8, px);
          w += vec3(1., .72, .36) * exp(-l * l) * .4 * min(1., 2. / px);
          return w;
        }
        void main() {
          vec2 sela = vec2(${SELA[0]}., ${SELA[1]}.);
          vec2 no = floor(vP / sela + .5);
          vec2 f = vP - no * sela;
          float px = max(fwidth(vP.x), fwidth(vP.y));
          vec2 petak = no + ${PETAK}.;
          float dalam = step(0., petak.x) * step(0., petak.y) * step(petak.x, ${PETAK * 2}.) * step(petak.y, ${PETAK * 2}.);
          float ke = dalam > .5 ? texture2D(uDenah, (petak + .5) / ${N}.).r : 1e6;
          float n = ke < .5 ? 1. : ke < 1e5 ? nyala(ke) : 0.;
          float pusat = length(vP / vec2(1.3, 1.));
          vec3 w = vec3(.0020, .0105, .0080);
          // blok rumah di petak yang belum (atau tidak) punya stadion
          float ramai = derau(vP / 420.) * .7 + derau(vP / 130.) * .3;
          ramai = smoothstep(.34, .74, ramai);
          vec3 rumah = vec3(0.);
          for (int i = 0; i < 2; i++) {
            float uk = i == 0 ? 17. : 9.;
            vec2 r2 = floor(vP / uk) + float(i) * 57.;
            float r = acak(r2);
            vec2 g = fract(vP / uk) - .5 - (vec2(acak(r2 + 7.), acak(r2 + 13.)) - .5) * .62;
            float t = exp(-dot(g, g) * uk * uk / max(3.2, px * px * .55)) * min(1., 5. / (px * px));
            rumah += mix(vec3(1.1, .70, .30), vec3(1., .94, .78), step(.8, fract(r * 57.))) * t * step(.62 - .3 * ramai, r) * pow(fract(r * 131.), 2.4) * 1.5;
          }
          w += (rumah + vec3(1., .72, .42) * .012 * smoothstep(2., 7., px)) * (.12 + ramai) * (1. - smoothstep(.0, .5, n));
          // cahaya yang tumpah di sekeliling stadion
          float d = length(max(abs(f) - vec2(95., 75.), 0.)) - 10.;
          w += n * vec3(.155, .150, .070) * exp(-max(d, 0.) / 15.) * (1. + ombak(no * sela) * 1.3);
          // jalan
          vec2 as2 = (floor(vP / sela) + .5) * sela;
          vec2 dj = vP - as2;
          float aspal = max(1. - smoothstep(9., 11. + px, abs(dj.x)), 1. - smoothstep(9., 11. + px, abs(dj.y)));
          w = mix(w, vec3(.0045, .0175, .0135) + w * .35, aspal);
          w += (jalan(dj.x, vP.y, as2.x / sela.x, px) + jalan(dj.y, vP.x, as2.y / sela.y + 71., px)) * mix(.85, .45, smoothstep(2., 7., px));
          // makin jauh dari pusat makin sepi, lalu larut ke kabut
          w = mix(w, uMalam, smoothstep(uJari * 1.1 + 700., uJari * 1.5 + 2600., pusat) * .8);
          gl_FragColor = vec4(mix(w, uMalam, smoothstep(uKabut.x * .8, uKabut.x * 1.3, vJauh)), uTanah);
          #include <colorspace_fragment>
        }`,
    }))
  }

  // Kembang api di kiri dan kanan angka waktu 11! terisi penuh. Tiap percikan
  // diikuti ekornya sendiri, dan semua gerak dihitung di shader.
  buatKembangApi() {
    const LEDAK = 12
    const ARAH = 72
    const EKOR = 7
    const arah = []
    const ledak = []
    for (let i = 0; i < LEDAK; i++) for (let j = 0; j < ARAH; j++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(0.72 + Math.random() * 0.36)
      const r = Math.random()
      for (let e = 0; e < EKOR; e++) { arah.push(v.x, v.y, v.z); ledak.push(i, r, e / EKOR) }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(arah, 3))
    g.setAttribute('aLedak', new THREE.Float32BufferAttribute(ledak, 3))
    this.api = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute vec3 aLedak; uniform float uWaktu, uPesta, uTitik, uRasio; varying vec3 vW;
        float acak(float p) { return fract(sin(p * 91.17) * 43758.5453); }
        void main() {
          float a = uWaktu / 3.6 + aLedak.x * .6180;
          float k = floor(a) * 17. + aLedak.x;
          float t = fract(a) * 3.6 - aLedak.z * .17;
          float sisi = mod(aLedak.x, 2.) * 2. - 1.;
          float tegak = step(uRasio, 1.);
          // titik ledak di layar: kiri dan kanan angka, di HP di bawah tulisan
          vec2 c = mix(vec2(sisi * mix(.66, .93, acak(k)), mix(.02, .7, acak(k + .6))), vec2(sisi * mix(.1, .8, acak(k)), mix(-.35, .12, acak(k + .6))), tegak);
          float te = max(0., t - .8);
          float besar = mix(.24, .36, acak(k + .8)) * mix(1., .62, tegak);
          vec2 p;
          float v;
          if (t < .8) {
            float x = clamp(t / .8, 0., 1.);
            p = vec2(c.x + (1. - x) * sisi * -.05, c.y - .9 * pow(1. - x, 2.));
            v = step(aLedak.y, .03) * (1. - aLedak.z) * step(0., t);
          } else {
            vec2 d = position.xy * besar * (1. - exp(-2.8 * te));
            d.y -= besar * .15 * te * te;
            p = c + vec2(d.x / uRasio, d.y);
            v = pow(max(0., 1. - te / (1.7 + aLedak.y)), 1.5) * pow(1. - aLedak.z, 1.6) * (.72 + .28 * sin(uWaktu * 34. + aLedak.y * 90.) * step(1., te));
            v *= mix(1.6, 1., smoothstep(0., .25, te));
          }
          float w = floor(acak(k + .45) * 4.);
          vec3 warna = 1.7 * (w < 1. ? vec3(1., .62, .14) : w < 2. ? vec3(1., .90, .66) : w < 3. ? vec3(1., .74, .30) : vec3(.95, .93, .86));
          vW = mix(warna, vec3(1., .95, .85), .55 * exp(-te * 3.)) * v * uPesta * (1. + .6 * tegak);
          gl_PointSize = v > .003 ? uTitik * .0085 * (1. - .55 * aLedak.z) : 0.;
          gl_Position = vec4(p, 0., 1.);
        }`,
      fragmentShader: 'varying vec3 vW; void main() { float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vW * (exp(-d * d * 10.) * 1.7 + .22 * exp(-d * d * 3.) * max(0., 1. - d)), 1.); }',
    }))
  }

  // Sorot cahaya yang berayun ke langit dari beberapa stadion.
  buatSorot(tempat) {
    const pilih = tempat.map(([x, z], i) => [x, z, i, i * 1.7]).filter((_, i) => i % 21 === 2 || i === 7)
    const g = new THREE.InstancedBufferGeometry()
    const d = new THREE.CylinderGeometry(0.075, 0.006, 1, 20, 1, true).translate(0, 0.5, 0)
    g.index = d.index
    g.setAttribute('position', d.attributes.position)
    g.setAttribute('normal', d.attributes.normal)
    g.setAttribute('aTempat', new THREE.InstancedBufferAttribute(new Float32Array(pilih.flat()), 4))
    g.instanceCount = pilih.length
    this.sorot = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: `
        attribute vec4 aTempat; varying float vT, vN, vSisi;
        ${NYALA}
        void main() {
          vN = nyala(aTempat.z);
          vT = position.y;
          float a = .34 * sin(uWaktu * .42 + aTempat.w), b = .30 * sin(uWaktu * .31 + aTempat.w * 2.3);
          vec3 p = position * uJari * .62;
          vec3 n = normal;
          mat2 ra = mat2(cos(a), -sin(a), sin(a), cos(a)), rb = mat2(cos(b), -sin(b), sin(b), cos(b));
          p.xy = ra * p.xy; p.zy = rb * p.zy; n.xy = ra * n.xy; n.zy = rb * n.zy;
          vec4 m = modelViewMatrix * vec4(p + vec3(aTempat.x, 18., aTempat.y), 1.);
          vSisi = abs(dot(normalize(normalMatrix * n), normalize(-m.xyz)));
          gl_Position = projectionMatrix * m;
        }`,
      fragmentShader: 'uniform float uTanah; varying float vT, vN, vSisi; void main() { gl_FragColor = vec4(vec3(.52, .42, .22) * pow(clamp(1. - vT, 0., 1.), 1.7) * pow(clamp(vSisi, 0., 1.), 2.2) * vN * uTanah * .34, 1.); }',
    }))
  }

  // stadion: berapa stadion yang terisi. utama: stadion tengah ikut digambar versi ringannya.
  atur({ tampak, stadion, alir, utama, kabut, titik, tanah, pesta, rasio }) {
    for (const o of this.semua) o.visible = tampak
    this.api.visible = tampak && pesta > 0.001
    this.pita.visible = tampak && !utama
    this.pita.material.opacity = tanah * 0.9
    this.u.uTanah.value = tanah
    this.u.uPesta.value = pesta
    this.u.uRasio.value = rasio
    this.u.uJari.value = Math.sqrt((Math.max(stadion, 1) * SELA[0] * SELA[1]) / 1.3 / Math.PI)
    this.u.uStadion.value = stadion
    this.u.uAlir.value = alir
    this.u.uUtama.value = utama ? 1 : 0
    this.u.uKabut.value.set(...kabut)
    this.u.uTitik.value = titik
  }
}
