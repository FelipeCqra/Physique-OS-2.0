<script lang="ts">
  import Historico from "./Historico.svelte";
  import Plano from "./Plano.svelte";
  import Ajustes from "./Ajustes.svelte";
  import Catalogo from "./Catalogo.svelte";

  let sub = $state<"historico" | "plano" | "catalogo" | "ajustes">("historico");
  const TABS = [["historico", "Histórico"], ["plano", "Plano"], ["catalogo", "Exercícios"], ["ajustes", "Ajustes"]] as const;
</script>

<div class="page">
  <header class="page-head"><div><h1>{TABS.find((t) => t[0] === sub)![1]}</h1><p>{sub === "historico" ? "Sessões por fase e semana" : sub === "plano" ? "Fichas, calendário e mesociclos" : sub === "catalogo" ? "Nomes, grupos e duplicados" : "Preferências, backup e conta"}</p></div></header>
  <div class="seg" role="tablist">
    {#each TABS as [id, label]}
      <button role="tab" aria-selected={sub === id} class:on={sub === id} onclick={() => (sub = id)}>{label}</button>
    {/each}
  </div>
  <div style="margin-top:18px">
    {#if sub === "historico"}<Historico />{:else if sub === "plano"}<Plano />{:else if sub === "catalogo"}<Catalogo />{:else}<Ajustes />{/if}
  </div>
</div>

<style>
  .seg { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; padding: 4px; background: var(--surface); border: 1px solid var(--line); border-radius: 14px; max-width: 520px; }
  .seg button { min-height: 40px; border: 0; border-radius: 10px; background: none; font-weight: 650; font-size: 13px; color: var(--muted); }
  .seg button.on { background: var(--surface-3); color: var(--text); }
</style>
