import type { ReleaseKind } from "#lib/types.js"

type ReleaseKindInfo = {
  label: string
  /** Whether the label is followed by "by <artist>" */
  byArtist: boolean
}

const releaseKinds: Record<ReleaseKind, ReleaseKindInfo> = {
  ep: { label: "EP", byArtist: true },
  album: { label: "Album", byArtist: true },
  compilation: { label: "Compilation", byArtist: false }
}

export function isReleaseKind(kind: unknown): kind is ReleaseKind {
  return typeof kind === "string" && Object.hasOwn(releaseKinds, kind)
}

/** How to display a release kind; undefined when missing or unknown, never throws */
export function describeReleaseKind(kind: unknown): ReleaseKindInfo | undefined {
  return isReleaseKind(kind) ? releaseKinds[kind] : undefined
}
