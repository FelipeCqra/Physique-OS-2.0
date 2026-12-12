<script lang="ts">
  import { app } from "../lib/app.svelte";
  import { GROUP_LABEL } from "../lib/types";
  import { addDays, fmtNum, fmtShort, isoDate, setScore, volumeByGroup, weekStart } from "../lib/util";
  import LineChart from "./LineChart.svelte";
  import VolumeBars from "./VolumeBars.svelte";
  import Icon from "./Icon.svelte";

  // série histórica por exercício: melhor valor (e1RM em kg, ou placas) de cada sessão
  const history = $derived.by(() => {
    type Pt = { date: string; value: number; label: string };
    const raw = new Map<string, { kg: Pt[]; pl: Pt[] }>();
    const ordered = [...app.sessions].sort((a, b) => a.date.localeCompare(b.date));
    for (const s of ordered) {
      for (const ex of s.exercises) {
        let best: { value: number; unit: "kg" | "pl"; label: string } | null = null;
        for (const st of ex.sets) {
          const sc = setScore(st);
          if (sc && (!best || (sc.unit === best.unit ? sc.value > best.value : sc.unit === "kg"))) {
            best = { ...sc, label: `${st.load ? fmtNum(st.load) + "kg" : st.plates + "pl"} × ${st.reps}` };
          }
        }
        if (!best) continue;
        const h = raw.get(ex.exerciseId) ?? { kg: [], pl: [] };
        h[best.unit === "kg" ? "kg" : "pl"].push({ date: s.date, value: Math.round(best.value * 10) / 10, label: best.label });
        raw.set(ex.exerciseId, h);
      }
    }
    // cada exercício usa a unidade com mais registros (kg ou placas), sem misturar as duas no mesmo gráfico
    const m = new Map<string, { unit: "kg" | "pl"; pts: Pt[] }>();
    for (const [id, h] of raw) m.set(id, h.kg.length >= h.pl.length ? { unit: "kg", pts: h.kg } : { unit: "pl", pts: h.pl });
    return m;
  });
  const options = $derived(
    [...history.entries()]
      .map(([id, h]) => ({ id, name: app.exById.get(id)?.name ?? id, n: h.pts.length }))
      .sort((a, b) => b.n - a.n),
  );
  let sel = $state("");
  $effect(() => { if (!sel && options.length) sel = options[0].id; });
  const current = $derived(history.get(sel || options[0]?.id));
  const delta = $derived(current && current.pts.length > 1 ? current.pts[current.pts.length - 1].value - current.pts[0].value : null);

  // volume semanal navegável
  let off = $state(0);
  const ws = $derived(addDays(weekStart(app.today), off * 7));
  const vol = $derived(volumeByGroup(app.sessions, (id) => app.exById.get(id)?.group, ws, addDays(ws, 6)));

  // KPIs
  const d30 = $derived(addDays(isoDate(), -30));
  const sessions30 = $derived(app.sessions.filter((s) => s.date >= d30).length);
  const prs30 = $derived.by(() => {
    let n = 0;
    for (const h of history.values()) {
      let best = 0;
      for (const p of h.pts) { if (p.value > best + 0.01 && best > 0 && p.date >= d30) n++; best = Math.max(best, p.value); }
    }
    return n;
  });
  const sets30 = $derived(app.sessions.filter((s) => s.date >= d30).reduce((a, s) => a + s.exercises.reduce((b, e) => b + e.sets.filter((x) => x.type === "work").length, 0), 0));
</script>

<div class="page">
  <header class="page-head"><div><h1>Evolução</h1><p>Cargas, volume e recordes</p></div></header>

  <div class="kpis">
    <div class="card"><span class="num k">{sessions30}</span><span class="muted">treinos · 30 dias</span></div>
    <div class="card"><span class="num k">{sets30}</span><span class="muted">séries válidas</span></div>
    <div class="card"><span class="num k" style="color:var(--accent)">{prs30}</span><span class="muted"><Icon name="trophy" size={13} /> recordes</span></div>
  </div>

  <div class="grid-2" style="margin-top:16px">
    <section class="card">
      <h3>Progressão de carga</h3>
      {#if options.length === 0}
        <p class="empty">Registre treinos com carga para ver o gráfico.</p>
      {:else}
        <select class="input" bind:value={sel} aria-label="Exercício">
          {#each options as o (o.id)}<option value={o.id}>{o.name} ({o.n})</option>{/each}
        </select>
        {#if current}
          <div style="margin-top:14px">
            <LineChart points={current.pts} unit={current.unit === "kg" ? "kg e1RM" : "placas"} />
          </div>
          {#if delta !== null}
            <p class="muted" style="font-size:13px;margin-top:6px">
              {delta >= 0 ? "+" : ""}{fmtNum(delta)} {current.unit === "kg" ? "kg" : "pl"} desde {fmtShort(current.pts[0].date)}
            </p>
          {/if}
        {/if}
      {/if}
    </section>

    <section class="card">
      <div class="row between">
        <h3 style="margin:0">Volume semanal</h3>
        <div class="row" style="gap:4px">
          <button class="btn icon ghost sm" onclick={() => off--} aria-label="Semana anterior" style="transform:rotate(-90deg)"><Icon name="up" size={18} /></button>
          <button class="btn icon ghost sm" onclick={() => off++} disabled={off >= 0} aria-label="Próxima semana" style="transform:rotate(-90deg)"><Icon name="down" size={18} /></button>
        </div>
      </div>
      <p class="muted" style="font-size:12px;margin:2px 0 14px">{fmtShort(ws)} – {fmtShort(addDays(ws, 6))}{off === 0 ? " · semana atual" : ""}</p>
      <VolumeBars done={vol} targets={app.settings.volumeTargets} />
      {#if Object.keys(vol).some((g) => !(g in app.settings.volumeTargets))}
        <p class="muted" style="font-size:12px;margin-top:10px">Sem alvo definido: {Object.keys(vol).filter((g) => !(g in app.settings.volumeTargets)).map((g) => GROUP_LABEL[g as keyof typeof GROUP_LABEL]).join(", ")}</p>
      {/if}
    </section>
  </div>
</div>

<style>
  .kpis { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
  .kpis .card { display: flex; flex-direction: column; gap: 2px; padding: 14px; font-size: 12px; }
  .k { font-size: 36px; font-weight: 700; line-height: 1; }
</style>
