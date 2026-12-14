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
  let imageUrl = $derived(`/assets/releases/${props.release.slug}.avif`)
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
      glitchOnHover={props.glitchOnHover}
      loading={props.priority ? "eager" : "lazy"}
      fetchpriority={props.priority ? "high" : undefined}
    />
  </div>
  <div class="border-t-1 border-gray-700 py-4">
    <div class="text-center text-xl font-bold">{props.release.name}</div>
    <div class="flex flex-row flex-wrap justify-center space-y-2 space-x-2">
      {#if kind?.byArtist && props.release.artist}
        <span>{kind.label} by {props.release.artist}</span>
      {:else if kind}
        <span>{kind.label}</span>
      {/if}
    </div>
  </div>
</div>
