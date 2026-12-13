import type { GlitchPartialOptions, PowerGlitch as PowerGlitchApi } from "powerglitch"
import { fx } from "#lib/fx/preferences.svelte.js"

type GlitchOpts = Omit<GlitchPartialOptions, "playMode"> & {
  /** Event that triggers the glitch, on the element's parent. */
  on?: keyof HTMLElementEventMap
}

type Controls = ReturnType<typeof PowerGlitchApi.glitch>

const defaultOptions: GlitchPartialOptions = {
  timing: {
    duration: 10_000,
    iterations: 1
  },
  glitchTimeSpan: {
    start: 0.0,
    end: 0.04
  }
}

/**
 * PowerGlitch animates from JS (Web Animations), so CSS media queries cannot stop it,
 * and it does not check the motion preference itself. It runs in "manual" mode here:
 * the trigger is our own listener, which checks `fx.enabled` on every event. The library
 * is only loaded, and the element only wrapped, on the first allowed trigger.
 */
export function glitch(node: HTMLElement, { on = "click", ...glitchOptions }: GlitchOpts = {}) {
  // PowerGlitch wraps the node and stacks clones on top of it: listen on the parent
  const target = node.parentElement ?? node
  let controls: Promise<Controls> | undefined

  const handle = async () => {
    if (!fx.enabled) return

    controls ??= import("powerglitch").then(({ PowerGlitch }) =>
      PowerGlitch.glitch(node, {
        ...PowerGlitch.getDefaultOptions("click"),
        ...defaultOptions,
        ...glitchOptions,
        playMode: "manual"
      })
    )
    const ready = await controls
    if (fx.enabled) ready.startGlitch()
  }

  target.addEventListener(on, handle)

  return {
    destroy() {
      target.removeEventListener(on, handle)
      controls?.then((ready) => ready.stopGlitch())
    }
  }
}
