<script lang="ts">
  import { page } from "$app/state"
  import { resolve } from "$app/paths"
  import { glitch } from "#lib/actions/glitch.js"
</script>

<div class="select-none">
  <nav class="mx-auto flex max-w-5xl flex-col justify-between sm:py-1">
    <div class="flex flex-row items-baseline justify-center space-x-2 sm:space-x-3">
      <a href={resolve("/")} class={[page.url.pathname === "/" && "active"]}>
        <span use:glitch>home</span>
      </a>
      <span class="separator" aria-hidden="true">·</span>
      <a href={resolve("/artists")} class={[page.url.pathname.startsWith("/artists") && "active"]}>
        <span use:glitch>artists</span>
      </a>
      <span class="separator" aria-hidden="true">·</span>
      <a
        href={resolve("/releases")}
        class={[page.url.pathname.startsWith("/releases") && "active"]}
      >
        <span use:glitch>music</span>
      </a>
    </div>
  </nav>
</div>

<style>
  nav {
    font-family: var(--font-label);
    font-weight: 500;
    letter-spacing: 0.06em;
  }

  /* Same size as the links, so the dots share their baseline and sit mid x-height */
  a,
  .separator {
    font-size: 1.15em;
  }

  a.active {
    color: white !important;
  }
</style>
