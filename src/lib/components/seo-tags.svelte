<script lang="ts">
  import type { MetaInfo } from "#lib/types.js"
  import config from "#lib/config.js"
  import { dev } from "$app/env"
  import { page } from "$app/state"

  let meta: MetaInfo = $props()

  // page.url.origin is a placeholder when prerendering
  let origin = $derived(config.origin || (dev ? page.url.origin : ""))

  function buildKeywordsString(keywords?: string[]) {
    if (!keywords) return ""
    return keywords.join(", ")
  }

  function absolute(path: string) {
    return path.startsWith("/") ? `${origin}${path}` : path
  }

  function shorten(content: string, max: number = 160) {
    if (content.length <= max) return content
    return `${content.slice(0, max - 3).trim()}...`
  }
</script>

{#if meta.title}
  <title>{meta.title}</title>
{/if}
{#if meta.description}
  <meta name="description" content={shorten(meta.description)} />
{/if}
{#if meta.keywords && meta.keywords.length > 0}
  <meta name="keywords" content={buildKeywordsString(meta.keywords)} />
{/if}
<meta name="author" content={config.author} />
{#if meta.title}
  <meta property="og:title" content={meta.title} />
{/if}
{#if meta.description}
  <meta property="og:description" content={shorten(meta.description)} />
{/if}
{#if origin}
  <meta property="og:url" content={`${origin}${meta.url ? meta.url : ""}`} />
{/if}
{#if meta.image}
  <meta property="og:image" content={absolute(meta.image)} />
{/if}
<meta property="og:site_name" content={config.title} />
