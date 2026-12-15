<script lang="ts">
  import type { Artist } from "#lib/types.js"
  import Image from "#lib/components/image.svelte"

  type Props = {
    artist: Artist
    priority?: boolean
  }

  let props: Props = $props()
  let imageUrl = $derived(`/assets/artists/${props.artist.slug}.avif`)
</script>

<div class="relative select-none">
  <div class="relative w-full overflow-hidden rounded-md border-1 border-gray-700 bg-black/70">
    <Image
      class="aspect-square w-100 border-gray-700"
      src={imageUrl}
      alt=""
      glitch={false}
      loading={props.priority ? "eager" : "lazy"}
      fetchpriority={props.priority ? "high" : undefined}
    />
    <div
      class="title artist-name card-name plate absolute! inset-x-0 bottom-6 w-auto! pr-[calc(1.5rem+0.6em)]! text-right text-2xl [--plate-opacity:0.5]"
    >
      {props.artist.name}
    </div>
  </div>
</div>
