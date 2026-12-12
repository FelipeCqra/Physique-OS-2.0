<script lang="ts">
  import { app } from "./lib/app.svelte";
  import Icon from "./components/Icon.svelte";
  import Login from "./components/Login.svelte";
  import Toasts from "./components/Toasts.svelte";
  import Hoje from "./components/Hoje.svelte";
  import Treinar from "./components/Treinar.svelte";
  import Evolucao from "./components/Evolucao.svelte";
  import Dieta from "./components/Dieta.svelte";
  import Mais from "./components/Mais.svelte";

  const TABS = [
    { id: "hoje", label: "Hoje", icon: "home" },
    { id: "treinar", label: "Treinar", icon: "dumbbell" },
    { id: "evolucao", label: "Evolução", icon: "chart" },
    { id: "dieta", label: "Dieta", icon: "utensils" },
    { id: "mais", label: "Mais", icon: "menu" },
  ] as const;

  // aba na URL (#/dieta) → botão voltar do celular funciona
  const fromHash = () => {
    const id = location.hash.replace(/^#\/?/, "");
    if (TABS.some((t) => t.id === id)) app.tab = id;
  };
  fromHash();
  addEventListener("hashchange", fromHash);
  $effect(() => {
    const want = "#/" + app.tab;
    if (location.hash !== want) location.hash = want;
    window.scrollTo({ top: 0 });
  });

  app.boot();
</script>

{#if app.booting}
  <div class="boot" role="status">Carregando…</div>
{:else if app.bootError}
  <main class="boot"><div class="card"><h1 class="display">Configuração pendente</h1><p class="muted">{app.bootError}</p></div></main>
{:else if !app.user}
  <Login />
{:else}
  <div class="shell">
    {#if !app.online}
      <div class="offline"><Icon name="wifi-off" size={14} /> Offline — os treinos ficam salvos no aparelho e sincronizam depois.</div>
    {/if}
    {#if app.tab === "hoje"}<Hoje />
    {:else if app.tab === "treinar"}<Treinar />
    {:else if app.tab === "evolucao"}<Evolucao />
    {:else if app.tab === "dieta"}<Dieta />
    {:else}<Mais />{/if}

    <nav class="nav" aria-label="Principal">
      {#each TABS as t (t.id)}
        <button aria-current={app.tab === t.id ? "page" : undefined} onclick={() => (app.tab = t.id)}>
          <Icon name={t.icon} /><span>{t.label}</span>
        </button>
      {/each}
    </nav>
  </div>
{/if}
<Toasts />

<style>
  .boot { min-height: 100dvh; display: grid; place-items: center; color: var(--muted); padding: 20px; text-align: center; }
  .offline { position: sticky; top: 0; z-index: 40; display: flex; align-items: center; justify-content: center; gap: 8px; padding: 6px 12px; background: var(--warn); color: #1a1200; font-size: 12px; font-weight: 600; }
</style>
