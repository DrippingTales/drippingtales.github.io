import { error } from "@sveltejs/kit"
import { hasArtistPage } from "#lib/content.js"
import { slugifyArtistName } from "#lib/utils.js"

export async function load({ params }) {
  try {
    // NOTE: absolute /src/content should be better, but does no work
    const release = await import(`./../../../content/music/${params.slug}.md`)
    const artistSlug = slugifyArtistName(release.frontmatter.artist ?? "")

    return {
      content: release.default,
      meta: { ...release.frontmatter, slug: params.slug },
      hasArtistPage: hasArtistPage(artistSlug)
    }
  } catch {
    error(404, "Nothing here 🤔")
  }
}
