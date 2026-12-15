<script lang="ts">
  import type { Release } from "#lib/types.js"
  import Image from "#lib/components/image.svelte"
  import { describeReleaseKind } from "#lib/releases.js"

  type Props = {
    release: Release
    priority?: boolean
    glitchOnHover?: boolean
  }

  let props: Props = $props()
  let imageUrl = $derived(`/assets/music/${props.release.slug}.avif`)
  let kind = $derived(describeReleaseKind(props.release.kind))
</script>

<div
  class="flex w-full flex-col overflow-hidden rounded-md border-1 border-gray-700 bg-black/70 shadow-lg select-none"
>
  <div>
    <Image
      class="aspect-square w-100"
      src={imageUrl}
      alt=""
      glitch={props.glitchOnHover ?? false}
      glitchOnHover={props.glitchOnHover}
      loading={props.priority ? "eager" : "lazy"}
      fetchpriority={props.priority ? "high" : undefined}
    />
  </div>
  <div class="border-t-1 border-gray-700 py-4">
    <div class="title card-name mb-1 text-center text-2xl">{props.release.name}</div>
    <div class="byline flex flex-row flex-wrap justify-center">
      {#if kind?.byArtist && props.release.artist}
        <span>{kind.label} by <span class="artist-name">{props.release.artist}</span></span>
      {:else if kind}
        <span>{kind.label}</span>
      {/if}
    </div>
  </div>
</div>
