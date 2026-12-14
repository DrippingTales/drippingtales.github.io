import type { Component } from "svelte"
import type { ArtistPage } from "#lib/types.js"

type MarkdownModule<Frontmatter> = {
  default: Component
  frontmatter: Frontmatter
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
