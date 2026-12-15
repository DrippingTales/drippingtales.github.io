import { redirect } from "@sveltejs/kit"

// Old address, kept for shared links: prerendered as a page that redirects
export function load() {
  redirect(308, "/releases")
}
