import { fx } from "#lib/fx/preferences.svelte.js"
import type { GlitchPace, GlitchRenderer } from "#lib/fx/glitch-renderer.js"

let renderer: Promise<GlitchRenderer | null> | undefined
let warming = false

function load() {
  renderer ??= import("#lib/fx/glitch-renderer.js").then(({ createGlitchRenderer }) => {
    const created = createGlitchRenderer(() => (fx.gpu = false))
    if (!created) fx.gpu = false
    return created
  })
  return renderer
}

/**
 * Downloads the renderer and compiles its shader while the browser is idle, so the
 * first glitch does not stutter. Call it only when a glitch is likely to play.
 */
export function warmUpGlitch() {
  if (warming || renderer || !fx.shaders) return
  warming = true

  const whenIdle =
    "requestIdleCallback" in window
      ? (callback: () => void) => requestIdleCallback(callback, { timeout: 2000 })
      : (callback: () => void) => setTimeout(callback, 300)
  whenIdle(() => {
    if (fx.shaders) load()
  })
}

/**
 * Plays the WebGL glitch over a loaded image. The renderer is only downloaded and
 * created when needed, and never when effects or shaders are disabled.
 */
export async function playGlitch(image: HTMLImageElement, pace?: GlitchPace) {
  if (!fx.shaders) return

  const ready = await load()
  if (ready && fx.shaders) await ready.play(image, pace)
}
