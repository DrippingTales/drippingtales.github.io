/**
 * WebGL image glitch.
 *
 * One shared WebGL context renders every glitch: browsers cap the number of live
 * contexts (~16), and a grid page has more images than that. While an image glitches,
 * a canvas is laid over it and receives each rendered frame: transferred without a copy
 * from an OffscreenCanvas where supported, copied with drawImage otherwise. Nothing runs
 * when no glitch is playing.
 */

const VERTEX_SHADER = /* glsl */ `
attribute vec2 aPosition;
varying vec2 vUv;

void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`

// Analog (VHS) glitch, mostly horizontal:
// - line jitter and a slow horizontal wobble, like a weak sync
// - a few slices tear sideways, with soft edges
// - colour bleed: luma stays sharp while chroma is smeared and shifted to the right
// - a tracking band rolls down the picture, with stronger jitter and grain
// - subtle scanlines and grain
// Everything scales with the envelope, so the last frame is the clean image.
const FRAGMENT_SHADER = /* glsl */ `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform sampler2D uImage;
uniform vec2 uSize;      // canvas size, in device pixels
uniform float uLine;     // scanline height, in device pixels
uniform float uTime;     // seconds since the start, quantized to frames
uniform float uProgress; // 0 → 1
uniform float uEnvelope; // 0 → 1 → 0
uniform float uSeed;

varying vec2 vUv;

float hash(vec2 p) {
  p = fract(p * vec2(443.897, 441.423));
  p += dot(p, p.yx + 19.19);
  return fract((p.x + p.y) * p.x);
}

float noise(float x) {
  float i = floor(x);
  return mix(hash(vec2(i, uSeed)), hash(vec2(i + 1.0, uSeed)), smoothstep(0.0, 1.0, fract(x)));
}

vec3 toYiq(vec3 c) {
  return vec3(
    dot(c, vec3(0.299, 0.587, 0.114)),
    dot(c, vec3(0.596, -0.274, -0.322)),
    dot(c, vec3(0.211, -0.523, 0.312))
  );
}

vec3 toRgb(vec3 c) {
  return vec3(
    dot(c, vec3(1.0, 0.956, 0.621)),
    dot(c, vec3(1.0, -0.272, -0.647)),
    dot(c, vec3(1.0, -1.106, 1.703))
  );
}

void main() {
  float e = uEnvelope;
  float y = 1.0 - vUv.y; // top-down
  float line = floor(y * uSize.y / uLine);
  float tick = floor(uTime * 30.0);

  // Tracking band, rolling down
  float bandCenter = fract(uSeed * 0.37 + uProgress * 1.4) * 1.2 - 0.1;
  float band = (1.0 - smoothstep(0.0, 0.07, abs(y - bandCenter))) * e;

  // Horizontal displacement
  float jitter = hash(vec2(line, tick + uSeed)) - 0.5;
  float shift = jitter * (0.003 * e + 0.045 * band);
  shift += sin(y * 30.0 + uTime * 20.0) * 0.0025 * e;
  float slice = noise(y * 9.0 + tick * 1.7);
  float tear = smoothstep(0.72, 0.86, slice) * (noise(y * 2.0 + tick * 0.9 + 17.0) - 0.5);
  shift += tear * 0.16 * e;

  vec2 uv = vec2(vUv.x + shift, y); // textures are uploaded top row first

  // Colour bleed: sharp luma, chroma smeared to the right
  // (3 taps: linear filtering blends between them)
  vec4 base = texture2D(uImage, uv);
  vec3 yiq = toYiq(base.rgb);
  float reach = (0.006 + 0.012 * band + abs(tear) * 0.06) * e;
  vec2 chroma = toYiq(texture2D(uImage, uv - vec2(reach * 0.17, 0.0)).rgb).yz;
  chroma += toYiq(texture2D(uImage, uv - vec2(reach * 0.5, 0.0)).rgb).yz;
  chroma += toYiq(texture2D(uImage, uv - vec2(reach * 0.83, 0.0)).rgb).yz;
  yiq.yz = mix(yiq.yz, chroma / 3.0 * 1.25, e);
  vec3 color = toRgb(yiq);

  // Static in the tracking band: grain around the picture, no brightening
  float snow = hash(vec2(gl_FragCoord.x * 0.37, line + tick * 13.0 + uSeed)) - 0.5;
  color += snow * 0.25 * band;

  // Scanlines, grain
  color *= 1.0 - 0.12 * e * step(0.5, fract(gl_FragCoord.y / (uLine * 1.5)));
  color += (hash(gl_FragCoord.xy + tick) - 0.5) * 0.05 * e;

  gl_FragColor = vec4(clamp(color, 0.0, 1.0) * base.a, base.a);
}
`

const MAX_TEXTURE_SIZE = 1024
const MAX_TEXTURES = 8 // least recently used textures are freed beyond this
const MAX_PIXEL_RATIO = 2 // an analog effect does not need 3x rendering
const FRAME_MS = 1000 / 30 // 30 fps, like analog video
const LINE_CSS = 2 // scanline height

type Surface = HTMLCanvasElement | OffscreenCanvas

type Job = {
  image: HTMLImageElement
  overlay: HTMLCanvasElement
  present: () => void
  texture: WebGLTexture
  ratio: number
  start: number
  duration: number
  seed: number
  frame: number
  done: () => void
}

type Uniforms = Record<
  "size" | "line" | "time" | "progress" | "envelope" | "seed",
  WebGLUniformLocation
>

/** Glitch length: `classic` for one-off glitches, `fast` for hover feedback. */
export type GlitchPace = "classic" | "fast"

const DURATIONS: Record<GlitchPace, { min: number; spread: number }> = {
  classic: { min: 300, spread: 125 },
  fast: { min: 180, spread: 60 }
}

export type GlitchRenderer = {
  play(image: HTMLImageElement, pace?: GlitchPace): Promise<void>
}

const CONTEXT_OPTIONS: WebGLContextAttributes = {
  alpha: true,
  antialias: false,
  depth: false,
  stencil: false,
  failIfMajorPerformanceCaveat: true
}

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)
  if (!shader) throw new Error("Cannot create shader")
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(shader) ?? "Shader compilation failed")
  }
  return shader
}

function link(gl: WebGLRenderingContext) {
  const program = gl.createProgram()
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER))
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER))
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) ?? "Program link failed")
  }
  return program
}

/** An OffscreenCanvas when it supports WebGL (no copy per frame), a detached canvas otherwise. */
function createSurface(): { surface: Surface; gl: WebGLRenderingContext } | null {
  if (typeof OffscreenCanvas !== "undefined") {
    const surface = new OffscreenCanvas(1, 1)
    const gl = surface.getContext("webgl", CONTEXT_OPTIONS)
    if (gl) return { surface, gl }
  }
  const surface = document.createElement("canvas")
  const gl = surface.getContext("webgl", CONTEXT_OPTIONS)
  return gl ? { surface, gl } : null
}

/** Decodes and resizes off the main thread where supported. */
async function resized(image: HTMLImageElement, width: number, height: number) {
  try {
    return await createImageBitmap(image, {
      resizeWidth: width,
      resizeHeight: height,
      resizeQuality: "high"
    })
  } catch {
    const canvas = document.createElement("canvas")
    canvas.width = width
    canvas.height = height
    canvas.getContext("2d")?.drawImage(image, 0, 0, width, height)
    return canvas
  }
}

/** Returns null when WebGL is missing or would be software-rendered. */
export function createGlitchRenderer(onLost: () => void): GlitchRenderer | null {
  const created = createSurface()
  if (!created) return null
  const { surface, gl } = created

  let program: WebGLProgram
  try {
    program = link(gl)
  } catch (error) {
    console.warn("Glitch shader unavailable:", error)
    return null
  }

  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  const position = gl.getAttribLocation(program, "aPosition")
  gl.enableVertexAttribArray(position)
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)

  const uniform = (name: string) => {
    const location = gl.getUniformLocation(program, name)
    if (!location) throw new Error(`Missing uniform ${name}`)
    return location
  }
  const uniforms: Uniforms = {
    size: uniform("uSize"),
    line: uniform("uLine"),
    time: uniform("uTime"),
    progress: uniform("uProgress"),
    envelope: uniform("uEnvelope"),
    seed: uniform("uSeed")
  }

  const maxTexture = Math.min(MAX_TEXTURE_SIZE, gl.getParameter(gl.MAX_TEXTURE_SIZE) as number)
  const textures = new Map<string, Promise<WebGLTexture>>()
  const jobs = new Set<Job>()
  let lost = false
  let raf = 0

  surface.addEventListener("webglcontextlost", () => {
    lost = true
    cancelAnimationFrame(raf)
    raf = 0
    for (const job of jobs) finish(job)
    onLost()
  })

  async function upload(image: HTMLImageElement, width: number, height: number) {
    // No larger than drawn: the effect does not need more, and it saves memory
    const scale = Math.min(
      1,
      maxTexture / Math.max(image.naturalWidth, image.naturalHeight),
      Math.max(width / image.naturalWidth, height / image.naturalHeight)
    )
    const source =
      scale < 1
        ? await resized(
            image,
            Math.max(1, Math.round(image.naturalWidth * scale)),
            Math.max(1, Math.round(image.naturalHeight * scale))
          )
        : image

    const texture = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
    if (source instanceof ImageBitmap) source.close()
    return texture
  }

  function texture(image: HTMLImageElement, width: number, height: number) {
    const key = image.currentSrc || image.src
    let entry = textures.get(key)
    if (entry) {
      textures.delete(key) // re-inserted below as most recently used
    } else {
      entry = upload(image, width, height)
      entry.catch(() => textures.delete(key))
    }
    textures.set(key, entry)

    for (const [oldKey, old] of textures) {
      if (textures.size <= MAX_TEXTURES) break
      textures.delete(oldKey)
      old.then((stale) => gl.deleteTexture(stale)).catch(() => {})
    }
    return entry
  }

  function overlayFor(image: HTMLImageElement, ratio: number) {
    const overlay = document.createElement("canvas")
    overlay.setAttribute("aria-hidden", "true")
    Object.assign(overlay.style, {
      position: "absolute",
      left: `${image.offsetLeft + image.clientLeft}px`,
      top: `${image.offsetTop + image.clientTop}px`,
      width: `${image.clientWidth}px`,
      height: `${image.clientHeight}px`,
      borderRadius: getComputedStyle(image).borderRadius,
      pointerEvents: "none",
      zIndex: "1"
    })
    overlay.width = Math.max(1, Math.round(image.clientWidth * ratio))
    overlay.height = Math.max(1, Math.round(image.clientHeight * ratio))
    return overlay
  }

  function presenter(overlay: HTMLCanvasElement): (() => void) | null {
    if (typeof OffscreenCanvas !== "undefined" && surface instanceof OffscreenCanvas) {
      const bitmaps = overlay.getContext("bitmaprenderer")
      if (bitmaps) return () => bitmaps.transferFromImageBitmap(surface.transferToImageBitmap())
    }
    const context = overlay.getContext("2d")
    if (!context) return null
    return () => {
      context.clearRect(0, 0, overlay.width, overlay.height)
      context.drawImage(surface, 0, 0)
    }
  }

  function draw(job: Job, progress: number) {
    const { width, height } = job.overlay
    if (surface.width !== width || surface.height !== height) {
      surface.width = width
      surface.height = height
    }
    gl.viewport(0, 0, width, height)
    gl.bindTexture(gl.TEXTURE_2D, job.texture)
    gl.uniform2f(uniforms.size, width, height)
    gl.uniform1f(uniforms.line, LINE_CSS * job.ratio)
    gl.uniform1f(uniforms.time, (job.frame * FRAME_MS) / 1000)
    gl.uniform1f(uniforms.progress, progress)
    gl.uniform1f(uniforms.envelope, Math.sin(Math.PI * progress))
    gl.uniform1f(uniforms.seed, job.seed)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    job.present()
  }

  function finish(job: Job) {
    jobs.delete(job)
    job.overlay.remove()
    job.done()
  }

  function tick(now: number) {
    for (const job of jobs) {
      const progress = (now - job.start) / job.duration
      if (progress >= 1 || !job.image.isConnected) {
        finish(job)
        continue
      }
      const frame = Math.floor((now - job.start) / FRAME_MS)
      if (frame === job.frame) continue
      job.frame = frame
      draw(job, Math.min(1, (frame * FRAME_MS) / job.duration))
    }
    raf = jobs.size > 0 ? requestAnimationFrame(tick) : 0
  }

  return {
    async play(image, pace = "classic") {
      if (lost || !image.complete || image.naturalWidth === 0) return

      const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO)
      const overlay = overlayFor(image, ratio)
      const present = presenter(overlay)
      if (!present) return

      let glitchTexture: WebGLTexture
      try {
        glitchTexture = await texture(image, overlay.width, overlay.height)
      } catch {
        return
      }
      if (lost || !image.isConnected) return

      // Inserted only once ready, so a pending upload never covers the image
      image.insertAdjacentElement("afterend", overlay)
      return new Promise<void>((done) => {
        jobs.add({
          image,
          overlay,
          present,
          texture: glitchTexture,
          ratio,
          start: performance.now(),
          duration: DURATIONS[pace].min + Math.random() * DURATIONS[pace].spread,
          seed: Math.random() * 100,
          frame: -1,
          done
        })
        if (!raf) raf = requestAnimationFrame(tick)
      })
    }
  }
}
