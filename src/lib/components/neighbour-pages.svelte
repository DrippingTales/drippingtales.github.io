<script lang="ts" module>
  // Set while leaving for a neighbour, so only that page takes the quick fade-in
  let toNeighbour = false
</script>

<script lang="ts">
  import type { Snippet } from "svelte"
  import { goto, onNavigate } from "$app/navigation"
  import { resolve } from "$app/paths"
  import { fx } from "#lib/fx/preferences.svelte.js"

  type Props = {
    route: "/artists/[slug]" | "/releases/[slug]"
    /** Slugs of the pages around this one */
    previous: string
    next: string
    children: Snippet
  }

  let { route, previous, next, children }: Props = $props()

  const SWIPE_DISTANCE = 60
  // Browsers swipe back and forward from the screen edges
  const EDGE = 24
  const FADE_OUT_MS = 40

  let swipeStart: { x: number; y: number } | undefined
  let leaving = $state(false)
  // Read once: the flag is cleared when the navigation that set it settles
  const quickFadeIn = toNeighbour

  function handleKeydown(event: KeyboardEvent) {
    if (event.defaultPrevented || event.repeat) return
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return

    if (event.key === "ArrowLeft") goto(resolve(route, { slug: previous }))
    else if (event.key === "ArrowRight") goto(resolve(route, { slug: next }))
  }

  function handleTouchStart(event: TouchEvent) {
    const touch = event.touches[0]
    const zoomed = (visualViewport?.scale ?? 1) > 1
    const onEdge = touch.clientX < EDGE || touch.clientX > innerWidth - EDGE

    swipeStart =
      event.touches.length === 1 && !zoomed && !onEdge
        ? { x: touch.clientX, y: touch.clientY }
        : undefined
  }

  function handleTouchEnd(event: TouchEvent) {
    if (!swipeStart) return

    const touch = event.changedTouches[0]
    const dx = touch.clientX - swipeStart.x
    const dy = touch.clientY - swipeStart.y
    swipeStart = undefined

    if (Math.abs(dx) < SWIPE_DISTANCE || Math.abs(dx) < 2 * Math.abs(dy)) return
    goto(resolve(route, { slug: dx < 0 ? next : previous }))
  }

  // Fades this page out before the next one of the same kind fades in with the layout
  onNavigate(async ({ from, to, complete }) => {
    if (!fx.enabled || to?.route.id !== from?.route.id || to?.url.pathname === from?.url.pathname) {
      return
    }

    leaving = true
    toNeighbour = true
    const settle = () => {
      leaving = false
      toNeighbour = false
    }
    complete.then(settle, settle)
    await new Promise((resolve) => setTimeout(resolve, FADE_OUT_MS))
  })
</script>

<svelte:window
  onkeydown={handleKeydown}
  ontouchstart={handleTouchStart}
  ontouchend={handleTouchEnd}
  ontouchcancel={() => (swipeStart = undefined)}
/>

<div
  class="neighbour-pages"
  class:leaving
  class:quick-fade-in={quickFadeIn}
  style:transition-duration="{FADE_OUT_MS}ms"
>
  {@render children()}
</div>

<style>
  .neighbour-pages {
    transition: opacity ease-in;
  }

  .leaving {
    opacity: 0;
  }

  :global(main .fade-in):has(> .quick-fade-in) {
    animation-duration: 160ms;
  }
</style>
