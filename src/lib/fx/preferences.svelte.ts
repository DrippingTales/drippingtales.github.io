import { browser } from "$app/env"

/**
 * Visual effects policy, shared by CSS and JS.
 *
 * - `auto` follows the browser: effects are off with `prefers-reduced-motion: reduce`,
 *   and the WebGL glitch is skipped with `prefers-reduced-data: reduce` or Save-Data.
 * - `on` / `off` force the effects, for testing: `localStorage.fx = "on"` (or "off"),
 *   then reload. `fx.setMode()` does the same at runtime.
 *
 * The effective state is mirrored to `<html data-fx="on|off">` for CSS. The same rule
 * runs in an inline script in `src/app.html` so the attribute is set before first paint.
 */
export type FxMode = "auto" | "on" | "off"

const STORAGE_KEY = "fx"
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)"
const REDUCED_DATA = "(prefers-reduced-data: reduce)"

type NetworkInformation = { saveData?: boolean }

function readMode(): FxMode {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    if (value === "on" || value === "off") return value
  } catch {
    // Storage can be blocked: fall back to the browser preferences
  }
  return "auto"
}

function watch(query: string, update: (matches: boolean) => void) {
  const media = window.matchMedia(query)
  update(media.matches)
  media.addEventListener("change", (event) => update(event.matches))
}

class FxPreferences {
  mode = $state<FxMode>("auto")
  reducedMotion = $state(false)
  reducedData = $state(false)
  /** Set to false when WebGL is missing, software-rendered or lost. */
  gpu = $state(true)

  /** Motion effects (CSS animations, nav text glitch, WebGL glitch). */
  enabled = $derived(this.mode === "on" || (this.mode === "auto" && !this.reducedMotion))

  /** The WebGL glitch: needs motion, a GPU, and no data-saving request. */
  shaders = $derived(this.enabled && this.gpu && (this.mode === "on" || !this.reducedData))

  constructor() {
    if (!browser) return

    this.mode = readMode()
    watch(REDUCED_MOTION, (matches) => (this.reducedMotion = matches))
    watch(REDUCED_DATA, (matches) => (this.reducedData = matches || this.#saveData()))

    $effect.root(() => {
      $effect(() => {
        document.documentElement.dataset.fx = this.enabled ? "on" : "off"
      })
    })
  }

  setMode(mode: FxMode) {
    this.mode = mode
    try {
      if (mode === "auto") localStorage.removeItem(STORAGE_KEY)
      else localStorage.setItem(STORAGE_KEY, mode)
    } catch {
      // Not persisted, still applied for this page
    }
  }

  #saveData() {
    const connection = (navigator as Navigator & { connection?: NetworkInformation }).connection
    return connection?.saveData === true
  }
}

export const fx = new FxPreferences()
