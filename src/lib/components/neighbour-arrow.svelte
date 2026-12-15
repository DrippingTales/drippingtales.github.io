<script lang="ts">
  import { resolve } from "$app/paths"

  type Props = {
    route: "/artists/[slug]" | "/releases/[slug]"
    slug: string
    direction: "previous" | "next"
    label: string
  }

  let { route, slug, direction, label }: Props = $props()
</script>

<!-- Fixed to the screen: in its bottom corners on phones, half way down in the page's
     margins wider -->
<a
  class={[
    "fixed bottom-4 z-30 rounded-full bg-black/60 p-2 text-gray-500 transition-colors hover:text-white md:top-1/2 md:bottom-auto md:-translate-y-1/2 md:bg-transparent",
    direction === "previous"
      ? "left-4 md:left-[max(0.5rem,calc(50%-32rem-3.5rem))]"
      : "right-4 md:right-[max(0.5rem,calc(50%-32rem-3.5rem))]"
  ]}
  href={resolve(route, { slug })}
  aria-label={label}
>
  <svg class="size-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
    <path d={direction === "previous" ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} />
  </svg>
</a>
