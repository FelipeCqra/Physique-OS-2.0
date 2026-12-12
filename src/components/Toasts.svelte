<script lang="ts">
  import { app } from "../lib/app.svelte";
</script>

<div class="toasts" role="status" aria-live="polite">
  {#each app.toasts as t (t.id)}
    <div class="toast {t.tone}">
      <span>{t.text}</span>
      {#if t.action}
        <button type="button" onclick={() => { t.action!.run(); app.dismissToast(t.id); }}>{t.action.label}</button>
      {/if}
    </div>
  {/each}
</div>
