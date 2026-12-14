import { error } from "@sveltejs/kit"
import { loadArtistPage } from "#lib/content.js"
import type { ArtistPage } from "#lib/types.js"

export async function load({ params, data }) {
  const artist = await loadArtistPage(params.slug)
  if (!artist) error(404, "Nothing here 🤔")

  return {
    ...data,
    content: artist.default,
    meta: { ...artist.frontmatter, slug: params.slug } satisfies ArtistPage
  }
}
