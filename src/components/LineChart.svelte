<script lang="ts">
  import { fmtNum, fmtShort } from "../lib/util";

  interface Pt { date: string; value: number; label?: string }
  let { points, unit }: { points: Pt[]; unit: string } = $props();

  const W = 640, H = 240, L = 44, R = 14, T = 16, B = 30;
  let active = $state<number | null>(null);

  const scale = $derived.by(() => {
    const vs = points.map((p) => p.value);
    let lo = Math.min(...vs), hi = Math.max(...vs);
    if (lo === hi) { lo -= 1; hi += 1; }
    const pad = (hi - lo) * 0.15;
    lo = Math.max(0, lo - pad); hi += pad;
    const ts = points.map((p) => new Date(p.date).getTime());
    const t0 = Math.min(...ts), t1 = Math.max(...ts);
    const x = (i: number) => (t1 === t0 ? (L + W - R) / 2 : L + ((ts[i] - t0) / (t1 - t0)) * (W - L - R));
    const y = (v: number) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
    const ticks = [0, 1, 2, 3].map((k) => lo + ((hi - lo) * k) / 3);
    return { x, y, ticks };
  });
  const path = $derived(points.map((p, i) => `${i ? "L" : "M"}${scale.x(i).toFixed(1)},${scale.y(p.value).toFixed(1)}`).join(" "));
  const area = $derived(points.length > 1 ? `${path} L${scale.x(points.length - 1).toFixed(1)},${H - B} L${scale.x(0).toFixed(1)},${H - B} Z` : "");

  function onMove(e: PointerEvent) {
    const r = (e.currentTarget as SVGElement).getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    let best = 0, d = Infinity;
    points.forEach((_, i) => { const dd = Math.abs(scale.x(i) - px); if (dd < d) { d = dd; best = i; } });
    active = best;
  }
  const shown = $derived(active ?? points.length - 1);
</script>

{#if points.length === 0}
  <p class="empty">Sem dados suficientes ainda.</p>
{:else}
  <div class="wrap">
    <div class="readout">
      <span class="num big">{fmtNum(points[shown].value)}<small>{unit}</small></span>
      <span class="muted">{fmtShort(points[shown].date)}{points[shown].label ? " · " + points[shown].label : ""}</span>
    </div>
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <svg viewBox="0 0 {W} {H}" role="img" aria-label="Evolução ao longo do tempo" onpointermove={onMove} onpointerleave={() => (active = null)}>
      <defs>
        <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="var(--accent)" stop-opacity="0.28" />
          <stop offset="1" stop-color="var(--accent)" stop-opacity="0" />
        </linearGradient>
      </defs>
      {#each scale.ticks as t}
        <line x1={L} x2={W - R} y1={scale.y(t)} y2={scale.y(t)} stroke="var(--line)" stroke-dasharray="3 5" />
        <text x={L - 8} y={scale.y(t) + 4} text-anchor="end" class="tick">{fmtNum(t, 0)}</text>
      {/each}
      {#if area}<path d={area} fill="url(#fill)" />{/if}
      <path d={path} fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" />
      {#each points as p, i}
        <circle cx={scale.x(i)} cy={scale.y(p.value)} r={i === shown ? 6 : 3.5} fill={i === shown ? "var(--accent)" : "var(--surface)"} stroke="var(--accent)" stroke-width="2" />
      {/each}
      <text x={L} y={H - 8} class="tick">{fmtShort(points[0].date)}</text>
      <text x={W - R} y={H - 8} text-anchor="end" class="tick">{fmtShort(points[points.length - 1].date)}</text>
    </svg>
  </div>
{/if}

<style>
  .wrap { display: flex; flex-direction: column; gap: 6px; }
  .readout { display: flex; align-items: baseline; gap: 10px; }
  .big { font-size: 38px; font-weight: 700; line-height: 1; }
  small { font-size: 16px; margin-left: 3px; color: var(--muted); }
  svg { width: 100%; height: auto; touch-action: pan-y; }
  .tick { font-size: 11px; fill: var(--muted); font-family: var(--font-body); }
</style>
