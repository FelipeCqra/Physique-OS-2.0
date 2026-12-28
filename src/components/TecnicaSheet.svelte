<script lang="ts">
  import { app } from "../lib/app.svelte";
  import { GROUP_LABEL, TECHNIQUE_LABEL, type DropStep, type Group, type Technique } from "../lib/types";
  import Icon from "./Icon.svelte";

  let { initial, onsave, onclose }: { initial: Technique | undefined; onsave: (t: Technique | undefined) => void; onclose: () => void } = $props();

  type Kind = "none" | Technique["kind"];
  // svelte-ignore state_referenced_locally
  const i0 = initial; // só o valor inicial importa: o formulário trabalha numa cópia
  let kind = $state<Kind>(i0?.kind ?? "none");
  let blocks = $state<(number | null)[]>(i0?.kind === "restpause" ? [...i0.blocks] : [null, null]);
  let bi = $state({
    exerciseId: i0?.kind === "biset" ? i0.exerciseId : "",
    plates: i0?.kind === "biset" ? i0.plates ?? null : null,
    load: i0?.kind === "biset" ? i0.load ?? null : null,
    reps: i0?.kind === "biset" ? i0.reps ?? null : null,
  });
  let drops = $state<DropStep[]>(i0?.kind === "drop" ? i0.drops.map((d) => ({ ...d })) : [{}, {}]);
  let error = $state("");

  const groups = $derived.by(() => {
    const m = new Map<Group, typeof app.catalog.items>();
    for (const e of app.catalog.items) (m.get(e.group) ?? m.set(e.group, []).get(e.group)!).push(e);
    return [...m.entries()];
  });
  const setCount = (arr: unknown[], n: number, make: () => unknown) => {
    n = Math.max(1, Math.min(8, n));
    while (arr.length < n) arr.push(make());
    arr.length = n;
  };

  function save() {
    error = "";
    if (kind === "none") { onsave(undefined); return; }
    if (kind === "restpause") {
      const b = blocks.filter((x): x is number => !!x && x > 0);
      if (!b.length) { error = "Informe as repetições de ao menos um bloco."; return; }
      onsave({ kind, blocks: b });
    } else if (kind === "biset") {
      const ex = app.exById.get(bi.exerciseId);
      if (!ex) { error = "Escolha o exercício conjugado."; return; }
      onsave({ kind, exerciseId: ex.id, name: ex.name, plates: bi.plates, load: bi.load, reps: bi.reps });
    } else {
      const d = drops.filter((x) => x.load || x.plates || x.reps).map((x) => ({ plates: x.plates ?? null, load: x.load ?? null, reps: x.reps ?? null }));
      if (!d.length) { error = "Informe a carga (ou placas) de ao menos um drop."; return; }
      onsave({ kind, drops: d });
    }
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="sheet-back" onclick={(e) => e.target === e.currentTarget && onclose()}>
  <div class="sheet stack" role="dialog" aria-modal="true" aria-label="Técnica avançada">
    <div class="row between"><h2 class="display" style="font-size:26px">Técnica avançada</h2><button class="btn icon ghost" onclick={onclose} aria-label="Fechar"><Icon name="x" /></button></div>

    <div class="seg" role="radiogroup" aria-label="Técnica">
      {#each [["none", "Nenhuma"], ["restpause", "Rest-pause"], ["biset", "Bi-set"], ["drop", "Drop set"]] as [v, l]}
        <button role="radio" aria-checked={kind === v} class:on={kind === v} onclick={() => (kind = v as Kind)}>{l}</button>
      {/each}
    </div>

    {#if kind === "restpause"}
      <p class="muted" style="font-size:13px">A série principal é a linha do treino. Aqui entram os blocos de rest-pause feitos depois dela.</p>
      <div class="row between">
        <span>Blocos de rest-pause</span>
        <div class="row" style="gap:2px">
          <button class="btn icon sm" onclick={() => setCount(blocks, blocks.length - 1, () => null)} aria-label="Menos um bloco">−</button>
          <span class="num cnt">{blocks.length}</span>
          <button class="btn icon sm" onclick={() => setCount(blocks, blocks.length + 1, () => null)} aria-label="Mais um bloco">+</button>
        </div>
      </div>
      <div class="grid">
        {#each blocks as _b, i}
          <label class="field"><span>Reps bloco {i + 1}</span><input class="input num" type="number" inputmode="numeric" min="0" bind:value={blocks[i]} /></label>
        {/each}
      </div>
    {:else if kind === "biset"}
      <label class="field"><span>Exercício conjugado</span>
        <select class="input" bind:value={bi.exerciseId}>
          <option value="">Escolha…</option>
          {#each groups as [g, list]}<optgroup label={GROUP_LABEL[g]}>{#each list as e (e.id)}<option value={e.id}>{e.name}</option>{/each}</optgroup>{/each}
        </select>
      </label>
      <div class="grid3">
        <label class="field"><span>Placas</span><input class="input num" type="number" inputmode="numeric" min="0" bind:value={bi.plates} /></label>
        <label class="field"><span>kg</span><input class="input num" type="number" inputmode="decimal" min="0" step="0.5" bind:value={bi.load} /></label>
        <label class="field"><span>Reps</span><input class="input num" type="number" inputmode="numeric" min="0" bind:value={bi.reps} /></label>
      </div>
    {:else if kind === "drop"}
      <p class="muted" style="font-size:13px">A carga da linha do treino é a inicial. Aqui entram as cargas de cada drop.</p>
      <div class="row between">
        <span>Número de drops</span>
        <div class="row" style="gap:2px">
          <button class="btn icon sm" onclick={() => setCount(drops, drops.length - 1, () => ({}))} aria-label="Menos um drop">−</button>
          <span class="num cnt">{drops.length}</span>
          <button class="btn icon sm" onclick={() => setCount(drops, drops.length + 1, () => ({}))} aria-label="Mais um drop">+</button>
        </div>
      </div>
      {#each drops as d, i}
        <div class="grid3">
          <label class="field"><span>Drop {i + 1} · pl.</span><input class="input num" type="number" inputmode="numeric" min="0" bind:value={d.plates} /></label>
          <label class="field"><span>kg</span><input class="input num" type="number" inputmode="decimal" min="0" step="0.5" bind:value={d.load} /></label>
          <label class="field"><span>Reps</span><input class="input num" type="number" inputmode="numeric" min="0" bind:value={d.reps} /></label>
        </div>
      {/each}
    {:else}
      <p class="muted" style="font-size:13px">Salvar assim remove a técnica desta série.</p>
    {/if}

    {#if error}<p style="color:var(--danger);font-size:13px" role="alert">{error}</p>{/if}
    <button class="btn primary block" onclick={save}>{kind === "none" ? (initial ? "Remover técnica" : "Fechar") : "Salvar técnica"}</button>
  </div>
</div>

<style>
  .seg { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; padding: 4px; background: var(--surface-2); border-radius: 12px; }
  .seg button { min-height: 40px; border: 0; border-radius: 9px; background: none; font-weight: 650; font-size: 12.5px; color: var(--muted); }
  .seg button.on { background: var(--accent); color: var(--accent-ink); }
  .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .grid3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .input.num { text-align: center; font-size: 20px; font-weight: 600; }
  .cnt { width: 34px; text-align: center; font-size: 22px; font-weight: 700; }
</style>
