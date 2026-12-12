<script lang="ts">
  import { GROUP_LABEL, type Group } from "../lib/types";
  let { done, targets }: { done: Partial<Record<Group, number>>; targets: Partial<Record<Group, number>> } = $props();
  const rows = $derived(
    (Object.keys(targets) as Group[])
      .map((g) => ({ g, n: done[g] ?? 0, t: targets[g] ?? 0 }))
      .filter((r) => r.t > 0),
  );
</script>

<div class="vol">
  {#each rows as r (r.g)}
    <div class="r">
      <span class="l">{GROUP_LABEL[r.g]}</span>
      <div class="bar" role="img" aria-label="{GROUP_LABEL[r.g]}: {r.n} de {r.t} séries"><i style="width:{Math.min(100, (r.n / r.t) * 100)}%; background:{r.n >= r.t ? 'var(--ok)' : 'var(--accent)'}"></i></div>
      <span class="num v" class:hit={r.n >= r.t}>{r.n}<small>/{r.t}</small></span>
    </div>
  {/each}
</div>

<style>
  .vol { display: flex; flex-direction: column; gap: 9px; }
  .r { display: grid; grid-template-columns: 92px 1fr 52px; align-items: center; gap: 10px; font-size: 13px; }
  .l { color: var(--muted); }
  .v { text-align: right; font-size: 18px; font-weight: 700; }
  .v.hit { color: var(--ok); }
  small { color: var(--muted); font-size: 12px; font-weight: 600; }
</style>
