<script lang="ts">
  import config from "#lib/config.js"
  import { resolve } from "$app/paths"
  import ArtistCard from "#lib/components/artist-card.svelte"
  import SeoTags from "#lib/components/seo-tags.svelte"

  let { data } = $props()

  let seoTags = {
    title: `Artists ~ ${config.title}`,
    description: "Artists from Dripping Tales Records.",
    keywords: ["dripping tales", "artists"],
    url: "/artists",
    image: "/assets/main/logo-plain.avif"
  }
</script>

<svelte:head>
  <SeoTags {...seoTags} />
</svelte:head>

<section class="space-y-2 sm:space-y-4">
  <h1 class="title plate mx-auto text-center text-3xl select-none">Artists</h1>
  <div class="mx-auto grid size-fit grid-flow-row grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
    {#each data.artists as artist, index (artist.slug)}
      <a class="size-fit" href={resolve("/artists/[slug]", { slug: artist.slug })}>
        <div class="h-full w-full">
          <ArtistCard {artist} priority={index === 0} glitchOnHover />
        </div>
      </a>
    {/each}
  </div>
</section>
