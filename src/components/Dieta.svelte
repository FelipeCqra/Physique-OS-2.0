<script lang="ts">
  import { app } from "../lib/app.svelte";
  import { DOW_SHORT, addDays, fmtDate, parseISO, weekStart } from "../lib/util";
  import Icon from "./Icon.svelte";

  const WATER_GOAL = 4000;
  let sel = $state(app.today);

  const ws = $derived(weekStart(app.today));
  const days = $derived(Array.from({ length: 7 }, (_, i) => addDays(ws, i)));
  const profileOf = (date: string) => app.diet.profiles.find((p) => p.id === app.diet.weekly[parseISO(date).getDay()]);
  const profile = $derived(profileOf(sel));
  const log = $derived(app.dietLogFor(sel));
  const eaten = $derived.by(() => {
    const t = { kcal: 0, carb: 0, prot: 0, fat: 0 };
    profile?.meals.forEach((m, i) => { if (log.eaten[i]) { t.kcal += m.kcal; t.carb += m.carb; t.prot += m.prot; t.fat += m.fat; } });
    return t;
  });
  const expired = $derived(app.diet.validUntil && app.diet.validUntil < app.today);
  const macros = [
    { k: "carb", label: "Carbo", color: "var(--carb)" },
    { k: "prot", label: "Proteína", color: "var(--prot)" },
    { k: "fat", label: "Gordura", color: "var(--fat)" },
  ] as const;
  const water = $derived(log.waterMl ?? 0);
</script>

<div class="page">
  <header class="page-head">
    <div><h1>Dieta</h1><p>{app.diet.title}</p></div>
    {#if app.diet.validUntil}<span class="chip {expired ? 'warn' : ''}">{expired ? "Vencida em" : "até"} {fmtDate(app.diet.validUntil)}</span>{/if}
  </header>

  <div class="strip" role="tablist" aria-label="Dia da semana">
    {#each days as day (day)}
      {@const p = profileOf(day)}
      <button role="tab" aria-selected={sel === day} class:on={sel === day} class:today={day === app.today} onclick={() => (sel = day)}>
        <span class="dn">{DOW_SHORT[parseISO(day).getDay()]}</span>
        <span class="num dd">{day.slice(8)}</span>
        <span class="tag {p?.tone}">{p?.name.replace("Carbo ", "").replace("médio-alto", "M+") ?? ""}</span>
      </button>
    {/each}
  </div>

  {#if profile}
    <div class="grid-2" style="margin-top:16px">
      <div class="stack">
        <section class="card accent">
          <div class="row between"><h3 style="margin:0">{profile.name}</h3>{#if sel === app.today}<span class="chip accent">Hoje</span>{/if}</div>
          <div class="row" style="align-items:baseline;gap:8px;margin:10px 0 4px">
            <span class="num" style="font-size:48px;font-weight:700;line-height:1">{eaten.kcal}</span>
            <span class="muted">/ {profile.targets.kcal} kcal</span>
          </div>
          <div class="bar"><i style="width:{Math.min(100, (eaten.kcal / profile.targets.kcal) * 100)}%"></i></div>
          <div class="macros">
            {#each macros as m}
              <div>
                <div class="row between" style="font-size:12px"><span class="muted">{m.label}</span><span class="num" style="font-size:16px;font-weight:700">{eaten[m.k]}<small class="muted">/{profile.targets[m.k]}g</small></span></div>
                <div class="bar" style="margin-top:4px"><i style="width:{Math.min(100, (eaten[m.k] / profile.targets[m.k]) * 100)}%;background:{m.color}"></i></div>
              </div>
            {/each}
          </div>
        </section>

        <section class="card">
          <div class="row between">
            <h3 style="margin:0">Hidratação</h3>
            <span class="num" style="font-size:20px;font-weight:700">{(water / 1000).toFixed(1).replace(".", ",")}<small class="muted"> / {WATER_GOAL / 1000} L</small></span>
          </div>
          <div class="bar" style="margin:10px 0"><i style="width:{Math.min(100, (water / WATER_GOAL) * 100)}%;background:var(--info)"></i></div>
          <div class="row">
            <button class="btn sm" onclick={() => app.addWater(sel, 300)}><Icon name="droplet" size={15} /> +300 ml</button>
            <button class="btn sm" onclick={() => app.addWater(sel, 600)}><Icon name="droplet" size={15} /> +600 ml</button>
            <button class="btn sm ghost" onclick={() => app.addWater(sel, -300)} disabled={!water}>−300</button>
          </div>
          <p class="muted" style="font-size:12px;margin-top:10px">Se usar queijo e manteiga, use pouco.</p>
        </section>
      </div>

      <div>
        <p class="section-title" style="margin-top:0">Refeições · {log.eaten.filter(Boolean).length}/{profile.meals.length}</p>
        <div class="stack" style="gap:10px">
          {#each profile.meals as m, i (i)}
            <article class="card meal" class:on={log.eaten[i]}>
              <button class="check" class:on={log.eaten[i]} onclick={() => app.toggleMeal(sel, i)} aria-pressed={!!log.eaten[i]} aria-label="{m.title} {log.eaten[i] ? 'feita' : 'pendente'}"><Icon name="check" size={20} /></button>
              <div class="grow">
                <div class="row between"><b>{m.title}</b><span class="num muted" style="font-size:16px">{m.time}</span></div>
                <p style="font-size:14px;margin:4px 0 8px">{m.desc}</p>
                <div class="row wrap" style="gap:6px">
                  <span class="chip">{m.kcal} kcal</span>
                  <span class="chip info">C {m.carb}g</span><span class="chip ok">P {m.prot}g</span><span class="chip warn">G {m.fat}g</span>
                </div>
              </div>
            </article>
          {/each}
        </div>
      </div>
    </div>
  {/if}
</div>

<style>
  .strip { display: grid; grid-template-columns: repeat(7, 1fr); gap: 6px; }
  .strip button { display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 8px 2px; border-radius: 14px; border: 1px solid var(--line); background: var(--surface); }
  .strip button.on { border-color: var(--accent); background: var(--accent-soft); }
  .strip .today .dd { color: var(--accent); }
  .dn { font-size: 11px; font-weight: 700; text-transform: uppercase; color: var(--muted); letter-spacing: 0.05em; }
  .dd { font-size: 22px; font-weight: 700; line-height: 1.1; }
  .tag { font-size: 10px; font-weight: 700; text-transform: uppercase; color: var(--muted); }
  .tag.info { color: var(--info); } .tag.ok { color: var(--ok); } .tag.warn { color: var(--warn); } .tag.accent { color: var(--accent); }
  .macros { display: grid; gap: 12px; margin-top: 16px; }
  .meal { display: flex; gap: 12px; align-items: flex-start; }
  .meal.on { border-color: color-mix(in srgb, var(--accent) 40%, var(--line)); }
  .check { flex: none; width: 44px; height: 44px; border-radius: 12px; border: 1px solid var(--line); background: var(--surface-2); color: var(--muted); display: grid; place-items: center; }
  .check.on { background: var(--accent); border-color: var(--accent); color: var(--accent-ink); }
  small { font-size: 12px; font-weight: 600; }
</style>
