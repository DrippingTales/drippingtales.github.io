import { listReleases } from "#lib/server/content.js"

export function load() {
  return { releases: listReleases() }
}
