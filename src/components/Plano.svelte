<script lang="ts">
  import { app } from "../lib/app.svelte";
  import { GROUP_LABEL, type Group, type Plan } from "../lib/types";
  import { DOW_LONG, fmtDate } from "../lib/util";
  import { GUIA_SERIES, RITUAIS } from "../lib/seed";
  import Icon from "./Icon.svelte";

  const groups = $derived([...new Set(app.phases.items.map((p) => p.group))]);
  const catalogByGroup = $derived.by(() => {
    const m = new Map<Group, typeof app.catalog.items>();
    for (const e of app.catalog.items) (m.get(e.group) ?? m.set(e.group, []).get(e.group)!).push(e);
    return [...m.entries()];
  });

  let editing = $state<Plan | null>(null);
  const edit = (p: Plan) => (editing = structuredClone($state.snapshot(p)) as Plan);
  function save() {
    if (!editing) return;
    const items = app.plans.items.map((p) => (p.id === editing!.id ? editing! : p));
    app.savePlans({ ...app.plans, items: $state.snapshot(items) as Plan[] });
    editing = null;
    app.toast("Ficha salva");
  }
  const newPlan = () => {
    editing = { id: "p" + Date.now().toString(36), name: "Nova ficha", kind: "upper", items: [] };
  };
  function savePlanNew() {
    if (!editing) return;
    const exists = app.plans.items.some((p) => p.id === editing!.id);
    if (exists) return save();
    app.savePlans({ ...app.plans, items: [...app.plans.items, $state.snapshot(editing) as Plan] });
    editing = null;
    app.toast("Ficha criada");
  }
  function setDay(dow: number, planId: string) {
    app.savePlans({
      ...app.plans,
      schedule: app.plans.schedule.map((d) => (d.dow === dow ? { ...d, planId: planId || null } : d)),
    });
  }
  const order = [1, 2, 3, 4, 5, 6, 0];
  let addId = $state("");
</script>

<div class="grid-2">
  <div class="stack">
    <section class="card">
      <h3>Calendário semanal</h3>
      <div class="list">
        {#each order as dow (dow)}
          {@const d = app.plans.schedule.find((s) => s.dow === dow)}
          <div class="item">
            <span class="display" style="width:92px;font-size:18px">{DOW_LONG[dow]}</span>
            <select class="input grow" value={d?.planId ?? ""} onchange={(e) => setDay(dow, e.currentTarget.value)} aria-label="Ficha de {DOW_LONG[dow]}">
              <option value="">Descanso{d?.cardioMin ? ` (+${d.cardioMin}m cardio)` : ""}</option>
              {#each app.plans.items as p (p.id)}<option value={p.id}>{p.name}</option>{/each}
            </select>
          </div>
        {/each}
      </div>
    </section>

    <section>
      <div class="row between"><p class="section-title" style="margin:0">Fichas</p><button class="btn sm" onclick={newPlan}><Icon name="plus" size={16} /> Nova</button></div>
      <div class="stack" style="margin-top:10px;gap:8px">
        {#each app.plans.items as p (p.id)}
          <button class="card ficha" onclick={() => edit(p)}>
            <span class="display" style="font-size:22px">{p.name}</span>
            <span class="muted" style="font-size:12px">{p.items.map((i) => (app.exById.get(i.exerciseId)?.name ?? i.exerciseId) + " " + i.sets + "×").join(" · ")}</span>
          </button>
        {/each}
      </div>
    </section>

    <section>
      <p class="section-title">Ritual pré-treino</p>
      {#each Object.values(RITUAIS) as r}
        <details class="acc">
          <summary>{r.titulo}</summary>
          <div class="body stack" style="gap:10px">
            <div><span class="chip info">Mobilidade</span><p style="margin-top:6px;font-size:14px">{r.mobilidade}</p></div>
            <div><span class="chip warn">Abdominal</span><p style="margin-top:6px;font-size:14px">{r.abdominal}</p></div>
          </div>
        </details>
      {/each}
      <p class="section-title">Guia de séries preparatórias</p>
      {#each GUIA_SERIES as g}
        <details class="acc">
          <summary>{g.titulo}</summary>
          <div class="body">
            <ul style="margin:0 0 8px;padding-left:18px;font-size:14px">{#each g.itens as i}<li>{i}</li>{/each}</ul>
            {#if g.nota}<p class="muted" style="font-size:13px">{g.nota}</p>{/if}
          </div>
        </details>
      {/each}
    </section>
  </div>

  <div>
    <p class="section-title" style="margin-top:0">Fases e mesociclos</p>
    {#each groups as g}
      <details class="acc" open={g === app.phaseToday?.group}>
        <summary>{g}</summary>
        <div class="body">
          <ol class="tl">
            {#each app.phases.items.filter((p) => p.group === g) as p (p.id)}
              <li class:now={p.id === app.phaseToday?.id} class:past={p.end !== null && p.end < app.today}>
                <b>{p.name}</b>{#if p.kind === "deload"}<span class="chip warn" style="margin-left:6px">Deload</span>{/if}{#if p.id === app.phaseToday?.id}<span class="chip accent" style="margin-left:6px">Agora</span>{/if}
                <span class="muted d">{fmtDate(p.start)} → {p.end ? fmtDate(p.end) : "em aberto"} · {p.kcal}</span>
                {#if p.note}<span class="muted d">{p.note}</span>{/if}
              </li>
            {/each}
          </ol>
        </div>
      </details>
    {/each}
  </div>
</div>

{#if editing}
  {@const e = editing}
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div class="sheet-back" onclick={(ev) => ev.target === ev.currentTarget && (editing = null)}>
    <div class="sheet stack" role="dialog" aria-modal="true" aria-label="Editar ficha">
      <div class="row between"><h2 class="display" style="font-size:26px">Ficha</h2><button class="btn icon ghost" onclick={() => (editing = null)} aria-label="Fechar"><Icon name="x" /></button></div>
      <label class="field"><span>Nome</span><input class="input" bind:value={e.name} /></label>
      <label class="field"><span>Tipo</span>
        <select class="input" bind:value={e.kind}><option value="upper">Upper</option><option value="lower">Lower</option></select>
      </label>
      <div class="list">
        {#each e.items as it, i (i)}
          <div class="item pi">
            <select class="input" bind:value={it.exerciseId} aria-label="Exercício {i + 1}">
              {#each catalogByGroup as [g, list]}
                <optgroup label={GROUP_LABEL[g]}>{#each list as ex (ex.id)}<option value={ex.id}>{ex.name}</option>{/each}</optgroup>
              {/each}
            </select>
            <div class="row" style="gap:2px;justify-content:flex-end">
              <button class="btn icon ghost sm" onclick={() => (it.sets = Math.max(1, it.sets - 1))} aria-label="Menos uma série">−</button>
              <span class="num" style="width:34px;text-align:center;font-size:20px;font-weight:700">{it.sets}×</span>
              <button class="btn icon ghost sm" onclick={() => (it.sets = Math.min(10, it.sets + 1))} aria-label="Mais uma série">+</button>
              <button class="btn icon ghost sm" onclick={() => e.items.splice(i, 1)} aria-label="Remover"><Icon name="trash" size={16} /></button>
            </div>
          </div>
        {/each}
      </div>
      <div class="row">
        <select class="input grow" bind:value={addId} aria-label="Adicionar exercício">
          <option value="">Adicionar exercício…</option>
          {#each catalogByGroup as [g, list]}
            <optgroup label={GROUP_LABEL[g]}>{#each list as ex (ex.id)}<option value={ex.id}>{ex.name}</option>{/each}</optgroup>
          {/each}
        </select>
        <button class="btn" disabled={!addId} onclick={() => { e.items.push({ exerciseId: addId, sets: 2 }); addId = ""; }}>Adicionar</button>
      </div>
      <button class="btn primary block" onclick={savePlanNew}>Salvar ficha</button>
      {#if app.plans.items.some((p) => p.id === e.id) && app.plans.items.length > 1}
        <button class="btn danger block" onclick={() => { app.savePlans({ schedule: app.plans.schedule.map((d) => (d.planId === e.id ? { ...d, planId: null } : d)), items: app.plans.items.filter((p) => p.id !== e.id) }); editing = null; }}>Excluir ficha</button>
      {/if}
    </div>
  </div>
{/if}

<style>
  .pi { flex-direction: column; align-items: stretch; gap: 8px; }
  .ficha { text-align: left; display: flex; flex-direction: column; gap: 4px; width: 100%; }
  .tl { list-style: none; margin: 0; padding: 0 0 0 16px; border-left: 2px solid var(--line); display: flex; flex-direction: column; gap: 14px; }
  .tl li { position: relative; display: flex; flex-direction: column; font-size: 14px; }
  .tl li::before { content: ""; position: absolute; left: -23px; top: 5px; width: 10px; height: 10px; border-radius: 50%; background: var(--surface); border: 2px solid var(--muted); }
  .tl li.now::before { background: var(--accent); border-color: var(--accent); box-shadow: 0 0 0 4px var(--accent-soft); }
  .tl li.past { opacity: 0.6; }
  .tl .d { font-size: 12px; }
</style>
