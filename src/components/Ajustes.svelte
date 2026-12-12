<script lang="ts">
  import { app } from "../lib/app.svelte";
  import { GROUP_LABEL, type Group, type Settings } from "../lib/types";
  import { applyOps, CATALOG_V2, CATALOG_VERSION } from "../lib/catalog";
  import { convertLegacy, type LegacyReport } from "../lib/legacy";
  import { fmtDate } from "../lib/util";
  import Icon from "./Icon.svelte";

  const set = (patch: Partial<Settings>) => app.saveSettings({ ...$state.snapshot(app.settings), ...patch } as Settings);
  const setTarget = (g: Group, v: number) =>
    set({ volumeTargets: { ...$state.snapshot(app.settings.volumeTargets), [g]: Math.max(0, Math.min(40, v)) } });
  const groups = (Object.keys(GROUP_LABEL) as Group[]).filter((g) => g !== "preparacao");
  let busy = $state(false);

  // ---------- reorganização do catálogo (versão combinada) ----------
  const pending = $derived((app.settings.catalogVersion ?? 1) < CATALOG_VERSION && app.sessionsLoaded);
  const preview = $derived(pending ? applyOps(CATALOG_V2, $state.snapshot(app.catalog.items) as never, $state.snapshot(app.plans) as never, $state.snapshot(app.sessionsAll) as never) : null);
  let cat = $state<[number, number] | null>(null);
  let catError = $state("");
  async function applyCatalog() {
    if (!preview) return;
    catError = ""; cat = [0, preview.sessions.length];
    try {
      await app.commitCatalogChange(preview, { version: CATALOG_VERSION, onProgress: (d, t) => (cat = [d, t]) });
      app.toast("Catálogo reorganizado");
    } catch (e) { catError = "Falha ao gravar: " + (e as Error).message; } finally { cat = null; }
  }

  // ---------- importar histórico do app antigo ----------
  let report = $state<LegacyReport | null>(null);
  let impError = $state("");
  let progress = $state<[number, number] | null>(null);
  async function pickFile(e: Event) {
    const f = (e.currentTarget as HTMLInputElement).files?.[0];
    report = null; impError = "";
    if (!f) return;
    try { report = convertLegacy(JSON.parse(await f.text()), app.catalog.items, app.phases.items); }
    catch (err) { impError = (err as Error).message; }
  }
  async function runImport() {
    if (!report) return;
    progress = [0, report.sessions.length];
    try {
      await app.importLegacy(report, (d, t) => (progress = [d, t]));
      app.toast(`${report.sessions.length} treinos importados`);
      report = null;
    } catch (err) { impError = "Falha ao gravar: " + (err as Error).message; }
    finally { progress = null; }
  }
  async function backup() {
    busy = true;
    try { await app.backup(); app.toast("Backup baixado"); } catch (e) { app.toast("Erro no backup: " + (e as Error).message, "warn"); } finally { busy = false; }
  }
</script>

<div class="grid-2">
  <div class="stack">
    {#if preview && preview.lines.length}
      <section class="card accent">
        <h3>Reorganização do catálogo</h3>
        <p class="muted" style="font-size:13px;margin-bottom:10px">Ajustes combinados: fusões de exercícios, novo grupo "Preparação" e limpeza. Os treinos já importados são atualizados junto.</p>
        <ul style="margin:0 0 12px;padding-left:18px;font-size:13px;display:flex;flex-direction:column;gap:4px">
          {#each preview.lines as l}<li>{l}</li>{/each}
        </ul>
        <p class="muted" style="font-size:12px;margin-bottom:10px">{preview.sessions.length} {preview.sessions.length === 1 ? "treino será atualizado" : "treinos serão atualizados"}. Faça um backup antes, se quiser.</p>
        {#if catError}<p style="color:var(--danger);font-size:13px" role="alert">{catError}</p>{/if}
        <button class="btn primary block" onclick={applyCatalog} disabled={!!cat}>{cat ? `Aplicando ${cat[0]}/${cat[1]}…` : "Aplicar reorganização"}</button>
      </section>
    {/if}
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
    <h3>Importar histórico do app antigo</h3>
    <p class="muted" style="font-size:13px;margin-bottom:10px">Escolha o JSON de backup do sistema anterior. Você vê um resumo antes de gravar; importar de novo não duplica.</p>
    <input class="input" type="file" accept="application/json,.json" onchange={pickFile} aria-label="Arquivo de backup" />
    {#if impError}<p style="color:var(--danger);font-size:13px;margin-top:10px" role="alert">{impError}</p>{/if}
    {#if report}
      <div class="stack" style="gap:10px;margin-top:14px">
        <p><b>{report.sessions.length}</b> treinos · {fmtDate(report.firstDate)} → {fmtDate(report.lastDate)}</p>
        <div class="list">
          {#each report.perPhase as [label, n]}
            <div class="item" style="padding:7px 0"><span class="grow">{label}</span><span class="num" style="font-size:18px;font-weight:700">{n}</span></div>
          {/each}
        </div>
        {#if report.newExercises.length}<p class="muted" style="font-size:13px">Novos no catálogo: {report.newExercises.map((e) => e.name).join(", ")}.</p>{/if}
        {#if report.withoutSets}<p class="muted" style="font-size:13px">{report.withoutSets} treinos antigos têm só a lista de exercícios (sem cargas/reps).</p>{/if}
        {#if report.skipped.length}<p class="muted" style="font-size:13px">Ignorados: {report.skipped.map((s) => `${fmtDate(s.date)} (${s.reason})`).join("; ")}.</p>{/if}
        {#if report.weekRuleMismatches.length}<p style="color:var(--warn);font-size:13px">Fora da regra de semanas: {report.weekRuleMismatches.join("; ")}</p>{/if}
        <button class="btn primary block" onclick={runImport} disabled={!!progress}>
          {progress ? `Importando ${progress[0]}/${progress[1]}…` : `Importar ${report.sessions.length} treinos`}
        </button>
      </div>
    {/if}
  </section>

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
