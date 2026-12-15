<script lang="ts">
  import Image from "#lib/components/image.svelte"
  import { resolve } from "$app/paths"
  import SocialLinks from "#lib/components/social-links.svelte"
  import SeoTags from "#lib/components/seo-tags.svelte"
  import NeighbourArrow from "#lib/components/neighbour-arrow.svelte"
  import NeighbourPages from "#lib/components/neighbour-pages.svelte"
  import { language } from "#lib/languages.svelte.js"
  import { describeReleaseKind } from "#lib/releases.js"
  import { slugifyArtistName } from "#lib/utils.js"

  let { data } = $props()
  let imageUrl = $derived(`/assets/music/${data.meta.slug}.avif`)
  let artistSlug = $derived(slugifyArtistName(data.meta.artist ?? ""))
  let kind = $derived(describeReleaseKind(data.meta.kind))
  let year = $derived(data.meta.date.slice(0, 4))

  let seoTags = $derived({
    title: `Release: ${data.meta.name} (${year})`,
    description: data.meta.storytelling.en,
    keywords: [data.meta.name, "dripping tales", "release"],
    url: `/releases/${data.meta.slug}`,
    image: imageUrl
  })
</script>

<svelte:head>
  <SeoTags {...seoTags} />
</svelte:head>

<NeighbourPages route="/releases/[slug]" previous={data.previous.slug} next={data.next.slug}>
  <section class="flex flex-col space-y-8">
    <div class="space-y-4">
      <div class="flex items-center justify-center sm:gap-6">
        <NeighbourArrow
          route="/releases/[slug]"
          slug={data.previous.slug}
          direction="previous"
          label="Previous release: {data.previous.name}"
        />
        <div
          class="aspect-square max-w-128 min-w-0 flex-1 rounded-md border-1 border-gray-700 bg-black/70 select-none"
        >
          <Image
            class="w-128 rounded-md"
            src={imageUrl}
            alt=""
            loading="eager"
            fetchpriority="high"
          />
        </div>
        <NeighbourArrow
          route="/releases/[slug]"
          slug={data.next.slug}
          direction="next"
          label="Next release: {data.next.name}"
        />
      </div>

      <h1 class="title plate mx-auto text-center text-4xl sm:text-5xl">
        {data.meta.name}
      </h1>

      <div class="byline">
        {year}
        {#if kind?.byArtist && data.meta.artist}
          · {kind.label} by
          {#if data.hasArtistPage}
            <a class="artist-name" href={resolve("/artists/[slug]", { slug: artistSlug })}
              >{data.meta.artist}</a
            >
          {:else}
            <span class="artist-name">{data.meta.artist}</span>
          {/if}
        {:else if kind}
          · {kind.label}
        {/if}
      </div>
    </div>

    {#if data.meta.social}
      <div>
        <SocialLinks {...data.meta.social} />
      </div>
    {/if}

    {#if data.meta.artwork_by || data.meta.master_by}
      <dl class="facts">
        {#each [["Artwork", data.meta.artwork_by], ["Master", data.meta.master_by]] as const as [label, credit] (label)}
          {#if credit}
            <dt>{label}</dt>
            <dd>
              {#if credit.link}
                <a href={credit.link} target="_blank" rel="external noopener noreferrer">
                  {credit.name}
                </a>
              {:else}
                {credit.name}
              {/if}
            </dd>
          {/if}
        {/each}
      </dl>
    {/if}

    <div class="story text-center">
      {#each data.meta.storytelling[language.current].split(/[\r\n]+/) as paragraph, _id (_id)}
        <p>{paragraph}</p>
      {/each}
    </div>
  </section>
</NeighbourPages>
