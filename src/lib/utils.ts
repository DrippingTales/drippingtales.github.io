export function slugifyArtistName(name: string) {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
}

/** The items around the one with `slug`, wrapping around at both ends. */
export function neighbours<Item extends { slug: string }>(items: Item[], slug: string) {
  const index = items.findIndex((item) => item.slug === slug)
  const count = items.length

  return {
    previous: items[(index - 1 + count) % count],
    next: items[(index + 1) % count]
  }
}
