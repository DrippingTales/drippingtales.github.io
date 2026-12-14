import type { Component } from "svelte"
import type { ArtistPage, ReleasePage } from "#lib/types.js"

// The slug comes from the file name, not the frontmatter
type MarkdownModule<Page> = {
  default: Component
  frontmatter: Omit<Page, "slug">
}

// Every artist page, loaded lazily: listing them only reads the file names. The single
// place that maps an artist slug to its file, for both loading and existence checks
const artistPages = import.meta.glob<MarkdownModule<ArtistPage>>("/src/content/artists/*.md")

function artistPath(slug: string) {
  return `/src/content/artists/${slug}.md`
}

export function hasArtistPage(slug: string) {
  return Object.hasOwn(artistPages, artistPath(slug))
}

export async function loadArtistPage(slug: string) {
  if (!hasArtistPage(slug)) return undefined
  return artistPages[artistPath(slug)]()
}

const releasePages = import.meta.glob<MarkdownModule<ReleasePage>>("/src/content/music/*.md")

function releasePath(slug: string) {
  return `/src/content/music/${slug}.md`
}

export async function loadReleasePage(slug: string) {
  if (!Object.hasOwn(releasePages, releasePath(slug))) return undefined
  return releasePages[releasePath(slug)]()
}
