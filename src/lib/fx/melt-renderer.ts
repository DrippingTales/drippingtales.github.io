/**
 * WebGL image melt.
 *
 * Draws a square image melting down into a canvas laid over it, taller than the image
 * by `extent` of its width, for the melt to run into. The image is untouched in its
 * upper half, then sags faster and faster down to the bottom, whose last rows run
 * into drips, over the frame's bottom bar, taking its relief, and casting shadows on
 * it and on the wall behind. `draw(progress)` renders the melt from 0, the plain
 * image, to 1, its fullest. Then drops can gather at the drips' tips.
 */

export const DRIPS = 13

/** A drip, in image widths: its column, width, length, and when it sets off in the melt. */
export type Drip = { center: number; width: number; hang: number; onset: number }

/** Lays out the drips, from `random` numbers in [0, 1): longest on the sides. */
export function layDrips(random: () => number): Drip[] {
  return Array.from({ length: DRIPS }, (_, n) => {
    const center = (n + 0.15 + 0.7 * random()) / DRIPS
    const width = 0.008 + 0.018 * random()
    const side = Math.min(1, Math.abs(center - 0.5) / 0.45)
    const hang = (0.02 + 0.1 * random()) * (0.3 + 0.7 * side)
    return { center, width, hang, onset: 0.12 * random() }
  })
}

/** Where a drip's tip hangs at the fullest melt, in image widths from the image's top. */
export function tipOf(drip: Drip, phases: [number, number, number, number]) {
  // As the shader's sag
  const unevenness = (u: number) =>
    0.5 +
    0.22 * Math.sin(u * 7 + phases[0]) +
    0.17 * Math.sin(u * 17 + phases[1]) +
    0.11 * Math.sin(u * 37 + phases[2])
  const side = Math.min(1, Math.abs(drip.center - 0.5) / 0.45)
  const sag =
    0.015 + 0.03 * unevenness(drip.center) + 0.04 * side * unevenness(drip.center * 1.7 + 3)
  return rounded(1 + sag + drip.hang, drip.center, 1)
}

/** As the shader's: the bottom corners round off as they melt, in a quarter circle. */
function rounded(bottom: number, u: number, progress: number) {
  const radius = 0.07 * progress
  const inside = 1 - Math.min(u, 1 - u) / Math.max(radius, 0.0001)
  return inside <= 0 ? bottom : bottom - radius * (1 - Math.sqrt(1 - inside * inside))
}

const VERTEX_SHADER = /* glsl */ `
attribute vec2 aPosition;
varying vec2 vUv;

void main() {
  // Rows counted downwards, like the image's
  vUv = vec2(aPosition.x * 0.5 + 0.5, 0.5 - aPosition.y * 0.5);
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`

// Rows are traced back: for a point of the canvas, which row of the image melted down
// to it. Each column maps an image row s to s + slump(s), which only grows downwards,
// so the row is found by bisection.
const FRAGMENT_SHADER = /* glsl */ `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform sampler2D uImage;
uniform float uProgress;
// The canvas's height over its width: 1 plus the room below the image
uniform float uHeight;
// One canvas pixel, in image widths, for smooth edges
uniform float uPixel;
// Random phases picking this image's melt
uniform vec4 uPhase;
// The frame's bottom bar below the image, in image widths: the paint runs over it
uniform float uFrame;
#define DRIPS ${DRIPS}
// Each drip: its column, width, length and when it sets off, all in image widths but
// the last, in melt progress
uniform vec4 uDrip[DRIPS];
// How far each drip's drop has gathered at its tip: 0 for none, to 1 when it lets go
uniform float uGather[DRIPS];
// A gathered drop's radius, in image widths
uniform float uDropRadius[DRIPS];

varying vec2 vUv;

// 0 to 1 across the image: a few overlapping waves, so columns melt unevenly
float unevenness(float u) {
  return 0.5 + 0.22 * sin(u * 7.0 + uPhase.x) + 0.17 * sin(u * 17.0 + uPhase.y)
    + 0.11 * sin(u * 37.0 + uPhase.z);
}

// A light sag along the whole bottom, most on the sides, clear of the title
float sag(float u) {
  float side = clamp(abs(u - 0.5) / 0.45, 0.0, 1.0);
  return uProgress * (0.015 + 0.03 * unevenness(u) + 0.04 * side * unevenness(u * 1.7 + 3.0));
}

// How far drips hang below column u: narrow tongues with round tips, each setting off
// and growing at its own pace
float drips(float u) {
  float hanging = 0.0;
  for (int i = 0; i < DRIPS; i++) {
    vec4 drip = uDrip[i];
    float grown = clamp((uProgress - drip.w) / (1.0 - drip.w), 0.0, 1.0);
    float d = abs(u - drip.x) / drip.y;
    // The tip, then a wider shoulder where it pulls away from the edge
    float profile = max(sqrt(max(0.0, 1.0 - d * d)), 0.22 * (1.0 - smoothstep(0.0, 2.5, d)));
    hanging = max(hanging, drip.z * sqrt(grown) * profile);
  }
  return hanging;
}

// Where image row s of a column has slumped to: untouched above where the melt sets
// in, then a crescendo down to the bottom, whose last rows stretch into the drips
float slumped(float s, float down, float drip, float start) {
  float depth = clamp((s - start) / (1.0 - start), 0.0, 1.0);
  float squared = depth * depth;
  return s + down * squared * (1.6 - 0.6 * depth) + drip * squared * squared * depth;
}

// The bottom bar's relief across it, from 0 at its outer edge to 1 at the image, as
// the moulding is drawn: two beads either side of a hollow
float relief(float p) {
  return exp(-pow((p - 0.15) / 0.07, 2.0)) + 0.8 * exp(-pow((p - 0.78) / 0.05, 2.0))
    - 0.5 * exp(-pow((p - 0.5) / 0.2, 2.0));
}

// The bottom corners round off as they melt, in a quarter circle
float rounded(float bottom, float u) {
  float radius = 0.07 * uProgress;
  float inside = 1.0 - min(u, 1.0 - u) / max(radius, 0.0001);
  if (inside <= 0.0) return bottom;
  return bottom - radius * (1.0 - sqrt(1.0 - inside * inside));
}

float bottomAt(float u, float start) {
  return rounded(slumped(1.0, sag(u), drips(u), start), u);
}

// The drop gathering at a drip's tip at point (u, v), if any: x its coverage, y its
// drip's column, z its glint. Once it lets go, the page lets it fall.
vec3 drop(float u, float v) {
  vec3 found = vec3(0.0);
  for (int i = 0; i < DRIPS; i++) {
    float gathered = uGather[i];
    vec4 drip = uDrip[i];
    if (gathered <= 0.0 || abs(u - drip.x) > drip.y) continue;
    float radius = uDropRadius[i] * gathered;
    if (radius < uPixel) continue;
    float middle = rounded(1.0 + sag(drip.x) + drip.z, drip.x) + radius * 0.2;
    float dy = (v - middle) / (radius * (1.0 + 0.3 * gathered));
    // Narrower above: a tear
    float dx = (u - drip.x) / radius * (1.0 + 0.4 * clamp(-dy, 0.0, 1.0));
    float coverage = clamp((1.0 - length(vec2(dx, dy))) * radius / uPixel, 0.0, 1.0);
    if (coverage > found.x) {
      found = vec3(coverage, drip.x, 1.0 - smoothstep(0.0, 0.45, length(vec2(dx + 0.35, dy + 0.35))));
    }
  }
  return found;
}

// The melted image at point (u, v), premultiplied
vec4 paint(float u, float v) {
  float down = sag(u);
  float drip = drips(u);
  // In the lower half only: the top and its corners stay square
  float start = 0.45 + 0.08 * sin(u * 5.0 + uPhase.w);

  float bottom = rounded(slumped(1.0, down, drip, start), u);
  // Distance to the edge across its slope, so the drips' steep sides stay smooth
  float slope = (bottomAt(u + uPixel, start) - bottomAt(u - uPixel, start)) / (2.0 * uPixel);
  float alpha = clamp((bottom - v) / (uPixel * sqrt(1.0 + slope * slope)), 0.0, 1.0);
  // The paint stands out from the frame: a tight shadow on it, and one further down and
  // softer on the wall behind
  float frameEdge = 1.0 + uFrame;
  float fall = v > frameEdge ? 0.03 : 0.006;
  float shadow = v > 1.0 ? 0.55 * (1.0 - smoothstep(0.0, fall, v - bottom)) * uProgress : 0.0;
  if (alpha <= 0.0) return vec4(0.0, 0.0, 0.0, shadow);

  float low = 0.0;
  float high = 1.0;
  for (int step = 0; step < 16; step++) {
    float middle = 0.5 * (low + high);
    if (slumped(middle, down, drip, start) < v) low = middle;
    else high = middle;
  }
  float s = 0.5 * (low + high);

  // Melting paint wavers sideways as it runs
  float flowing = smoothstep(start, 1.0, s) * uProgress;
  float x = clamp(u + 0.005 * flowing * sin(s * 31.0 + u * 11.0 + uPhase.x), 0.0, 1.0);

  // Over the frame's bar, the paint takes its relief: lit where the moulding faces up,
  // darker in its hollow, wavering over the beads
  float lit = 1.0;
  if (v > 1.0 && v < frameEdge) {
    float p = 1.0 - (v - 1.0) / uFrame;
    float facing = (relief(p - 0.02) - relief(p + 0.02)) / 0.04;
    lit += 0.12 * clamp(facing, -2.0, 2.0);
    x = clamp(x + 0.004 * relief(p) * sin(u * 90.0 + uPhase.z), 0.0, 1.0);
  }
  vec4 colour = texture2D(uImage, vec2(x, s));
  colour.rgb *= lit;

  // A wet lip along the running edge
  float lip = exp(-(bottom - v) / (0.012 + uPixel)) * uProgress;
  colour.rgb = mix(colour.rgb, colour.rgb * 1.35 + 0.04, 0.35 * lip);

  return vec4(colour.rgb * alpha, colour.a * alpha + shadow * (1.0 - alpha));
}

void main() {
  float u = vUv.x;
  float v = vUv.y * uHeight;
  vec4 colour = paint(u, v);

  // Drops cast shadows as the paint does
  float fall = v > 1.0 + uFrame ? 0.03 : 0.006;
  colour += vec4(0.0, 0.0, 0.0, 0.45 * drop(u, v - fall).x) * (1.0 - colour.a);

  vec3 found = drop(u, v);
  vec3 tint = texture2D(uImage, vec2(found.y, 0.995)).rgb;
  tint = mix(tint, tint * 1.3 + 0.08, 0.5 * found.z);
  gl_FragColor = vec4(tint * found.x, found.x) + colour * (1.0 - found.x);
}
`

export type Melt = {
  /**
   * Renders the melt, from 0 (the plain image) to 1 (its fullest), with a drop gathering
   * at each drip's tip, from 0 (none) to 1 (letting go), and of a full radius in image
   * widths.
   */
  draw(progress: number, gathered?: Float32Array, radii?: Float32Array): void
  /** Follows the canvas's size on screen. */
  resize(): void
  destroy(): void
}

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader
  gl.deleteShader(shader)
  return null
}

/** Null when WebGL is missing, or the shaders do not compile. */
export function createMelt(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  extent: number,
  phases: [number, number, number, number],
  drips: Drip[],
  onLost: () => void
): Melt | null {
  const context = canvas.getContext("webgl", {
    premultipliedAlpha: true,
    antialias: false,
    // As the glitch: a software renderer would crawl
    failIfMajorPerformanceCaveat: true
  })
  if (!context) return null
  // Non-null for the functions below too
  const gl: WebGLRenderingContext = context

  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER)
  const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER)
  const program = gl.createProgram()
  if (!vertex || !fragment || !program) return null
  gl.attachShader(program, vertex)
  gl.attachShader(program, fragment)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)

  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  const position = gl.getAttribLocation(program, "aPosition")
  gl.enableVertexAttribArray(position)
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)

  const texture = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, texture)
  // Any size, as WebGL 1 allows without mipmaps
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)

  const uniform = (name: string) => gl.getUniformLocation(program, name)
  const [progressAt, heightAt, pixelAt, phaseAt, frameAt, gatherAt, radiusAt] = [
    "uProgress",
    "uHeight",
    "uPixel",
    "uPhase",
    "uFrame",
    "uGather",
    "uDropRadius"
  ].map(uniform)
  gl.uniform1i(uniform("uImage"), 0)
  gl.uniform1f(heightAt, 1 + extent)
  gl.uniform4f(phaseAt, ...phases)
  gl.uniform4fv(
    uniform("uDrip"),
    drips.flatMap((drip) => [drip.center, drip.width, drip.hang, drip.onset])
  )

  let lost = false
  const handleLost = (event: Event) => {
    event.preventDefault()
    lost = true
    onLost()
  }
  canvas.addEventListener("webglcontextlost", handleLost)

  let last = 0
  const none = new Float32Array(DRIPS)
  let lastGathered = none
  let lastRadii = none

  function resize() {
    const ratio = Math.min(2, window.devicePixelRatio || 1)
    const width = Math.max(1, Math.round(canvas.clientWidth * ratio))
    const height = Math.max(1, Math.round(canvas.clientHeight * ratio))
    if (canvas.width === width && canvas.height === height) return
    canvas.width = width
    canvas.height = height
    gl.viewport(0, 0, width, height)
    gl.uniform1f(pixelAt, 1 / width)
    const parent = canvas.parentElement
    const frame = parent ? parseFloat(getComputedStyle(parent).borderBottomWidth) || 0 : 0
    gl.uniform1f(frameAt, frame / Math.max(1, canvas.clientWidth))
  }

  function draw(progress: number, gathered = none, radii = none) {
    if (lost) return
    last = progress
    lastGathered = gathered
    lastRadii = radii
    gl.uniform1f(progressAt, progress)
    gl.uniform1fv(gatherAt, gathered)
    gl.uniform1fv(radiusAt, radii)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }

  resize()

  return {
    draw,
    resize() {
      resize()
      draw(last, lastGathered, lastRadii)
    },
    destroy() {
      canvas.removeEventListener("webglcontextlost", handleLost)
      if (!lost) gl.getExtension("WEBGL_lose_context")?.loseContext()
    }
  }
}
