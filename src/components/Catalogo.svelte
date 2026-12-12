<script lang="ts">
  import { app } from "../lib/app.svelte";
  import { applyOps } from "../lib/catalog";
  import { GROUP_LABEL, type Exercise, type Group } from "../lib/types";
  import Icon from "./Icon.svelte";

  const GROUPS = Object.keys(GROUP_LABEL) as Group[];
  const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  let q = $state("");
  let sel = $state<Exercise | null>(null);
  let creating = $state(false);
  let name = $state("");
  let mergeInto = $state("");
  let newName = $state("");
  let newGroup = $state<Group>("peito");
  let busy = $state(false);

  const grouped = $derived.by(() => {
    const f = norm(q.trim());
    return GROUPS.map((g) => [g, app.catalog.items.filter((e) => e.group === g && (!f || norm(e.name).includes(f)))] as const).filter(([, l]) => l.length);
  });
  const uses = (id: string) => app.useCount.get(id) ?? 0;
  const snap = () => ({ cat: $state.snapshot(app.catalog.items) as Exercise[], plans: $state.snapshot(app.plans) as never, sess: $state.snapshot(app.sessionsAll) as never });

  function open(e: Exercise) { sel = { ...e }; name = e.name; mergeInto = ""; }
  async function run(fn: () => Promise<void>, ok: string) {
    busy = true;
    try { await fn(); app.toast(ok); sel = null; creating = false; } catch (e) { app.toast((e as Error).message, "warn"); } finally { busy = false; }
  }
  const rename = () => sel && run(() => app.editExercise(sel!.id, { name: name.trim(), mode: sel!.mode }), "Exercício atualizado");
  function regroup() {
    if (!sel) return;
    const { cat, plans, sess } = snap();
    return run(() => app.commitCatalogChange(applyOps([{ op: "group", ids: [sel!.id], group: sel!.group }], cat, plans, sess)), "Grupo alterado");
  }
  function merge() {
    if (!sel || !mergeInto) return;
    const target = app.exById.get(mergeInto)!;
    const { cat, plans, sess } = snap();
    const c = applyOps([{ op: "merge", from: [sel.id], into: { id: target.id, name: target.name, group: target.group, mode: target.mode } }], cat, plans, sess);
    return run(() => app.commitCatalogChange(c), `Mesclado em ${target.name}`);
  }
  function remove() {
    if (!sel) return;
    const { cat, plans, sess } = snap();
    return run(() => app.commitCatalogChange(applyOps([{ op: "remove", ids: [sel!.id] }], cat, plans, sess)), "Exercício removido");
  }
  function create() {
    const n = newName.trim();
    if (!n) return;
    const { cat, plans, sess } = snap();
    const c = applyOps([{ op: "add", ex: { name: n, group: newGroup } }], cat, plans, sess);
    if (!c.lines.length) { app.toast("Já existe um exercício com esse nome.", "warn"); return; }
    return run(() => app.commitCatalogChange(c), "Exercício criado").then(() => (newName = ""));
  }
</script>

<div class="row" style="margin-bottom:14px">
  <input class="input grow" type="search" placeholder="Buscar exercício…" bind:value={q} />
  <button class="btn" onclick={() => (creating = true)}><Icon name="plus" size={18} /> Novo</button>
</div>

{#each grouped as [g, list] (g)}
  <p class="section-title" style="margin-top:6px">{GROUP_LABEL[g]}{g === "preparacao" ? " · fora do volume semanal" : ""}</p>
  <div class="card list" style="padding:4px 14px">
    {#each list as e (e.id)}
      <button class="item row-btn" onclick={() => open(e)}>
        <span class="grow">{e.name}{#if e.mode === "tempo"} <span class="chip">tempo</span>{/if}</span>
        <span class="num muted" style="font-size:16px">{uses(e.id) ? uses(e.id) + "×" : "—"}</span>
      </button>
    {/each}
  </div>
{/each}

{#if sel}
  {@const s = sel}
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div class="sheet-back" onclick={(ev) => ev.target === ev.currentTarget && (sel = null)}>
    <div class="sheet stack" role="dialog" aria-modal="true" aria-label="Editar exercício">
      <div class="row between"><h2 class="display" style="font-size:24px">Exercício</h2><button class="btn icon ghost" onclick={() => (sel = null)} aria-label="Fechar"><Icon name="x" /></button></div>
      <p class="muted" style="font-size:13px">Usado em {uses(s.id)} treinos.</p>
      <label class="field"><span>Nome</span><input class="input" bind:value={name} /></label>
      <label class="field"><span>Modo</span>
        <select class="input" bind:value={s.mode}><option value="reps">Repetições (com carga)</option><option value="tempo">Tempo (isometria, em segundos)</option></select>
      </label>
      <button class="btn primary block" disabled={busy || !name.trim()} onclick={rename}>Salvar nome e modo</button>

      <label class="field"><span>Grupo muscular</span>
        <select class="input" bind:value={s.group}>
          {#each GROUPS as g}<option value={g}>{GROUP_LABEL[g]}{g === "preparacao" ? " (não soma no volume)" : ""}</option>{/each}
        </select>
      </label>
      <button class="btn block" disabled={busy || s.group === app.exById.get(s.id)?.group} onclick={regroup}>Mudar de grupo</button>

      <label class="field"><span>Mesclar este exercício em…</span>
        <select class="input" bind:value={mergeInto}>
          <option value="">Escolha o exercício que fica</option>
          {#each GROUPS as g}
            <optgroup label={GROUP_LABEL[g]}>{#each app.catalog.items.filter((e) => e.group === g && e.id !== s.id) as e (e.id)}<option value={e.id}>{e.name}</option>{/each}</optgroup>
          {/each}
        </select>
      </label>
      <button class="btn block" disabled={busy || !mergeInto} onclick={merge}>Mesclar (treinos e fichas passam para o escolhido)</button>

      <button class="btn danger block" disabled={busy || uses(s.id) > 0} onclick={remove}>{uses(s.id) ? "Em uso: mescle em vez de excluir" : "Excluir exercício"}</button>
    </div>
  </div>
{/if}

{#if creating}
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div class="sheet-back" onclick={(ev) => ev.target === ev.currentTarget && (creating = false)}>
    <div class="sheet stack" role="dialog" aria-modal="true" aria-label="Novo exercício">
      <div class="row between"><h2 class="display" style="font-size:24px">Novo exercício</h2><button class="btn icon ghost" onclick={() => (creating = false)} aria-label="Fechar"><Icon name="x" /></button></div>
      <label class="field"><span>Nome</span><input class="input" bind:value={newName} /></label>
      <label class="field"><span>Grupo muscular</span>
        <select class="input" bind:value={newGroup}>{#each GROUPS as g}<option value={g}>{GROUP_LABEL[g]}</option>{/each}</select>
      </label>
      <button class="btn primary block" disabled={busy || !newName.trim()} onclick={create}>Criar</button>
    </div>
  </div>
{/if}

<style>
  .row-btn { background: none; border: 0; width: 100%; text-align: left; min-height: 48px; }
</style>
