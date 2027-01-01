<script lang="ts">
  import type { Snippet } from "svelte";
  import type { ChartData } from "./chart";
  import { DEBT_FILL } from "./chart";
  import { formatDate } from "./display";
  import { DECIMALS, formatUnits } from "./money";
  import type { Dimension, DateOrder } from "./vault";

  interface Props {
    data: ChartData;
    dimensions: Dimension[];
    splitId: string;
    onsplit: (id: string) => void;
    currency: string;
    mark: string;
    order: DateOrder;
    /** Shown first in the row of choices. */
    lead?: Snippet;
  }
  let { data, dimensions, splitId, onsplit, currency, mark, order, lead }: Props = $props();

  let boxHeight = $state(340);
  const H = $derived(Math.max(260, boxHeight));
  const TOP = 16;
  const BOTTOM = 56;
  const LEFT = 64;
  const LABELS = 220;
  const GAP = 22;
  const DEBT_LINE = "#5f8d99";
  let width = $state(800);
  let net = $state(false);
  let idx = $state(0);

  const points = $derived(data.points);
  const bands = $derived(data.bands);
  const assetBands = $derived(bands.filter((b) => b.kind === "asset"));
  const debtBands = $derived(bands.filter((b) => b.kind === "debt"));
  const end = $derived(points[points.length - 1]);
  const at = $derived(points[Math.min(idx, points.length - 1)]);

  const plotRight = $derived(Math.max(160, width - LABELS));
  const t0 = $derived(Date.parse(points[0].date));
  const span = $derived(Date.parse(end.date) - t0);
  const x = (d: string) =>
    span > 0 ? LEFT + ((Date.parse(d) - t0) / span) * (plotRight - LEFT) : plotRight;

  const N = (v: bigint) => Number(v);
  /** Cumulative bottom and top of every band at every point. */
  const stacks = $derived.by(() => {
    const out: Record<string, { lo: number; hi: number }[]> = {};
    for (const b of bands) out[b.key] = [];
    for (const p of points) {
      let up = 0;
      for (const b of assetBands) {
        const v = N(p.values[b.key] ?? 0n);
        out[b.key].push({ lo: up, hi: up + v });
        up += v;
      }
      let down = 0;
      for (const b of debtBands) {
        const v = N(p.values[b.key] ?? 0n);
        out[b.key].push({ lo: down + v, hi: down });
        down += v;
      }
    }
    return out;
  });

  const domain = $derived.by(() => {
    if (net) {
      const v = points.map((p) => N(p.net));
      let lo = Math.min(...v);
      let hi = Math.max(...v);
      if (hi === lo) {
        lo -= 1;
        hi += 1;
      }
      const step = stepFor(lo, hi);
      return { lo: Math.floor(lo / step) * step, hi: Math.ceil(hi / step) * step };
    }
    let lo = 0;
    let hi = 0;
    for (const s of Object.values(stacks))
      for (const q of s) {
        lo = Math.min(lo, q.lo);
        hi = Math.max(hi, q.hi);
      }
    if (hi === lo) hi = lo + 1;
    return { lo: lo === 0 ? 0 : lo - (hi - lo) * 0.03, hi: hi + (hi - lo) * 0.03 };
  });
  const y = (v: number) =>
    H - BOTTOM - ((v - domain.lo) / (domain.hi - domain.lo)) * (H - BOTTOM - TOP);

  function stepFor(lo: number, hi: number): number {
    const raw = (hi - lo) / 4;
    const mag = 10 ** Math.floor(Math.log10(raw));
    return Math.max(1, [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw);
  }
  function ticks(lo: number, hi: number): number[] {
    const step = stepFor(lo, hi);
    const out: number[] = [];
    for (let t = Math.ceil(lo / step) * step; t <= hi + 1e-9; t += step)
      out.push(Math.round(t));
    return out;
  }
  const scale = $derived(ticks(domain.lo, domain.hi));
  const fmt = (n: bigint | number) =>
    formatUnits(BigInt(Math.round(Number(n))) * 10n ** BigInt(DECIMALS), mark);

  const px = (i: number) => x(points[i].date);
  function bandPath(key: string): string {
    const s = stacks[key] ?? [];
    if (!s.length) return "";
    const top = s.map((q, i) => `${px(i)},${y(q.hi)}`);
    const bottom = s.map((q, i) => `${px(i)},${y(q.lo)}`).reverse();
    if (points.length === 1) {
      return `M${LEFT},${y(s[0].hi)} L${plotRight},${y(s[0].hi)} L${plotRight},${y(s[0].lo)} L${LEFT},${y(s[0].lo)} Z`;
    }
    return `M${top.join(" L")} L${bottom.join(" L")} Z`;
  }
  const netPoints = $derived(
    points.length === 1
      ? `${LEFT},${y(N(points[0].net))} ${plotRight},${y(N(points[0].net))}`
      : points.map((p, i) => `${px(i)},${y(N(p.net))}`).join(" "),
  );

  /** Label heights: as close to their figure as possible, pushed apart. */
  const labels = $derived.by(() => {
    const want: { key: string; name: string; kind: string; figure: bigint; y: number; net: boolean }[] = [];
    if (!net) {
      for (const b of bands) {
        const q = stacks[b.key][points.length - 1];
        want.push({ key: b.key, name: b.name, kind: b.kind, figure: end.values[b.key] ?? 0n, y: y((q.lo + q.hi) / 2), net: false });
      }
    }
    want.push({ key: "net", name: "Net worth", kind: "net", figure: end.net, y: y(N(end.net)), net: true });
    want.sort((a, b) => a.y - b.y);
    const min = TOP;
    const max = H - BOTTOM;
    const pos = want.map((l) => Math.min(Math.max(l.y, min), max));
    for (let i = 1; i < pos.length; i++) pos[i] = Math.max(pos[i], pos[i - 1] + GAP);
    const over = pos[pos.length - 1] - max;
    if (over > 0) {
      for (let i = pos.length - 1; i >= 0; i--) {
        pos[i] -= over;
        if (i > 0 && pos[i - 1] <= pos[i] - GAP) {
          // the rest keeps its place once it no longer collides
          for (let j = i - 1; j >= 0; j--) pos[j] = Math.min(pos[j], pos[j + 1] - GAP);
          break;
        }
      }
    }
    return want.map((l, i) => ({ ...l, y: pos[i] }));
  });

  function near(clientX: number, el: SVGSVGElement) {
    const px0 = clientX - el.getBoundingClientRect().left;
    let best = 0;
    for (let i = 1; i < points.length; i++)
      if (Math.abs(px(i) - px0) < Math.abs(px(best) - px0)) best = i;
    idx = best;
  }
  function step(e: KeyboardEvent) {
    const last = points.length - 1;
    if (e.key === "ArrowRight") idx = Math.min(last, idx + 1);
    else if (e.key === "ArrowLeft") idx = Math.max(0, idx - 1);
    else if (e.key === "Home") idx = 0;
    else if (e.key === "End") idx = last;
    else return;
    e.preventDefault();
  }
</script>

<section class="chart" aria-label="Chart of net worth">
  <div class="controls">
    {#if lead}<div class="lead">{@render lead()}</div>{/if}
    <div class="right">
    <div role="group" aria-label="Chart" class="choice">
      <button type="button" aria-pressed={!net} onclick={() => (net = false)}>Assets and debts</button>
      <button type="button" aria-pressed={net} onclick={() => (net = true)}>Net worth only</button>
    </div>
    {#if dimensions.length}
      <label>Split by
        <select aria-label="Split by" value={splitId} onchange={(e) => onsplit(e.currentTarget.value)}>
          <option value="none">None</option>
          {#each dimensions as d (d.id)}<option value={d.id}>{d.name}</option>{/each}
        </select>
      </label>
    {/if}
    </div>
  </div>
  <div class="box" bind:clientWidth={width} bind:clientHeight={boxHeight}>
    <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
    <svg
      data-testid="chart"
      role="img"
      aria-label="Net worth chart"
      tabindex="0"
      {width}
      height={H}
      viewBox="0 0 {width} {H}"
      onkeydown={step}
      onmousemove={(e) => near(e.clientX, e.currentTarget)}
    >
      {#each scale as t (t)}
        <line x1={LEFT} x2={plotRight} y1={y(t)} y2={y(t)} stroke="#d3e2e6" />
      {/each}
      {#if !net}
        {#each bands as b (b.key)}
          {#if b.kind === "asset"}
            <path data-testid="chart-band" data-name={b.name} data-kind="asset" d={bandPath(b.key)} fill={b.colour} stroke="#ffffff" stroke-width="1" />
          {:else}
            <path data-testid="chart-band" data-name={b.name} data-kind="debt" d={bandPath(b.key)} fill={DEBT_FILL} stroke={DEBT_LINE} stroke-width="1.5" />
          {/if}
        {/each}
      {/if}
      {#if domain.lo <= 0 && domain.hi >= 0}
        <line data-testid="chart-zero-line" x1={LEFT} x2={plotRight} y1={y(0)} y2={y(0)} stroke="#0b3b47" stroke-width="1.25" />
      {/if}
      <polyline fill="none" stroke="#ffffff" stroke-width="7" stroke-linejoin="round" points={netPoints} />
      <g data-testid="chart-net-line" stroke="#04222a" stroke-width="3" stroke-linejoin="round">
        <polyline fill="none" points={netPoints} />
        <circle cx={plotRight} cy={y(N(end.net))} r="6" fill="#04222a" stroke="#ffffff" stroke-width="2" />
      </g>
      <line x1={px(Math.min(idx, points.length - 1))} x2={px(Math.min(idx, points.length - 1))} y1={TOP} y2={H - BOTTOM} stroke="#2b6b7a" stroke-width="1" stroke-dasharray="2 3" />
      {#each points as p, i (p.date)}
        <line
          data-testid={p.recorded ? "chart-mark" : undefined}
          data-date={p.recorded ? p.date : undefined}
          x1={px(i)} x2={px(i)} y1={H - BOTTOM + 14} y2={H - BOTTOM + 21}
          stroke="#456c77" stroke-width="1.5"
        />
      {/each}
      {#if points.length > 1}
        <text data-testid="chart-date" x={px(0)} y={H - 12} text-anchor="start" font-size="13" fill="#456c77">{formatDate(points[0].date, order)}</text>
      {/if}
      <text data-testid="chart-date" x={plotRight} y={H - 12} text-anchor="end" font-size="13" fill="#456c77">{formatDate(end.date, order)}</text>
    </svg>
    {#each scale as t (t)}
      <div class="scale" data-testid="chart-scale" style="left:{LEFT - 8}px;top:{y(t)}px">{fmt(t)}</div>
    {/each}
    {#each labels as l (l.key)}
      <div
        class="label"
        class:strong={l.net}
        data-testid={l.net ? "chart-label-net-worth" : "chart-label"}
        data-name={l.net ? undefined : l.name}
        data-kind={l.net ? undefined : l.kind}
        style="left:{plotRight + 16}px;top:{l.y}px"
      >{l.name} {fmt(l.figure)} {currency}</div>
    {/each}
  </div>
  <p data-testid="chart-readout" aria-live="polite">
    {formatDate(at.date, order)}:
    {#each bands as b, i (b.key)}{i ? ", " : " "}{b.name} {fmt(at.values[b.key] ?? 0n)}{/each}{bands.length ? ", " : " "}Net worth {fmt(at.net)}
  </p>
  <details>
    <summary>Show as table</summary>
    <table data-testid="chart-table">
      <thead>
        <tr><th>Date</th>{#each bands as b (b.key)}<th>{b.name}</th>{/each}<th>Net worth</th></tr>
      </thead>
      <tbody>
        {#each points as p (p.date)}
          <tr>
            <td>{formatDate(p.date, order)}</td>
            {#each bands as b (b.key)}<td class="fig">{fmt(p.values[b.key] ?? 0n)}</td>{/each}
            <td class="fig">{fmt(p.net)}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </details>
</section>

<style>
  .chart {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
  }
  .controls {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 10px 16px;
    margin-bottom: 12px;
  }
  .right {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px 16px;
  }
  .lead {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px 16px;
  }
  .lead :global(.period),
  .lead :global(.range) {
    margin: 0;
  }
  label {
    display: flex;
    align-items: center;
    gap: 8px;
    color: #456c77;
    font-size: 14px;
  }
  .choice {
    display: flex;
    border: 1px solid #9fbfc7;
    border-radius: 8px;
    overflow: hidden;
  }
  .choice button {
    border: 0;
    background: transparent;
    color: #0b3b47;
    min-height: 32px;
    padding: 0 12px;
    font-size: 14px;
    cursor: pointer;
  }
  .choice button[aria-pressed="true"] {
    background: #0b3b47;
    color: #fff;
    font-weight: 500;
  }
  .box {
    position: relative;
    width: 100%;
    flex: 1 1 0;
    min-height: 260px;
  }
  @media (pointer: coarse) {
    .choice button {
      min-height: 44px;
    }
  }
  svg {
    display: block;
    max-width: 100%;
  }
  .label {
    position: absolute;
    transform: translateY(-50%);
    font-size: 15px;
    line-height: 20px;
    white-space: nowrap;
    color: #0b3b47;
  }
  .scale {
    position: absolute;
    transform: translate(-100%, -50%);
    font-size: 13px;
    line-height: 16px;
    white-space: nowrap;
    color: #456c77;
  }
  .strong {
    font-weight: 700;
  }
  summary {
    cursor: pointer;
    min-height: 32px;
    display: flex;
    align-items: center;
    text-decoration: underline;
    text-underline-offset: 3px;
  }
</style>
