<script lang="ts" module>
  // Glob import all content images
  const imageModules = import.meta.glob<string>(
    "/src/content/**/assets/*.{avif,gif,heif,jpeg,jpg,png,tiff,webp,svg}",
    { eager: true, import: "default", query: "?url" }
  )

  // Switched off for now: set to true to glitch images again
  const GLITCH_ENABLED = false

  /** static/assets/<dir> links to src/content/<dir>/assets: the bundled, hashed copy */
  export function resolveImage(src: string) {
    return imageModules[src.replace(/^\/assets\/([^/]+)\//, "/src/content/$1/assets/")] ?? src
  }
</script>

<script lang="ts">
  import { playGlitch, warmUpGlitch } from "#lib/fx/glitch.js"
  import type { GlitchPace } from "#lib/fx/glitch-renderer.js"

  type Props = {
    src: string
    alt: string
    class?: string
    glitch?: boolean
    glitchOnHover?: boolean
    loading?: "eager" | "lazy"
    fetchpriority?: "high" | "low" | "auto"
  }

  let {
    src,
    alt,
    class: clazz,
    glitch: glitchWanted = true,
    glitchOnHover = false,
    loading = "lazy",
    fetchpriority
  }: Props = $props()

  const image = $derived(resolveImage(src))
  const glitch = $derived(GLITCH_ENABLED && glitchWanted)

  const HOVER_QUERY = "(any-hover: hover) and (any-pointer: fine)"

  let element: HTMLImageElement | undefined
  let loaded = $state(false)
  // Where the pointer entered, until it moves: the hover glitch waits for a real move
  let enteredAt: { x: number; y: number } | undefined
  let playing = false

  async function startGlitch(pace?: GlitchPace) {
    if (!glitch || !loaded || playing || !element) return

    playing = true
    try {
      await playGlitch(element, pace)
    } finally {
      playing = false
    }
  }

  function handleLoad() {
    if (loaded) return

    loaded = true
    // Without hover mode, glitch once when the image appears
    if (!glitchOnHover) startGlitch()
  }

  function trackImage(node: HTMLImageElement) {
    element = node
    // Prepare the renderer ahead when a glitch will play: on load, or on hover where
    // hovering is possible
    if (glitch && (!glitchOnHover || matchMedia(HOVER_QUERY).matches)) warmUpGlitch()
    // Cached images may be complete before the load listener is attached
    if (node.complete && node.naturalHeight !== 0) handleLoad()
  }

  // Browsers also fire pointerenter without any movement: when the window gets focus
  // back, or when the page scrolls under a still cursor. Only arm the glitch there, and
  // play it on the first real move.
  function handlePointerEnter(event: PointerEvent) {
    if (!glitchOnHover || event.pointerType === "touch" || !matchMedia(HOVER_QUERY).matches) {
      return
    }
    enteredAt = { x: event.screenX, y: event.screenY }
  }

  function handlePointerMove(event: PointerEvent) {
    if (!enteredAt || !loaded) return
    if (Math.hypot(event.screenX - enteredAt.x, event.screenY - enteredAt.y) < 2) return

    enteredAt = undefined
    // Hover feedback is quicker than the one-off glitch
    startGlitch("fast")
  }

  function handlePointerLeave() {
    enteredAt = undefined
  }
</script>

<div
  role="presentation"
  class="image-wrapper"
  class:loaded
  onpointerenter={handlePointerEnter}
  onpointermove={handlePointerMove}
  onpointerleave={handlePointerLeave}
>
  <img
    draggable={false}
    src={image}
    {alt}
    class={clazz}
    {loading}
    {fetchpriority}
    onload={handleLoad}
    use:trackImage
  />
</div>

<style>
  .image-wrapper {
    position: relative;
    width: fit-content;
    margin-inline: auto;
    overflow: hidden;
    /* Keep the glitch overlay stacked inside the image, under sibling content */
    isolation: isolate;
  }

  :global(:root[data-fx="on"]) .image-wrapper:not(.loaded) {
    background: center no-repeat;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='32' height='4' viewBox='0 14 32 4' fill='%23374151'%3E%3Cpath opacity='0.8' transform='translate(0 0)' d='M2 14 V18 H6 V14z'%3E%3CanimateTransform attributeName='transform' type='translate' values='0 0; 24 0; 0 0' dur='2s' begin='0' repeatCount='indefinite' keySplines='0.2 0.2 0.4 0.8;0.2 0.2 0.4 0.8' calcMode='spline'/%3E%3C/path%3E%3Cpath opacity='0.5' transform='translate(0 0)' d='M0 14 V18 H8 V14z'%3E%3CanimateTransform attributeName='transform' type='translate' values='0 0; 24 0; 0 0' dur='2s' begin='0.1s' repeatCount='indefinite' keySplines='0.2 0.2 0.4 0.8;0.2 0.2 0.4 0.8' calcMode='spline'/%3E%3C/path%3E%3Cpath opacity='0.25' transform='translate(0 0)' d='M0 14 V18 H8 V14z'%3E%3CanimateTransform attributeName='transform' type='translate' values='0 0; 24 0; 0 0' dur='2s' begin='0.2s' repeatCount='indefinite' keySplines='0.2 0.2 0.4 0.8;0.2 0.2 0.4 0.8' calcMode='spline'/%3E%3C/path%3E%3C/svg%3E");
    background-size: 32px 4px;
  }

  .image-wrapper img {
    display: block;
    max-width: 100%;
    margin-inline: auto;
  }
</style>
