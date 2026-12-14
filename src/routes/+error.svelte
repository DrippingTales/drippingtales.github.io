<script>
  import { page } from "$app/state"
</script>

<div class="error">
  <h1 class="title plate text-center text-3xl">{page.status}: {page.error?.message}</h1>
</div>

<style>
  .error {
    height: 100%;
    display: grid;
    place-content: center;
  }
</style>
