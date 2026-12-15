<script lang="ts">
  import { language } from "#lib/languages.svelte.js"
  import Image from "#lib/components/image.svelte"
  import Melting from "#lib/components/melting.svelte"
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
    <div>
      <div class="flex items-center justify-center sm:gap-6">
        <NeighbourArrow
          route="/artists/[slug]"
          slug={data.previous.slug}
          direction="previous"
          label="Previous artist: {data.previous.name}"
        />
        <div class="painting aspect-square max-w-92 min-w-0 flex-1 select-none">
          <Image src={imageUrl} alt="" loading="eager" fetchpriority="high" />
          <Melting src={imageUrl} seed={data.meta.slug} />
        </div>
        <NeighbourArrow
          route="/artists/[slug]"
          slug={data.next.slug}
          direction="next"
          label="Next artist: {data.next.name}"
        />
      </div>

      <h1 class="title chapter mx-auto mt-6 text-4xl sm:mt-8 sm:text-5xl">
        {data.meta.name}
      </h1>

      {#if data.meta.social}
        <div class="mt-4 sm:mt-6">
          <SocialLinks {...data.meta.social} />
        </div>
      {/if}
    </div>

    {#if data.meta.genre || data.meta.vibe || data.meta.performance}
      <dl class="facts">
        {#if data.meta.genre}
          <dt>Genre</dt>
          <dd>{data.meta.genre}</dd>
        {/if}
        {#if data.meta.vibe}
          <dt>Vibe</dt>
          <dd>{data.meta.vibe}</dd>
        {/if}
        {#if data.meta.performance}
          <dt>Performance</dt>
          <dd>{data.meta.performance}</dd>
        {/if}
      </dl>
    {/if}

    <div class="story text-center">
      {#each data.meta.description[language.current].split(/[\r\n]+/) as paragraph, _id (_id)}
        <p>{paragraph}</p>
      {/each}
    </div>
  </section>
</NeighbourPages>
