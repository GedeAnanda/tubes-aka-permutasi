import { useEffect, useRef } from 'react'
import { angka, faktorial, gerakKurang } from './bantu.js'
import { campur, jepit, lembut, useAdegan } from './gulir.js'

// Satu kartu = satu susunan. Menambah pemain ke-n berarti menyalin seluruh
// susunan sebelumnya n kali, persis T(n) = n · T(n − 1). Semua 39.916.800 kartu
// dihitung per piksel di kartu grafis, jadi tidak ada satu pun yang dipalsukan.
const KOLOM = [0, 1, 2, 1, 2, 5, 2, 1, 4, 3, 5, 3]
const BARIS = [0, 1, 1, 3, 2, 1, 3, 7, 2, 3, 2, 4]
const SELA = [0, 0, 0.22, 0.2, 0.2, 0.2, 0.12, 0.12, 0.06, 0.05, 0.035, 0.03]
const UKUR = [[0, 0], [1, 1]]
const JARAK = [0, 0]
const PADAT = [0, 0.95]
for (let k = 2; k <= 11; k++) {
  const [w, h] = UKUR[k - 1]
  const g = SELA[k] * Math.min(w, h)
  JARAK[k] = g
  UKUR[k] = [KOLOM[k] * (w + g) - g, BARIS[k] * (h + g) - g]
  PADAT[k] = (faktorial(k) * 0.95) / (UKUR[k][0] * UKUR[k][1])
}

const VERTEKS = `#version 300 es
in vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }`
const PIKSEL = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 uJangkar, uPusat;
uniform float uSkala, uU;
uniform int uK;
uniform vec2 uUkur[12], uSel[12];
uniform float uJarak[12], uPadat[12];
out vec4 o;
void main() {
  vec2 p = uPusat + vec2(gl_FragCoord.x - uJangkar.x, uJangkar.y - gl_FragCoord.y) * uSkala;
  float bobot = 1., isi = 0., puncak = 0.;
  for (int k = uK; k >= 2; k--) {
    vec2 s = uUkur[k - 1];
    if (k < uK) {
      // bagian yang lebih kecil dari beberapa piksel diganti rata-ratanya
      float a = smoothstep(1.4, 5., min(s.x, s.y) / uSkala);
      isi += bobot * (1. - a) * uPadat[k];
      bobot *= a;
      if (bobot < .004) break;
    }
    vec2 langkah = s + uJarak[k];
    vec2 sel = floor(p / langkah);
    float ke = sel.y * uSel[k].x + sel.x;
    if (sel.x < 0. || sel.y < 0. || sel.x >= uSel[k].x || sel.y >= uSel[k].y || ke > float(k) - .5) { bobot = 0.; break; }
    if (k == uK) puncak = ke;
    p -= sel * langkah;
    vec2 d = min(p, s - p);
    bobot *= clamp(min(d.x, d.y) / uSkala + .5, 0., 1.);
    if (bobot <= 0.) break;
  }
  if (bobot > 0.) {
    vec2 q = abs(p - .5) - .5 + .1;
    float jauh = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .1;
    isi += bobot * clamp(.5 - jauh / uSkala, 0., 1.);
  }
  float lama = step(puncak, .5);
  float mulai = .24 + .5 * (puncak - 1.) / float(uK);
  float muncul = max(lama, smoothstep(mulai, mulai + .16, uU));
  vec3 warna = mix(vec3(.90, .97, .95), vec3(1., .812, .247), max(lama, smoothstep(.86, .985, uU)));
  float v = pow(isi, .42) * muncul;
  o = vec4(warna * v, v);
}`

function siapkan(kanvas) {
  const g = kanvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false })
  if (!g) return null
  const buat = (jenis, isi) => { const s = g.createShader(jenis); g.shaderSource(s, isi); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(s)); return s }
  const p = g.createProgram()
  g.attachShader(p, buat(g.VERTEX_SHADER, VERTEKS))
  g.attachShader(p, buat(g.FRAGMENT_SHADER, PIKSEL))
  g.linkProgram(p)
  g.useProgram(p)
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer())
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW)
  const a = g.getAttribLocation(p, 'a')
  g.enableVertexAttribArray(a)
  g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0)
  const u = (n) => g.getUniformLocation(p, n)
  g.uniform2fv(u('uUkur'), UKUR.flat())
  g.uniform2fv(u('uSel'), KOLOM.flatMap((k, i) => [k, BARIS[i]]))
  g.uniform1fv(u('uJarak'), JARAK)
  g.uniform1fv(u('uPadat'), PADAT)
  const l = Object.fromEntries(['uJangkar', 'uPusat', 'uSkala', 'uU', 'uK'].map((n) => [n, u(n)]))
  return (v) => {
    g.viewport(0, 0, kanvas.width, kanvas.height)
    g.uniform2f(l.uJangkar, v.jx, kanvas.height - v.jy)
    g.uniform2f(l.uPusat, v.cx, v.cy)
    g.uniform1f(l.uSkala, v.skala)
    g.uniform1f(l.uU, v.u)
    g.uniform1i(l.uK, v.k)
    g.drawArrays(g.TRIANGLES, 0, 3)
  }
}

const cerita = (n) => n === 1 ? 'Satu kartu adalah satu susunan. Satu pemain cuma punya satu.'
  : n < 9 ? `Tambah satu pemain, semua susunan tadi dikali ${n}.`
    : n < 11 ? `Dikali ${n} lagi. Kartunya sudah lebih kecil dari satu titik di layarmu.`
      : 'Setara 499 stadion berisi 80.000 orang. Program ini mencoba semuanya.'

export default function Lipat() {
  const luar = useRef(null)
  const kanvas = useRef(null)
  const gambar = useRef(null)
  const isi = useRef({})
  const p = (n) => (el) => { isi.current[n] = el }
  const akhir = useRef(0)

  function lukis(P0) {
    const P = gerakKurang() ? 1 : P0
    akhir.current = P
    const k = kanvas.current
    const { teks, n: elN, angka: elA, ket, bilah } = isi.current
    const masuk = lembut(0.015, 0.075, P)
    const v = jepit((P - 0.085) / 0.86) * 10
    const n = Math.min(Math.floor(v) + 1, 10)
    const u = v >= 10 ? 1 : v - Math.floor(v)
    const e = lembut(0, 0.7, u)

    if (gambar.current) {
      const W = k.width
      const H = k.height
      const tegak = W < H
      const kotak = tegak ? [W * 0.86, H * 0.5] : [W * 0.5, H * 0.8]
      const pas = (m) => (m === 1 ? 1 / (Math.min(W, H) * 0.2) : Math.max(UKUR[m][0] / kotak[0], UKUR[m][1] / kotak[1], m === 2 ? 1 / (Math.min(W, H) * 0.24) : 0))
      const s0 = pas(n)
      const s1 = pas(n + 1)
      let skala = s0 * (s1 / s0) ** e
      const t = Math.abs(s1 - s0) < 1e-9 ? e : (skala - s0) / (s1 - s0)
      // titik pertama sebesar stadion yang baru saja menjauh
      skala *= campur((Math.min(W, H) * 0.2) / (H * 0.045), 1, masuk)
      gambar.current({
        k: n + 1, u, skala,
        cx: campur(UKUR[n][0], UKUR[n + 1][0], t) / 2, cy: campur(UKUR[n][1], UKUR[n + 1][1], t) / 2,
        jx: campur(W / 2, tegak ? W / 2 : W * 0.725, masuk), jy: campur(H / 2, tegak ? H * 0.35 : H / 2, masuk),
      })
    }
    k.style.opacity = lembut(0, 0.01, P)
    isi.current.latar.style.opacity = lembut(0.008, 0.028, P)
    teks.style.opacity = masuk
    teks.style.transform = `translate3d(0, ${(1 - masuk) * 60}px, 0)`
    const kini = e > 0.5 ? n + 1 : n
    elN.textContent = kini
    elA.textContent = angka(Math.round(faktorial(n) * (n + 1) ** lembut(0.2, 0.84, u)))
    if (ket.dataset.n !== `${kini}`) { ket.dataset.n = kini; ket.textContent = cerita(kini) }
    bilah.style.transform = `scaleX(${v / 10})`
  }

  useAdegan(luar, lukis)
  useEffect(() => {
    try { gambar.current = siapkan(kanvas.current) } catch { gambar.current = null }
    const r = new ResizeObserver(([e]) => {
      const rapat = Math.min(devicePixelRatio, 2)
      kanvas.current.width = Math.round(e.contentRect.width * rapat)
      kanvas.current.height = Math.round(e.contentRect.height * rapat)
      lukis(akhir.current)
    })
    r.observe(kanvas.current.parentElement)
    return () => r.disconnect()
  }, [])

  return (
    <section className="lipat" ref={luar} id="kemungkinan" aria-label="Dari 1 sampai 11 pemain, banyak susunannya naik dari 1 menjadi 39.916.800">
      <div className="lipat-layar">
        <i className="lipat-latar" ref={p('latar')} />
        <canvas ref={kanvas} aria-hidden="true" />
        <div className="lipat-teks" ref={p('teks')} aria-hidden="true">
          <p className="lipat-n"><b ref={p('n')}>1</b> pemain</p>
          <p className="lipat-angka" ref={p('angka')}>1</p>
          <p className="lipat-ket" ref={p('ket')} />
          <div className="lipat-bilah"><i ref={p('bilah')} /></div>
        </div>
      </div>
    </section>
  )
}
