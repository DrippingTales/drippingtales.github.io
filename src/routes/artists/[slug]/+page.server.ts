import { listArtists } from "#lib/server/content.js"
import { neighbours } from "#lib/utils.js"

export function load({ params }) {
  return neighbours(listArtists(), params.slug)
}
