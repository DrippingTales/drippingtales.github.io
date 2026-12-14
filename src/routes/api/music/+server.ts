import type { Release } from "#lib/types.js"
import { isReleaseKind } from "#lib/releases.js"

export const prerender = true

async function getReleases() {
  let releases: Release[] = []

  const paths = import.meta.glob("/src/content/music/*.md", { eager: true })

  for (const path in paths) {
    const file = paths[path]
    const slug = path.split("/").at(-1)?.replace(".md", "")

    if (file && typeof file === "object" && "frontmatter" in file && slug) {
      const metadata = file.frontmatter as Omit<Release, "slug">
      // Fails the build on a typo, instead of a release shown without its kind
      if (!isReleaseKind(metadata.kind)) {
        throw new Error(
          `${path}: unknown kind "${metadata.kind}", expected ep, album or compilation`
        )
      }
      const release = { ...metadata, slug } satisfies Release
      releases.push(release)
    }
  }

  releases = releases.sort((first, second) => {
    return new Date(second.date).getTime() - new Date(first.date).getTime()
  })

  return releases
}

export async function GET() {
  const releases = await getReleases()
  return Response.json(releases)
}
