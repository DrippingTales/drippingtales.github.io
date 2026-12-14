export type SocialLinks = {
  apple_music?: string
  bandcamp?: string
  discord?: string
  deezer?: string
  email?: string
  facebook?: string
  instagram?: string
  soundcloud?: string
  soundcloud_embed?: string
  spotify?: string
  youtube?: string
}

export type Artist = {
  name: string
  slug: string
}

/** Frontmatter of an artist page, src/content/artists/<slug>.md */
export type ArtistPage = {
  name: string
  genre?: string
  vibe?: string
  performance?: string
  social?: SocialLinks
  description: Record<string, string>
}

/** `kind` in a release's frontmatter, lowercase; labels in #lib/releases.ts */
export type ReleaseKind = "ep" | "album" | "compilation"

export type Release = {
  name: string
  kind: ReleaseKind
  date: string
  slug: string
  artist?: string
}

export type MetaInfo = {
  title?: string
  description?: string
  author?: string
  image?: string
  url?: string
  keywords?: string[]
}
