import * as THREE from 'three'
import { PHONE } from './phone'

export interface Hour {
  sun: THREE.Vector3
  haze: THREE.Color
  /** 0 is sunset, 1 is a clear afternoon. */
  day: number
  night: number
  light: string
  power: number
  exposure: number
  /** How strongly the sky itself lights things. */
  air: number
}
/** The sun low in the west, over the sea. */
export const DUSK: Hour = { sun: new THREE.Vector3(-0.93, 0.29, 0.22).normalize(), haze: new THREE.Color(0.78, 0.5, 0.38), day: 0, night: 0, light: '#ffb979', power: 4.6, exposure: 0.92, air: 1.15 }
export const AFTERNOON: Hour = { sun: new THREE.Vector3(-0.72, 0.56, 0.42).normalize(), haze: new THREE.Color(0.62, 0.74, 0.88), day: 1, night: 0, light: '#fff0d8', power: 4.4, exposure: 0.86, air: 0.85 }
/** A race under floodlights. */
export const NIGHT: Hour = { sun: new THREE.Vector3(-0.42, 0.8, 0.42).normalize(), haze: new THREE.Color(0.03, 0.035, 0.06), day: 0, night: 1, light: '#e9efff', power: 2.7, exposure: 1, air: 3.2 }

const SKY = /* glsl */ `
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
  float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<7;i++){ s+=a*noise(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
  vec3 sky(vec3 d, vec3 sun, float disc, float day, float night){
    float h = max(d.y, 0.);
    float near = max(dot(d, sun), 0.);
    float side = clamp(dot(normalize(d.xz + 1e-4), normalize(sun.xz)) * .5 + .5, 0., 1.);
    vec3 low = mix(vec3(.58,.40,.42), vec3(1.55,.74,.32), pow(side, 2.2));
    vec3 mid = mix(vec3(.34,.33,.47), vec3(.86,.52,.40), pow(side, 1.6));
    vec3 top = mix(vec3(.10,.17,.34), vec3(.07,.21,.56), day);
    low = mix(low, vec3(.74,.84,.95), day); mid = mix(mid, vec3(.30,.52,.86), day);
    vec3 c = mix(low, mid, smoothstep(0., .16, h));
    c = mix(c, top, smoothstep(.10, .85, h));
    c += vec3(1.5,.72,.26) * pow(near, 9.) * .35 * (1. - day * .8) + vec3(2.2,1.25,.6) * pow(near, 90.) * .55 * (1. - day * .6);
    vec2 q = d.xz / (h + .12);
    float n = fbm(q * vec2(.55, .95) + 3.7);
    float cover = smoothstep(.50, .78, n) * smoothstep(.02, .16, h);
    float thick = smoothstep(.55, .95, fbm(q * vec2(.55, .95) + 3.7 + sun.xz * .22));
    vec3 lit = mix(vec3(.62,.46,.50), vec3(2.0,1.0,.52), pow(side, 1.8));
    lit = mix(lit, vec3(1.5,1.46,1.4), day);
    c = mix(c, mix(lit, mix(vec3(.27,.23,.33), vec3(.62,.67,.76), day), thick), cover * .82);
    c = mix(c, mix(vec3(.085,.07,.09), vec3(.006,.010,.028), smoothstep(0., .45, h)) * (1. + cover * .7), night);
    c += disc * (1. - night) * vec3(34.,21.,10.) * smoothstep(.99945, .99972, dot(d, sun)) * (1. - cover * .7);
    return d.y < 0. ? mix(low, mix(vec3(.16,.13,.14), vec3(.20,.24,.13), day), smoothstep(0., -.25, d.y)) * (1. - night * .94) : c;
  }`

export interface Heaven {
  view: THREE.CubeTexture
  light: THREE.Texture
  dispose(): void
}

/** The sky is worked out once, then kept as a picture for the view, the lighting and every reflection. */
export function heaven(renderer: THREE.WebGLRenderer, hour: Hour, size = 1024): Heaven {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    toneMapped: false,
    uniforms: { sun: { value: hour.sun }, disc: { value: 1 }, day: { value: hour.day }, night: { value: hour.night } },
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 sun; uniform float disc, day, night; varying vec3 d; ${SKY} void main(){ gl_FragColor = vec4(sky(normalize(d), sun, disc, day, night), 1.); }`,
  })
  const scene = new THREE.Scene()
  const ball = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), mat)
  scene.add(ball)
  const shoot = (size: number) => {
    const rt = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter })
    new THREE.CubeCamera(0.1, 50, rt).update(renderer, scene)
    return rt
  }
  const view = shoot(size)
  mat.uniforms.disc.value = 0
  const soft = shoot(128)
  const pm = new THREE.PMREMGenerator(renderer)
  const light = pm.fromCubemap(soft.texture)
  pm.dispose()
  soft.dispose()
  mat.dispose()
  ball.geometry.dispose()
  return {
    view: view.texture,
    light: light.texture,
    dispose() {
      view.dispose()
      light.dispose()
    },
  }
}

/** How bright painted lamps and lit windows are, for everything at once. */
export const GLOW = { value: 1 }

/** Vertex paint where every corner also says how rough, how metallic and how bright it is. `more` can add to the shader. */
export function painted(more?: (s: THREE.WebGLProgramParametersWithUniforms) => void) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true })
  m.onBeforeCompile = (s) => {
    s.uniforms.glowK = GLOW
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 surf; varying vec3 vSurf;')
      .replace('#include <color_vertex>', '#include <color_vertex>\nvSurf = surf;\n#ifdef USE_INSTANCING_COLOR\nif (surf.z < -.5) vColor.rgb = color.rgb;\n#endif')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSurf; uniform float glowK;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vSurf.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSurf.y;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * max(vSurf.z, 0.) * glowK;')
    more?.(s)
  }
  m.customProgramCacheKey = () => (more ? `painted${more}` : 'painted')
  return m
}

/** Mixes in the same picture at two larger sizes, so the eye never finds the repeat. */
function roam<M extends THREE.Material>(m: M, k: number, bright = 1) {
  m.onBeforeCompile = (s) => {
    // smooth patches only shine once the rain has lowered the roughness of the whole road
    s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = max(roughnessFactor, roughness * roughness * .8);')
    s.fragmentShader = s.fragmentShader.replace(
      '#include <map_fragment>',
      `vec3 near = texture2D(map, vMapUv).rgb, wide = texture2D(map, vMapUv.yx * .137 + .31).rgb, far = texture2D(map, vMapUv * .031 + .7).rgb;
       vec3 flatc = texture2D(map, vMapUv, 12.).rgb + .001;
       // from high up the fine grain would only show as a grid
       near = mix(near, flatc, smoothstep(50., 210., length(vViewPosition)));
       diffuseColor.rgb *= mix(near, flatc, ${(k * 0.25).toFixed(2)}) * mix(vec3(1.), wide * far / (flatc * flatc), ${(k * 0.8).toFixed(2)}) * ${((1 + k * 0.5) * bright).toFixed(2)};`,
    )
  }
  m.customProgramCacheKey = () => `roam${k} ${bright}`
  return m
}

/** Dents and shine only show up close and on a big screen. */
const wanted = (n: string) => !PHONE || !/^(?!water).*_[nr]$/.test(n)

const FILES = {
  ground: ['asphalt_c', 'asphalt_n', 'asphalt_r', 'grass_c', 'plaster_c', 'plaster_n', 'leaf'],
  city: ['paving_c', 'paving_n', 'water_n', 'frond', 'shops_c', 'shops_e', ...['a', 'b', 'c'].flatMap((s) => ['c', 'e', 'r', 'n'].map((k) => `face_${s}_${k}`))],
}
export type Surface = 'paint' | 'signs' | 'canopy' | 'sand' | 'boards' | 'fence' | 'asphalt' | 'paving' | 'plaster' | 'grass' | 'leaf' | 'frond' | 'faceA' | 'faceB' | 'faceC' | 'glass' | 'shops'

export class Look {
  readonly m = {} as Record<Surface, THREE.MeshStandardMaterial>
  private t: Record<string, THREE.Texture> = {}

  static async load(city: boolean) {
    const look = new Look()
    const loader = new THREE.TextureLoader()
    await Promise.all(
      [...FILES.ground, ...(city ? FILES.city : [])].filter(wanted).map(async (n) => {
        const t = await loader.loadAsync(`/textures/${n}.webp`)
        t.wrapS = t.wrapT = THREE.RepeatWrapping
        t.anisotropy = PHONE || /_[nr]$/.test(n) ? 2 : 8
        if (n.endsWith('_c') || n.endsWith('_e') || n === 'leaf' || n === 'frond') t.colorSpace = THREE.SRGBColorSpace
        look.t[n] = t
      }),
    )
    look.mix(city)
    return look
  }

  tex(name: string) {
    return this.t[name]
  }

  /** Hang a material made elsewhere on this look, so it is cleaned up with the rest. */
  hang(s: Surface, map: THREE.Texture, m: THREE.MeshStandardMaterial) {
    this.t[s] = map
    this.m[s] = m
  }

  private mix(city: boolean) {
    const { t, m } = this
    /** `tile` is how many metres one copy of the picture covers. */
    const make = (name: string, tile: number, bump: number, more: THREE.MeshStandardMaterialParameters = {}) => {
      for (const k of ['c', 'n', 'r', 'e']) t[`${name}_${k}`]?.repeat.setScalar(1 / tile)
      const n = t[`${name}_n`]
      const r = t[`${name}_r`]
      return new THREE.MeshStandardMaterial({
        vertexColors: true,
        map: t[`${name}_c`],
        ...(n && { normalMap: n, normalScale: new THREE.Vector2(bump, bump) }),
        ...(r && { roughnessMap: r }),
        roughness: r ? 1 : 0.92,
        ...more,
      })
    }
    // things with no shine at all, which cost a good deal less to draw
    const soft = (map: THREE.Texture, more: THREE.MeshLambertMaterialParameters = {}) => new THREE.MeshLambertMaterial({ vertexColors: true, map, ...more }) as unknown as THREE.MeshStandardMaterial
    m.paint = painted()
    m.asphalt = roam(make('asphalt', 9, 0.7), 0.35)
    t.grass_c.repeat.setScalar(1 / 9)
    m.grass = roam(soft(t.grass_c), 1, 1.16)
    // the same green, for treetops and hedges, which throw shadows
    m.canopy = roam(soft(t.grass_c), 0.6, 1.12)
    m.plaster = make('plaster', 7, 0.5)
    m.sand = roam(soft(t.plaster_c, t.plaster_n && { normalMap: t.plaster_n, normalScale: new THREE.Vector2(0.5, 0.5) }), 0.9)
    const foliage = (map: THREE.Texture) => {
      const f = soft(map, { alphaTest: 0.3, side: THREE.DoubleSide })
      // leaves are lit by where they sit on the tree, not by which way each card happens to face
      f.onBeforeCompile = (s) => {
        s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace(/gl_FrontFacing \? 1\.0 : - 1\.0/, '1.0'))
          // light comes through leaves as well as off them
          .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = pow(diffuseColor.rgb, vec3(.86)) * vec3(1.62, 1.6, 1.25);')
      }
      return f
    }
    m.leaf = foliage(t.leaf)
    if (!city) return
    m.frond = foliage(t.frond)
    m.paving = make('paving', 3, 0.8)
    const face = (s: string, glow: number, more = {}) =>
      make(`face_${s}`, 1, 1, { emissive: '#ffffff', emissiveMap: t[`face_${s}_e`], emissiveIntensity: glow, ...more })
    m.faceA = face('a', 1.5)
    m.faceB = face('b', 1.6)
    m.faceC = face('c', 1.3, { envMapIntensity: 2.4 })
    // whole buildings of it: the sky in every pane, and the curtains only faintly behind
    m.glass = face('c', 1.3, { metalness: 0.72, envMapIntensity: 1.5 })
    m.glass.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `vec3 pane = texture2D(map, vMapUv).rgb;
        diffuseColor.rgb *= vec3(.36, .50, .62) * (.62 + dot(pane, vec3(.5, .7, 1.1)) * 1.5);`)
    }
    m.shops = make('shops', 1, 0, { emissive: '#ffffff', emissiveMap: t.shops_e, emissiveIntensity: 1.2, roughness: 0.6 })
  }

  dispose() {
    Object.values(this.m).forEach((m) => m.dispose())
    Object.values(this.t).forEach((t) => t.dispose())
  }
}

/** Open water: ripples, the real sky mirrored in them, and the sun's path. */
export function sea(normal: THREE.Texture, sky: THREE.CubeTexture, density: number, hour: Hour) {
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: normal }, cube: { value: sky }, sun: { value: hour.sun }, t: { value: 0 }, dim: { value: 0 }, day: { value: hour.day }, haze: { value: hour.haze }, density: { value: density } },
    vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position,1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: /* glsl */ `
      uniform sampler2D map; uniform samplerCube cube; uniform vec3 sun, haze; uniform float t, density, day, dim; varying vec3 w;
      vec2 rip(vec2 p){ return texture2D(map, p).xy * 2. - 1.; }
      void main(){
        vec3 v = cameraPosition - w; float far = length(v); v /= far;
        vec2 p = w.xz;
        vec2 n = rip(p/13. + vec2(t*.021, t*.013)) + rip(p/31. - vec2(t*.012, -t*.009)) * 1.2 + rip(p/4.7 + vec2(-t*.05, t*.03)) * .55 / (1. + far*.03);
        vec3 N = normalize(vec3(n.x, 5.2 + far*.035, n.y));
        vec3 r = reflect(-v, N); r.y = abs(r.y) + .015;
        float f = .02 + .98 * pow(1. - max(dot(N, v), 0.), 5.);
        vec3 deep = mix(vec3(.020,.052,.066), vec3(.012,.10,.16), day) + vec3(.05,.045,.03) * max(n.x, 0.);
        deep *= 1. - .7 * dim;
        vec3 c = mix(deep, min(textureCube(cube, r).rgb, vec3(3.)), f);
        c += vec3(9.,5.2,2.4) * pow(max(dot(normalize(r), sun), 0.), 260.) * (.25 + f) * (1. - .93 * dim);
        c = mix(haze, c, exp(-density*density*far*far*.55));
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  return mat
}

/** A soft round spot, for lamp halos, dust and the shade under things. */
export function spot(inner: string, mid: string) {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 128
  const g = cv.getContext('2d')!
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  r.addColorStop(0, inner)
  r.addColorStop(0.35, mid)
  r.addColorStop(1, mid.replace(/[\d.]+\)$/, '0)'))
  g.fillStyle = r
  g.fillRect(0, 0, 128, 128)
  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}
