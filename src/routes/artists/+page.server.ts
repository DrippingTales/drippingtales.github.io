import { listArtists } from "#lib/server/content.js"

export function load() {
  return { artists: listArtists() }
}
