import * as THREE from 'three'
import type { Look } from '../shared/look'

const part = (v: number) => v - Math.floor(v)
/** Metres covered by one copy of the grass picture. */
const TILE = 9

/** Fields are laid like bricks, turned a little so no edge runs with the map. */
const [LONG, WIDE, TURN] = [128, 82, 0.42]
const [COS, SIN] = [Math.cos(TURN), Math.sin(TURN)]

/** Which field a spot is in, and how far it is from the hedge around it. The shader below works out the same thing. */
export function field(x: number, z: number) {
  const v = (z * COS - x * SIN) / WIDE
  const row = Math.floor(v)
  const u = (x * COS + z * SIN) / LONG + part(row * 0.37 + 0.13)
  const [a, b] = [part(u) * LONG, part(v) * WIDE]
  return { id: part(Math.floor(u) * 0.618 + row * 0.7549), edge: Math.min(a, LONG - a, b, WIDE - b) }
}
/** Spots every few metres along the hedges, with the way each piece runs. */
export function hedgerows(half: number, step: number, put: (x: number, z: number, yaw: number) => void) {
  const back = (u: number, v: number): [number, number] => [u * COS - v * SIN, u * SIN + v * COS]
  const rows = Math.ceil((half * 1.42) / WIDE)
  for (let row = -rows; row <= rows; row++) {
    for (let u = -half * 1.42; u < half * 1.42; u += step) put(...back(u, row * WIDE), -TURN)
    const shift = part(row * 0.37 + 0.13)
    for (let c = Math.floor((-half * 1.42) / LONG); c * LONG < half * 1.42; c++) for (let v = step / 2; v < WIDE; v += step) put(...back((c - shift) * LONG, row * WIDE + v), -TURN + Math.PI / 2)
  }
}

const grain = `
  vec3 near = texture2D(map, vMapUv).rgb, wide = texture2D(map, vMapUv.yx * .137 + .31).rgb, far = texture2D(map, vMapUv * .031 + .7).rgb;
  vec3 flatc = texture2D(map, vMapUv, 12.).rgb + .001;
  float away = length(vViewPosition);
  near = mix(near, flatc, .25 + .75 * smoothstep(50., 210., away));`

/** Farmland. Each tone is a colour and how far it covers the grass: 0 is grass with a tint, 1 is a crop. */
export function fields(look: Look, tones: [string, number][]) {
  const all = Array.from({ length: 6 }, (_, k) => {
    const [tone, own] = tones[k % tones.length]
    const c = new THREE.Color(tone)
    return new THREE.Vector4(c.r, c.g, c.b, own)
  })
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, map: look.tex('grass_c'), roughness: 0.95 })
  m.onBeforeCompile = (s) => {
    s.uniforms.tones = { value: all }
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 tones[6];').replace(
      '#include <map_fragment>',
      `${grain}
       vec3 grass = near * mix(vec3(1.), wide * far / (flatc * flatc), .6) * 1.5;
       vec2 at = vMapUv * ${TILE.toFixed(1)};
       float v = (at.y * ${COS.toFixed(6)} - at.x * ${SIN.toFixed(6)}) / ${WIDE.toFixed(1)}, row = floor(v);
       float u = (at.x * ${COS.toFixed(6)} + at.y * ${SIN.toFixed(6)}) / ${LONG.toFixed(1)} + fract(row * .37 + .13);
       vec2 in2 = vec2(fract(u) * ${LONG.toFixed(1)}, fract(v) * ${WIDE.toFixed(1)});
       vec4 tone = tones[int(fract(floor(u) * .618 + row * .7549) * 5.999)];
       // sown in rows, cut in stripes
       float rows = sin(in2.y * 2.1) * .1 * (1. - smoothstep(40., 190., away)) + (step(.5, fract(in2.y / 13.)) - .5) * .11;
       float edge = min(min(in2.x, ${LONG.toFixed(1)} - in2.x), min(in2.y, ${WIDE.toFixed(1)} - in2.y));
       float inside = smoothstep(1.5, 2.6, edge);
       vec3 crop = tone.rgb * dot(grass / flatc, vec3(.22));
       diffuseColor.rgb *= mix(grass * .8, mix(grass * tone.rgb, crop, tone.a) * (1. + rows * (.35 + tone.a * .65)), inside);`,
    )
  }
  m.customProgramCacheKey = () => 'fields'
  return m
}

/** Half the width of a street, kerb to kerb. */
export const LANE = 6
/** The city block a spot is in, counted from the middle of the map. `id` is the same number the shader gets. */
export const plot = (col: number, row: number) => part(col * 0.618 + row * 0.7549 + 0.2)

export interface Paving {
  /** Metres from one street to the next. */
  pitch: number
  /** Pavement, park and tarmac. */
  tones: [string, string, string]
  /** Blocks whose number is below this are parks. */
  parks: number
  /** How strongly the street lamps shine, and how much traffic there is. */
  lamps: number
  /** How different one block may be from the next. */
  mixed: number
}

/** A city from above: blocks of paving, parks, and streets with lamps and traffic on them. */
export function streets(look: Look, p: Paving) {
  const clock = { value: 0 }
  const [walk, park, road] = p.tones.map((c) => new THREE.Color(c))
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, map: look.tex('plaster_c'), roughness: 0.9 })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { clock, walk: { value: walk }, park: { value: park }, road: { value: road } })
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float clock; uniform vec3 walk, park, road; vec3 lit;')
      .replace(
        '#include <map_fragment>',
        `${grain}
         vec3 dust = near / flatc * mix(vec3(1.), wide * far / (flatc * flatc), .7);
         vec2 at = vMapUv * 7. / ${p.pitch.toFixed(1)}, cell = floor(at), in2 = (fract(at) - .5) * ${p.pitch.toFixed(1)};
         vec2 e = ${(p.pitch / 2).toFixed(1)} - abs(in2);
         float soft = fwidth(vMapUv.x * 7.) + fwidth(vMapUv.y * 7.) + .02, street = min(e.x, e.y);
         float id = fract(cell.x * .618 + cell.y * .7549 + .2);
         vec3 block = id < ${p.parks.toFixed(3)} ? park * (.8 + .5 * wide.g / flatc.g * .5) : walk * (1. - ${(p.mixed / 2).toFixed(3)} + ${p.mixed.toFixed(3)} * fract(id * 7.3));
         float open = smoothstep(${LANE.toFixed(1)}, ${LANE.toFixed(1)} + soft, street);
         float kerb = open * (1. - smoothstep(${LANE.toFixed(1)} + .35, ${LANE.toFixed(1)} + .35 + soft, street)) * .35 / (.35 + soft);
         // a dashed line down the middle of each street, but not across the junctions
         bool along = e.x < e.y;
         float mid = along ? e.x : e.y, way = (along ? vMapUv.y : vMapUv.x) * 7., lane = along ? sign(in2.x) : -sign(in2.y);
         float clear = step(${(LANE + 2).toFixed(1)}, max(e.x, e.y));
         float dash = (1. - smoothstep(.09, .09 + soft, mid)) * .09 / (.09 + soft) * step(.45, fract(way / 7.)) * clear;
         vec3 ground = mix(road, block, open) + kerb * .3 + dash * .7;
         diffuseColor.rgb *= ground * dust;
         // lamps on both kerbs, and headlights one way, tail lights the other
         vec2 pool = vec2(street - ${(LANE + 0.6).toFixed(1)}, (fract(way / 26.) - .5) * 26.);
         lit = vec3(1., .72, .4) * exp(-dot(pool, pool) / 42.) * ${(p.lamps * 0.5).toFixed(3)} * ground;
         float line = floor((along ? cell.x + step(0., in2.x) : cell.y + step(0., in2.y)));
         float run = (way + lane * clock * 12.) / 23. + line * .37, car = fract(sin(floor(run) * 12.9 + line * 4.1 + lane) * 437.5);
         vec2 spot = vec2(mid - 2.6, (fract(run) - .5) * 23.);
         float beam = exp(-spot.x * spot.x * 1.6 - spot.y * spot.y * .5) * step(.52, car);
         lit += mix(vec3(1., .1, .04), vec3(1., .92, .76), step(0., lane)) * beam * ${(p.lamps * 1.6).toFixed(3)} * (1. - open);`,
      )
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += lit;')
  }
  m.customProgramCacheKey = () => `streets${JSON.stringify(p)}`
  return { m, clock }
}
