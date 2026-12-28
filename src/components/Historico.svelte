<script lang="ts">
  import { app } from "../lib/app.svelte";
  import { SET_LABEL, type Session } from "../lib/types";
  import { fmtDate, fmtNum, phaseOn, plural, techniqueText, weekInPhase } from "../lib/util";
  import Icon from "./Icon.svelte";

  const groups = $derived.by(() => {
    const m = new Map<string, { label: string; items: Session[] }>();
    const sorted = [...app.sessions].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
    for (const s of sorted) {
      const ph = app.phases.items.find((p) => p.id === s.phaseId) ?? phaseOn(app.phases.items, s.date);
      const wk = s.weekInPhase ?? weekInPhase(ph, s.date);
      const label = ph ? `${ph.group} · ${ph.name}${wk ? ` · Semana ${wk}` : ""}` : "Sem fase";
      (m.get(label) ?? m.set(label, { label, items: [] }).get(label)!).items.push(s);
    }
    return [...m.values()];
  });
  const setText = (name: string, s: Session["exercises"][number]["sets"][number], tempo: boolean) =>
    tempo ? `${s.reps} s` : `${s.load ? fmtNum(s.load) + " kg" : s.plates ? s.plates + " pl" : "sem carga"} × ${s.reps}`;
  const totalSets = (s: Session) => s.exercises.reduce((a, e) => a + e.sets.filter((x) => x.type === "work").length, 0);
</script>

{#if !app.sessionsLoaded}
  <p class="empty">Carregando…</p>
{:else if groups.length === 0}
  <p class="empty">Nenhum treino registrado ainda.</p>
{:else}
  {#each groups as g, gi (g.label)}
    <p class="section-title" style={gi === 0 ? "margin-top:0" : ""}>{g.label}</p>
    {#each g.items as s (s.id)}
      <details class="acc">
        <summary>
          <div class="grow">
            <div class="display" style="font-size:22px">{s.planName}</div>
            <span class="muted" style="font-size:12px">{fmtDate(s.date)} · {s.exercises.every((e) => e.sets.length === 0) ? "sem séries registradas" : plural(totalSets(s), "série válida", "séries válidas")}{s.durationMin ? ` · ${s.durationMin} min` : ""}</span>
          </div>
        </summary>
        <div class="body">
          {#each s.exercises as ex}
            <div class="ex">
              <b>{app.exById.get(ex.exerciseId)?.name ?? ex.name}</b>
              <div class="row wrap" style="gap:6px;margin-top:6px">
                {#each ex.sets as st}
                  <span class="chip {st.type === 'work' ? 'accent' : st.type === 'feeder' ? 'warn' : 'info'}" title={SET_LABEL[st.type]}>{setText(ex.name, st, app.exById.get(ex.exerciseId)?.mode === "tempo")}{st.technique ? " ⚡" : ""}</span>
                {/each}
              </div>
              {#each ex.sets as st, si}
                {#if st.technique}<p class="tq">⚡ Série {si + 1}: {techniqueText(st.technique)}</p>{/if}
              {/each}
              {#if ex.note}<p class="muted" style="font-size:13px;margin-top:6px">↳ {ex.note}</p>{/if}
            </div>
          {/each}
          {#if s.notes}<p class="note">📝 {s.notes}</p>{/if}
          <div class="row" style="margin-top:12px">
            <button class="btn sm" onclick={() => app.editSession(s)}><Icon name="edit" size={16} /> Editar</button>
            <button class="btn sm danger" onclick={() => app.deleteSession(s)}><Icon name="trash" size={16} /> Excluir</button>
          </div>
        </div>
      </details>
    {/each}
  {/each}
{/if}

<style>
  .ex { padding: 10px 0; border-top: 1px solid var(--line); }
  .ex:first-child { border: 0; padding-top: 0; }
  .tq { margin-top: 6px; font-size: 13px; color: var(--accent); }
  .note { margin-top: 10px; padding: 10px 12px; border-radius: 10px; background: var(--surface-2); font-size: 13px; border-left: 3px solid var(--accent); }
</style>
