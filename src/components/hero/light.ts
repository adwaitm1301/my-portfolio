/**
 * The light in the hero: folds of dark silk, a grainy glow behind the portrait,
 * and the edge that glow leaves on hair and shoulders. One small canvas on top of
 * the photo. It drifts on its own and leans towards the mouse.
 */

const COVER = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`

// Blurs the outline of the portrait by three widths at once, one direction per pass.
const BLUR = `#version 300 es
precision highp float;
uniform sampler2D map;
uniform vec2 along;
out vec4 result;
const vec3 WIDTH = vec3(1.4, 5.5, 17.5);
void main() {
  vec2 at = gl_FragCoord.xy / vec2(textureSize(map, 0));
  vec3 sum = vec3(0.), total = vec3(0.);
  for (float i = -44.; i <= 44.; i++) {
    vec3 share = exp(-i * i / (2. * WIDTH * WIDTH));
    sum += share * texture(map, at + along * i).gba;
    total += share;
  }
  result = vec4(texture(map, at).r, sum / total);
}`

const GLOW = `#version 300 es
precision highp float;
uniform vec2 size;       // the hero, in css pixels
uniform float ratio;     // canvas pixels per css pixel
uniform vec4 photo;      // left, top, width and height of the portrait
uniform vec4 cover;      // the area the blurred outline covers, in portrait sizes
uniform vec2 lamp;
uniform float time, power;
uniform sampler2D map;
out vec4 result;

float grain(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z) - .5;
}

// Each fold climbs slowly to a thin bright lip, then drops into shadow.
float silk(vec2 p, float t) {
  p = mat2(.82, .57, -.57, .82) * p;
  p += .19 * sin(p.yx * vec2(1.7, 1.3) + vec2(t * .9, 1.7 - t * .6));
  p += .07 * sin(p.yx * vec2(3.9, 3.1) + vec2(2.3 - t * .7, t * .8));
  float x = p.y * 1.45 + .25 * sin(p.x * 1.2 + t * .5) + .18, f = fract(x);
  float drop = smoothstep(1., .95, f);
  float climb = smoothstep(.05, .9, f) * drop, lip = smoothstep(.8, .945, f) * drop;
  float sheen = .5 + .5 * sin(p.x * 1.4 + floor(x) * 2.4 + t * .4 + .6);
  return climb * climb * (.05 + .1 * sheen) + lip * lip * .075 * sheen * sheen;
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y * ratio - gl_FragCoord.y) / ratio;
  vec2 q = (p - photo.xy) / photo.zw;
  vec4 edge = texture(map, (q - cover.xy) / cover.zw);
  float body = edge.r;
  float end = 1. - smoothstep(.6, .99, q.y);

  // a lamp behind the head, and a weaker one across from it
  vec2 across = 2. * (photo.xy + photo.zw * vec2(.55, .42)) - lamp;
  vec2 a = (p - lamp) / photo.z, b = (p - across) / photo.z;
  float near = exp(-dot(a, a) * 5.2), far = exp(-dot(b, b) * 6.5);

  float glow = (edge.g * edge.g * .3 + edge.b * .58 + edge.a * .66) * (.035 + 1.4 * near + .42 * far);
  glow = (glow + .22 * edge.a * exp(-dot(a, a) * 1.7)) * (1. - body) * end;
  float rim = body * pow(1. - smoothstep(.5, .96, edge.g), 1.6) * (1.2 * near + .5 * far) * end;
  float cloth = silk((p - size * .5) / size.y, time * .12) * (1. - body * end) * smoothstep(1., .7, p.y / size.y);

  float n = grain(floor(gl_FragCoord.xy));
  float light = ((glow + rim) * (1. + n * .46) + cloth * (1. + n * .1)) * power + n * .006;
  vec3 colour = clamp(light * vec3(.97, .985, 1.), 0., 1.);
  result = vec4(colour, max(colour.r, max(colour.g, colour.b)));
}`

/** The middle of the head and where the lamp rests, in portrait sizes. */
const HEAD = [0.55, 0.42]
const REST = [0.24, 0.2]
/** How far the lamp may follow the mouse around the head. */
const REACH = 0.34
const MAX_PIXELS = 1.5e6

/** Starts compiling a shader. `ready` waits for it without holding up the page. */
function build(gl: WebGL2RenderingContext, shade: string) {
  const program = gl.createProgram()!
  for (const [type, source] of [
    [gl.VERTEX_SHADER, COVER],
    [gl.FRAGMENT_SHADER, shade],
  ] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  const aside = gl.getExtension('KHR_parallel_shader_compile')
  const spots = new Map<string, WebGLUniformLocation | null>()
  return {
    ready: async () => {
      while (aside && !gl.isContextLost() && !gl.getProgramParameter(program, aside.COMPLETION_STATUS_KHR)) {
        await new Promise((r) => setTimeout(r, 16))
      }
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || 'no shader')
      gl.useProgram(program)
    },
    use: () => gl.useProgram(program),
    at: (name: string) => {
      if (!spots.has(name)) spots.set(name, gl.getUniformLocation(program, name))
      return spots.get(name)!
    },
  }
}

type Shader = ReturnType<typeof build>

function texture(gl: WebGL2RenderingContext, width: number, height: number, from: TexImageSource | null) {
  const made = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, made)
  if (from) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, from)
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  return made
}

/** Finds the edges of the cut-out photo, so the glow follows whatever portrait it is given. */
function outline(gl: WebGL2RenderingContext, photo: HTMLImageElement, blur: Shader) {
  const w = 160
  const h = Math.round((w * photo.naturalHeight) / photo.naturalWidth)
  const side = Math.round(w * 0.5)
  const above = Math.round(h * 0.7)
  const width = w + side * 2
  const height = h + above

  const sketch = document.createElement('canvas')
  sketch.width = width
  sketch.height = height
  const pen = sketch.getContext('2d')!
  pen.imageSmoothingQuality = 'high'
  pen.drawImage(photo, side, above, w, h)
  pen.globalCompositeOperation = 'source-in'
  pen.fillStyle = '#fff'
  pen.fillRect(0, 0, width, height)

  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
  let map = texture(gl, width, height, sketch)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)

  const frame = gl.createFramebuffer()
  blur.use()
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
  gl.viewport(0, 0, width, height)
  for (const along of [
    [1 / width, 0],
    [0, 1 / height],
  ]) {
    const next = texture(gl, width, height, null)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, next, 0)
    gl.bindTexture(gl.TEXTURE_2D, map)
    gl.uniform2f(blur.at('along'), along[0], along[1])
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.deleteTexture(map)
    map = next
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  gl.deleteFramebuffer(frame)
  gl.bindTexture(gl.TEXTURE_2D, map)
  return [-side / w, -above / h, width / w, height / h] as const
}

/**
 * Switches the light on. `lost` is called if the graphics card drops the canvas later.
 * Gives back a switch to turn it off, and fails when the browser cannot draw it.
 */
export async function light(hero: HTMLElement, photo: HTMLImageElement, still: boolean, lost: () => void) {
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  const gl = canvas.getContext('webgl2', { antialias: false, depth: false, powerPreference: 'low-power' })
  if (!gl) throw new Error('no WebGL2')

  const blur = build(gl, BLUR)
  const glow = build(gl, GLOW)
  await blur.ready()
  await glow.ready()
  const cover = outline(gl, photo, blur)
  glow.use()
  gl.uniform4f(glow.at('cover'), ...cover)

  let box = { x: 0, y: 0, w: 1, h: 1 }
  let mouse: { x: number; y: number } | null = null
  const lamp = [...REST]
  const born = performance.now()
  let last = born
  let frame = 0

  const draw = (now: number) => {
    const t = still ? 0 : (now - born) / 1000
    const on = still ? 1 : 1 - Math.pow(1 - Math.min(1, t / 1.8), 3)
    gl.uniform2f(glow.at('lamp'), box.x + box.w * lamp[0], box.y + box.h * lamp[1])
    gl.uniform1f(glow.at('time'), 20 + t)
    gl.uniform1f(glow.at('power'), on)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  const fit = () => {
    const outer = hero.getBoundingClientRect()
    const inner = photo.getBoundingClientRect()
    if (!outer.width || !inner.width) return
    const ratio = Math.min(devicePixelRatio || 1, still ? 1 : 1.5, Math.sqrt(MAX_PIXELS / (outer.width * outer.height)))
    // the address bar sliding away is no reason to paint it all again
    if (still && canvas.width === Math.round(outer.width * ratio) && Math.abs(canvas.height - outer.height * ratio) < 90 * ratio) return
    canvas.width = Math.round(outer.width * ratio)
    canvas.height = Math.round(outer.height * ratio)
    box = { x: inner.left - outer.left, y: inner.top - outer.top, w: inner.width, h: inner.height }
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.uniform2f(glow.at('size'), outer.width, outer.height)
    gl.uniform1f(glow.at('ratio'), canvas.height / outer.height)
    gl.uniform4f(glow.at('photo'), box.x, box.y, box.w, box.h)
    draw(performance.now())
  }

  const step = (now: number) => {
    frame = requestAnimationFrame(step)
    // left alone the light moves so slowly that every other frame is plenty
    if (!mouse && now - last < 30) return
    const t = (now - born) / 1000
    let [x, y] = [REST[0] + 0.1 * Math.cos(t * 0.35), REST[1] + 0.1 * Math.sin(t * 0.5)]
    if (mouse) {
      const dx = (mouse.x - box.x) / box.w - HEAD[0]
      const dy = (mouse.y - box.y) / box.h - HEAD[1]
      const pull = REACH / Math.max(REACH, Math.hypot(dx, dy))
      x = HEAD[0] + dx * pull
      y = HEAD[1] + dy * pull
    }
    const ease = 1 - Math.exp((-2.6 * Math.min(100, now - last)) / 1000)
    lamp[0] += (x - lamp[0]) * ease
    lamp[1] += (y - lamp[1]) * ease
    last = now
    draw(now)
  }

  const follow = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    const outer = hero.getBoundingClientRect()
    mouse = { x: e.clientX - outer.left, y: e.clientY - outer.top }
  }
  const leave = () => (mouse = null)

  const sizes = new ResizeObserver(fit)
  const sight = new IntersectionObserver((seen) => {
    cancelAnimationFrame(frame)
    last = performance.now()
    if (seen[seen.length - 1].isIntersecting) frame = requestAnimationFrame(step)
  })

  const off = () => {
    cancelAnimationFrame(frame)
    sizes.disconnect()
    sight.disconnect()
    hero.removeEventListener('pointermove', follow)
    hero.removeEventListener('pointerleave', leave)
    canvas.removeEventListener('webglcontextlost', drop)
    canvas.remove()
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
  const drop = () => {
    off()
    lost()
  }

  canvas.addEventListener('webglcontextlost', drop)
  hero.append(canvas)
  fit()
  sizes.observe(hero)
  sizes.observe(photo)
  if (!still) {
    hero.addEventListener('pointermove', follow, { passive: true })
    hero.addEventListener('pointerleave', leave)
    sight.observe(hero)
  }
  return off
}
