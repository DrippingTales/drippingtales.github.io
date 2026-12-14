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

/** An artist page, src/content/artists/<slug>.md: its frontmatter plus the slug */
export type ArtistPage = Artist & {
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

export type Credit = {
  name: string
  link?: string
}

/** A release page, src/content/music/<slug>.md: its frontmatter plus the slug */
export type ReleasePage = Release & {
  storytelling: Record<string, string>
  tracklist?: string[]
  social?: SocialLinks
  artwork_by?: Credit
  master_by?: Credit
}

export type MetaInfo = {
  title?: string
  description?: string
  image?: string
  url?: string
  keywords?: string[]
}
