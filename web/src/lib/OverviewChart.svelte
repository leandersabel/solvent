<script lang="ts">
  import type { OverviewPoint } from "./chart";
  import { formatDate } from "./display";
  import { DECIMALS, formatUnits } from "./money";
  import type { DateOrder } from "./vault";

  interface Props {
    points: OverviewPoint[];
    currency: string;
    mark: string;
    order: DateOrder;
    open: () => void;
  }
  let { points, currency, mark, order, open }: Props = $props();

  const TOP = 14;
  const BOTTOM = 52;
  const LABELS = 200;
  const GAP = 24;
  const SIDE = 8;
  let width = $state(800);
  let boxH = $state(300);
  const H = $derived(Math.max(240, boxH));

  const plotRight = $derived(Math.max(120, width - LABELS));
  const lo = $derived(Math.min(0, ...points.map((p) => Number(p.debts))));
  const hi = $derived(Math.max(0, ...points.map((p) => Number(p.assets))));
  const t0 = $derived(Date.parse(points[0].date));
  const span = $derived(Date.parse(points[points.length - 1].date) - t0);
  const x = (d: string) =>
    span > 0 ? SIDE + ((Date.parse(d) - t0) / span) * (plotRight - SIDE) : plotRight;
  const y = (v: number) => {
    const top = TOP;
    const bottom = H - BOTTOM;
    return hi === lo ? bottom : bottom - ((v - lo) / (hi - lo)) * (bottom - top);
  };
  const zero = $derived(y(0));

  /** The columns drawn. A single date is drawn as a flat stretch. */
  const cols = $derived(
    points.length === 1
      ? [
          { x: SIDE, p: points[0] },
          { x: plotRight, p: points[0] },
        ]
      : points.map((p) => ({ x: x(p.date), p })),
  );

  /** An area between the zero line and a series. Each run of non-zero points ends with the zero point that follows it. A run that would have no width starts with the zero point before it. */
  function area(value: (p: OverviewPoint) => bigint): string {
    const parts: string[] = [];
    let i = 0;
    while (i < cols.length) {
      if (value(cols[i].p) === 0n) {
        i++;
        continue;
      }
      let j = i;
      while (j + 1 < cols.length && value(cols[j + 1].p) !== 0n) j++;
      const end = Math.min(j + 1, cols.length - 1);
      const start = end === i && i > 0 ? i - 1 : i;
      const run = cols.slice(start, end + 1);
      parts.push(
        `M${run[0].x},${zero} ` +
          run.map((c) => `L${c.x},${y(Number(value(c.p)))}`).join(" ") +
          ` L${run[run.length - 1].x},${zero} Z`,
      );
      i = j + 1;
    }
    return parts.join(" ");
  }
  const assetsPath = $derived(area((p) => p.assets));
  const debtsPath = $derived(area((p) => p.debts));
  const netPoints = $derived(
    cols.map((c) => `${c.x},${y(Number(c.p.net))}`).join(" "),
  );
  const end = $derived(points[points.length - 1]);

  const scaled = (n: bigint) => formatUnits(n * 10n ** BigInt(DECIMALS), mark);

  /** Label heights: as close to their figure as possible, pushed apart. */
  const labels = $derived.by(() => {
    const want = [
      { key: "assets", name: "Assets", figure: end.assets, y: y(Number(end.assets)) },
      { key: "net-worth", name: "Net worth", figure: end.net, y: y(Number(end.net)) },
      { key: "debts", name: "Debts", figure: end.debts, y: y(Number(end.debts)) },
    ];
    want.sort((a, b) => a.y - b.y);
    const min = TOP;
    const max = H - BOTTOM;
    let pos = want.map((l) => Math.min(Math.max(l.y, min), max));
    for (let i = 1; i < pos.length; i++) pos[i] = Math.max(pos[i], pos[i - 1] + GAP);
    const over = pos[pos.length - 1] - max;
    if (over > 0) {
      pos[pos.length - 1] -= over;
      for (let i = pos.length - 2; i >= 0; i--) pos[i] = Math.min(pos[i], pos[i + 1] - GAP);
    }
    const rank = ["assets", "net-worth", "debts"];
    return want
      .map((l, i) => ({ ...l, y: pos[i] }))
      .sort((a, b) => rank.indexOf(a.key) - rank.indexOf(b.key));
  });

  /** The dates written out: the first, the last and as many between as fit. */
  const written = $derived.by(() => {
    const MIN = 96;
    const dates: string[] = [];
    if (points.length === 1) return [points[0].date];
    const lastX = x(end.date);
    let from = x(points[0].date);
    dates.push(points[0].date);
    for (const p of points.slice(1, -1)) {
      if (x(p.date) - from >= MIN && lastX - x(p.date) >= MIN) {
        dates.push(p.date);
        from = x(p.date);
      }
    }
    dates.push(end.date);
    return dates;
  });
  const anchor = (d: string) =>
    d === points[0].date && points.length > 1 ? "start" : d === end.date ? "end" : "middle";
</script>

<a
  href="#/over-time"
  class="chart-link"
  data-testid="overview-chart"
  aria-label="Open net worth over time"
  onclick={(e) => {
    e.preventDefault();
    open();
  }}
>
  <div class="box" bind:clientWidth={width} bind:clientHeight={boxH}>
    <svg
      data-testid="chart"
      role="img"
      aria-label="Assets above zero, debts below zero and the net worth as a line"
      {width}
      height={H}
      viewBox="0 0 {width} {H}"
    >
      {#if assetsPath}
        <path data-testid="chart-assets-area" d={assetsPath} fill="#a5d0d8" fill-opacity="0.6" />
      {/if}
      {#if debtsPath}
        <path data-testid="chart-debts-area" d={debtsPath} fill="#ffffff" stroke="#5f8d99" stroke-width="1.5" />
      {/if}
      <line data-testid="chart-zero-line" x1={SIDE} x2={plotRight} y1={zero} y2={zero} stroke="#0b3b47" stroke-width="1.25" />
      <g data-testid="chart-net-line" stroke="#04222a" stroke-width="3" stroke-linejoin="round"><polyline fill="none" points={netPoints} />
      <circle data-testid="chart-end-dot" cx={cols[cols.length - 1].x} cy={y(Number(end.net))} r="6" fill="#04222a" stroke="#ffffff" stroke-width="2" /></g>
      {#each points as p (p.date)}
        <line
          data-testid={p.recorded ? "chart-mark" : undefined}
          data-date={p.recorded ? p.date : undefined}
          x1={x(p.date)} x2={x(p.date)} y1={H - BOTTOM + 14} y2={H - BOTTOM + 21}
          stroke="#456c77" stroke-width="1.5"
        />
      {/each}
    </svg>
    {#each labels as l (l.key)}
      <div
        class="label"
        class:strong={l.key === "net-worth"}
        data-testid="chart-label-{l.key}"
        style="left:{plotRight + 16}px;top:{l.y}px"
      >{l.name} {scaled(l.figure)} {currency}</div>
    {/each}
    {#each written as d (d)}
      <div
        class="date {anchor(d)}"
        data-testid="chart-date"
        style="left:{x(d)}px;top:{H - 24}px"
      >{formatDate(d, order)}</div>
    {/each}
  </div>
</a>

<style>
  .chart-link {
    display: block;
    color: inherit;
    height: 100%;
    min-height: 240px;
  }
  .box {
    position: relative;
    width: 100%;
    height: 100%;
    min-height: 240px;
    overflow: hidden;
  }
  .label {
    position: absolute;
    transform: translateY(-50%);
    font-size: 14px;
    line-height: 20px;
    white-space: nowrap;
    color: #0b3b47;
  }
  .strong {
    font-weight: 700;
  }
  .date {
    position: absolute;
    font-size: 13px;
    line-height: 18px;
    white-space: nowrap;
    color: #456c77;
  }
  .date.middle {
    transform: translateX(-50%);
  }
  .date.end {
    transform: translateX(-100%);
  }
  svg {
    display: block;
    max-width: 100%;
  }
</style>
