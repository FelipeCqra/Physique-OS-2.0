<script lang="ts">
  import { app } from "../lib/app.svelte";
  import { DOW_LONG, DOW_SHORT, addDays, fmtShort, parseISO, volumeByGroup, weekInPhase, weekStart } from "../lib/util";
  import Icon from "./Icon.svelte";
  import VolumeBars from "./VolumeBars.svelte";

  const d = $derived(parseISO(app.today));
  const title = $derived((t => t.charAt(0).toUpperCase() + t.slice(1))(d.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })));
  const wk = $derived(weekInPhase(app.phaseToday, app.today));
  const ws = $derived(weekStart(app.today));
  const days = $derived(Array.from({ length: 7 }, (_, i) => addDays(ws, i)));
  const doneDates = $derived(new Set(app.sessions.map((s) => s.date)));
  const vol = $derived(volumeByGroup(app.sessions, (id) => app.exById.get(id)?.group, ws, addDays(ws, 6)));
  const volTotal = $derived(Object.values(vol).reduce((a, b) => a + (b ?? 0), 0));
  const planFor = (date: string) => {
    const id = app.plans.schedule.find((s) => s.dow === parseISO(date).getDay())?.planId;
    return app.plans.items.find((p) => p.id === id) ?? null;
  };
  const cardio = $derived(app.plans.schedule.find((s) => s.dow === d.getDay())?.cardioMin);
  const doneToday = $derived(doneDates.has(app.today));

  const profile = $derived(app.diet.profiles.find((p) => p.id === app.diet.weekly[d.getDay()]));
  const log = $derived(app.dietLogFor(app.today));
  const eatenKcal = $derived(profile ? profile.meals.reduce((a, m, i) => a + (log.eaten[i] ? m.kcal : 0), 0) : 0);
  const plannedCount = $derived(app.plans.schedule.filter((s) => s.planId).length);
  const doneWeek = $derived(days.filter((x) => doneDates.has(x)).length);
</script>

<div class="page">
  <header class="page-head">
    <div>
      <h1>Hoje</h1>
      <p>{title}</p>
    </div>
    {#if app.phaseToday}
      <div style="text-align:right">
        <span class="chip accent">{app.phaseToday.group} · {app.phaseToday.name}</span>
        <p>{wk ? `semana ${wk} · ` : ""}{app.phaseToday.kcal}</p>
      </div>
    {/if}
  </header>

  {#if app.draft}
    <button class="card accent resume" onclick={() => (app.tab = "treinar")}>
      <Icon name="flame" />
      <span class="grow"><b>Treino em andamento</b><br /><span class="muted">{app.draft.planName} — toque para continuar</span></span>
      <Icon name="play" size={18} />
    </button>
  {/if}

  <div class="grid-2">
    <div class="stack">
      <section class="card accent">
        <h3>Treino de hoje</h3>
        {#if app.planToday}
          <div class="row between">
            <span class="display" style="font-size:36px;line-height:1">{app.planToday.name}</span>
            {#if doneToday}<span class="chip ok">Feito</span>{/if}
          </div>
          <ul class="plist">
            {#each app.planToday.items as it (it.exerciseId)}
              <li><span>{app.exById.get(it.exerciseId)?.name ?? it.exerciseId}</span><span class="num muted">{it.sets}×</span></li>
            {/each}
          </ul>
          {#if cardio}<p class="muted" style="font-size:13px;margin-top:8px">+ {cardio} min de cardio</p>{/if}
          {#if !app.draft}
            <button class="btn primary block" style="margin-top:14px" onclick={() => app.startWorkout(app.planToday)}><Icon name="play" size={18} /> Começar treino</button>
          {/if}
        {:else}
          <p class="display" style="font-size:32px">Descanso</p>
          <p class="muted">{cardio ? `Cardio de ${cardio} min.` : "Recuperação total."} Quer treinar mesmo assim?</p>
          <button class="btn block" style="margin-top:12px" onclick={() => (app.tab = "treinar")}>Escolher ficha</button>
        {/if}
      </section>

      <section class="card">
        <h3>Semana · {doneWeek}/{plannedCount} treinos</h3>
        <div class="week">
          {#each days as day (day)}
            {@const p = planFor(day)}
            <div class="day" class:today={day === app.today} class:done={doneDates.has(day)}>
              <span class="dn">{DOW_SHORT[parseISO(day).getDay()]}</span>
              <span class="dot">{#if doneDates.has(day)}<Icon name="check" size={14} />{/if}</span>
              <span class="pn">{p ? p.name.replace("Upper", "Up").replace("Lower", "Lw") : "—"}</span>
            </div>
          {/each}
        </div>
      </section>
    </div>

    <div class="stack">
      {#if profile}
        <button class="card diet" onclick={() => (app.tab = "dieta")}>
          <div class="row between"><h3 style="margin:0">Dieta de hoje</h3><span class="chip {profile.tone}">{profile.name}</span></div>
          <div class="row" style="align-items:baseline;gap:6px;margin-top:8px">
            <span class="num" style="font-size:40px;font-weight:700;line-height:1">{eatenKcal}</span>
            <span class="muted">/ {profile.targets.kcal} kcal</span>
          </div>
          <div class="bar" style="margin-top:10px"><i style="width:{Math.min(100, (eatenKcal / profile.targets.kcal) * 100)}%"></i></div>
          <p class="muted" style="font-size:13px;margin-top:8px">
            {log.eaten.filter(Boolean).length}/{profile.meals.length} refeições · P {profile.targets.prot}g · C {profile.targets.carb}g · G {profile.targets.fat}g
          </p>
        </button>
      {/if}

      <section class="card">
        <div class="row between"><h3 style="margin:0">Séries válidas da semana</h3><span class="num" style="font-size:22px;font-weight:700">{volTotal}</span></div>
        <div style="margin-top:12px"><VolumeBars done={vol} targets={app.settings.volumeTargets} /></div>
        <p class="muted" style="font-size:12px;margin-top:10px">{fmtShort(ws)} – {fmtShort(addDays(ws, 6))} · alvo por grupo ajustável em Mais › Ajustes</p>
      </section>
    </div>
  </div>
</div>

<style>
  .resume { display: flex; align-items: center; gap: 12px; width: 100%; text-align: left; margin-bottom: 16px; color: var(--accent); }
  .resume b { color: var(--text); }
  .plist { list-style: none; margin: 12px 0 0; padding: 0; display: flex; flex-direction: column; gap: 6px; font-size: 14px; }
  .plist li { display: flex; justify-content: space-between; gap: 12px; padding-bottom: 6px; border-bottom: 1px dashed var(--line); }
  .plist li:last-child { border: 0; }
  .week { display: grid; grid-template-columns: repeat(7, 1fr); gap: 6px; }
  .day { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 8px 2px; border-radius: 12px; font-size: 11px; color: var(--muted); }
  .day.today { background: var(--surface-2); outline: 1px solid var(--accent); }
  .dn { font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; }
  .dot { width: 24px; height: 24px; border-radius: 50%; border: 2px solid var(--line); display: grid; place-items: center; }
  .day.done .dot { background: var(--accent); border-color: var(--accent); color: var(--accent-ink); }
  .pn { font-size: 11px; color: var(--text); font-weight: 600; }
  .diet { text-align: left; width: 100%; }
</style>
