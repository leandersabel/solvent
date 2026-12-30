<script lang="ts">
  import { onMount } from "svelte";
  import { SvelteSet } from "svelte/reactivity";
  import { ApiError, api, type OpenInvite, type AccountRow } from "./lib/api";
  import { groupAssets, sheet, worth } from "./lib/balance";
  import { chartData, hasValues, overviewData } from "./lib/chart";
  import OverviewChart from "./lib/OverviewChart.svelte";
  import { changeOver, monthsBack, netWorthOn, periodDates, type PeriodKind } from "./lib/period";
  import { DECIMALS, format, formatUnits, parseRate, parseValue } from "./lib/money";
  import { age, formatDate } from "./lib/display";
  import { marketRate, type Market } from "./lib/rates";
  import { CURRENCIES, METALS, NAMED, hasMarket, unitCode, unitLabel } from "./lib/units";
  import { passwordProblem } from "./lib/password";
  import { RestoreError, makeBackup, restoreBackup } from "./lib/backup";
  import {
    addCategory,
    addDimension,
    categoryOf,
    deleteCategory,
    deleteDimension,
    fileHolding,
    renameCategory,
    renameDimension,
    type Category,
    type Dimension,
    addHolding,
    changePassword,
    deleteAccount,
    archiveHolding,
    correctValue,
    createAdmin,
    createVault,
    deleteHolding,
    inMain,
    lastValue,
    lock,
    lockOnLeave,
    openVault,
    recordValues,
    removeValue,
    recordedRate,
    renameHolding,
    saveRates,
    stashDraft,
    takeDraft,
    unitOf,
    type Holding,
    type Value,
    type Vault,
    saveFormats,
    type Formats,
  } from "./lib/vault";

  const IDLE_MS = 5 * 60 * 1000;
  const USE_EVENTS = ["keydown", "pointerdown", "touchstart", "scroll", "input"];
  let idleTimer: ReturnType<typeof setTimeout> | undefined;

  type View = "loading" | "invalid" | "create" | "create-admin" | "signin" | "vault" | "admin";
  let view = $state<View>("loading");
  let token = "";
  let vault = $state<Vault | null>(null);
  let problems = $state<string[]>([]);
  /** Which part of Settings the problems belong to. */
  let problemsIn = $state<"dimensions" | "other">("other");
  let busy = $state(false);

  let username = $state("");
  let password = $state("");
  let currency = $state("CHF");
  let understood = $state(false);

  let openInvites = $state<OpenInvite[]>([]);
  let newLink = $state("");
  let accounts = $state<AccountRow[]>([]);
  let removing = $state<string | null>(null);

  let name = $state("");
  let value = $state("");
  let date = $state(today());

  let unitPick = $state<string | null>(null);
  let unitName = $state("");
  let addRate = $state("");
  let addTouched = false;
  let addKey = "";
  let upRates = $state<Record<string, string>>({});
  let upTouched: Record<string, boolean> = {};
  let upKey = "";
  let corrRate = $state("");
  let markets = $state<Record<string, Market | "failed">>({});
  const asked = new SvelteSet<string>();

  type Screen = "overview" | "holdings" | "over-time" | "settings" | "update" | "add" | "holding";
  const ADDRESS: Record<Screen, string> = {
    overview: "#/overview",
    holdings: "#/holdings",
    "over-time": "#/over-time",
    settings: "#/settings",
    update: "#/update",
    add: "#/add",
    holding: "#/holding",
  };
  let screen = $state<Screen>("overview");
  let depth = 0;
  let cameFrom = $state<Screen | null>(null);
  const updating = $derived(screen === "update");
  const MENU: [Screen, string][] = [
    ["overview", "Overview"],
    ["holdings", "Holdings"],
    ["over-time", "Over time"],
    ["settings", "Settings"],
  ];
  let upDate = $state(today());
  let upValues = $state<Record<string, string>>({});
  let openId = $state<string | null>(null);
  let correcting = $state<string | null>(null);
  let correction = $state("");
  let renaming = $state(false);
  let newName = $state("");
  let confirmDelete = $state(false);
  let dimName = $state("");
  let catNames = $state<Record<string, string>>({});
  let renamingDim = $state<string | null>(null);
  let renamingCat = $state<string | null>(null);
  let editName = $state("");
  let deletingDim = $state<string | null>(null);
  let currentPw = $state("");
  let newPw = $state("");
  let changed = $state(false);
  let restored = $state(false);
  let backupFile = $state<File | null>(null);
  let backupPw = $state("");
  let deletingAccount = $state(false);
  let deletePw = $state("");

  const active = $derived((vault?.holdings ?? []).filter((h) => !h.archived));
  const archived = $derived((vault?.holdings ?? []).filter((h) => h.archived));
  const selected = $derived(vault?.holdings.find((h) => h.id === openId));

  const addUnit = $derived(unitPick === "other" ? NAMED + unitName.trim() : (unitPick ?? vault?.currency ?? ""));
  /** The units outside the main currency that the update form needs rates for. */
  const upUnits = $derived.by(() => {
    const main = vault?.currency;
    const found = new SvelteSet<string>();
    for (const h of active) {
      const u = vault ? unitOf(vault, h) : "";
      if (u !== main) found.add(u);
    }
    return [...found];
  });
  const correctingValue = $derived(selected?.values.find((v) => v.id === correcting));

  function validDate(d: string): boolean {
    return /^\d{4}-\d{2}-\d{2}$/.test(d) && d <= today();
  }

  function forgetMarkets() {
    markets = {};
    asked.clear();
  }

  /** Drops what is known about a date, so the next form that needs it asks again. */
  function forgetMarket(date: string) {
    asked.delete(date);
    delete markets[date];
  }

  /** Asks the server for the market rates of a date, once. Nothing but the date is sent. */
  async function ensureMarket(date: string) {
    if (asked.has(date)) return;
    asked.add(date);
    try {
      const table = await api.rates(date);
      markets[date] = table;
    } catch {
      markets[date] = "failed";
    }
  }

  function market(unit: string, date: string): { rate: string; day: string } | null {
    const table = markets[date];
    if (!vault || !table || table === "failed" || !hasMarket(unit) || unit === vault.currency) return null;
    return marketRate(table, vault.currency, unit, 12);
  }

  function failed(unit: string, date: string): boolean {
    return markets[date] === "failed" && !!vault && unit !== vault.currency && hasMarket(unit);
  }

  $effect(() => {
    if (vault && view === "vault" && screen === "add" && addUnit !== vault.currency && hasMarket(addUnit) && validDate(date))
      void ensureMarket(date);
  });
  $effect(() => {
    if (updating && upUnits.some(hasMarket) && validDate(upDate)) void ensureMarket(upDate);
  });
  $effect(() => {
    const v = correctingValue;
    if (v && selected && vault && hasMarket(unitOf(vault, selected)) && unitOf(vault, selected) !== vault.currency)
      void ensureMarket(v.date);
  });
  $effect(() => {
    if (!vault) return;
    const key = `${addUnit}|${date}`;
    if (key !== addKey) {
      addKey = key;
      addTouched = false;
    }
    const proposal = recordedRate(vault, addUnit, date)?.rate ?? market(addUnit, date)?.rate ?? "";
    if (!addTouched) addRate = proposal;
  });
  $effect(() => {
    if (!vault || !updating) return;
    const key = upDate;
    if (key !== upKey) {
      upKey = key;
      upTouched = {};
    }
    for (const u of upUnits) {
      if (upTouched[u]) continue;
      upRates[u] = recordedRate(vault, u, upDate)?.rate ?? market(u, upDate)?.rate ?? "";
    }
  });

  function resetScreens() {
    upValues = {};
    upRates = {};
    upTouched = {};
    upKey = "";
    upDate = today();
    openId = null;
    screen = "overview";
    correcting = null;
    renaming = false;
    confirmDelete = false;
    renamingDim = renamingCat = deletingDim = null;
    dimName = editName = "";
    catNames = {};
    currentPw = newPw = deletePw = "";
    changed = false;
    restored = false;
    backupFile = null;
    backupPw = "";
    deletingAccount = false;
    problems = [];
  }

  /** Clears what belongs to the screen being left, so the next one starts clean. */
  function clearForms() {
    upValues = {};
    upRates = {};
    upTouched = {};
    upKey = "";
    upDate = today();
    correcting = null;
    renaming = false;
    confirmDelete = false;
    renamingDim = renamingCat = deletingDim = null;
    dimName = editName = "";
    catNames = {};
    currentPw = newPw = deletePw = "";
    changed = restored = false;
    deletingAccount = false;
    problems = [];
    problemsIn = "other";
  }

  /** Shows a screen. The address holds only the screen's fixed name, never anything of the vault. */
  function go(next: Screen, id: string | null = null, replace = false) {
    clearForms();
    const from = screen;
    openId = id;
    screen = next;
    if (replace) history.replaceState({ screen: next, id, depth, from: cameFrom }, "", ADDRESS[next]);
    else {
      depth += 1;
      cameFrom = from;
      history.pushState({ screen: next, id, depth, from }, "", ADDRESS[next]);
    }
  }

  /** The screen's own way back: to the screen the user came from, or to the given one when there is none. */
  function back(fallback: Screen = "holdings") {
    go(cameFrom ?? fallback);
  }

  /** Leaves a screen for the given one. */
  function leaveTo(target: Screen) {
    go(target);
  }

  function onPop(event: PopStateEvent) {
    const st = event.state as { screen?: Screen; id?: string | null; depth?: number; from?: Screen | null } | null;
    if (!vault || !st?.screen) return;
    clearForms();
    screen = st.screen;
    openId = st.id ?? null;
    depth = st.depth ?? 0;
    cameFrom = st.from ?? null;
  }

  async function downloadBackup() {
    problemsIn = "other";
    if (!vault) return;
    busy = true;
    problems = [];
    restored = changed = false;
    try {
      const file = await makeBackup(vault);
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(file)], { type: "application/json" }),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = `solvent-backup-${today()}.json`;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      problems = ["The backup could not be made. Check the connection and try again."];
    } finally {
      busy = false;
    }
  }

  async function restoreFromFile(event: SubmitEvent) {
    problemsIn = "other";
    event.preventDefault();
    if (!vault) return;
    problems = [];
    restored = changed = false;
    if (!backupFile) {
      problems = ["Choose the backup file to restore."];
      return;
    }
    busy = true;
    try {
      vault = await restoreBackup(vault, await backupFile.text(), backupPw);
      forgetMarkets();
      backupFile = null;
      backupPw = "";
      restored = true;
    } catch (e) {
      const failure = e instanceof RestoreError ? e.failure : null;
      problems = [
        failure === "not_a_backup"
          ? "This file is not a backup."
          : failure === "newer_version"
            ? "This backup comes from a newer version of Solvent. Update Solvent to restore it."
            : failure === "wrong_password"
              ? "This password does not open the backup."
              : failure === "damaged"
                ? "The backup is damaged and cannot be restored."
                : "The backup was not restored. Check the connection and try again.",
      ];
    } finally {
      busy = false;
    }
  }

  function today(): string {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  async function openInvite(): Promise<boolean> {
    const match = /^#\/invite\/([\w-]+)$/.exec(location.hash);
    if (!match) return false;
    token = match[1]!;
    history.replaceState(null, "", location.pathname);
    const kind = await api.inviteKind(token).catch(() => null);
    view = kind === "user" ? "create" : kind === "admin" ? "create-admin" : "invalid";
    problems = [];
    return true;
  }

  onMount(async () => {
    if (!(await openInvite())) view = "signin";
  });

  /** An invite link followed in an open page shows its screen, unless a vault is open. */
  function onHashChange() {
    if (!vault && view !== "loading" && view !== "admin") void openInvite();
  }

  function restartIdle() {
    clearTimeout(idleTimer);
    if (vault) idleTimer = setTimeout(() => void lockVault(), IDLE_MS);
  }

  $effect(() => {
    if (!vault) return;
    restartIdle();
    const leave = () => {
      lockOnLeave();
      forgetMarkets();
      vault = null;
      name = value = "";
      resetScreens();
    };
    for (const e of USE_EVENTS) addEventListener(e, restartIdle, { capture: true, passive: true });
    addEventListener("pagehide", leave);
    return () => {
      clearTimeout(idleTimer);
      for (const e of USE_EVENTS) removeEventListener(e, restartIdle, { capture: true });
      removeEventListener("pagehide", leave);
    };
  });

  async function guarded(work: () => Promise<void>) {
    busy = true;
    problems = [];
    try {
      await work();
    } catch (e) {
      problems = [message(e)];
    } finally {
      busy = false;
    }
  }

  function message(e: unknown): string {
    if (e instanceof ApiError) {
      if (e.code === "username_taken") return "That username is taken.";
      if (e.code === "invalid_invite") return "This link is not valid.";
      if (e.status === 401) return "The username or password is wrong.";
    }
    return "Something went wrong. Check the connection and try again.";
  }

  async function create(event: SubmitEvent) {
    event.preventDefault();
    const found: string[] = [];
    if (!username.trim()) found.push("Enter a username.");
    const weak = passwordProblem(password);
    if (weak) found.push(weak);
    if (!understood) found.push("Confirm that a lost password cannot be recovered.");
    problems = found;
    if (found.length) return;
    await guarded(async () => {
      vault = await createVault(token, username.trim(), password, currency);
      await show();
    });
  }

  async function createAdministrator(event: SubmitEvent) {
    event.preventDefault();
    const found: string[] = [];
    if (!username.trim()) found.push("Enter a username.");
    const weak = passwordProblem(password);
    if (weak) found.push(weak);
    problems = found;
    if (found.length) return;
    await guarded(async () => {
      await createAdmin(token, username.trim(), password);
      await showAdmin();
    });
  }

  async function signIn(event: SubmitEvent) {
    event.preventDefault();
    await guarded(async () => {
      const opened = await openVault(username.trim(), password);
      if (opened === "admin") await showAdmin();
      else {
        vault = opened;
        await show();
      }
    });
  }

  async function showAdmin() {
    password = "";
    newLink = "";
    openInvites = await api.invites();
    accounts = await api.accounts();
    removing = null;
    view = "admin";
  }

  async function lockAdmin() {
    openInvites = [];
    accounts = [];
    removing = null;
    newLink = "";
    username = password = "";
    view = "signin";
    await lock();
  }

  async function createInvite(kind: "user" | "admin" = "user") {
    await mutate(async () => {
      const made = await api.createInvite(kind);
      newLink = `${location.origin}/#/invite/${made.token}`;
      openInvites = await api.invites();
    });
  }

  async function removeAccount(id: string) {
    busy = true;
    problems = [];
    try {
      await api.removeAccount(id);
      removing = null;
      accounts = await api.accounts();
    } catch (e) {
      removing = null;
      problems = [
        e instanceof ApiError && e.code === "last_administrator"
          ? "The last administrator cannot be removed."
          : "It was not removed. Check the connection and try again.",
      ];
    } finally {
      busy = false;
    }
  }

  async function callBack(id: string) {
    await mutate(async () => {
      await api.revokeInvite(id);
      openInvites = await api.invites();
    });
  }

  async function show() {
    password = "";
    forgetMarkets();
    unitPick = vault?.currency ?? null;
    unitName = "";
    depth = 0;
    cameFrom = null;
    screen = "overview";
    history.replaceState({ screen: "overview", id: null, depth: 0, from: null }, "", ADDRESS.overview);
    const draft = vault ? await takeDraft(vault) : null;
    if (draft) ({ name, value, date } = draft);
    view = "vault";
  }

  async function lockVault() {
    const open = vault;
    if (open) await stashDraft(open, { name, value, date }).catch(() => undefined);
    vault = null;
    forgetMarkets();
    password = "";
    name = value = "";
    date = today();
    resetScreens();
    view = "signin";
    history.replaceState(null, "", location.pathname);
    await lock();
  }

  async function add(event: SubmitEvent) {
    event.preventDefault();
    if (!vault) return;
    const found: string[] = [];
    const clean = parseValue(value);
    if (!name.trim()) found.push("Enter a name.");
    if (clean === null) found.push("Enter a number.");
    if (!date) found.push("Enter a date.");
    else if (date > today()) found.push("The date cannot be in the future.");
    if (unitPick === "other" && !unitName.trim()) found.push("Enter a unit name.");
    const rate = addUnit === vault.currency ? undefined : parseRate(addRate);
    if (rate === null) found.push("Enter a rate.");
    problems = found;
    if (found.length || clean === null) return;
    const current = vault;
    const unit = addUnit;
    await guarded(async () => {
      try {
        const holding = await addHolding(current, name.trim(), clean, date, unit, rate ?? undefined);
        current.holdings = [...current.holdings, holding];
        name = value = "";
        date = today();
        unitPick = current.currency;
        unitName = "";
        leaveTo("holdings");
      } catch {
        throw new Error("not saved");
      }
    });
    if (problems.length) problems = ["It was not saved. Check the connection and try again."];
  }

  async function saveValues(event: SubmitEvent) {
    event.preventDefault();
    const current = vault;
    if (!current) return;
    const found: string[] = [];
    const entries: { holding: Holding; value: string }[] = [];
    for (const h of active) {
      const typed = (upValues[h.id] ?? "").trim();
      if (!typed) continue;
      const clean = parseValue(typed);
      if (clean === null) {
        if (!found.includes("Enter a number.")) found.push("Enter a number.");
      } else entries.push({ holding: h, value: clean });
    }
    if (!upDate) found.push("Enter a date.");
    else if (upDate > today()) found.push("The date cannot be in the future.");
    const wanted = new Set(entries.map((e) => unitOf(current, e.holding)).filter((u) => u !== current.currency));
    const toSave: { unit: string; date: string; rate: string }[] = [];
    for (const u of wanted) {
      const rate = parseRate(upRates[u] ?? "");
      if (rate === null) {
        if (!found.includes("Enter a rate.")) found.push("Enter a rate.");
      } else toSave.push({ unit: u, date: upDate, rate });
    }
    problems = found;
    if (found.length) return;
    await mutate(async () => {
      await saveRates(current, toSave);
      await recordValues(current, entries, upDate);
      upValues = {};
      upDate = today();
      back("overview");
    });
  }

  /** Runs a change that talks to the server and tells the user when it was not saved. */
  async function mutate(work: () => Promise<void>) {
    busy = true;
    problems = [];
    try {
      await work();
    } catch {
      problems = ["It was not saved. Check the connection and try again."];
    } finally {
      busy = false;
    }
  }

  async function chooseFormats(select: HTMLSelectElement, field: keyof Formats) {
    problemsIn = "other";
    const current = vault;
    if (!current) return;
    const chosen = select.value;
    await mutate(() => saveFormats(current, { ...current.formats, [field]: chosen }));
    select.value = current.formats[field];
  }

  function openHistory(h: Holding) {
    go("holding", h.id);
  }

  async function saveCorrection(h: Holding, v: Value) {
    const clean = parseValue(correction);
    if (clean === null) {
      problems = ["Enter a number."];
      return;
    }
    const current = vault;
    if (!current) return;
    const unit = unitOf(current, h);
    const rate = unit === current.currency ? undefined : parseRate(corrRate);
    if (rate === null) {
      problems = ["Enter a rate."];
      return;
    }
    await mutate(async () => {
      if (rate) await saveRates(current, [{ unit, date: v.date, rate }]);
      await correctValue(current, h, v, clean);
      correcting = null;
    });
  }

  async function removeOne(h: Holding, v: Value) {
    await mutate(() => removeValue(h, v));
  }

  async function saveName(h: Holding) {
    if (!newName.trim()) {
      problems = ["Enter a name."];
      return;
    }
    const current = vault;
    if (!current) return;
    await mutate(async () => {
      await renameHolding(current, h, newName.trim());
      renaming = false;
    });
  }

  async function archive(h: Holding) {
    const current = vault;
    if (!current) return;
    await mutate(async () => {
      await archiveHolding(current, h, today());
    });
  }

  async function remove(h: Holding) {
    const current = vault;
    if (!current) return;
    await mutate(async () => {
      await deleteHolding(h);
      current.holdings = current.holdings.filter((x) => x.id !== h.id);
      confirmDelete = false;
      back("holdings");
    });
  }

  /** Whether a name is already taken among the given names, ignoring case. */
  function taken(name: string, names: string[], except?: string): boolean {
    const n = name.trim().toLowerCase();
    return names.some((x) => x !== except && x.trim().toLowerCase() === n);
  }

  function nameProblem(name: string, names: string[], except?: string): string | null {
    if (!name.trim()) return "Enter a name.";
    if (taken(name, names, except)) return "That name is already used.";
    return null;
  }

  async function addDim(event: SubmitEvent) {
    problemsIn = "dimensions";
    event.preventDefault();
    const current = vault;
    if (!current) return;
    const problem = nameProblem(dimName, current.dimensions.map((d) => d.name));
    if (problem) {
      problems = [problem];
      return;
    }
    await mutate(async () => {
      await addDimension(current, dimName.trim());
      dimName = "";
    });
  }

  async function saveDimName(d: Dimension) {
    problemsIn = "dimensions";
    const current = vault;
    if (!current) return;
    const problem = nameProblem(editName, current.dimensions.map((x) => x.name), d.name);
    if (problem) {
      problems = [problem];
      return;
    }
    await mutate(async () => {
      await renameDimension(current, d, editName.trim());
      renamingDim = null;
    });
  }

  async function removeDim(d: Dimension) {
    problemsIn = "dimensions";
    const current = vault;
    if (!current) return;
    await mutate(async () => {
      await deleteDimension(current, d);
      deletingDim = null;
    });
  }

  async function addCat(d: Dimension) {
    problemsIn = "dimensions";
    const current = vault;
    if (!current) return;
    const name = catNames[d.id] ?? "";
    const problem = nameProblem(name, d.categories.map((c) => c.name));
    if (problem) {
      problems = [problem];
      return;
    }
    await mutate(async () => {
      await addCategory(current, d, name.trim());
      catNames[d.id] = "";
    });
  }

  async function saveCatName(d: Dimension, c: Category) {
    problemsIn = "dimensions";
    const current = vault;
    if (!current) return;
    const problem = nameProblem(editName, d.categories.map((x) => x.name), c.name);
    if (problem) {
      problems = [problem];
      return;
    }
    await mutate(async () => {
      await renameCategory(current, d, c, editName.trim());
      renamingCat = null;
    });
  }

  async function removeCat(d: Dimension, c: Category) {
    problemsIn = "dimensions";
    const current = vault;
    if (!current) return;
    await mutate(() => deleteCategory(current, d, c));
  }

  async function file(h: Holding, d: Dimension, categoryId: string) {
    const current = vault;
    if (!current) return;
    await mutate(() => fileHolding(current, h, d, categoryId));
  }

  async function savePassword(event: SubmitEvent) {
    problemsIn = "other";
    event.preventDefault();
    const current = vault;
    if (!current) return;
    changed = false;
    const weak = passwordProblem(newPw);
    if (weak) {
      problems = [weak];
      return;
    }
    busy = true;
    problems = [];
    try {
      await changePassword(current, currentPw, newPw);
      currentPw = newPw = "";
      changed = true;
    } catch (e) {
      problems = [
        e instanceof ApiError && e.code === "wrong_password"
          ? "The current password is wrong."
          : e instanceof ApiError && e.status === 429
            ? "Too many attempts. Try again later."
            : "The password was not changed. Check the connection and try again.",
      ];
    } finally {
      busy = false;
    }
  }

  async function removeOwnAccount(event: SubmitEvent) {
    problemsIn = "other";
    event.preventDefault();
    busy = true;
    problems = [];
    try {
      await deleteAccount(deletePw);
      forgetMarkets();
      vault = null;
      name = value = "";
      password = username = "";
      resetScreens();
      view = "signin";
    } catch (e) {
      problems = [
        e instanceof ApiError && e.code === "wrong_password"
          ? "The password is wrong."
          : e instanceof ApiError && e.status === 429
            ? "Too many attempts. Try again later."
            : "The account was not deleted. Check the connection and try again.",
      ];
    } finally {
      busy = false;
    }
  }

  function escape(event: KeyboardEvent) {
    if (event.key === "Escape") confirmDelete = false;
  }

  let periodKind = $state<PeriodKind>("12m");
  let rangeFrom = $state(monthsBack(today(), 12));
  let rangeTo = $state(today());
  const period = $derived(
    vault ? periodDates(vault, periodKind, today(), rangeFrom, rangeTo) : null,
  );
  const startNet = $derived(vault && period ? netWorthOn(vault, period.start) : 0n);
  const endNet = $derived(vault && period ? netWorthOn(vault, period.end) : 0n);
  const change = $derived(vault && period ? changeOver(vault, period) : 0n);

  let splitId = $state("");
  let focusIdx = $state(0);
  const TINTS = ["#2b6b7a", "#4f95a3", "#84c0ca", "#c9ebef"];
  const DASHES = ["", "6 3", "2 3", "8 3 2 3"];
  const split = $derived(vault?.dimensions.find((d) => d.id === splitId));
  const chart = $derived(vault && period && hasValues(vault) ? chartData(vault, period, split) : null);
  const dash = (i: number) => DASHES[(i + Math.floor(i / 4)) % 4];
  const whole = (n: bigint) => formatUnits(n * 10n ** BigInt(DECIMALS), vault?.formats.thousands);
  const W = 800;
  const H = 180;
  const geo = $derived.by(() => {
    if (!chart) return null;
    const all = chart.points.flatMap((p) => chart.parts.map((x) => Number(p.values[x.key])));
    const lo = Math.min(0, ...all);
    const hi = Math.max(0, ...all);
    const t0 = Date.parse(chart.points[0].date);
    const span = Date.parse(chart.points[chart.points.length - 1].date) - t0;
    const x = (d: string) => (span > 0 ? 8 + ((Date.parse(d) - t0) / span) * (W - 16) : W / 2);
    const y = (v: number) => (hi === lo ? H / 2 : H - 8 - ((v - lo) / (hi - lo)) * (H - 16));
    return { x, y };
  });
  const focused = $derived(chart ? chart.points[Math.min(focusIdx, chart.points.length - 1)] : null);
  function stepChart(event: KeyboardEvent) {
    if (!chart) return;
    const last = chart.points.length - 1;
    if (event.key === "ArrowRight") focusIdx = Math.min(last, focusIdx + 1);
    else if (event.key === "ArrowLeft") focusIdx = Math.max(0, focusIdx - 1);
    else if (event.key === "Home") focusIdx = 0;
    else if (event.key === "End") focusIdx = last;
    else return;
    event.preventDefault();
  }

  let groupChoice = $state<string | undefined>(undefined);
  const groupBy = $derived(
    groupChoice === "none" ? "none" : (vault?.dimensions.find((d) => d.id === groupChoice) ?? vault?.dimensions[0])?.id ?? "none",
  );
  const balance = $derived(vault ? sheet(vault, active) : sheet({ currency: "", rates: [], dimensions: [], holdings: [] } as unknown as Vault, []));
  const groups = $derived.by(() => {
    const d = vault?.dimensions.find((x) => x.id === groupBy);
    return vault && d ? groupAssets(vault, balance.assets, d) : null;
  });

  const totals = $derived.by(() => {
    let assets = 0n;
    let debts = 0n;
    for (const h of active) {
      const last = lastValue(h);
      const u = last && vault ? inMain(vault, h, last) : null;
      if (last === undefined || u === null) continue;
      if (u >= 0n) assets += u;
      else debts -= u;
    }
    return { assets, debts, net: assets - debts };
  });
</script>

<svelte:window onkeydown={escape} onpopstate={onPop} onhashchange={onHashChange} />

<main>
  {#if view === "loading"}
    <p class="note">Loading…</p>
  {:else if view === "invalid"}
    <div class="center"><section class="card">
      <h1>Solvent</h1>
      <p role="alert">This link is not valid.</p>
    </section></div>
  {:else if view === "create-admin"}
    <div class="center"><section class="card">
      <h1>Solvent</h1>
      <form onsubmit={createAdministrator} novalidate>
        <label>Username <input name="username" autocomplete="username" bind:value={username} /></label>
        <label>Password <input type="password" name="password" autocomplete="new-password" bind:value={password} /></label>
        {#if problems.length}
          <p role="alert">{problems.join(" ")}</p>
        {/if}
        <button class="main" disabled={busy}>Create administrator</button>
      </form>
    </section></div>
  {:else if view === "admin"}
    <div class="center"><section class="card" data-testid="admin-screen">
      <div class="bar"><button class="quiet" onclick={lockAdmin}>Lock</button></div>
      <h1>Administration</h1>
      <button class="main" data-testid="invite-create" onclick={() => createInvite("user")} disabled={busy}>Create invite</button>
      <button class="main" data-testid="invite-create-admin" onclick={() => createInvite("admin")} disabled={busy}>Create administrator invite</button>
      {#if newLink}
        <p>Link, shown only now:</p>
        <p data-testid="invite-link" class="link">{newLink}</p>
      {/if}
      {#if problems.length}
        <p role="alert">{problems.join(" ")}</p>
      {/if}
      <h2>Open invites</h2>
      <ul>
        {#each openInvites as inv (inv.id)}
          <li data-testid="invite-row">
            {inv.kind === "admin" ? "Administrator" : "User"} invite. Expires {new Date(inv.expires_at * 1000).toLocaleString()}
            <button class="quiet dark" data-testid="invite-revoke" onclick={() => callBack(inv.id)} disabled={busy}>Call back</button>
          </li>
        {/each}
      </ul>
      <h2>Accounts</h2>
      <ul>
        {#each accounts as acc (acc.id)}
          <li data-testid="account-row">
            {acc.username} ({acc.role === "admin" ? "administrator" : "user"})
            {#if removing === acc.id}
              <span>Removing destroys this account's vault for good.</span>
              <button class="quiet dark" onclick={() => removeAccount(acc.id)} disabled={busy}>Confirm remove</button>
              <button class="quiet dark" onclick={() => (removing = null)}>Cancel</button>
            {:else}
              <button class="quiet dark" data-testid="account-remove" onclick={() => (removing = acc.id)} disabled={busy}>Remove</button>
            {/if}
          </li>
        {/each}
      </ul>
    </section></div>
  {:else if view === "create" || view === "signin"}
    <div class="center"><section class="card">
      <h1>Solvent</h1>
      <form onsubmit={view === "create" ? create : signIn} novalidate>
        <label>Username <input name="username" autocomplete="username" bind:value={username} /></label>
        <label
          >Password
          <input
            type="password"
            name="password"
            autocomplete={view === "create" ? "new-password" : "current-password"}
            bind:value={password}
          />
        </label>
        {#if view === "create"}
          <label
            >Main currency
            <select bind:value={currency}>
              {#each CURRENCIES as c (c)}<option value={c}>{c}</option>{/each}
            </select>
          </label>
          <label class="check">
            <input type="checkbox" bind:checked={understood} />
            I understand that a lost password cannot be recovered
          </label>
        {/if}
        {#if problems.length}
          <p role="alert">{problems.join(" ")}</p>
        {/if}
        <button class="main" disabled={busy}>
          {view === "create" ? "Create vault" : "Open vault"}
        </button>
      </form>
    </section></div>
  {:else if vault}
    {#snippet when(date: string)}
      <span class="when"><span class="date">{formatDate(date, vault?.formats.dateOrder ?? "ymd")}</span>
      <span class="date" data-testid="age">{age(date, today())}</span></span>
    {/snippet}
    {#snippet row(h: Holding)}
      <li data-testid="holding">
        <button class="quiet name" onclick={() => openHistory(h)}>{h.name}</button>
        {#if lastValue(h)}
          {@render when(lastValue(h)?.date ?? "")}
          {@const w = worth(vault!, h)}
          <span class="fig">
            {#if w !== null}<span data-testid="holding-value">{formatUnits(w, vault!.formats.thousands)}</span>{/if}
            {#if unitOf(vault!, h) !== vault!.currency}<span class="unit" data-testid="holding-unit-value">{format(lastValue(h)?.value ?? "0", vault!.formats.thousands)}&nbsp;{unitLabel(unitOf(vault!, h))}</span>{/if}
          </span>
        {/if}
      </li>
    {/snippet}
    {#snippet rateNote(rec: string | undefined, mkt: { rate: string; day: string } | null, current: string, use: () => void)}
      {#if mkt && rec !== undefined && mkt.rate !== rec}
        <span class="date">market rate {mkt.rate}</span>
        <button type="button" class="quiet" onclick={use}>Use market rate</button>
      {:else if mkt && rec === undefined && current === mkt.rate}
        <span class="date">Rate of {formatDate(mkt.day, vault?.formats.dateOrder ?? "ymd")}</span>
      {/if}
    {/snippet}
    {#snippet periodChoice()}
      {@render periodButtons()}
      {@render periodLabel()}
    {/snippet}
    {#snippet periodButtons()}
      {#if period && vault}
        <div class="period" role="group" aria-label="Period">
          {#each [["12m", "12 months"], ["5y", "5 years"], ["all", "Everything"], ["custom", "Custom range"]] as [k, label] (k)}
            <button class="quiet" class:on={periodKind === k} aria-pressed={periodKind === k} onclick={() => (periodKind = k as PeriodKind)}>{label}</button>
          {/each}
        </div>
        {#if periodKind === "custom"}
          <div class="range">
            <label>From <input type="date" bind:value={rangeFrom} max={today()} /></label>
            <label>To <input type="date" bind:value={rangeTo} max={today()} /></label>
          </div>
        {/if}
      {/if}
    {/snippet}
    {#snippet periodLabel()}
      {#if period && vault}
        <p class="label" data-testid="period">{formatDate(period.start, vault.formats.dateOrder)} – {formatDate(period.end, vault.formats.dateOrder)}</p>
      {/if}
    {/snippet}
    {#snippet changeLine()}
      <p class="change" data-testid="change">
        <span class="label">Change</span>
        <span class="fig">{change < 0n ? "-" : "+"}{formatUnits(change < 0n ? -change : change, vault?.formats.thousands)}</span>
        <span class="cur">{vault?.currency}</span>
      </p>
    {/snippet}
    {#snippet chartCard(withSplit: boolean)}
      {#if period && vault}
        {#if chart && geo && focused}
          <section class="chart" aria-label="Chart of net worth">
            {#if withSplit && vault.dimensions.length}
              <label>Split by
                <select aria-label="Split by" bind:value={splitId}>
                  <option value="">None</option>
                  {#each vault.dimensions as d (d.id)}<option value={d.id}>{d.name}</option>{/each}
                </select>
              </label>
            {/if}
            <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
            <svg data-testid="chart" role="img" aria-label="Net worth chart" tabindex="0" viewBox="0 0 {W} {H}" onkeydown={stepChart}>
              {#each chart.parts as part, i (part.key)}
                <polyline data-testid="chart-line" fill="none" stroke-width="2" stroke={TINTS[i % 4]} stroke-dasharray={dash(i)} points={chart.points.map((pt) => `${geo.x(pt.date)},${geo.y(Number(pt.values[part.key]))}`).join(" ")} />
              {/each}
              {#each chart.points.filter((pt) => pt.recorded) as pt (pt.date)}
                <line data-testid="chart-mark" x1={geo.x(pt.date)} x2={geo.x(pt.date)} y1="0" y2={H} stroke="#2b6b7a" stroke-width="1" stroke-dasharray="1 3" />
              {/each}
              <line x1={geo.x(focused.date)} x2={geo.x(focused.date)} y1="0" y2={H} stroke="#2b6b7a" stroke-width="1" />
            </svg>
            <p data-testid="chart-readout" aria-live="polite">
              {formatDate(focused.date, vault.formats.dateOrder)}:
              {#each chart.parts as part, i (part.key)}{i ? ", " : " "}{part.name} {whole(focused.values[part.key])}{/each}
            </p>
            <ul class="legend" data-testid="chart-legend">
              {#each chart.parts as part, i (part.key)}
                <li data-testid="chart-part"><svg width="24" height="8" aria-hidden="true"><line x1="0" x2="24" y1="4" y2="4" stroke={TINTS[i % 4]} stroke-width="2" stroke-dasharray={dash(i)} /></svg>{part.name}</li>
              {/each}
            </ul>
            {#if withSplit}
            <table data-testid="chart-table">
              <thead><tr><th>Date</th>{#each chart.parts as part (part.key)}<th>{part.name}</th>{/each}</tr></thead>
              <tbody>
                {#each chart.points as pt (pt.date)}
                  <tr><td>{formatDate(pt.date, vault.formats.dateOrder)}</td>{#each chart.parts as part (part.key)}<td class="fig">{whole(pt.values[part.key])}</td>{/each}</tr>
                {/each}
              </tbody>
            </table>
            {/if}
          </section>
        {:else}
          <p class="label">There is nothing to chart yet.</p>
        {/if}
      {/if}
    {/snippet}
    {#snippet back_(label: string, to: Screen)}
      <button class="quiet" onclick={() => back(to)}>{label}</button>
    {/snippet}
    <header class="top">
      <div class="top-in">
        <span class="brand">Solvent</span>
        <nav aria-label="Menu">
          {#each MENU as [key, label] (key)}
            <a
              href={ADDRESS[key]}
              class:current={screen === key || (key === "holdings" && (screen === "holding" || screen === "add" || screen === "update") && cameFrom !== "overview")}
              aria-current={screen === key ? "page" : undefined}
              onclick={(e) => { e.preventDefault(); if (screen !== key) go(key); }}>{label}</a>
          {/each}
        </nav>
        <button class="quiet" onclick={lockVault}>Lock</button>
      </div>
    </header>
    <div class="page">
    {#if screen === "overview"}
      <section class="card overview">
        <p class="label">Net worth</p>
        <p class="net" data-testid="net-worth">
          <span class="cur">{vault.currency}</span>
          <span>{formatUnits(totals.net, vault.formats.thousands)}</span>
        </p>
        <div class="head">
          <div class="head-left">
            {@render changeLine()}
            {@render periodLabel()}
          </div>
          {@render periodButtons()}
        </div>
        {#if period && hasValues(vault)}
          <OverviewChart
            points={overviewData(vault, period)}
            currency={vault.currency}
            mark={vault.formats.thousands}
            order={vault.formats.dateOrder}
            open={() => go("over-time")}
          />
        {:else}
          <p class="label">There is nothing to chart yet.</p>
        {/if}
        {#if active.length}
          <button class="main" onclick={() => go("update")}>Update all holdings</button>
        {:else}
          <button class="main" onclick={() => go("add")}>Add holding</button>
        {/if}
      </section>
    {:else if screen === "over-time"}
      <h1>Over time</h1>
      <section class="card">
        {@render periodChoice()}
        <p class="label">Net worth at the start: <span data-testid="start-net-worth">{formatUnits(startNet, vault.formats.thousands)}</span></p>
        <p class="label">Net worth at the end: <span data-testid="end-net-worth">{formatUnits(endNet, vault.formats.thousands)}</span></p>
        {@render changeLine()}
        {@render chartCard(true)}
      </section>
    {:else if screen === "settings"}
      <h1>Settings</h1>
      <div data-testid="settings">
      <section class="card" data-testid="dimensions">
        <h2>Dimensions</h2>
        <ul>
          {#each vault.dimensions as d (d.id)}
            <li class="block" data-testid="dimension">
              <strong class="name">{d.name}</strong>
              {#if renamingDim === d.id}
                <label>Name <input autocomplete="off" bind:value={editName} /></label>
                <button class="quiet" onclick={() => saveDimName(d)} disabled={busy}>Save name</button>
              {/if}
              <ul>
                {#each d.categories as c (c.id)}
                  <li class="block" data-testid="category">
                    <span class="name">{c.name}</span>
                    {#if renamingCat === c.id}
                      <label>Name <input autocomplete="off" bind:value={editName} /></label>
                      <button class="quiet" onclick={() => saveCatName(d, c)} disabled={busy}>Save name</button>
                    {/if}
                    <span class="acts">
                      <button class="quiet" onclick={() => { problems = []; renamingDim = null; renamingCat = c.id; editName = c.name; }}>Rename category</button>
                      <button class="quiet" onclick={() => removeCat(d, c)} disabled={busy}>Delete category</button>
                    </span>
                  </li>
                {/each}
              </ul>
              <label>Category name <input autocomplete="off" bind:value={catNames[d.id]} /></label>
              <button class="quiet" onclick={() => addCat(d)} disabled={busy}>Add category</button>
              {#if deletingDim === d.id}
                <p>Delete {d.name}? Holdings stay and are no longer filed in it.</p>
                <button class="quiet" onclick={() => removeDim(d)} disabled={busy}>Confirm delete</button>
                <button class="quiet" onclick={() => (deletingDim = null)}>Cancel</button>
              {/if}
              <span class="acts">
                <button class="quiet" onclick={() => { problems = []; renamingCat = null; renamingDim = d.id; editName = d.name; }}>Rename dimension</button>
                <button class="quiet" onclick={() => { problems = []; deletingDim = d.id; }}>Delete dimension</button>
              </span>
            </li>
          {/each}
        </ul>
        <form onsubmit={addDim} aria-label="Add dimension" novalidate>
          <label>Name <input autocomplete="off" bind:value={dimName} /></label>
          <button class="quiet" disabled={busy}>Add dimension</button>
        </form>
        {#if problemsIn === "dimensions" && problems.length}
          <p role="alert">{problems.join(" ")}</p>
        {/if}
      </section>
      <section class="card">
        <h2>Dates and numbers</h2>
        <label><span>Date order</span>
          <select aria-label="Date order" value={vault.formats.dateOrder} onchange={(e) => chooseFormats(e.currentTarget, "dateOrder")} disabled={busy}>
            <option value="dmy">Day-month-year</option>
            <option value="mdy">Month-day-year</option>
            <option value="ymd">Year-month-day</option>
          </select>
        </label>
        <label><span>Thousands mark</span>
          <select aria-label="Thousands mark" value={vault.formats.thousands} onchange={(e) => chooseFormats(e.currentTarget, "thousands")} disabled={busy}>
            <option value="">None</option>
            <option value="'">Apostrophe</option>
            <option value=",">Comma</option>
            <option value=".">Point</option>
            <option value=" ">Space</option>
          </select>
        </label>
      </section>
      <section class="card">
        <h2>Password</h2>
        <form onsubmit={savePassword} novalidate>
          <label>Current password <input type="password" autocomplete="current-password" bind:value={currentPw} /></label>
          <label>New password <input type="password" autocomplete="new-password" bind:value={newPw} /></label>
          <button class="main" disabled={busy}>Change password</button>
        </form>
        {#if changed}
          <p role="status">Password changed.</p>
        {/if}
      </section>
      <section class="card">
        <h2>Backup</h2>
        <p><button class="quiet" onclick={downloadBackup} disabled={busy}>Download backup</button></p>
        <form onsubmit={restoreFromFile} novalidate>
          <p>Restoring replaces everything in this vault with the backup. Nothing is merged.</p>
          <label>Backup file <input type="file" accept=".json,application/json" onchange={(e) => (backupFile = e.currentTarget.files?.[0] ?? null)} /></label>
          <label>Backup password <input type="password" autocomplete="off" bind:value={backupPw} /></label>
          <button class="quiet" disabled={busy}>Restore backup</button>
        </form>
        {#if restored}
          <p role="status">Backup restored.</p>
        {/if}
      </section>
      <section class="card">
        <h2>Account</h2>
        {#if deletingAccount}
          <form onsubmit={removeOwnAccount} novalidate>
            <p>Deleting the account destroys the vault and everything in it for good.</p>
            <label>Password <input type="password" autocomplete="current-password" bind:value={deletePw} /></label>
            <span class="acts">
              <button class="quiet" disabled={busy}>Confirm delete account</button>
              <button type="button" class="quiet" onclick={() => { deletingAccount = false; deletePw = ""; problems = []; }}>Cancel</button>
            </span>
          </form>
        {:else}
          <button class="quiet" onclick={() => { deletingAccount = true; problems = []; changed = false; }}>Delete account</button>
        {/if}
      </section>
      {#if problemsIn === "other" && problems.length}
        <p role="alert">{problems.join(" ")}</p>
      {/if}
      </div>
    {:else if screen === "holding" && selected}
      <h1>{selected.name}</h1>
      <section class="card" data-testid="history">
        {#if selected.archived}<p class="note">Archived</p>{/if}
        {#if vault.dimensions.length}
          <div data-testid="filing">
            {#each vault.dimensions as d (d.id)}
              <label><span>{d.name}</span>
                <select
                  aria-label={d.name}
                  value={categoryOf(selected, d)?.id ?? ""}
                  onchange={(e) => { const el = e.currentTarget; void file(selected, d, el.value).then(() => { el.value = categoryOf(selected, d)?.id ?? ""; }); }}
                  disabled={busy}
                >
                  <option value="">Not filed</option>
                  {#each d.categories as c (c.id)}<option value={c.id}>{c.name}</option>{/each}
                </select>
              </label>
            {/each}
          </div>
        {/if}
        <ul>
          {#each selected.values as v (v.id)}
            <li data-testid="value" class="value">
              {@render when(v.date)}
              {#if correcting === v.id}
                <label>Value <input inputmode="decimal" autocomplete="off" bind:value={correction} /></label>
                {#if unitOf(vault, selected) !== vault.currency}
                  <label>Rate <input inputmode="decimal" autocomplete="off" bind:value={corrRate} /></label>
                  {@render rateNote(recordedRate(vault, unitOf(vault, selected), v.date)?.rate, market(unitOf(vault, selected), v.date), corrRate, () => (corrRate = market(unitOf(vault!, selected), v.date)?.rate ?? corrRate))}
                  {#if failed(unitOf(vault, selected), v.date)}
                    <p role="alert">The rates could not be looked up. Enter the rate yourself.</p>
                  {/if}
                {/if}
                <button class="quiet" onclick={() => saveCorrection(selected, v)} disabled={busy}>Save correction</button>
              {:else}
                <span class="fig">{format(v.value, vault.formats.thousands)}</span>
                {#if unitOf(vault, selected) !== vault.currency}
                  <span class="date">{unitLabel(unitOf(vault, selected))}, rate {recordedRate(vault, unitOf(vault, selected), v.date)?.rate ?? ""}</span>
                {/if}
                <span class="acts">
                  <button class="quiet" onclick={() => { forgetMarket(v.date); correcting = v.id; correction = v.value; corrRate = recordedRate(vault!, unitOf(vault!, selected), v.date)?.rate ?? ""; problems = []; }}>Correct</button>
                  <button class="quiet" onclick={() => removeOne(selected, v)} disabled={busy}>Remove</button>
                </span>
              {/if}
            </li>
          {/each}
        </ul>
        {#if renaming}
          <label>Name <input autocomplete="off" bind:value={newName} /></label>
          <button class="quiet" onclick={() => saveName(selected)} disabled={busy}>Save name</button>
        {/if}
        {#if confirmDelete}
          <p>Delete {selected.name} with all its history?</p>
          <button class="quiet" onclick={() => remove(selected)} disabled={busy}>Confirm delete</button>
          <button class="quiet" onclick={() => (confirmDelete = false)}>Cancel</button>
        {/if}
        {#if problems.length}
          <p role="alert">{problems.join(" ")}</p>
        {/if}
        <p class="acts">
          <button class="quiet" onclick={() => { renaming = true; newName = selected.name; problems = []; }}>Rename</button>
          {#if !selected.archived}
            <button class="quiet" onclick={() => archive(selected)} disabled={busy}>Archive</button>
          {/if}
          <button class="quiet" onclick={() => { confirmDelete = true; }}>Delete</button>
          {@render back_("Back", "holdings")}
        </p>
      </section>
    {:else if screen === "update"}
      <h1>Update all holdings</h1>
      <section class="card">
        <form onsubmit={saveValues} aria-label="Update all holdings" novalidate>
            <label>Date <input type="date" bind:value={upDate} /></label>
          {#each active as h (h.id)}
            <div class="row" data-testid="update-row">
              <span class="name">{h.name}</span>
              {#if lastValue(h)}{@render when(lastValue(h)?.date ?? "")}<span class="fig">{format(lastValue(h)?.value ?? "0", vault.formats.thousands)}{#if unitOf(vault, h) !== vault.currency}<span class="unit">&nbsp;{unitLabel(unitOf(vault, h))}</span>{/if}</span>{/if}
              <input
                aria-label={h.name}
                inputmode="decimal"
                autocomplete="off"
                bind:value={upValues[h.id]}
              />
            </div>
          {/each}
          {#each upUnits as u (u)}
            <div class="row" data-testid="rate-row">
              <label>Rate {unitCode(u)}
                <input
                  inputmode="decimal"
                  autocomplete="off"
                  bind:value={upRates[u]}
                  oninput={() => (upTouched[u] = true)}
                />
              </label>
              {@render rateNote(recordedRate(vault, u, upDate)?.rate, market(u, upDate), upRates[u] ?? "", () => { upRates[u] = market(u, upDate)?.rate ?? ""; upTouched[u] = true; })}
            </div>
          {/each}
          {#if upUnits.some((u) => failed(u, upDate))}
            <p role="alert">The rates could not be looked up. Enter them yourself.</p>
          {/if}
          {#if problems.length}
            <p role="alert">{problems.join(" ")}</p>
          {/if}
          <p class="acts">
            <button class="main" disabled={busy}>Save values</button>
            {@render back_("Back", "overview")}
          </p>
        </form>
      </section>
    {:else if screen === "add"}
      <h1>Add holding</h1>
      <section class="card">
        <form onsubmit={add} novalidate>
            <label>Name <input name="name" autocomplete="off" bind:value={name} /></label>
            <label>Value <input name="value" inputmode="decimal" autocomplete="off" bind:value /></label>
            <label>Date <input type="date" name="date" bind:value={date} /></label>
            <div class="field-row">
              <label for="unit">Unit</label>
              <select id="unit" bind:value={unitPick}>
                {#each CURRENCIES as c (c)}<option value={c}>{c}</option>{/each}
                {#each METALS as m (m.code)}<option value={m.code}>{m.label}</option>{/each}
                <option value="other">Other unit…</option>
              </select>
            </div>
            {#if unitPick === "other"}
              <label>Unit name <input autocomplete="off" bind:value={unitName} /></label>
            {/if}
            {#if addUnit !== vault.currency}
              <label>Rate <input inputmode="decimal" autocomplete="off" bind:value={addRate} oninput={() => (addTouched = true)} /></label>
              {@render rateNote(recordedRate(vault, addUnit, date)?.rate, market(addUnit, date), addRate, () => { addRate = market(addUnit, date)?.rate ?? addRate; addTouched = true; })}
              {#if failed(addUnit, date)}
                <p role="alert">The rates could not be looked up. Enter the rate yourself.</p>
              {/if}
            {/if}
            {#if problems.length}
              <p role="alert">{problems.join(" ")}</p>
            {/if}
          <p class="acts">
            <button class="main" disabled={busy}>Add holding</button>
            {@render back_("Back", "holdings")}
          </p>
        </form>
      </section>
    {:else}
      <h1>Holdings</h1>
      <p class="acts bar">
        {#if vault.dimensions.length}
          <label class="inline"><span aria-hidden="true">Group by</span>
            <select aria-label="Group by" value={groupBy} onchange={(e) => (groupChoice = e.currentTarget.value)}>
              {#each vault.dimensions as d (d.id)}<option value={d.id}>{d.name}</option>{/each}
              <option value="none">None</option>
            </select>
          </label>
        {/if}
        <button class="quiet" onclick={() => go("add")}>Add holding</button>
        {#if active.length}
          <button class="main" onclick={() => go("update")}>Update all holdings</button>
        {/if}
      </p>
      <div class="sheet">
        <section class="card" data-testid="assets">
          <div class="total"><h2>Assets</h2><span data-testid="assets-total" class="fig">{formatUnits(balance.assetsTotal, vault.formats.thousands)}</span></div>
          {#if groups}
            {#each groups as g (g.key)}
              <section>
                <div class="group" data-testid="group">
                  <span class="swatch" data-testid="group-colour" aria-hidden="true" style:background-color={g.colour} style:background-image={g.pattern}></span>
                  <h3>{g.name ?? "Not filed"}</h3>
                  <span class="fig">{formatUnits(g.total, vault.formats.thousands)}</span>
                </div>
                <ul>{#each g.holdings as h (h.id)}{@render row(h)}{/each}</ul>
              </section>
            {/each}
          {:else}
            <ul>{#each balance.assets as h (h.id)}{@render row(h)}{/each}</ul>
          {/if}
        </section>
        <div class="side">
          <section class="card" data-testid="debts">
            <div class="total"><h2>Debts</h2><span data-testid="debts-total" class="fig">{formatUnits(balance.debtsTotal, vault.formats.thousands)}</span></div>
            <ul>{#each balance.debts as h (h.id)}{@render row(h)}{/each}</ul>
          </section>
          <section class="card" data-testid="sum">
            <dl>
              <div><dt>Assets</dt><dd data-testid="sum-assets">{formatUnits(balance.assetsTotal, vault.formats.thousands)}</dd></div>
              <div><dt>Debts</dt><dd data-testid="sum-debts">{formatUnits(balance.debtsTotal, vault.formats.thousands)}</dd></div>
              <div class="net-row"><dt>Net worth</dt><dd data-testid="sum-net">{formatUnits(balance.net, vault.formats.thousands)}</dd></div>
            </dl>
          </section>
          {#if archived.length}
            <section class="card">
              <details>
                <summary>Archived holdings</summary>
                <ul>
                  {#each archived as h (h.id)}
                    <li data-testid="archived-holding">
                      <button class="quiet name" onclick={() => openHistory(h)}>{h.name}</button>
                    </li>
                  {/each}
                </ul>
              </details>
            </section>
          {/if}
        </div>
      </div>
    {/if}
    </div>
  {/if}
</main>

<style>
  main {
    min-height: 100vh;
  }
  .page,
  .top-in,
  .center {
    max-width: 1096px;
    margin: 0 auto;
    padding-left: 1rem;
    padding-right: 1rem;
  }
  .page {
    padding-bottom: 2rem;
    display: grid;
    gap: 1rem;
    align-content: start;
  }
  .top {
    padding: 0.75rem 0;
  }
  .top-in {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 1.5rem;
  }
  .brand {
    font-size: 22px;
    font-weight: 500;
  }
  nav {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem 1.25rem;
    flex: 1;
  }
  nav a {
    color: var(--ink);
    text-decoration: none;
    padding: 0.6rem 0.1rem;
    border-bottom: 2px solid transparent;
  }
  nav a[aria-current="page"] {
    border-bottom-color: var(--ink);
    text-decoration: underline;
    text-underline-offset: 6px;
    font-weight: 500;
  }
  h1 {
    font-weight: 400;
    font-size: 36px;
    margin: 1rem 0 0;
  }
  h2 {
    font-weight: 500;
    font-size: 22px;
    margin: 0 0 0.75rem;
  }
  .card {
    background: #fff;
    border-radius: 12px;
    padding: 1.25rem 1.5rem;
  }
  .center .card {
    margin-top: 2rem;
  }
  .overview {
    padding-top: 1rem;
  }
  .head {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 0.5rem 1.5rem;
  }
  .note {
    padding: 1rem;
  }
  form {
    display: grid;
    gap: 0.9rem;
  }
  label {
    display: grid;
    gap: 0.25rem;
    font-size: 14px;
    color: var(--muted);
  }
  label.check {
    display: flex;
    gap: 0.5rem;
    align-items: start;
  }
  input:not([type="checkbox"]),
  select {
    font: inherit;
    font-size: 16px;
    min-height: 44px;
    padding: 0.55rem 0.6rem;
    border: 1px solid var(--border);
    border-radius: 8px;
    color: var(--ink);
    background: #fff;
    min-width: 0;
    width: 100%;
  }
  [role="alert"] {
    margin: 0;
    color: var(--error);
    font-size: 14px;
  }
  button {
    font: inherit;
    cursor: pointer;
    min-height: 44px;
    border-radius: 8px;
    padding: 0.5rem 1.1rem;
  }
  button.main {
    justify-self: start;
    border: 1px solid var(--ink);
    background: var(--ink);
    color: #fff;
    font-weight: 500;
  }
  button:disabled {
    opacity: 0.6;
    cursor: default;
  }
  button.quiet {
    background: transparent;
    border: 1px solid var(--border);
    color: var(--ink);
  }
  button.quiet.on {
    text-decoration: underline;
    font-weight: 500;
  }
  .label {
    margin: 0.5rem 0 0;
    color: var(--muted);
    font-size: 14px;
  }
  .net {
    margin: 0;
    font-size: 120px;
    line-height: 1.05;
    font-weight: 300;
    font-variant-numeric: tabular-nums;
    overflow-wrap: anywhere;
  }
  .cur {
    color: var(--muted);
    font-size: 14px;
    margin-right: 0.4rem;
    font-weight: 400;
  }
  .net .cur {
    font-size: 22px;
  }
  ul {
    list-style: none;
    margin: 0 0 1.5rem;
    padding: 0;
  }
  li {
    display: grid;
    grid-template-columns: 1fr auto auto;
    gap: 0.25rem 1rem;
    padding: 0.6rem 0;
    border-bottom: 1px solid var(--line);
    align-items: baseline;
  }
  li.block {
    display: block;
  }
  .name {
    min-width: 0;
    overflow-wrap: anywhere;
  }
  button.name {
    text-align: left;
    justify-self: start;
  }
  .date {
    font-size: 14px;
    color: var(--muted);
  }
  .when {
    display: flex;
    flex-wrap: wrap;
    gap: 0 0.5rem;
  }
  .fig {
    text-align: right;
    min-width: 6ch;
    font-variant-numeric: tabular-nums;
  }
  .acts {
    display: flex;
    gap: 0.5rem;
    flex-wrap: wrap;
    margin: 0;
  }
  .row {
    display: grid;
    grid-template-columns: 1fr auto auto;
    gap: 0.25rem 1rem;
    align-items: baseline;
  }
  .field-row {
    display: grid;
    gap: 0.25rem;
    font-size: 14px;
    color: var(--muted);
  }
  .sheet {
    display: flex;
    flex-wrap: wrap;
    gap: 1.5rem;
    align-items: flex-start;
  }
  .sheet > section {
    flex: 3 1 480px;
    min-width: 0;
  }
  .side {
    flex: 2 1 320px;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
  }
  .total,
  .group,
  dl div {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 0.75rem;
  }
  .total h2,
  .group h3 {
    margin: 0;
    flex-grow: 1;
  }
  .group {
    padding-top: 1rem;
    font-weight: 600;
  }
  .group h3 {
    font-size: 15px;
    font-weight: 600;
  }
  .swatch {
    width: 12px;
    height: 12px;
    border-radius: 3px;
    flex: none;
  }
  dl {
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
  }
  dd {
    margin: 0;
    font-variant-numeric: tabular-nums;
  }
  .net-row {
    border-top: 2px solid var(--ink);
    padding-top: 0.75rem;
    font-weight: 600;
  }
  .net-row dt {
    font-size: 18px;
  }
  .net-row dd {
    font-size: 26px;
  }
  .bar {
    margin-bottom: 1rem;
    align-items: center;
  }
  .inline {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-size: 14px;
  }
  .fig .unit {
    display: block;
  }
  .unit {
    font-size: 14px;
    color: var(--muted);
  }
  .row input {
    grid-column: 1 / -1;
  }
  li.value {
    grid-template-columns: auto 1fr;
  }
  summary {
    cursor: pointer;
    min-height: 44px;
    display: flex;
    align-items: center;
    font-weight: 500;
  }
  @media (max-width: 420px) {
    li {
      grid-template-columns: 1fr auto;
    }
    .when {
      grid-row: 2;
      grid-column: 1;
    }
    .fig {
      grid-row: 1 / span 2;
      grid-column: 2;
      align-self: center;
    }
    .net {
      font-size: 2.5rem;
    }
  }
</style>
