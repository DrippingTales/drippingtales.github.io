import { error } from "@sveltejs/kit"
import { hasArtistPage, loadReleasePage } from "#lib/content.js"
import { slugifyArtistName } from "#lib/utils.js"
import type { ReleasePage } from "#lib/types.js"

export async function load({ params }) {
  const release = await loadReleasePage(params.slug)
  if (!release) error(404, "Nothing here 🤔")

  const artistSlug = slugifyArtistName(release.frontmatter.artist ?? "")

  return {
    content: release.default,
    meta: { ...release.frontmatter, slug: params.slug } satisfies ReleasePage,
    hasArtistPage: hasArtistPage(artistSlug)
  }
}
