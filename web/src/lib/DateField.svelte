<script lang="ts">
  import { exampleOf, formatDate, parseDate } from "./display";
  import type { DateOrder } from "./vault";

  let { label, value = $bindable(), order, max, name, marked, onpick }: { label: string; value: string; order: DateOrder; max?: string; name?: string; marked?: ReadonlySet<string>; onpick?: (day: string) => void } = $props();

  const uid = $props.id();
  let text = $state("");
  let invalid = $state(false);
  let open = $state(false);
  let shown = $state({ y: 2026, m: 1 });
  let focused = $state("");
  let box: HTMLElement | undefined = $state();
  let button: HTMLButtonElement | undefined = $state();

  // Show the value in the chosen format whenever it or the format changes from outside.
  $effect(() => {
    const v = value;
    const o = order;
    if (v && parseDate(text, o) !== v) {
      text = formatDate(v, o);
      invalid = false;
    }
  });

  function typed(e: Event) {
    text = (e.currentTarget as HTMLInputElement).value;
    const iso = parseDate(text, order);
    value = iso ?? "";
    if (iso) invalid = false;
  }
  function commit() {
    const iso = parseDate(text, order);
    if (iso) {
      value = iso;
      text = formatDate(iso, order);
      invalid = false;
    } else {
      value = "";
      invalid = true;
    }
  }

  const pad = (n: number) => String(n).padStart(2, "0");
  const iso = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;
  function shift(date: string, days: number): string {
    const [y, m, d] = date.split("-").map(Number) as [number, number, number];
    const t = new Date(Date.UTC(y, m - 1, d + days));
    return iso(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
  }
  function clamp(date: string): string {
    return max && date > max ? max : date;
  }
  function focusDay(date: string) {
    focused = clamp(date);
    const [y, m] = focused.split("-").map(Number) as [number, number];
    shown = { y, m };
    queueMicrotask(() => box?.querySelector<HTMLButtonElement>(`button[data-day="${focused}"]`)?.focus());
  }
  function toggle() {
    if (open) {
      open = false;
      return;
    }
    open = true;
    focusDay(value || max || iso(new Date().getFullYear(), new Date().getMonth() + 1, new Date().getDate()));
  }
  function move(by: number) {
    let y = shown.y;
    let m = shown.m + by;
    while (m < 1) { m += 12; y -= 1; }
    while (m > 12) { m -= 12; y += 1; }
    shown = { y, m };
  }
  function pick(day: string) {
    value = day;
    text = formatDate(day, order);
    invalid = false;
    open = false;
    button?.focus();
    onpick?.(day);
  }
  function keys(e: KeyboardEvent) {
    const by: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (e.key === "Escape") {
      e.preventDefault();
      open = false;
      button?.focus();
    } else if (e.key in by) {
      e.preventDefault();
      focusDay(shift(focused, by[e.key]!));
    }
  }
  function leave(e: FocusEvent) {
    if (open && !box?.contains(e.relatedTarget as Node | null)) open = false;
  }

  const weeks = $derived.by(() => {
    const first = new Date(Date.UTC(shown.y, shown.m - 1, 1));
    const lead = (first.getUTCDay() + 6) % 7;
    const count = new Date(Date.UTC(shown.y, shown.m, 0)).getUTCDate();
    const cells: (number | null)[] = [...Array(lead).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)];
    while (cells.length % 7) cells.push(null);
    return Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7));
  });
  const title = $derived(new Date(Date.UTC(shown.y, shown.m - 1, 1)).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }));
</script>

<div class="datefield" bind:this={box} onfocusout={leave}>
  <label for={uid}>{label}</label>
  <div class="datefield-row">
    <input id={uid} {name} type="text" inputmode="numeric" autocomplete="off" placeholder={exampleOf(order)} value={text} oninput={typed} onchange={commit} onblur={commit} aria-invalid={invalid} />
    <button type="button" class="quiet" bind:this={button} onclick={toggle} aria-expanded={open}>Open calendar</button>
  </div>
  {#if invalid}
    <p class="error" role="alert">Enter the date as {exampleOf(order)}.</p>
  {/if}
  {#if open}
    <div class="calendar" role="dialog" aria-label="Calendar" tabindex="-1" onkeydown={keys}>
      <div class="cal-head">
        <button type="button" class="quiet" onclick={() => move(-1)}>Previous month</button>
        <strong>{title}</strong>
        <button type="button" class="quiet" onclick={() => move(1)}>Next month</button>
      </div>
      <table>
        <thead><tr>{#each ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as d (d)}<th scope="col">{d}</th>{/each}</tr></thead>
        <tbody>
          {#each weeks as week, w (w)}
            <tr>
              {#each week as day, i (i)}
                <td>
                  {#if day}
                    {@const full = iso(shown.y, shown.m, day)}
                    <button type="button" data-day={full} data-recorded={marked?.has(full) ? "true" : undefined} aria-label={marked?.has(full) ? `${day}, recording` : undefined} class:on={full === value} class:recorded={marked?.has(full)} tabindex={full === focused ? 0 : -1} disabled={!!max && full > max} onclick={() => pick(full)}>{day}{#if marked?.has(full)}<span class="dot" aria-hidden="true">•</span>{/if}</button>
                  {/if}
                </td>
              {/each}
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
</div>

<style>
  .datefield { position: relative; display: flex; flex-direction: column; gap: 0.25rem; }
  .datefield-row { display: flex; gap: 0.5rem; align-items: center; }
  .datefield-row input { flex: 1; min-width: 0; font: inherit; font-size: 14px; min-height: 32px; padding: 0 8px; border: 1px solid var(--border, #9fbfc7); border-radius: 6px; color: var(--ink, #0b3b47); background: #fff; }
  .datefield > label { font-size: 14px; color: var(--muted, #456c77); }
  .datefield-row > button { font: inherit; font-size: 14px; min-height: 32px; padding: 0 12px; border: 1px solid var(--border, #9fbfc7); border-radius: 6px; background: transparent; color: var(--ink, #0b3b47); cursor: pointer; }
  .calendar { position: absolute; top: 100%; left: 0; z-index: 10; width: min(19rem, calc(100vw - 2rem)); padding: 0.75rem; background: var(--surface, #fff); border: 1px solid var(--line, #ccc); border-radius: 0.5rem; box-shadow: 0 4px 16px rgb(0 0 0 / 0.15); }
  .cal-head { display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem; }
  table { width: 100%; border-collapse: collapse; text-align: center; }
  th { font-weight: 500; font-size: 0.8em; padding: 0.25rem 0; }
  td button { width: 100%; min-height: 2.5rem; border: 0; background: none; border-radius: 0.4rem; cursor: pointer; }
  td button.on { background: var(--accent, #2563eb); color: #fff; }
  .dot { display: block; line-height: 0.5; font-size: 1.2em; }
  td button.recorded { font-weight: 700; }
  td button:disabled { opacity: 0.35; cursor: default; }
  .error { margin: 0; color: var(--danger, #b00020); font-size: 0.9em; }
</style>
