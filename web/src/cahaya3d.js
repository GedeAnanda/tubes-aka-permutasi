// Cahaya dan bahan yang dipakai bersama oleh semua adegan 3D: pantulan studio,
// emas, dan olahan akhir gambar (pendar lampu, gradasi warna, tepi yang meredup).
import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'

export const MALAM = '#071d19'
export const EMAS = '#e8bf6a'

// Ruang studio gelap dengan panel lampu. Emas dan enamel terlihat mewah karena
// memantulkan panel terang di antara ruang yang gelap.
export function pantulanStudio(r) {
  const s = new THREE.Scene()
  s.add(new THREE.Mesh(new THREE.SphereGeometry(30, 24, 16), new THREE.MeshBasicMaterial({ color: '#0c1a16', side: THREE.BackSide })))
  const panel = (warna, terang, [l, t], [x, y, z]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(l, t), new THREE.MeshBasicMaterial({ color: new THREE.Color(warna).multiplyScalar(terang), side: THREE.DoubleSide }))
    m.position.set(x, y, z)
    m.lookAt(0, 0, 0)
    s.add(m)
  }
  panel('#fff3dc', 9, [16, 7], [0, 13, 3])
  panel('#ffe2ae', 11, [3, 15], [-13, 3, 6])
  panel('#cfeee2', 7, [2.4, 15], [13, 3, 3])
  panel('#ffffff', 6, [9, 2.2], [3, 4, 14])
  panel('#ffd592', 7, [14, 2], [0, 2, -14])
  panel('#123f33', 2, [26, 26], [0, -12, 0])
  const pm = new THREE.PMREMGenerator(r)
  const t = pm.fromScene(s, 0.025).texture
  pm.dispose()
  s.traverse((o) => { o.geometry?.dispose(); o.material?.dispose() })
  return t
}

export const bahanEmas = (isi) => new THREE.MeshPhysicalMaterial({ color: '#f2bd58', metalness: 1, roughness: 0.2, clearcoat: 0.35, clearcoatRoughness: 0.12, ...isi })

const AKHIR = {
  uniforms: { tDiffuse: { value: null }, uPajan: { value: 1 }, uTepi: { value: 0.3 }, uBiji: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uPajan, uTepi, uBiji; varying vec2 vUv;
    // bagian yang sangat terang dilandaikan, warna lainnya tidak berubah
    vec3 landai(vec3 c) {
      float p = max(c.r, max(c.g, c.b));
      if (p < .74) return c;
      float d = .26, q = 1. - d * d / (p + d - .74);
      c *= q / p;
      return mix(vec3(q), c, 1. / (.16 * (p - q) + 1.));
    }
    void main() {
      vec3 c = landai(texture2D(tDiffuse, vUv).rgb * uPajan);
      c = mix(1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, c * 12.92, step(c, vec3(.0031308)));
      c = mix(c, c * c * (3. - 2. * c), .34);
      float l = dot(c, vec3(.299, .587, .114));
      c = mix(vec3(l), c, 1.07);
      c *= mix(vec3(.96, 1.01, .985), vec3(1.025, 1.005, .955), smoothstep(.12, .85, l));
      vec2 q = vUv - .5;
      c *= 1. - uTepi * smoothstep(.18, .62, dot(q, q) * 1.35);
      c += (fract(sin(dot(gl_FragCoord.xy + uBiji, vec2(12.9898, 78.233))) * 43758.5453) - .5) * .012;
      gl_FragColor = vec4(c, 1.);
    }`,
}

// Menggambar adegan lewat olahan akhir. Kalau komputernya lambat, ketajamannya
// diturunkan sendiri sedikit demi sedikit supaya gerakannya tetap mulus.
export class Olahan {
  constructor(r, adegan, kamera, { kuat = 0.42, jari = 0.62, batas = 0.86, pajan = 1, tepi = 0.3 } = {}) {
    this.r = r
    r.toneMapping = THREE.NoToneMapping
    this.komposer = new EffectComposer(r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }))
    this.gambarAdegan = new RenderPass(adegan, kamera)
    this.pendar = new UnrealBloomPass(new THREE.Vector2(4, 4), kuat, jari, batas)
    this.akhir = new ShaderPass(AKHIR)
    this.akhir.uniforms.uPajan.value = pajan
    this.akhir.uniforms.uTepi.value = tepi
    for (const p of [this.gambarAdegan, this.pendar, this.akhir]) this.komposer.addPass(p)
    this.lambat = 0
  }

  ukuran(w, h) {
    this.w = w
    this.h = h
    this.komposer.setPixelRatio(this.r.getPixelRatio())
    this.komposer.setSize(w, h)
  }

  // t: waktu bingkai ini, dipakai untuk mengukur kelancaran
  gambar(t) {
    const jeda = t - (this.lalu ?? t)
    this.lalu = t
    if (jeda > 0 && jeda < 250) {
      this.lambat = Math.max(0, this.lambat + (jeda > 27 ? 1 : -0.6))
      if (this.lambat > 45 && this.r.getPixelRatio() > 1) {
        this.lambat = 0
        this.r.setPixelRatio(Math.max(1, this.r.getPixelRatio() - 0.25))
        this.ukuran(this.w, this.h)
      }
    }
    this.akhir.uniforms.uBiji.value = (t / 41) % 97
    this.komposer.render()
  }

  buang() {
    this.pendar.dispose()
    this.akhir.dispose()
    this.komposer.dispose()
  }
}
