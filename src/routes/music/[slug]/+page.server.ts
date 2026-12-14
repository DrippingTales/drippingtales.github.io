import { listReleases } from "#lib/server/content.js"
import { neighbours } from "#lib/utils.js"

// The release order needs every release date, only read at build time
export function load({ params }) {
  const releases = listReleases().map(({ slug, name }) => ({ slug, name }))
  return neighbours(releases, params.slug)
}
