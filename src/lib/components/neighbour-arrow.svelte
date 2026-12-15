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

<a
  class="shrink-0 p-2 text-gray-500 transition-colors hover:text-white"
  href={resolve(route, { slug })}
  aria-label={label}
>
  <svg class="size-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
    <path d={direction === "previous" ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} />
  </svg>
</a>
