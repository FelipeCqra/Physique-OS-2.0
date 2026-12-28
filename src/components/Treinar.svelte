<script lang="ts">
  import { onDestroy } from "svelte";
  import { app } from "../lib/app.svelte";
  import { GROUP_LABEL, SET_LABEL, type ExerciseLog, type SetLog, type SetType, type Technique } from "../lib/types";
  import { DOW_LONG, fmtNum, isoDate } from "../lib/util";
  import { techniqueText } from "../lib/util";
  import ExercisePicker from "./ExercisePicker.svelte";
  import TecnicaSheet from "./TecnicaSheet.svelte";
  import Icon from "./Icon.svelte";

  let picker = $state(false);
  let confirmDiscard = $state(false);
  let tech = $state<{ set: SetLog } | null>(null);
  function saveTechnique(t: Technique | undefined) {
    if (!tech) return;
    if (t) tech.set.technique = t; else delete tech.set.technique;
    tech = null;
  }

  // salva o rascunho no aparelho a cada alteração
  $effect(() => {
    if (app.draft) { $state.snapshot(app.draft); app.persistDraft(); }
  });

  // ---------- descanso ----------
  let restEnd = $state<number | null>(null);
  let now = $state(Date.now());
  const tick = setInterval(() => {
    if (restEnd === null) return;
    now = Date.now();
    if (now >= restEnd) { restEnd = null; navigator.vibrate?.([200, 100, 200]); app.toast("Descanso terminou"); }
  }, 250);
  onDestroy(() => clearInterval(tick));
  const restLeft = $derived(restEnd === null ? 0 : Math.max(0, Math.ceil((restEnd - now) / 1000)));
  const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  function startRest(sec = app.settings.restSeconds) { now = Date.now(); restEnd = now + sec * 1000; }

  // ---------- séries ----------
  const NEXT: Record<SetType, SetType> = { warmup: "feeder", feeder: "work", work: "warmup" };
  const refFor = (ex: ExerciseLog, si: number) => {
    const prev = app.lastWork.get(ex.exerciseId);
    if (!prev) return null;
    const idx = ex.sets.slice(0, si).filter((s) => s.type === "work").length;
    return ex.sets[si].type === "work" ? prev[Math.min(idx, prev.length - 1)] : prev[0];
  };
  const isTempo = (id: string) => app.exById.get(id)?.mode === "tempo";

  function toggleDone(ex: ExerciseLog, si: number) {
    const s = ex.sets[si];
    if (s.done) { s.done = false; return; }
    const ref = refFor(ex, si);
    if (s.reps === null && ref) { // toque rápido = "igual à última vez"
      s.reps = ref.reps;
      if (!isTempo(ex.exerciseId)) { s.load ??= ref.load ?? null; s.plates ??= ref.plates ?? null; }
    }
    if (s.reps === null) { app.toast("Informe as repetições.", "warn"); return; }
    s.done = true;
    if (s.type !== "warmup") startRest();
  }
  function addSet(ex: ExerciseLog) {
    const last = ex.sets[ex.sets.length - 1];
    ex.sets.push({ type: "work", reps: null, load: last?.type === "work" ? last.load ?? null : null, plates: last?.type === "work" ? last.plates ?? null : null });
  }
  function copyPrev(ex: ExerciseLog) {
    const prev = app.lastWork.get(ex.exerciseId);
    if (!prev) return;
    ex.sets = [
      ...ex.sets.filter((s) => s.type !== "work"),
      ...prev.map<SetLog>((p) => ({ type: "work", reps: p.reps, load: p.load ?? null, plates: p.plates ?? null })),
    ];
  }
  function move(i: number, d: -1 | 1) {
    const a = app.draft!.exercises, j = i + d;
    if (j < 0 || j >= a.length) return;
    [a[i], a[j]] = [a[j], a[i]];
  }
  const prevText = (id: string) => {
    const p = app.lastWork.get(id);
    if (!p) return null;
    const tempo = isTempo(id);
    return p.map((s) => tempo ? `${s.reps}s` : `${s.load ? fmtNum(s.load) + "kg" : s.plates ? s.plates + "pl" : "—"}×${s.reps}`).join("  ·  ");
  };

  function finish() { app.finishDraft(); }
  function discard() {
    app.discardDraft(); confirmDiscard = false; restEnd = null; app.tab = "hoje";
  }
  const dateLabel = (d: string) => `${DOW_LONG[new Date(d + "T00:00").getDay()]}`;
</script>

<div class="page">
  {#if !app.draft}
    <header class="page-head"><div><h1>Treinar</h1><p>Escolha a ficha para começar.</p></div></header>
    <div class="stack">
      {#each app.plans.items as p (p.id)}
        <button class="card plan" class:today={app.planToday?.id === p.id} onclick={() => app.startWorkout(p)}>
          <div class="row between">
            <span class="display" style="font-size:26px">{p.name}</span>
            {#if app.planToday?.id === p.id}<span class="chip accent">Hoje</span>{/if}
          </div>
          <span class="muted" style="font-size:13px">{p.items.length} exercícios · {p.items.reduce((a, b) => a + b.sets, 0)} séries válidas</span>
        </button>
      {/each}
      <button class="btn block" onclick={() => app.startWorkout(null)}><Icon name="plus" size={18} /> Treino livre</button>
    </div>
  {:else}
    {@const d = app.draft}
    <header class="page-head">
      <div>
        <h1>{d.editingId ? "Editando" : d.planName}</h1>
        <p>{d.editingId ? d.planName + " · " : ""}{dateLabel(d.date)}</p>
      </div>
      <label class="field" style="width:150px"><span class="sr">Data</span>
        <input class="input" type="date" bind:value={d.date} max={isoDate()} />
      </label>
    </header>

    <div class="stack" style="gap:14px">
      {#each d.exercises as ex, i (ex.exerciseId + i)}
        {@const tempo = isTempo(ex.exerciseId)}
        {@const prev = prevText(ex.exerciseId)}
        <section class="card ex">
          <div class="row between" style="align-items:flex-start">
            <div class="grow">
              <h2 class="ex-name">{ex.name}</h2>
              {#if app.exById.get(ex.exerciseId)}<span class="chip">{GROUP_LABEL[app.exById.get(ex.exerciseId)!.group]}</span>{/if}
            </div>
            <div class="row" style="gap:2px">
              <button class="btn icon ghost sm" onclick={() => move(i, -1)} aria-label="Subir exercício" disabled={i === 0}><Icon name="up" size={18} /></button>
              <button class="btn icon ghost sm" onclick={() => move(i, 1)} aria-label="Descer exercício" disabled={i === d.exercises.length - 1}><Icon name="down" size={18} /></button>
              <button class="btn icon ghost sm" onclick={() => d.exercises.splice(i, 1)} aria-label="Remover exercício"><Icon name="trash" size={18} /></button>
            </div>
          </div>

          {#if prev}
            <div class="prev">
              <span><b>Última vez:</b> {prev}</span>
              <button class="btn sm ghost" onclick={() => copyPrev(ex)}><Icon name="copy" size={15} /> Copiar</button>
            </div>
          {/if}

          <div class="sets">
            <div class="set head" class:tempo>
              <span>Tipo</span>{#if !tempo}<span>Pl.</span><span>kg</span>{/if}<span>{tempo ? "Seg" : "Reps"}</span><span></span>
            </div>
            {#each ex.sets as s, si (si)}
              {@const ref = refFor(ex, si)}
              <div class="setwrap">
              <div class="set" class:tempo class:done={s.done}>
                <button class="type {s.type}" onclick={() => (s.type = NEXT[s.type])} aria-label="Tipo da série: {SET_LABEL[s.type]}. Toque para trocar">{SET_LABEL[s.type]}</button>
                {#if !tempo}
                  <input class="input num" type="number" inputmode="numeric" min="0" placeholder={ref?.plates ? fmtNum(ref.plates) : "—"} bind:value={s.plates} aria-label="Placas" />
                  <input class="input num" type="number" inputmode="decimal" min="0" step="0.5" placeholder={ref?.load ? fmtNum(ref.load) : "kg"} bind:value={s.load} aria-label="Carga em kg" />
                {/if}
                <input class="input num" type="number" inputmode="numeric" min="0" placeholder={ref?.reps ? String(ref.reps) : tempo ? "s" : "reps"} bind:value={s.reps} aria-label={tempo ? "Segundos" : "Repetições"} />
                <button class="check" class:on={s.done} onclick={() => toggleDone(ex, si)} aria-label={s.done ? "Desmarcar série" : "Concluir série"} aria-pressed={!!s.done}><Icon name="check" size={20} /></button>
              </div>
              {#if s.type === "work"}
                <button class="tech" class:on={!!s.technique} onclick={() => (tech = { set: s })}>
                  {#if s.technique}⚡ {techniqueText(s.technique)}{:else}＋ Técnica avançada{/if}
                </button>
              {/if}
              </div>
            {/each}
          </div>
          <div class="row" style="margin-top:10px">
            <button class="btn sm" onclick={() => addSet(ex)}><Icon name="plus" size={16} /> Série</button>
            {#if ex.sets.length > 1}
              <button class="btn sm ghost" onclick={() => ex.sets.pop()} aria-label="Remover última série">Remover última</button>
            {/if}
          </div>
          <input class="input note" placeholder="Sensação, técnica…" bind:value={ex.note} />
        </section>
      {/each}

      <button class="btn block" onclick={() => (picker = true)}><Icon name="plus" size={18} /> Adicionar exercício</button>

      <label class="field"><span>Percepção geral do treino</span>
        <textarea class="input" rows="3" placeholder="Disposição, sono, cansaço…" bind:value={d.notes}></textarea>
      </label>

      <div class="row" style="gap:10px">
        <button class="btn danger" onclick={() => (confirmDiscard = true)}>Descartar</button>
        <button class="btn primary grow" onclick={finish}>{d.editingId ? "Atualizar treino" : "Finalizar treino"}</button>
      </div>
    </div>

    {#if restEnd !== null}
      <div class="rest" role="timer" aria-live="off">
        <Icon name="timer" size={20} />
        <span class="num t">{mmss(restLeft)}</span>
        <span class="grow"></span>
        <button class="btn sm" onclick={() => (restEnd = (restEnd ?? 0) + 15000)}>+15s</button>
        <button class="btn sm ghost" onclick={() => (restEnd = null)}>Pular</button>
      </div>
    {/if}
  {/if}
</div>

{#if picker}
  <ExercisePicker onclose={() => (picker = false)} onpick={(e) => { app.addExercise(e); picker = false; }} />
{/if}

{#if tech}
  <TecnicaSheet initial={tech.set.technique} onsave={saveTechnique} onclose={() => (tech = null)} />
{/if}

{#if confirmDiscard}
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div class="sheet-back" onclick={(e) => e.target === e.currentTarget && (confirmDiscard = false)}>
    <div class="sheet stack" role="alertdialog" aria-label="Descartar treino">
      <h2 class="display" style="font-size:24px">Descartar este treino?</h2>
      <p class="muted">Tudo que foi digitado nesta sessão será perdido.</p>
      <button class="btn danger block" onclick={discard}>Descartar</button>
      <button class="btn block" onclick={() => (confirmDiscard = false)}>Continuar treinando</button>
    </div>
  </div>
{/if}

<style>
  .plan { text-align: left; display: flex; flex-direction: column; gap: 4px; width: 100%; }
  .plan.today { border-color: var(--accent); }
  .ex-name { font-size: 17px; font-weight: 700; margin-bottom: 6px; }
  .prev { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin: 10px 0 4px; padding: 8px 10px; border-radius: 10px; background: var(--surface-2); font-size: 12.5px; color: var(--muted); }
  .prev b { color: var(--text); font-weight: 600; }
  .sets { display: flex; flex-direction: column; gap: 6px; margin-top: 10px; }
  .set { display: grid; grid-template-columns: 74px 1fr 1fr 1fr 48px; gap: 6px; align-items: center; }
  .set.tempo { grid-template-columns: 74px 1fr 48px; }
  .set.head { font-size: 11px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: var(--muted); text-align: center; }
  .set .input { min-height: 46px; padding: 6px 4px; text-align: center; font-size: 20px; font-weight: 600; }
  .set.done .input { background: var(--accent-soft); }
  .type { min-height: 46px; border-radius: 12px; border: 1px solid var(--line); background: var(--surface-2); font-size: 12px; font-weight: 700; }
  .type.work { color: var(--accent); }
  .type.feeder { color: var(--warn); }
  .type.warmup { color: var(--info); }
  .check { min-height: 46px; border-radius: 12px; border: 1px solid var(--line); background: var(--surface-2); color: var(--muted); display: grid; place-items: center; }
  .check.on { background: var(--accent); border-color: var(--accent); color: var(--accent-ink); }
  .setwrap { display: flex; flex-direction: column; gap: 3px; }
  .tech { align-self: flex-start; min-height: 26px; padding: 0 4px; border: 0; background: none; color: var(--muted); font-size: 12px; font-weight: 600; text-align: left; }
  .tech.on { color: var(--accent); }
  .note { margin-top: 10px; min-height: 40px; font-size: 14px; }
  .rest { position: fixed; z-index: 60; left: 12px; right: 12px; bottom: calc(var(--nav-h) + env(safe-area-inset-bottom) + 10px); max-width: 520px; margin: 0 auto; display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 16px; background: var(--surface-3); border: 1px solid var(--accent); box-shadow: var(--shadow); color: var(--accent); }
  .rest .t { font-size: 30px; font-weight: 700; color: var(--text); }
  @media (min-width: 900px) { .rest { left: 96px; margin: 0; } }
</style>
