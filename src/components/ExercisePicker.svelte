<script lang="ts">
  import { app } from "../lib/app.svelte";
  import { GROUP_LABEL, type Exercise, type Group } from "../lib/types";
  import Icon from "./Icon.svelte";

  let { onpick, onclose }: { onpick: (e: Exercise) => void; onclose: () => void } = $props();
  let q = $state("");
  const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

  const groups = $derived.by(() => {
    const f = norm(q.trim());
    const m = new Map<Group, Exercise[]>();
    for (const e of app.catalog.items) {
      if (f && !norm(e.name).includes(f)) continue;
      (m.get(e.group) ?? m.set(e.group, []).get(e.group)!).push(e);
    }
    return [...m.entries()];
  });
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="sheet-back" onclick={(e) => e.target === e.currentTarget && onclose()}>
  <div class="sheet" role="dialog" aria-modal="true" aria-label="Escolher exercício">
    <div class="row between" style="margin-bottom:10px">
      <h2 class="display" style="font-size:24px">Exercício</h2>
      <button class="btn icon ghost" onclick={onclose} aria-label="Fechar"><Icon name="x" /></button>
    </div>
    <!-- svelte-ignore a11y_autofocus -->
    <input class="input" type="search" placeholder="Buscar…" bind:value={q} autofocus />
    {#each groups as [g, items] (g)}
      <p class="section-title">{GROUP_LABEL[g]}</p>
      <div class="list">
        {#each items as e (e.id)}
          <button class="item" style="background:none;border:0;text-align:left;width:100%" onclick={() => onpick(e)}>{e.name}</button>
        {/each}
      </div>
    {:else}
      <p class="empty">Nada encontrado.</p>
    {/each}
  </div>
</div>
