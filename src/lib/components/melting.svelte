<script lang="ts">
  import { resolveImage } from "#lib/components/image.svelte"
  import { fx } from "#lib/fx/preferences.svelte.js"
  import { createMelt, DRIPS, layDrips, tipOf, type Drip } from "#lib/fx/melt-renderer.js"

  type Props = {
    /** The square image to melt, filling the element this is placed in */
    src: string
    /** Picks the melt, so a page always melts the same way */
    seed: string
  }

  let { src, seed }: Props = $props()

  // Room below the image for the melt to run into, in image widths
  const EXTENT = 0.24
  // Right away: the image's glitch is switched off
  const DELAY_MS = 0
  const DURATION_MS = 8000
  // Drops gather at the tips of drips this long at least, in image widths
  const DROPPING = 0.035
  const GATHER_S = 2
  // In pixels per second squared
  const GRAVITY = 2000
  // Where the image's colours cannot be read
  const FALLBACK_COLOUR = "rgb(40 40 40)"

  let canvas: HTMLCanvasElement | undefined = $state()
  let melting = $state(false)

  /** Numbers in [0, 1), always the same for a text */
  function randomFrom(text: string) {
    let state = 2166136261
    for (const char of text) state = Math.imul(state ^ char.charCodeAt(0), 16777619)
    return () => {
      state = Math.imul(state ^ (state >>> 15), 2246822507)
      state = Math.imul(state ^ (state >>> 13), 3266489909)
      state ^= state >>> 16
      return (state >>> 0) / 4294967296
    }
  }

  // Under way at once, then slowing as it settles at its fullest
  const ease = (time: number) => 1 - (1 - time) ** 3

  /** The colours along the image's bottom row, which the drips are made of */
  function bottomColours(image: HTMLImageElement) {
    const strip = document.createElement("canvas")
    strip.width = 64
    strip.height = 1
    const context = strip.getContext("2d")
    if (!context) return () => FALLBACK_COLOUR
    const { naturalWidth: width, naturalHeight: height } = image
    context.drawImage(image, 0, height - 2, width, 2, 0, 0, 64, 1)
    const data = context.getImageData(0, 0, 64, 1).data
    return (u: number) => {
      const at = Math.min(63, Math.floor(u * 64)) * 4
      return `rgb(${data[at]} ${data[at + 1]} ${data[at + 2]})`
    }
  }

  $effect(() => {
    if (!canvas || !fx.shaders) return
    const target = canvas

    let frame = 0
    let timer = 0
    let stopped = false
    let melt: ReturnType<typeof createMelt> = null
    let observer: ResizeObserver | undefined
    let watcher: IntersectionObserver | undefined
    let start = 0
    let visible = true
    // Back on screen: drops due meanwhile are skipped
    let returned = false
    const falling: HTMLElement[] = []

    const random = randomFrom(seed)
    const phases = [0, 0, 0, 0].map(() => random() * 2 * Math.PI) as [
      number,
      number,
      number,
      number
    ]
    const drips = layDrips(random)
    // Each drip lets a drop go every so often, the first soon after the melt
    const periods = drips.map(() => 16 + 17 * random())
    const delays = periods.map((period) => 1 + random() * period * 0.5)
    const released = drips.map(() => -1)
    const gathered = new Float32Array(DRIPS)
    const radii = new Float32Array(DRIPS)
    // Between drops nothing changes: no need to draw. True for the melt's last frame.
    let wasGathering = true

    // The page takes over from the canvas: the drop falls to its bottom
    function letGo(drip: Drip, radius: number, colour: string) {
      const box = target.getBoundingClientRect()
      const size = radius * box.width
      const left = box.left + scrollX + drip.center * box.width - size
      const top = box.top + scrollY + (tipOf(drip, phases) + radius * 0.2) * box.width - 1.3 * size
      // Clear of the page's end, shadow included
      const distance = document.documentElement.scrollHeight - top - 2.6 * size - 24
      if (distance <= 0) return

      const drop = document.createElement("div")
      drop.setAttribute("aria-hidden", "true")
      Object.assign(drop.style, {
        position: "absolute",
        left: `${left}px`,
        top: `${top}px`,
        width: `${2 * size}px`,
        height: `${2.6 * size}px`,
        borderRadius: "50% 50% 50% 50% / 60% 60% 40% 40%",
        background: `radial-gradient(circle at 35% 30%, rgb(255 255 255 / 0.3), transparent 45%) ${colour}`,
        // As the paint's shadow on the wall
        filter: "drop-shadow(0 14px 3px rgb(0 0 0 / 0.45))",
        pointerEvents: "none",
        zIndex: "20"
      })
      document.body.append(drop)
      falling.push(drop)

      const duration = Math.sqrt((2 * distance) / GRAVITY) * 1000
      // A quadratic ease-in: falling under gravity
      drop
        .animate([{ transform: "none" }, { transform: `translateY(${distance}px)` }], {
          duration,
          easing: "cubic-bezier(0.333, 0, 0.667, 0.333)"
        })
        .finished.catch(() => {})
        .finally(() => {
          drop.remove()
          falling.splice(falling.indexOf(drop), 1)
        })
      drop.animate([{ opacity: 1 }, { opacity: 1, offset: 0.9 }, { opacity: 0 }], { duration })
    }

    const image = new Image()
    image.src = resolveImage(src)
    image
      .decode()
      .then(() => {
        if (stopped) return
        melt = createMelt(target, image, EXTENT, phases, drips, () => {
          melting = false
          fx.gpu = false
        })
        if (!melt) return
        let colourAt: (u: number) => string
        try {
          colourAt = bottomColours(image)
        } catch {
          colourAt = () => FALLBACK_COLOUR
        }

        observer = new ResizeObserver(() => melt?.resize())
        observer.observe(target)

        // Then drops keep gathering and falling, while the image is on screen
        const step = (now: number) => {
          const time = (now - start) / DURATION_MS
          if (time < 1) melt?.draw(ease(time))
          else {
            const seconds = (now - start - DURATION_MS) / 1000
            drips.forEach((drip, n) => {
              gathered[n] = 0
              radii[n] = Math.max(drip.width * 0.15, 1.5 / Math.max(1, target.clientWidth))
              const since = seconds - delays[n]
              if (drip.hang < DROPPING || since < 0) return
              const round = Math.floor(since / periods[n])
              const cycle = since - round * periods[n]
              if (cycle < GATHER_S) gathered[n] = cycle / GATHER_S
              else if (round > released[n]) {
                released[n] = round
                if (!returned) letGo(drip, radii[n], colourAt(drip.center))
              }
            })
            const gathering = gathered.some((amount) => amount > 0)
            if (gathering || wasGathering) melt?.draw(1, gathered, radii)
            wasGathering = gathering
            returned = false
          }
          frame = time < 1 || visible ? requestAnimationFrame(step) : 0
        }
        watcher = new IntersectionObserver(([entry]) => {
          visible = entry.isIntersecting
          if (visible && melting && !frame) {
            returned = true
            frame = requestAnimationFrame(step)
          }
        })
        watcher.observe(target)

        timer = window.setTimeout(() => {
          start = performance.now()
          melting = true
          frame = requestAnimationFrame(step)
        }, DELAY_MS)
      })
      .catch(() => {})

    return () => {
      stopped = true
      melting = false
      clearTimeout(timer)
      cancelAnimationFrame(frame)
      observer?.disconnect()
      watcher?.disconnect()
      melt?.destroy()
      for (const drop of falling) drop.remove()
    }
  })
</script>

<canvas
  bind:this={canvas}
  class={["melt", melting && "melting"]}
  style:aspect-ratio="1 / {1 + EXTENT}"
  aria-hidden="true"
></canvas>

<style>
  .melt {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    pointer-events: none;
    visibility: hidden;
  }

  /* Once melting, the canvas is the image, running over its frame */
  .melting {
    visibility: visible;
  }

  :global(:has(> .melting) img) {
    visibility: hidden;
  }
</style>
