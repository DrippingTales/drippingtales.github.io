<script lang="ts">
  import { language } from "#lib/languages.svelte.js"
  import Image from "#lib/components/image.svelte"
  import SocialLinks from "#lib/components/social-links.svelte"
  import SeoTags from "#lib/components/seo-tags.svelte"
  import NeighbourArrow from "#lib/components/neighbour-arrow.svelte"
  import NeighbourPages from "#lib/components/neighbour-pages.svelte"

  let { data } = $props()
  let imageUrl = $derived(`/assets/artists/${data.meta.slug}.avif`)

  let seoTags = $derived({
    title: `Artist: ${data.meta.name}`,
    description: data.meta.description.en,
    keywords: [data.meta.name, "dripping tales", "artist"],
    url: `/artists/${data.meta.slug}`,
    image: imageUrl
  })
</script>

<svelte:head>
  <SeoTags {...seoTags} />
</svelte:head>

<NeighbourPages route="/artists/[slug]" previous={data.previous.slug} next={data.next.slug}>
  <section class="flex flex-col space-y-8">
    <div class="relative">
      <div class="flex items-center justify-center sm:gap-6">
        <NeighbourArrow
          route="/artists/[slug]"
          slug={data.previous.slug}
          direction="previous"
          label="Previous artist: {data.previous.name}"
        />
        <div
          class="aspect-square max-w-92 min-w-0 flex-1 rounded-md border-2 border-gray-700 bg-black/70 select-none"
        >
          <Image class="rounded-md" src={imageUrl} alt="" loading="eager" fetchpriority="high" />
        </div>
        <NeighbourArrow
          route="/artists/[slug]"
          slug={data.next.slug}
          direction="next"
          label="Next artist: {data.next.name}"
        />
      </div>

      <hgroup class="relative z-1">
        <div class="mx-auto -mt-6 w-fit bg-black/80 px-2 py-1 text-center text-3xl">
          {data.meta.name}
        </div>
      </hgroup>
    </div>

    <div>
      {#if data.meta.social}
        <SocialLinks {...data.meta.social} />
      {/if}
    </div>

    <div>
      <div class="text-center">
        {#if data.meta.genre}
          <span class="font-bold">Genre:</span> <span>{data.meta.genre}</span>
        {/if}
      </div>

      <div class="text-center">
        {#if data.meta.vibe}
          <span class="font-bold">Vibe:</span> <span>{data.meta.vibe}</span>
        {/if}
      </div>

      <div class="text-center">
        {#if data.meta.performance}
          <span class="font-bold">Performance:</span> <span>{data.meta.performance}</span>
        {/if}
      </div>
    </div>

    <div class="space-y-3 text-center">
      {#each data.meta.description[language.current].split(/[\r\n]+/) as paragraph, _id (_id)}
        <p>{paragraph}</p>
      {/each}
    </div>
  </section>
</NeighbourPages>
