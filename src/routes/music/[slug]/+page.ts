import { error } from "@sveltejs/kit"
import { slugifyArtistName } from "#lib/utils.js"

export async function load({ params }) {
  try {
    // NOTE: absolute /src/content should be better, but does no work
    const release = await import(`./../../../content/music/${params.slug}.md`)
    const artistSlug = slugifyArtistName(release.frontmatter.artist ?? "")
    const artistPages = import.meta.glob("../../../content/artists/*.md")

    return {
      content: release.default,
      meta: { ...release.frontmatter, slug: params.slug },
      routeDisponible: Object.hasOwn(artistPages, `../../../content/artists/${artistSlug}.md`)
    }
  } catch {
    error(404, "Nothing here 🤔")
  }
}
