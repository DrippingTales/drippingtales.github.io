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
    url: `/music/${data.meta.slug}`,
    image: imageUrl
  })
</script>

<svelte:head>
  <SeoTags {...seoTags} />
</svelte:head>

<NeighbourPages route="/music/[slug]" previous={data.previous.slug} next={data.next.slug}>
  <section class="flex flex-col space-y-8">
    <div class="space-y-4">
      <div class="flex items-center justify-center sm:gap-6">
        <NeighbourArrow
          route="/music/[slug]"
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
          route="/music/[slug]"
          slug={data.next.slug}
          direction="next"
          label="Next release: {data.next.name}"
        />
      </div>

      <hgroup>
        <div class="mx-auto w-fit bg-black/80 px-2 py-1 text-center text-3xl">
          {data.meta.name}
        </div>
      </hgroup>

      <div class="text-center font-bold">
        {year}
        {#if kind?.byArtist && data.meta.artist}
          -
          <span>
            {kind.label} by
            {#if data.hasArtistPage}
              <a class="font-bold" href={resolve("/artists/[slug]", { slug: artistSlug })}>
                {data.meta.artist}</a
              >
            {:else}
              {data.meta.artist}
            {/if}
          </span>
        {:else if kind}
          - {kind.label}
        {/if}
      </div>
    </div>

    {#if data.meta.social}
      <div>
        <SocialLinks {...data.meta.social} />
      </div>
    {/if}

    <div class="space-y-3 text-center">
      {#each data.meta.storytelling[language.current].split(/[\r\n]+/) as paragraph, _id (_id)}
        <p>{paragraph}</p>
      {/each}
    </div>

    <div class="flex flex-col text-center">
      {#if data.meta.artwork_by}
        <div>
          {#if data.meta.artwork_by.link}
            <span>
              Artwork by <a
                class="font-bold"
                href={data.meta.artwork_by.link}
                target="_blank"
                rel="external noopener noreferrer"
              >
                {data.meta.artwork_by.name}
              </a>
            </span>
          {:else}
            <span>Artwork by {data.meta.artwork_by.name}</span>
          {/if}
        </div>
      {/if}

      {#if data.meta.master_by}
        <div>
          {#if data.meta.master_by.link}
            <span>
              Master by <a
                class="font-bold"
                href={data.meta.master_by.link}
                target="_blank"
                rel="external noopener noreferrer"
              >
                {data.meta.master_by.name}
              </a>
            </span>
          {:else}
            <span>Master by {data.meta.master_by.name}</span>
          {/if}
        </div>
      {/if}
    </div>

    {#if data.meta.social?.soundcloud_embed}
      <div class="select-none">
        <iframe
          title="{data.meta.name} on SoundCloud"
          width="100%"
          height="450"
          scrolling="no"
          frameborder="no"
          allow="autoplay"
          src={data.meta.social.soundcloud_embed}
        ></iframe>
        <div
          style="font-size: 10px; color: #cccccc;line-break: anywhere;word-break: normal;overflow: hidden;white-space: nowrap;text-overflow: ellipsis; font-family: Interstate,Lucida Grande,Lucida Sans Unicode,Lucida Sans,Garuda,Verdana,Tahoma,sans-serif;font-weight: 100;"
        >
          <a
            href="https://soundcloud.com/drippingtales"
            title="Dripping Tales Records"
            target="_blank"
            rel="external noopener noreferrer"
            style="color: #cccccc; text-decoration: none;"
          >
            Dripping Tales Records
          </a>
          ·
          <a
            href={data.meta.social.soundcloud}
            title={data.meta.name}
            target="_blank"
            rel="external noopener noreferrer"
            style="color: #cccccc; text-decoration: none;"
          >
            {data.meta.name}
          </a>
        </div>
      </div>
    {/if}
  </section>
</NeighbourPages>
