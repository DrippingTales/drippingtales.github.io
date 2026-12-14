<script lang="ts">
  import { onMount } from "svelte"

  // Overlay scrollbar for the page: the native one is hidden by `.custom-scrollbar` on
  // <html> (set before first paint in app.html, and here as a fallback), and this thumb
  // is drawn on top of the content.
  // Scrolling itself stays native (wheel, keyboard, touch); the thumb can be dragged.

  const MIN_THUMB = 32 // px
  const ROOT_CLASS = "custom-scrollbar"
  // Tells the fallback in app.html that the overlay is up
  const MOUNTED_ATTR = "data-scrollbar"

  let thumb: HTMLDivElement
  let needed = $state(false)
  let dragging = $state(false)

  // Geometry, measured only when the content or the window changes size
  let viewport = 0
  let content = 0
  let size = 0
  let frame = 0

  let dragStartY = 0
  let dragStartScroll = 0

  // Where supported, the thumb follows the scroll through a scroll-driven CSS animation,
  // run by the compositor: no JS while scrolling. Elsewhere, a rAF-throttled handler
  // moves it, reading only scrollY.
  const scrollDriven = typeof CSS !== "undefined" && CSS.supports("animation-timeline: scroll()")

  function measure() {
    const root = document.documentElement
    viewport = root.clientHeight
    content = root.scrollHeight
    needed = content > viewport + 1
    if (!needed) return

    const nextSize = Math.max(MIN_THUMB, (viewport * viewport) / content)
    if (nextSize !== size) {
      size = nextSize
      thumb.style.height = `${size}px`
    }
    thumb.style.setProperty("--travel", `${viewport - size}px`)
    if (!scrollDriven) position()
  }

  function position() {
    frame = 0
    if (!needed) return
    const offset = (window.scrollY / (content - viewport)) * (viewport - size)
    thumb.style.transform = `translateY(${offset}px)`
  }

  function handleScroll() {
    if (!frame) frame = requestAnimationFrame(position)
  }

  function handlePointerDown(event: PointerEvent) {
    if (event.button !== 0) return

    event.preventDefault()
    thumb.setPointerCapture(event.pointerId)
    dragging = true
    dragStartY = event.clientY
    dragStartScroll = window.scrollY
  }

  function handlePointerMove(event: PointerEvent) {
    if (!dragging) return

    const scale = (content - viewport) / Math.max(1, viewport - size)
    window.scrollTo({
      top: dragStartScroll + (event.clientY - dragStartY) * scale,
      behavior: "instant"
    })
  }

  // Fires once capture ends, whatever the cause: pointerup, pointercancel, or capture
  // lost otherwise (window blur, element removed), so a drag can never stay stuck
  function handleLostPointerCapture() {
    dragging = false
  }

  onMount(() => {
    const root = document.documentElement
    root.classList.add(ROOT_CLASS)
    root.setAttribute(MOUNTED_ATTR, "")

    // Content height changes (navigation, images loading). <html> is capped at the
    // window height (max-height in app.css), but <body> grows with the content. The
    // callback runs right after layout, where measuring is cheap.
    const observer = new ResizeObserver(measure)
    observer.observe(document.body)
    window.addEventListener("resize", measure)
    if (!scrollDriven) window.addEventListener("scroll", handleScroll, { passive: true })
    measure()

    return () => {
      root.classList.remove(ROOT_CLASS)
      root.removeAttribute(MOUNTED_ATTR)
      observer.disconnect()
      window.removeEventListener("resize", measure)
      window.removeEventListener("scroll", handleScroll)
      cancelAnimationFrame(frame)
    }
  })
</script>

<div class="page-scrollbar" class:needed class:dragging aria-hidden="true">
  <div
    bind:this={thumb}
    role="presentation"
    class="thumb"
    onpointerdown={handlePointerDown}
    onpointermove={handlePointerMove}
    onlostpointercapture={handleLostPointerCapture}
  ></div>
</div>

<style>
  .page-scrollbar {
    position: fixed;
    top: 0;
    right: 0;
    bottom: 0;
    width: 10px;
    z-index: 60; /* above the sticky header */
    pointer-events: none;
    visibility: hidden;
    opacity: 0;
  }

  .page-scrollbar.needed {
    visibility: visible;
    opacity: 1;
  }

  /* Visibility flips at the start of a fade-in and at the end of a fade-out */
  :global(:root[data-fx="on"]) .page-scrollbar {
    transition:
      opacity 200ms ease,
      visibility 200ms;
  }

  .thumb {
    position: absolute;
    top: 0;
    right: 2px;
    width: 2px;
    border-radius: 2px;
    background-color: var(--scrollbar-thumb);
    pointer-events: auto;
    touch-action: none;
    will-change: transform;
  }

  /* Wider hit area than the visible thumb */
  .thumb::before {
    content: "";
    position: absolute;
    inset: 0 -2px 0 -6px;
  }

  .thumb:hover,
  .dragging .thumb {
    width: 6px;
    background-color: var(--scrollbar-thumb-hover);
  }

  /* Compositor-driven position, from the page scroll progress */
  @supports (animation-timeline: scroll()) {
    .thumb {
      animation: thumb-travel linear both;
      animation-timeline: scroll(root block);
    }
  }

  @keyframes thumb-travel {
    from {
      transform: translateY(0);
    }
    to {
      transform: translateY(var(--travel, 0px));
    }
  }

  :global(:root[data-fx="on"]) .thumb {
    transition:
      width 120ms ease,
      background-color 120ms ease;
  }
</style>
