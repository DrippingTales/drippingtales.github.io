<script lang="ts">
  import Header from "#lib/components/header.svelte"
  import Footer from "#lib/components/footer.svelte"
  import PageScrollbar from "#lib/components/page-scrollbar.svelte"
  import PageTransition from "./transition.svelte"
  import { onMount } from "svelte"
  import { detectLanguage } from "#lib/languages.svelte.js"

  import "../app.css"

  let { children, data } = $props()

  onMount(detectLanguage)
</script>

<div class="layout">
  <div class="backdrop" aria-hidden="true"><div></div></div>
  <Header />

  <main class="mx-auto my-auto w-full max-w-5xl min-w-0 p-4 sm:p-8">
    <PageTransition url={data.url}>
      {@render children?.()}
    </PageTransition>
  </main>

  <Footer />
</div>

<PageScrollbar />

<style>
  .layout {
    position: relative;
    max-height: 100% !important;
    min-height: 100vh !important;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-rows: auto 1fr auto;
    margin-inline: auto;
    /* padding-inline: var(--size-3); */
    min-width: 0;
    min-height: 0;
  }
</style>
