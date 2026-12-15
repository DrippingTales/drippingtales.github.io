import { redirect } from "@sveltejs/kit"
import { listReleases } from "#lib/server/content.js"

// Nothing links here any more, so the crawler would not find these
export function entries() {
  return listReleases().map(({ slug }) => ({ slug }))
}

export function load({ params }) {
  redirect(308, `/releases/${params.slug}`)
}
