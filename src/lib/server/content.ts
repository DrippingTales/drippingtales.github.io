import type { Artist, ArtistPage, Release, ReleasePage } from "#lib/types.js"
import { isReleaseKind } from "#lib/releases.js"

// Server-only: these globs are eager, they would bundle every page into the client

function slugOf(path: string) {
  return path.slice(path.lastIndexOf("/") + 1, -".md".length)
}

/** Alphabetical */
export function listArtists(): Artist[] {
  const pages = import.meta.glob<Omit<ArtistPage, "slug">>("/src/content/artists/*.md", {
    eager: true,
    import: "frontmatter"
  })

  return Object.entries(pages)
    .map(([path, { name }]) => ({ name, slug: slugOf(path) }))
    .sort((a, b) => a.slug.localeCompare(b.slug))
}

/** Newest first */
export function listReleases(): Release[] {
  const pages = import.meta.glob<Omit<ReleasePage, "slug">>("/src/content/music/*.md", {
    eager: true,
    import: "frontmatter"
  })

  const releases = Object.entries(pages).map(([path, { name, artist, kind, date }]) => {
    // Fails the build on a typo, instead of a release shown without its kind
    if (!isReleaseKind(kind)) {
      throw new Error(`${path}: unknown kind "${kind}", expected ep, album or compilation`)
    }
    return { name, artist, kind, date, slug: slugOf(path) }
  })

  return releases.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
}
