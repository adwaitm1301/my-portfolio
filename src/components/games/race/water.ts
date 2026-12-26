import * as THREE from 'three'
import type { Hour } from '../shared/look'
import { rng } from '../shared/rand'

/** The lights of a city by direction: a row of coloured columns with dark between them. */
function skyline() {
  const cv = document.createElement('canvas')
  cv.width = 512
  cv.height = 1
  const g = cv.getContext('2d')!
  g.fillStyle = '#05060a'
  g.fillRect(0, 0, 512, 1)
  const r = rng(8)
  for (let k = 0; k < 74; k++) {
    g.globalAlpha = 0.35 + r() * 0.65
    g.fillStyle = ['#ffc986', '#ffb35c', '#fff0d2', '#8fd0ff', '#ff8a5c', '#b08cff', '#6fffd9'][Math.floor(r() ** 1.5 * 7)]
    g.fillRect(r() * 512, 0, 1 + r() * 4, 1)
  }
  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = THREE.RepeatWrapping
  return t
}

/** Open water: ripples, the real sky mirrored in them, the sun's path, and after dark the lights of the town drawn out into long streaks. */
export function water(normal: THREE.Texture, sky: THREE.CubeTexture, density: number, hour: Hour) {
  const city = skyline()
  const glow = hour.night ? 0.5 + hour.night * 1.1 : 0
  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { map: { value: normal }, cube: { value: sky }, city: { value: city }, glow: { value: glow }, sun: { value: hour.sun }, t: { value: 0 }, day: { value: hour.day }, dark: { value: hour.night }, haze: { value: hour.haze }, density: { value: density } },
    vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position,1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: /* glsl */ `
      uniform sampler2D map, city; uniform samplerCube cube; uniform vec3 sun, haze; uniform float t, density, day, dark, glow; varying vec3 w;
      vec2 rip(vec2 p){ return texture2D(map, p).xy * 2. - 1.; }
      void main(){
        vec3 v = cameraPosition - w; float far = length(v); v /= far;
        vec2 p = w.xz;
        vec2 n = rip(p/13. + vec2(t*.021, t*.013)) + rip(p/31. - vec2(t*.012, -t*.009)) * 1.2 + rip(p/4.7 + vec2(-t*.05, t*.03)) * .55 / (1. + far*.03);
        vec3 N = normalize(vec3(n.x, 5.2 + far*.035, n.y));
        vec3 r = reflect(-v, N); r.y = abs(r.y) + .015;
        float f = .02 + .98 * pow(1. - max(dot(N, v), 0.), 5.);
        vec3 deep = mix(vec3(.020,.052,.066), vec3(.012,.10,.16), day) * (1. - dark * .7) + vec3(.05,.045,.03) * max(n.x, 0.) * (1. - dark);
        vec3 c = mix(deep, min(textureCube(cube, r).rgb, vec3(3.)), f);
        c += vec3(9.,5.2,2.4) * pow(max(dot(normalize(r), sun), 0.), 260.) * (.25 + f) * (1. - dark);
        if (glow > 0.) c += texture2D(city, vec2(atan(r.z, r.x) * .955, .5)).rgb * glow * exp(-r.y * 4.5) * (.2 + f) * (.55 + .9 * smoothstep(-.4, .7, n.y + n.x));
        c = mix(haze, c, exp(-density*density*far*far*.55));
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  return { mat, city }
}
