<script lang="ts">
  import { app } from "../lib/app.svelte";
  import { GROUP_LABEL, type Group, type Settings } from "../lib/types";
  import Icon from "./Icon.svelte";

  const set = (patch: Partial<Settings>) => app.saveSettings({ ...$state.snapshot(app.settings), ...patch } as Settings);
  const setTarget = (g: Group, v: number) =>
    set({ volumeTargets: { ...$state.snapshot(app.settings.volumeTargets), [g]: Math.max(0, Math.min(40, v)) } });
  const groups = Object.keys(GROUP_LABEL) as Group[];
  let busy = $state(false);
  async function backup() {
    busy = true;
    try { await app.backup(); app.toast("Backup baixado"); } catch (e) { app.toast("Erro no backup: " + (e as Error).message, "warn"); } finally { busy = false; }
  }
</script>

<div class="grid-2">
  <div class="stack">
    <section class="card">
      <h3>Aparência</h3>
      <div class="seg" role="radiogroup" aria-label="Tema">
        {#each [["auto", "Automático"], ["dark", "Escuro"], ["light", "Claro"]] as [v, l]}
          <button role="radio" aria-checked={app.settings.theme === v} class:on={app.settings.theme === v} onclick={() => set({ theme: v as Settings["theme"] })}>{l}</button>
        {/each}
      </div>
    </section>

    <section class="card">
      <h3>Descanso entre séries</h3>
      <div class="row between">
        <button class="btn icon" onclick={() => set({ restSeconds: Math.max(15, app.settings.restSeconds - 15) })} aria-label="Menos 15 segundos">−</button>
        <span class="num" style="font-size:34px;font-weight:700">{Math.floor(app.settings.restSeconds / 60)}:{String(app.settings.restSeconds % 60).padStart(2, "0")}</span>
        <button class="btn icon" onclick={() => set({ restSeconds: Math.min(600, app.settings.restSeconds + 15) })} aria-label="Mais 15 segundos">+</button>
      </div>
    </section>

    <section class="card">
      <h3>Dados e conta</h3>
      <div class="stack" style="gap:10px">
        <p class="muted" style="font-size:13px">
          {app.user?.email ?? ""} · {app.online ? "online" : "offline — gravando no aparelho"}
        </p>
        <button class="btn block" onclick={backup} disabled={busy}><Icon name="download" size={18} /> Baixar backup (JSON)</button>
        <button class="btn danger block" onclick={() => app.signOut()}><Icon name="logout" size={18} /> Sair</button>
      </div>
    </section>
  </div>

  <section class="card">
    <h3>Alvo de séries válidas por semana</h3>
    <div class="list">
      {#each groups as g (g)}
        <div class="item">
          <span class="grow">{GROUP_LABEL[g]}</span>
          <button class="btn icon ghost sm" onclick={() => setTarget(g, (app.settings.volumeTargets[g] ?? 0) - 1)} aria-label="Diminuir {GROUP_LABEL[g]}">−</button>
          <span class="num" style="width:34px;text-align:center;font-size:20px;font-weight:700">{app.settings.volumeTargets[g] ?? 0}</span>
          <button class="btn icon ghost sm" onclick={() => setTarget(g, (app.settings.volumeTargets[g] ?? 0) + 1)} aria-label="Aumentar {GROUP_LABEL[g]}">+</button>
        </div>
      {/each}
    </div>
  </section>
</div>

<style>
  .seg { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; padding: 4px; background: var(--surface-2); border-radius: 12px; }
  .seg button { min-height: 40px; border: 0; border-radius: 9px; background: none; font-weight: 600; color: var(--muted); }
  .seg button.on { background: var(--accent); color: var(--accent-ink); }
</style>
