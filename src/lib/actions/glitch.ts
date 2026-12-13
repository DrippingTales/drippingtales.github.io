import { fx } from "#lib/fx/preferences.svelte.js"

type GlitchOpts = {
  /** Event that triggers the glitch, on the element's parent (the whole link). */
  on?: keyof HTMLElementEventMap
}

const ACTIVE = "text-glitching"

/**
 * Short text glitch, styled in app.css (`.text-glitch`): the text shakes while two
 * coloured copies (from `data-text`) are sliced and shifted sideways. The trigger checks
 * the fx preference on every event; the CSS is also gated on `data-fx="on"`.
 */
export function glitch(node: HTMLElement, { on = "click" }: GlitchOpts = {}) {
  const target = node.parentElement ?? node
  node.classList.add("text-glitch")
  node.dataset.text = node.textContent ?? ""

  const handle = () => {
    if (!fx.enabled) return
    // Restart the animation if it is already playing
    node.classList.remove(ACTIVE)
    void node.offsetWidth
    node.classList.add(ACTIVE)
  }

  const handleEnd = (event: AnimationEvent) => {
    // Pseudo-element animations bubble here too: wait for the element's own
    if (event.target === node && !event.pseudoElement) node.classList.remove(ACTIVE)
  }

  target.addEventListener(on, handle)
  node.addEventListener("animationend", handleEnd)

  return {
    destroy() {
      target.removeEventListener(on, handle)
      node.removeEventListener("animationend", handleEnd)
    }
  }
}
