<script lang="ts">
  import { onMount } from "svelte";
  import { SvelteMap, SvelteSet } from "svelte/reactivity";
  import { ApiError, api, onSignInEnded, onWrongAccount, type OpenInvite, type AccountRow, type SignIn } from "./lib/api";
  import { groupAssets, shareLabel, sheet, worth } from "./lib/balance";
  import { integrityText } from "./lib/manifest";
  import { chartData, hasValues, overviewData } from "./lib/chart";
  import OverviewChart from "./lib/OverviewChart.svelte";
  import OverTimeChart from "./lib/OverTimeChart.svelte";
  import { entryChange, resultingNetWorth } from "./lib/update";
  import { holdingsOf, recordedValues, recordings, valueBefore, valueOn } from "./lib/recordings";
  import { changeOver, changePercent, monthsBack, netWorthOn, periodDates, type PeriodKind } from "./lib/period";
  import { format, formatAmount, formatUnits, parseRate, parseValue } from "./lib/money";
  import { DATE_FORMATS, age, formatDate } from "./lib/display";
  import DateField from "./lib/DateField.svelte";
  import { marketRate, type Market } from "./lib/rates";
  import { CURRENCIES, METALS, NAMED, hasMarket, unitCode, unitLabel } from "./lib/units";
  import { passwordProblem } from "./lib/password";
  import { WeakProtection } from "./lib/crypto";
  import { RestoreError, makeBackup, restoreBackup } from "./lib/backup";
  import {
    addCategory,
    addDimension,
    categoryOf,
    deleteCategory,
    deleteDimension,
    moveCategory,
    moveDimension,
    fileHolding,
    renameCategory,
    renameDimension,
    type Category,
    type Dimension,
    addHolding,
    changePassword,
    changeAdminPassword,
    deleteAccount,
    endSignIns,
    archiveHolding,
    unarchiveHolding,
    correctValue,
    createAdmin,
    createVault,
    deleteHolding,
    inMain,
    lastValue,
    lock,
    lockOnLeave,
    onOtherTabLocked,
    openVault,
    saveRecording,
    moveRecording,
    deleteRecording,
    removeValue,
    recordedRate,
    sharingRate,
    lastRate,
    renameHolding,
    saveRates,
    stashDraft,
    takeDraft,
    unitOf,
    type Holding,
    type Value,
    type Vault,
    type Draft,
    saveFormats,
    type Formats,
  } from "./lib/vault";

  const IDLE_MS = 5 * 60 * 1000;
  const USE_EVENTS = ["keydown", "pointerdown", "touchstart", "scroll", "input"];
  let idleTimer: ReturnType<typeof setTimeout> | undefined;
  /** When the vault was last used, by the clock of the computer, which keeps running while it sleeps. */
  let lastUse = Date.now();

  type View = "loading" | "invalid" | "create" | "create-admin" | "signin" | "vault" | "admin";
  let view = $state<View>("loading");
  let token = "";
  let vault = $state<Vault | null>(null);
  let problems = $state<string[]>([]);
  /** Which part of Settings the problems belong to. */
  let problemsIn = $state<"dimensions" | "signins" | "other">("other");
  let busy = $state(false);

  let username = $state("");
  let password = $state("");
  let currency = $state("");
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

  type Screen = "overview" | "holdings" | "over-time" | "settings" | "record" | "add" | "holding";
  const ADDRESS: Record<Screen, string> = {
    overview: "#/overview",
    holdings: "#/holdings",
    "over-time": "#/over-time",
    settings: "#/settings",
    record: "#/record",
    add: "#/add",
    holding: "#/holding",
  };
  let screen = $state<Screen>("overview");
  let depth = 0;
  let cameFrom = $state<Screen | null>(null);
  const updating = $derived(screen === "record");
  const MENU: [Screen, string][] = [
    ["overview", "Overview"],
    ["holdings", "Holdings"],
    ["over-time", "Over time"],
    ["settings", "Settings"],
  ];
  let upDate = $state(today());
  /** Recording input kept through a lock, put back when a recording is opened. */
  let recDraft: Draft["recording"] | null = null;
  /** The date of the existing recording that is open, or null for a new recording. */
  let recOpen = $state<string | null>(null);
  /** The values as recorded when the open recording was opened, by holding id. */
  let recBase = $state<Record<string, string>>({});
  let ratesEdited = $state(false);
  /** What to do once the user has answered the question about unsaved changes. */
  let pending = $state<(() => void) | null>(null);
  let deletingRec = $state(false);
  let upValues = $state<Record<string, string>>({});
  let openId = $state<string | null>(null);
  let correcting = $state<string | null>(null);
  let correction = $state("");
  let removingValue = $state<string | null>(null);
  let renaming = $state(false);
  let newName = $state("");
  let addFiled = $state<Record<string, string>>({});
  let confirmDelete = $state(false);
  let dimName = $state("");
  let catNames = $state<Record<string, string>>({});
  let renamingDim = $state<string | null>(null);
  let renamingCat = $state<string | null>(null);
  let editName = $state("");
  let deletingDim = $state<string | null>(null);
  let deletingCat = $state<string | null>(null);
  let addingDim = $state(false);
  let addingCat = $state<string | null>(null);
  let currentPw = $state("");
  let newPw = $state("");
  let repeatPw = $state("");
  let changed = $state(false);
  let restored = $state(false);
  let backupFile = $state<File | null>(null);
  let backupPw = $state("");
  let deletingAccount = $state(false);
  let deletePw = $state("");
  let signIns = $state<SignIn[]>([]);
  /** What is being ended: one sign-in, all of them, or nothing. */
  let endingSignIn = $state<string | "all" | null>(null);
  let endPw = $state("");
  let endingAll = $state<string | null>(null);

  const active = $derived((vault?.holdings ?? []).filter((h) => !h.archived));
  const archived = $derived((vault?.holdings ?? []).filter((h) => h.archived));
  const selected = $derived(vault?.holdings.find((h) => h.id === openId));

  const addUnit = $derived(unitPick === "other" ? NAMED + unitName.trim() : (unitPick ?? vault?.currency ?? ""));
  /** The date the rows of the recording are for. */
  const rowsDate = $derived(recOpen ?? upDate);
  const recList = $derived(vault ? recordings(vault) : []);
  const recDates = $derived(new Set(recList.map((r) => r.date)));
  const recRows = $derived(vault ? (recOpen === null ? vault.holdings.filter((h) => !h.archived) : holdingsOf(vault, rowsDate)) : []);
  /** The units outside the main currency that the recording needs rates for. */
  const upUnits = $derived.by(() => {
    const main = vault?.currency;
    const found = new SvelteSet<string>();
    for (const h of recRows) {
      const u = vault ? unitOf(vault, h) : "";
      if (u !== main) found.add(u);
    }
    return [...found];
  });
  const upSheet = $derived(vault ? sheet(vault, recRows) : { assets: [] as Holding[], debts: [] as Holding[] });
  /** Holdings whose recorded value the user has emptied, in an existing recording. */
  const upCleared = $derived(new Set(Object.keys(recBase).filter((id) => !(upValues[id] ?? "").trim())));
  const upResult = $derived(vault ? resultingNetWorth(vault, upValues, upRates, rowsDate, upCleared) : { net: 0n, change: null as bigint | null });
  const dirty = $derived(
    screen === "record" &&
      (ratesEdited ||
        (vault?.holdings ?? []).some((h) => (upValues[h.id] ?? "").trim() !== (recBase[h.id] ?? ""))),
  );
  const typedAny = $derived(Object.values(upValues).some((v) => (v ?? "").trim()));
  const upSince = $derived(recList.find((r) => r.date < rowsDate)?.date);
  function amount(h: Holding, value: string): string {
    const mark = vault?.formats.thousands ?? "";
    return vault && unitOf(vault, h) !== vault.currency && !CURRENCIES.includes(unitOf(vault, h)) ? formatAmount(value, mark) : format(value, mark);
  }
  function signed(units: bigint): string {
    const text = formatUnits(units, vault?.formats.thousands ?? "");
    return units < 0n ? text : `+${text}`;
  }
  const correctingValue = $derived(selected?.values.find((v) => v.id === correcting));

  function validDate(d: string): boolean {
    return /^\d{4}-\d{2}-\d{2}$/.test(d) && d <= today();
  }

  const lookups = new SvelteMap<string, Promise<void>>();

  function forgetMarkets() {
    markets = {};
    asked.clear();
    lookups.clear();
  }

  /** Drops what is known about a date, so the next form that needs it asks again. */
  function forgetMarket(date: string) {
    asked.delete(date);
    lookups.delete(date);
    delete markets[date];
  }

  /** Asks the server for the market rates of a date, once. Nothing but the date is sent. */
  function ensureMarket(date: string): Promise<void> {
    const known = lookups.get(date);
    if (known) return known;
    asked.add(date);
    const lookup = (async () => {
      try {
        const table = await api.rates(date);
        markets[date] = table;
      } catch {
        markets[date] = "failed";
      }
    })();
    lookups.set(date, lookup);
    return lookup;
  }

  function market(unit: string, date: string): { rate: string; day: string } | null {
    const table = markets[date];
    if (!vault || !table || table === "failed" || !hasMarket(unit) || unit === vault.currency) return null;
    return marketRate(table, vault.currency, unit, 12);
  }

  /** The rate a unit starts with: the one recorded on the date, else the last price of a named unit, else the market rate. */
  function proposed(unit: string, date: string): string {
    if (!vault) return "";
    const rec = recordedRate(vault, unit, date)?.rate;
    if (rec !== undefined) return rec;
    if (!hasMarket(unit)) return lastRate(vault, unit, date)?.rate ?? "";
    return market(unit, date)?.rate ?? "";
  }

  function failed(unit: string, date: string): boolean {
    return markets[date] === "failed" && !!vault && unit !== vault.currency && hasMarket(unit);
  }

  /** The lookup worked, but the source has no rate of this unit for the date. */
  function noRate(unit: string, date: string): boolean {
    const table = markets[date];
    return !!vault && !!table && table !== "failed" && unit !== vault.currency && hasMarket(unit) && !market(unit, date);
  }

  $effect(() => {
    if (vault && view === "vault" && screen === "add" && addUnit !== vault.currency && hasMarket(addUnit) && validDate(date))
      void ensureMarket(date);
  });
  $effect(() => {
    if (updating && upUnits.some(hasMarket) && validDate(rowsDate) && (recOpen === null || dirty)) void ensureMarket(rowsDate);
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
    const proposal = proposed(addUnit, date);
    if (!addTouched) addRate = proposal;
  });
  $effect(() => {
    if (!vault || !updating) return;
    const key = rowsDate;
    if (key !== upKey) {
      upKey = key;
      upTouched = {};
    }
    for (const u of upUnits) {
      if (upTouched[u]) continue;
      upRates[u] = proposed(u, rowsDate);
    }
  });

  function resetScreens() {
    // Overwrite before dropping, so no reactive source keeps a typed value alive.
    for (const k of Object.keys(upValues)) upValues[k] = "";
    for (const k of Object.keys(upRates)) upRates[k] = "";
    for (const k of Object.keys(recBase)) recBase[k] = "";
    upValues = {};
    upRates = {};
    upTouched = {};
    upKey = "";
    upDate = today();
    recOpen = null;
    recBase = {};
    ratesEdited = false;
    pending = null;
    deletingRec = false;
    openId = null;
    screen = "overview";
    correcting = null;
    removingValue = null;
    renaming = false;
    confirmDelete = false;
    renamingDim = renamingCat = deletingDim = null;
    dimName = editName = "";
    catNames = {};
    currentPw = newPw = repeatPw = deletePw = "";
    changed = false;
    restored = false;
    backupFile = null;
    backupPw = "";
    deletingAccount = false;
    endingSignIn = null;
    endPw = "";
    signIns = [];
    problems = [];
  }

  /** Clears what belongs to the screen being left, so the next one starts clean. */
  function clearForms() {
    upValues = {};
    upRates = {};
    upTouched = {};
    upKey = "";
    upDate = today();
    recOpen = null;
    recBase = {};
    ratesEdited = false;
    pending = null;
    deletingRec = false;
    correcting = null;
    removingValue = null;
    renaming = false;
    confirmDelete = false;
    renamingDim = renamingCat = deletingDim = null;
    dimName = editName = "";
    catNames = {};
    currentPw = newPw = repeatPw = deletePw = "";
    changed = restored = false;
    backupFile = null;
    backupPw = "";
    deletingAccount = false;
    endingSignIn = null;
    endPw = "";
    problems = [];
    problemsIn = "other";
  }

  /** Shows a screen. The address holds only the screen's fixed name, never anything of the vault. */
  function go(next: Screen, id: string | null = null, replace = false) {
    if (screen === "record" && dirty) {
      pending = () => go(next, id, replace);
      return;
    }
    clearForms();
    const from = screen;
    openId = id;
    screen = next;
    if (next === "settings") void loadSignIns();
    else signIns = [];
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

  let restoring = false;

  function onPop(event: PopStateEvent) {
    const st = event.state as { screen?: Screen; id?: string | null; depth?: number; from?: Screen | null } | null;
    if (!vault || !st?.screen) return;
    if (restoring) {
      restoring = false;
      return;
    }
    if (screen === "record" && dirty) {
      // Stay on the recording and ask first.
      restoring = true;
      history.go(1);
      pending = () => {
        discard();
        history.go(-1);
      };
      return;
    }
    clearForms();
    screen = st.screen;
    if (st.screen === "settings") void loadSignIns();
    else signIns = [];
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
    const before = vault;
    try {
      const restoredVault = await restoreBackup(before, await backupFile.text(), backupPw);
      // The vault was locked meanwhile: the restored one must not come back.
      if (!vault || vault.key !== before.key) return;
      vault = restoredVault;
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
            : failure === "weak_protection"
              ? "The password protection of this backup is too weak to restore it."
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
    // Another sign-in in this browser replaced ours: this tab no longer owns the session.
    onWrongAccount(() => {
      if (vault) void lockVault();
    });
    onSignInEnded(() => lockAnything(false));
    onOtherTabLocked(() => lockAnything(false));
    if (!(await openInvite())) view = "signin";
  });

  /** An invite link followed in an open page shows its screen, unless a vault is open. */
  function onHashChange() {
    if (!vault && view !== "loading" && view !== "admin") void openInvite();
  }

  /** Locks whatever is open: the vault, or the administration screen. */
  function lockAnything(announce = true) {
    if (vault) void lockVault(announce);
    else if (view === "admin") void lockAdmin(announce);
  }

  /** Locks when the computer's clock shows more than the idle time since the last use. */
  function lockIfIdle(): boolean {
    if (!vault && view !== "admin") return false;
    if (Date.now() - lastUse < IDLE_MS) return false;
    lockAnything();
    return true;
  }

  function onUse() {
    if (lockIfIdle()) return;
    restartIdle();
  }

  function restartIdle() {
    clearTimeout(idleTimer);
    lastUse = Date.now();
    if (vault) idleTimer = setTimeout(() => void lockVault(), IDLE_MS);
    else if (view === "admin") idleTimer = setTimeout(() => void lockAdmin(), IDLE_MS);
  }

  $effect(() => {
    if (!vault && view !== "admin") return;
    restartIdle();
    const watch = setInterval(lockIfIdle, 60_000);
    const visible = () => {
      if (document.visibilityState === "visible") lockIfIdle();
    };
    document.addEventListener("visibilitychange", visible);
    const leave = () => {
      lockOnLeave();
      if (!vault) {
        openInvites = [];
        accounts = [];
        newLink = "";
        view = "signin";
        return;
      }
      forgetMarkets();
      vault = null;
      name = value = "";
      resetScreens();
    };
    for (const e of USE_EVENTS) addEventListener(e, onUse, { capture: true, passive: true });
    addEventListener("pagehide", leave);
    return () => {
      clearTimeout(idleTimer);
      clearInterval(watch);
      document.removeEventListener("visibilitychange", visible);
      for (const e of USE_EVENTS) removeEventListener(e, onUse, { capture: true });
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
    if (e instanceof WeakProtection)
      return "The password protection of this account is too weak, so Solvent does not open it.";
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
    if (password !== repeatPw) found.push("The two passwords are not the same.");
    else {
      const weak = passwordProblem(password, username);
      if (weak) found.push(weak);
    }
    if (!currency) found.push("Choose a main currency.");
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
    if (password !== repeatPw) found.push("The two passwords are not the same.");
    else {
      const weak = passwordProblem(password, username);
      if (weak) found.push(weak);
    }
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
    password = repeatPw = "";
    newLink = "";
    openInvites = await api.invites();
    accounts = await api.accounts();
    removing = null;
    view = "admin";
  }

  async function lockAdmin(announce = true) {
    openInvites = [];
    accounts = [];
    removing = null;
    endingAll = null;
    newLink = "";
    currentPw = newPw = repeatPw = "";
    changed = false;
    username = password = repeatPw = "";
    view = "signin";
    await lock(announce);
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

  async function endAll(id: string) {
    busy = true;
    problems = [];
    try {
      await api.endAccountSignIns(id);
      endingAll = null;
    } catch {
      endingAll = null;
      problems = ["The sign-ins were not ended. Check the connection and try again."];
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
    password = repeatPw = "";
    forgetMarkets();
    unitPick = vault?.currency ?? null;
    unitName = "";
    depth = 0;
    cameFrom = null;
    const draft = vault ? await takeDraft(vault) : null;
    if (draft) ({ name, value, date } = draft);
    recDraft = draft?.recording ?? null;
    // Back to the screen the user left, or to Overview when it is gone.
    const where = draft?.where;
    let target: Screen = "overview";
    let id: string | null = null;
    if (vault && where && where.screen in ADDRESS) {
      target = where.screen as Screen;
      if (target === "holding") {
        id = where.id;
        if (!vault.holdings.some((h) => h.id === id)) {
          target = "holdings";
          id = null;
        }
      }
    }
    screen = target;
    openId = id;
    history.replaceState({ screen: target, id, depth: 0, from: null }, "", ADDRESS[target]);
    if (target === "record" && vault) {
      const kept = recDraft;
      recDraft = null;
      if (kept) restoreRecording(kept);
      else if (where?.recording && recordings(vault).some((r) => r.date === where.recording)) openRecording(where.recording, true);
    }
    if (target === "settings") void loadSignIns();
    view = "vault";
  }

  /** What the user typed into the recording form and has not saved, if anything. */
  function typedRecording(): Draft["recording"] {
    const values: Record<string, string> = {};
    let any = false;
    for (const id of new Set([...Object.keys(upValues), ...Object.keys(recBase)])) {
      const typed = upValues[id] ?? "";
      values[id] = typed;
      if (typed.trim() !== (recBase[id] ?? "")) any = true;
    }
    if (!any) return undefined;
    const rates: Record<string, string> = {};
    for (const u of Object.keys(upTouched)) if (upTouched[u] && upRates[u] !== undefined) rates[u] = upRates[u];
    return { open: recOpen, date: upDate, values, rates };
  }

  /** Puts the recording input kept through a lock back into the form. */
  function restoreRecording(d: NonNullable<Draft["recording"]>) {
    if (!vault) return;
    if (d.open !== null && recordings(vault).some((r) => r.date === d.open)) openRecording(d.open, true);
    else {
      recOpen = null;
      recBase = {};
      upDate = d.date;
    }
    upValues = { ...d.values };
    for (const [u, r] of Object.entries(d.rates)) {
      upRates[u] = r;
      upTouched[u] = true;
    }
    upKey = rowsDate;
    ratesEdited = Object.keys(d.rates).length > 0;
  }

  async function lockVault(announce = true) {
    const open = vault;
    // A draft restored but not yet opened is carried forward, so a second lock keeps it.
    const recording = typedRecording() ?? recDraft ?? undefined;
    recDraft = null;
    const where = { screen, id: openId, recording: recOpen };
    if (open) await stashDraft(open, { name, value, date, recording, where }).catch(() => undefined);
    vault = null;
    forgetMarkets();
    password = repeatPw = "";
    name = value = "";
    addFiled = {};
    date = today();
    // The engine keeps the text of the last regular expression match, such as a typed value.
    /^/.test("");
    resetScreens();
    view = "signin";
    history.replaceState(null, "", location.pathname);
    await lock(announce);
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
        const holding = await addHolding(current, name.trim(), clean, date, unit, rate ?? undefined, { ...addFiled });
        current.holdings = [...current.holdings, holding];
        name = value = "";
        addFiled = {};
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

  /** Saves the open recording. Returns whether it was saved. */
  async function persist(): Promise<boolean> {
    const current = vault;
    if (!current) return false;
    const found: string[] = [];
    const entries: { holding: Holding; value: string }[] = [];
    const date = rowsDate;
    for (const h of recRows) {
      const typed = (upValues[h.id] ?? "").trim();
      if (!typed) continue;
      const clean = parseValue(typed);
      if (clean === null) {
        if (!found.includes("Enter a number.")) found.push("Enter a number.");
      } else entries.push({ holding: h, value: clean });
    }
    if (!date) found.push("Enter a date.");
    else if (date > today()) found.push("The date cannot be in the future.");
    const wanted = new Set(entries.map((e) => unitOf(current, e.holding)).filter((u) => u !== current.currency));
    const toSave: { unit: string; date: string; rate: string }[] = [];
    for (const u of wanted) {
      const rate = parseRate(upRates[u] ?? "");
      if (rate === null) {
        if (!found.includes("Enter a rate.")) found.push("Enter a rate.");
      } else toSave.push({ unit: u, date, rate });
    }
    problems = found;
    if (found.length) return false;
    const cleared = recRows.filter((h) => upCleared.has(h.id));
    await mutate(() => saveRecording(current, date, entries, cleared, toSave));
    if (problems.length) return false;
    if (recOpen !== null) {
      recBase = recordedValues(current, date);
      upValues = { ...recBase };
      ratesEdited = false;
      upTouched = {};
      upKey = "";
    } else {
      upValues = {};
      ratesEdited = false;
    }
    return true;
  }

  async function saveValues(event: SubmitEvent) {
    event.preventDefault();
    const wasNew = recOpen === null;
    if ((await persist()) && wasNew) go("overview");
  }

  async function saveAndProceed() {
    const next = pending;
    if (!(await persist())) return;
    pending = null;
    next?.();
  }

  /** Throws away what the user typed and goes back to the recording as it is saved. */
  function discard() {
    upValues = { ...recBase };
    ratesEdited = false;
    upTouched = {};
    upKey = "";
    pending = null;
  }

  function discardAndProceed() {
    const next = pending;
    discard();
    next?.();
  }

  /** Runs an action, after asking about unsaved changes when there are any. */
  function guard(action: () => void) {
    if (screen === "record" && dirty) pending = action;
    else action();
  }

  /** Opens a new recording. */
  function newRecording(date = today()) {
    guard(() => {
      problems = [];
      upValues = {};
      upRates = {};
      upTouched = {};
      upKey = "";
      ratesEdited = false;
      recOpen = null;
      recBase = {};
      deletingRec = false;
      upDate = date;
    });
  }

  /** Opens the recording of a date from the list. */
  function openRecording(date: string, force = false) {
    const open = () => {
      const current = vault;
      if (!current) return;
      problems = [];
      upRates = {};
      upTouched = {};
      upKey = "";
      ratesEdited = false;
      deletingRec = false;
      forgetMarket(date);
      recOpen = date;
      upDate = date;
      recBase = recordedValues(current, date);
      upValues = { ...recBase };
    };
    if (force) open();
    else guard(open);
  }

  /** "Record values": today's recording if there is one, a new one otherwise. */
  function startRecording() {
    go("record");
    if (pending) return;
    const kept = recDraft;
    recDraft = null;
    if (kept) return restoreRecording(kept);
    if (vault && recordings(vault).some((r) => r.date === today())) openRecording(today(), true);
  }

  /** Records a gray value unchanged, and moves to the next field if asked. */
  function confirmGray(h: Holding, next?: HTMLElement | null) {
    const gray = valueBefore(h, rowsDate);
    if (!gray || (upValues[h.id] ?? "").trim()) return;
    upValues[h.id] = gray.value;
    next?.focus();
  }

  function fieldKey(event: KeyboardEvent, h: Holding) {
    if (event.key !== "Enter") return;
    const input = event.currentTarget as HTMLInputElement;
    if (!grayOf(h) || input.value.trim()) return;
    event.preventDefault();
    const fields = [...(input.form?.querySelectorAll<HTMLInputElement>("input[data-field]") ?? [])];
    confirmGray(h, fields[fields.indexOf(input) + 1]);
  }

  /** The gray value of a holding: its latest value before the date, while it has none on that date. */
  function grayOf(h: Holding): { date: string; value: string } | undefined {
    if (valueOn(h, rowsDate)) return undefined;
    return valueBefore(h, rowsDate);
  }

  /** Picking a marked day in a new recording that has nothing typed opens that recording. */
  function pickedDay(day: string) {
    if (recOpen === null && !typedAny && recDates.has(day)) openRecording(day, true);
  }

  async function changeDate() {
    const current = vault;
    const from = recOpen;
    if (!current || from === null) return;
    const to = upDate;
    if (!to) {
      problems = ["Enter a date."];
      return;
    }
    if (to > today()) {
      problems = ["The date cannot be in the future."];
      return;
    }
    if (to === from) return;
    if (recDates.has(to)) {
      problems = ["That date already has a recording."];
      return;
    }
    guard(async () => {
      const units = [...new Set(current.rates.filter((r) => r.date === from).map((r) => r.unit))];
      await mutate(async () => {
        if (units.some(hasMarket)) await Promise.all([ensureMarket(from), ensureMarket(to)]);
        const rates = units.map((unit) => {
          const old = recordedRate(current, unit, from)?.rate ?? "";
          const atFrom = market(unit, from)?.rate;
          const typed = atFrom === undefined || atFrom !== old;
          return { unit, rate: typed ? old : (market(unit, to)?.rate ?? old) };
        });
        await moveRecording(current, from, to, rates);
      });
      if (!problems.length) openRecording(to, true);
    });
  }

  async function removeRecording() {
    const current = vault;
    const date = recOpen;
    if (!current || date === null) return;
    await mutate(() => deleteRecording(current, date));
    if (problems.length) return;
    deletingRec = false;
    forgetMarket(date);
    discard();
    startRecording();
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
    await mutate(async () => {
      await removeValue(vault!, h, v);
      removingValue = null;
      correcting = null;
    });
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

  async function unarchive(h: Holding) {
    const current = vault;
    if (!current) return;
    await mutate(async () => {
      await unarchiveHolding(current, h);
    });
  }

  async function remove(h: Holding) {
    const current = vault;
    if (!current) return;
    await mutate(async () => {
      await deleteHolding(current, h);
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

  /** Opens the field for one name in Settings and closes every other one. */
  function askName(what: "dimension" | "category" | "rename-dimension" | "rename-category" | "delete", id: string, current = "") {
    problems = [];
    addingDim = false;
    addingCat = null;
    renamingDim = null;
    renamingCat = null;
    deletingDim = null;
    deletingCat = null;
    editName = current;
    if (what === "dimension") addingDim = true;
    else if (what === "category") addingCat = id;
    else if (what === "rename-dimension") renamingDim = id;
    else if (what === "delete") deletingDim = id;
    else renamingCat = id;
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
      addingDim = false;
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
      addingCat = null;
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

  async function moveDim(d: Dimension, step: -1 | 1) {
    problemsIn = "dimensions";
    const current = vault;
    if (!current) return;
    await mutate(() => moveDimension(current, d, step));
  }

  async function moveCat(d: Dimension, c: Category, step: -1 | 1) {
    problemsIn = "dimensions";
    const current = vault;
    if (!current) return;
    await mutate(() => moveCategory(current, d, c, step));
  }

  /** Says how many holdings are filed in a dimension, or in one of its categories. */
  function filedIn(d: Dimension, c?: Category): string {
    const n = (vault?.holdings ?? []).filter((h) => {
      const id = h.filed?.[d.id];
      return c ? id === c.id : d.categories.some((x) => x.id === id);
    }).length;
    return n === 1 ? "1 holding is filed in it" : `${n} holdings are filed in it`;
  }

  async function removeCat(d: Dimension, c: Category) {
    problemsIn = "dimensions";
    const current = vault;
    if (!current) return;
    await mutate(async () => {
      await deleteCategory(current, d, c);
      deletingCat = null;
    });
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
    const weak = newPw !== repeatPw ? "The two passwords are not the same." : passwordProblem(newPw, username);
    if (weak) {
      problems = [weak];
      return;
    }
    busy = true;
    problems = [];
    try {
      await changePassword(current, currentPw, newPw);
      currentPw = newPw = repeatPw = "";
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

  async function saveAdminPassword(event: SubmitEvent) {
    event.preventDefault();
    changed = false;
    const weak = newPw !== repeatPw ? "The two passwords are not the same." : passwordProblem(newPw);
    if (weak) {
      problems = [weak];
      return;
    }
    busy = true;
    problems = [];
    try {
      await changeAdminPassword(currentPw, newPw);
      currentPw = newPw = repeatPw = "";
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

  function localDay(seconds: number): string {
    const d = new Date(seconds * 1000);
    const two = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
  }

  async function loadSignIns() {
    try {
      signIns = await api.signIns();
    } catch {
      signIns = [];
    }
  }

  async function endOwnSignIns(event: SubmitEvent) {
    problemsIn = "signins";
    event.preventDefault();
    if (endingSignIn === null) return;
    busy = true;
    problems = [];
    const all = endingSignIn === "all";
    const target = endingSignIn;
    try {
      await endSignIns(endPw, all ? { all: true } : { id: target });
      endPw = "";
      endingSignIn = null;
      const current = signIns.find((x) => x.current);
      if (all || current?.id === target) {
        forgetMarkets();
        vault = null;
        name = value = "";
        password = username = repeatPw = "";
        resetScreens();
        view = "signin";
      } else {
        await loadSignIns();
      }
    } catch (e) {
      problems = [
        e instanceof ApiError && e.code === "wrong_password"
          ? "The password is wrong."
          : e instanceof ApiError && e.status === 429
            ? "Too many attempts. Try again later."
            : "The sign-in was not ended. Check the connection and try again.",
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
      password = username = repeatPw = "";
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
    if (event.key === "Escape") confirmDelete = deletingRec = false;
    if (event.key === "Escape") removingValue = null;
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
  const percent = $derived(vault && period ? changePercent(vault, period) : null);

  let splitId = $state("");
  const split = $derived(
    splitId === "none" ? undefined : (vault?.dimensions.find((d) => d.id === splitId) ?? vault?.dimensions[0]),
  );
  const chart = $derived(vault && period && hasValues(vault) ? chartData(vault, period, split) : null);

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

  // Derived values keep their last result while nothing reads them, so a lock
  // reads them once to let them recompute to empty and drop the vault's data.
  $effect(() => {
    if (vault) return;
    void [active, archived, selected, recList, recDates, recRows, upUnits, upSheet, upResult, upSince, correctingValue, period, startNet, endNet, change, percent, split, chart, balance, groups, totals];
  });
</script>

<svelte:window onkeydown={escape} onpopstate={onPop} onhashchange={onHashChange} />

<div class="app" aria-busy={busy}>
  {#if view === "loading"}
    <p class="note">Loading…</p>
  {:else if view === "invalid"}
    <main class="center"><section class="card">
      <h1>Solvent</h1>
      <p role="alert">This link is not valid.</p>
    </section></main>
  {:else if view === "create-admin"}
    <main class="center"><section class="card">
      <h1>Solvent</h1>
      <form onsubmit={createAdministrator} novalidate>
        <label>Username <input name="username" autocomplete="username" bind:value={username} /></label>
        <label>Password <input type="password" name="password" autocomplete="new-password" bind:value={password} /></label>
        <label>Repeat password <input type="password" name="repeat" autocomplete="new-password" bind:value={repeatPw} /></label>
        {#if problems.length}
          <p role="alert">{problems.join(" ")}</p>
        {/if}
        <button class="main" disabled={busy}>Create administrator</button>
      </form>
    </section></main>
  {:else if view === "admin"}
    <main class="center"><section class="card" data-testid="admin-screen">
      <div class="bar"><button class="quiet" onclick={() => lockAdmin()}>Lock</button></div>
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
      <div class="tw"><table class="t">
        <tbody>
          {#each openInvites as inv (inv.id)}
            <tr data-testid="invite-row">
              <td>{inv.kind === "admin" ? "Administrator" : "User"} invite. Expires {new Date(inv.expires_at * 1000).toLocaleString()}</td>
              <td class="r"><button class="quiet dark" data-testid="invite-revoke" onclick={() => callBack(inv.id)} disabled={busy}>Call back</button></td>
            </tr>
          {/each}
        </tbody>
      </table></div>
      <h2>Accounts</h2>
      <div class="tw"><table class="t">
        <tbody>
          {#each accounts as acc (acc.id)}
            <tr data-testid="account-row">
              <td>{acc.username} ({acc.role === "admin" ? "administrator" : "user"})</td>
              {#if removing === acc.id}
                <td class="r wrap"><span>Removing destroys this account's vault for good.</span>
                  <button class="quiet dark" onclick={() => removeAccount(acc.id)} disabled={busy}>Confirm remove</button>
                  <button class="quiet dark" onclick={() => (removing = null)}>Cancel</button></td>
              {:else if endingAll === acc.id}
                <td class="r wrap"><span>This ends every sign-in of this account. Its vault stays as it is.</span>
                  <button class="quiet dark" onclick={() => endAll(acc.id)} disabled={busy}>Confirm end sign-ins</button>
                  <button class="quiet dark" onclick={() => (endingAll = null)}>Cancel</button></td>
              {:else}
                <td class="r">
                  <button class="quiet dark" onclick={() => (endingAll = acc.id)} disabled={busy}>End all sign-ins</button>
                  <button class="quiet dark apart" data-testid="account-remove" onclick={() => (removing = acc.id)} disabled={busy}>Remove</button>
                </td>
              {/if}
            </tr>
          {/each}
        </tbody>
      </table></div>
      <h2>Password</h2>
      <form onsubmit={saveAdminPassword} novalidate>
        <label>Current password <input type="password" autocomplete="current-password" bind:value={currentPw} /></label>
        <label>New password <input type="password" autocomplete="new-password" bind:value={newPw} /></label>
        <label>Repeat new password <input type="password" autocomplete="new-password" bind:value={repeatPw} /></label>
        <button class="main" disabled={busy}>Change password</button>
      </form>
      {#if changed}
        <p role="status">Password changed.</p>
      {/if}
    </section></main>
  {:else if view === "create" || view === "signin"}
    <main class="center"><section class="card">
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
            >Repeat password
            <input type="password" name="repeat" autocomplete="new-password" bind:value={repeatPw} />
          </label>
          <label
            >Main currency
            <select bind:value={currency}>
              <option value="">Choose a currency</option>
              {#each CURRENCIES as c (c)}<option value={c}>{c}</option>{/each}
            </select>
          </label>
          <p class="note">Everything is converted into this currency. It cannot be changed later.</p>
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
    </section></main>
  {:else if vault}
    {#snippet when(date: string)}
      <span class="when"><span>{formatDate(date, vault?.formats.dateOrder ?? "ymd")}</span> <span data-testid="age">{age(date, today())}</span></span>
    {/snippet}
    {#snippet row(h: Holding)}
      {@const last = lastValue(h)}
      {@const w = worth(vault!, h)}
      <tr data-testid="holding" class="hrow" onclick={() => openHistory(h)}>
        <th scope="row" class="ind"><button class="plain name" onclick={(e) => { e.stopPropagation(); openHistory(h); }}>{h.name}</button></th>
        <td class="r muted">
          {#if last && unitOf(vault!, h) !== vault!.currency}<span data-testid="holding-unit-value">{amount(h, last.value)}&nbsp;{unitLabel(unitOf(vault!, h))}</span>{/if}
        </td>
        <td class="r">{#if last && w !== null}<span data-testid="holding-value">{formatUnits(w, vault!.formats.thousands)}</span>{/if}</td>
        <td class="muted">{#if last}{@render when(last.date)}{/if}</td>
      </tr>
    {/snippet}
    {#snippet holdingHead()}
      <thead><tr><th scope="col" class="w34">Holding</th><th scope="col" class="r w20">Amount</th><th scope="col" class="r w18">{vault?.currency}</th><th scope="col" class="w28">Recorded</th></tr></thead>
    {/snippet}
    {#snippet sharedNote(names: string[], on: string)}
      {#if names.length}
        <span class="date" role="status">Also changes {names.join(", ")} on {formatDate(on, vault?.formats.dateOrder ?? "ymd")}.</span>
      {/if}
    {/snippet}
    {#snippet rateNote(rec: string | undefined, mkt: { rate: string; day: string } | null, current: string, use: () => void, unit: string, on: string)}
      {@const last = vault && unit !== vault.currency ? lastRate(vault, unit, on) : undefined}
      {#if mkt && rec !== undefined && mkt.rate !== rec}
        <span class="date">market rate {mkt.rate}</span>
        <button type="button" class="quiet" onclick={use}>Use market rate</button>
      {:else if mkt && rec === undefined && current === mkt.rate}
        <span class="date">Rate of {formatDate(mkt.day, vault?.formats.dateOrder ?? "ymd")}</span>
      {:else if !mkt && rec === undefined && last}
        <span class="date">{hasMarket(unit) ? "Last rate" : "Price"} {last.rate} since {formatDate(last.since, vault?.formats.dateOrder ?? "ymd")}</span>
      {/if}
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
            <DateField label="From" bind:value={rangeFrom} order={vault.formats.dateOrder} max={today()} />
            <DateField label="To" bind:value={rangeTo} order={vault.formats.dateOrder} max={today()} />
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
        {#if percent}<span class="cur">({percent})</span>{/if}
      </p>
    {/snippet}
    {#snippet back_(label: string, to: Screen)}
      <button class="plain" onclick={() => back(to)}>{label}</button>
    {/snippet}
    <header class="top">
      <span class="brand">Solvent</span>
      <nav aria-label="Menu">
        {#each MENU as [key, label] (key)}
          <a
            href={ADDRESS[key]}
            class:current={screen === key || (key === "holdings" && (screen === "holding" || screen === "add" || screen === "record") && cameFrom !== "overview")}
            aria-current={screen === key ? "page" : undefined}
            onclick={(e) => { e.preventDefault(); if (screen !== key) go(key); }}>{label}</a>
        {/each}
      </nav>
      <div class="lock"><button class="plain" onclick={() => lockVault()}>Lock</button></div>
    </header>
    <main class="page" class:fill={screen === "overview" || screen === "over-time"}>
    {#if vault.damaged > 0}
      <p role="alert" data-testid="damaged">{vault.damaged === 1 ? "1 record is damaged." : `${vault.damaged} records are damaged.`} Restore a backup under Settings to repair the vault.</p>
    {/if}
    {#if vault.integrity.missing + vault.integrity.added + vault.integrity.replaced > 0}
      <p role="alert" data-testid="integrity">{integrityText(vault.integrity)} Restore a backup under Settings to repair the vault.</p>
    {/if}
    {#if screen === "overview"}
      <section class="overview">
        <div class="ov-top">
          <div>
            <h1 class="label">Net worth</h1>
            <p class="net" data-testid="net-worth">
              <span>{formatUnits(totals.net, vault.formats.thousands)}</span>
              <span class="cur">{vault.currency}</span>
            </p>
          </div>
          {#if active.length}
            <button class="main" onclick={startRecording}>Record values</button>
          {:else}
            <button class="main" onclick={() => go("add")}>Add holding</button>
          {/if}
        </div>
        <div class="head">
          <div class="head-left">
            {@render changeLine()}
            {@render periodLabel()}
          </div>
          {@render periodButtons()}
        </div>
        <div class="fill-chart">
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
        </div>
      </section>
    {:else if screen === "over-time"}
      <section class="overview">
        <div class="titlebar"><h1>Over time</h1>{@render periodLabel()}</div>
        <div class="figs">
          <p class="label">Net worth at the start: <span data-testid="start-net-worth">{formatUnits(startNet, vault.formats.thousands)} on {formatDate(period?.start ?? "", vault.formats.dateOrder)}</span></p>
          <p class="label">Net worth at the end: <span data-testid="end-net-worth">{formatUnits(endNet, vault.formats.thousands)} on {formatDate(period?.end ?? "", vault.formats.dateOrder)}</span></p>
          {@render changeLine()}
        </div>
        <div class="fill-chart ot">
          {#if period && vault}
            {#if chart}
              <OverTimeChart data={chart} dimensions={vault.dimensions} splitId={split?.id ?? "none"} onsplit={(id) => (splitId = id)} currency={vault.currency} mark={vault.formats.thousands} order={vault.formats.dateOrder}>
                {#snippet lead()}{@render periodButtons()}{/snippet}
              </OverTimeChart>
            {:else}
              {@render periodButtons()}
              <p class="label">There is nothing to chart yet.</p>
            {/if}
          {/if}
        </div>
      </section>
    {:else if screen === "settings"}
      <h1>Settings</h1>
      <div class="card panel" data-testid="settings">
      <section class="sec" data-testid="settings-section">
        <h2>Dimensions</h2>
        <div class="sec-body" data-testid="dimensions">
          {#if vault.dimensions.length}
            <div class="tw"><table class="t dims">
              {#each vault.dimensions as d, di (d.id)}
                <tbody data-testid="dimension">
                  <tr>
                    <th scope="row">
                      <strong class="name">{d.name}</strong>
                      {#if renamingDim === d.id}
                        <form class="name-form" onsubmit={(e) => { e.preventDefault(); void saveDimName(d); }} novalidate>
                          <input aria-label="Name" autocomplete="off" bind:value={editName} />
                          <button class="quiet" disabled={busy}>Save</button>
                          <button type="button" class="quiet" onclick={() => (renamingDim = null)}>Cancel</button>
                          <button type="button" class="quiet apart" onclick={() => { renamingDim = null; deletingDim = d.id; }}>Delete</button>
                        </form>
                      {/if}
                    </th>
                    <td class="r">
                      <span class="racts2">
                        {#if di > 0}<button class="plain" onclick={() => moveDim(d, -1)} disabled={busy}>Move up</button>{/if}
                        {#if di < vault.dimensions.length - 1}<button class="plain" onclick={() => moveDim(d, 1)} disabled={busy}>Move down</button>{/if}
                        <button class="plain" onclick={() => askName("category", d.id)}>Add category</button>
                        {#if renamingDim !== d.id}
                          <button class="plain" onclick={() => askName("rename-dimension", d.id, d.name)}>Edit</button>
                        {/if}
                      </span>
                    </td>
                  </tr>
                  {#if addingCat === d.id}
                    <tr>
                      <td colspan="2" class="ind">
                        <form class="name-form" onsubmit={(e) => { e.preventDefault(); void addCat(d); }} novalidate>
                          <input aria-label="Category name" autocomplete="off" bind:value={catNames[d.id]} />
                          <button class="quiet" disabled={busy}>Save</button>
                        </form>
                      </td>
                    </tr>
                  {/if}
                  {#if deletingDim === d.id}
                    <tr>
                      <td colspan="2" class="wrap">
                        <span>Delete {d.name}? {filedIn(d)}. Holdings stay.</span>
                        <span class="acts">
                          <button class="quiet" onclick={() => removeDim(d)} disabled={busy}>Confirm delete</button>
                          <button class="quiet" onclick={() => (deletingDim = null)}>Cancel</button>
                        </span>
                      </td>
                    </tr>
                  {/if}
                  {#each d.categories as c, ci (c.id)}
                    <tr data-testid="category">
                      <th scope="row" class="ind">
                        <span class="name">{c.name}</span>
                        {#if renamingCat === c.id}
                          <form class="name-form" onsubmit={(e) => { e.preventDefault(); void saveCatName(d, c); }} novalidate>
                            <input aria-label="Name" autocomplete="off" bind:value={editName} />
                            <button class="quiet" disabled={busy}>Save</button>
                            <button type="button" class="quiet" onclick={() => (renamingCat = null)}>Cancel</button>
                            <button type="button" class="quiet apart" onclick={() => { renamingCat = null; deletingCat = c.id; }}>Delete</button>
                          </form>
                        {/if}
                      </th>
                      <td class="r">
                        <span class="racts2">
                          {#if ci > 0}<button class="plain" onclick={() => moveCat(d, c, -1)} disabled={busy}>Move up</button>{/if}
                          {#if ci < d.categories.length - 1}<button class="plain" onclick={() => moveCat(d, c, 1)} disabled={busy}>Move down</button>{/if}
                          {#if renamingCat !== c.id}
                            <button class="plain" onclick={() => askName("rename-category", c.id, c.name)}>Edit</button>
                          {/if}
                        </span>
                      </td>
                    </tr>
                    {#if deletingCat === c.id}
                      <tr>
                        <td colspan="2" class="wrap">
                          <span>Delete {c.name}? {filedIn(d, c)}. Holdings stay.</span>
                          <span class="acts">
                            <button class="quiet" onclick={() => removeCat(d, c)} disabled={busy}>Confirm delete</button>
                            <button class="quiet" onclick={() => (deletingCat = null)}>Cancel</button>
                          </span>
                        </td>
                      </tr>
                    {/if}
                  {/each}
                </tbody>
              {/each}
            </table></div>
          {/if}
          {#if addingDim}
            <form class="name-form" onsubmit={addDim} novalidate>
              <input aria-label="Name" autocomplete="off" bind:value={dimName} />
              <button class="quiet" disabled={busy}>Save</button>
            </form>
          {/if}
          <div><button class="quiet" onclick={() => { askName("dimension", ""); dimName = ""; }}>Add dimension</button></div>
          {#if problemsIn === "dimensions" && problems.length}
            <p role="alert">{problems.join(" ")}</p>
          {/if}
        </div>
      </section>
      <section class="sec" data-testid="settings-section">
        <h2>Dates and numbers</h2>
        <div class="sec-body"><div class="fields">
          <label><span>Date format</span>
            <select aria-label="Date format" value={vault.formats.dateOrder} onchange={(e) => chooseFormats(e.currentTarget, "dateOrder")} disabled={busy}>
              {#each DATE_FORMATS as f (f.id)}
                <option value={f.id}>{f.example}</option>
              {/each}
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
        </div></div>
      </section>
      <section class="sec" data-testid="settings-section">
        <h2>Password</h2>
        <div class="sec-body">
          <form class="fields" onsubmit={savePassword} novalidate>
            <label>Current password <input type="password" autocomplete="current-password" bind:value={currentPw} /></label>
            <label>New password <input type="password" autocomplete="new-password" bind:value={newPw} /></label>
            <label>Repeat new password <input type="password" autocomplete="new-password" bind:value={repeatPw} /></label>
            <button class="quiet" disabled={busy}>Change password</button>
          </form>
          {#if changed}
            <p role="status">Password changed.</p>
          {/if}
        </div>
      </section>
      <section class="sec" data-testid="settings-section">
        <h2>Backup</h2>
        <div class="sec-body">
          <div><button class="quiet" onclick={downloadBackup} disabled={busy}>Download backup</button></div>
          <form onsubmit={restoreFromFile} novalidate>
            <p class="plain-text">Restoring replaces everything in this vault with the backup. Nothing is merged.</p>
            <div class="fields">
              <label>Backup file <input type="file" accept=".json,application/json" onchange={(e) => (backupFile = e.currentTarget.files?.[0] ?? null)} /></label>
              <label>Backup password <input type="password" autocomplete="off" bind:value={backupPw} /></label>
              <button class="quiet" disabled={busy}>Restore backup</button>
            </div>
          </form>
          {#if restored}
            <p role="status">Backup restored.</p>
          {/if}
        </div>
      </section>
      <section class="sec" data-testid="settings-section">
        <h2>Sign-ins</h2>
        <div class="sec-body" data-testid="sign-ins">
          <div class="tw"><table class="t">
            <tbody>
              {#each signIns as si (si.id)}
                <tr data-testid="session-row">
                  <td>
                    Began {formatDate(localDay(si.began_at), vault.formats.dateOrder)}
                    {new Date(si.began_at * 1000).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    {#if si.current}<strong>This sign-in</strong>{/if}
                  </td>
                  <td class="r"><button class="plain" onclick={() => { endingSignIn = si.id; endPw = ""; problems = []; }} disabled={busy}>End</button></td>
                </tr>
              {/each}
            </tbody>
          </table></div>
          {#if endingSignIn === null}
            <div><button class="quiet" onclick={() => { endingSignIn = "all"; endPw = ""; problems = []; }} disabled={busy}>End all sign-ins</button></div>
          {:else}
            <form onsubmit={endOwnSignIns} novalidate>
              <p class="plain-text">{endingSignIn === "all" ? "This ends every sign-in of the account, this one too." : "This ends the chosen sign-in."}</p>
              <div class="fields">
                <label>Password <input type="password" autocomplete="current-password" bind:value={endPw} /></label>
                <button class="quiet" disabled={busy}>Confirm end sign-in</button>
                <button type="button" class="quiet" onclick={() => { endingSignIn = null; endPw = ""; problems = []; }}>Cancel</button>
              </div>
            </form>
          {/if}
          {#if problemsIn === "signins" && problems.length}
            <p role="alert">{problems.join(" ")}</p>
          {/if}
        </div>
      </section>
      <section class="sec" data-testid="settings-section">
        <h2>Account</h2>
        <div class="sec-body">
          {#if deletingAccount}
            <form onsubmit={removeOwnAccount} novalidate>
              <p class="plain-text">Deleting the account destroys the vault and everything in it for good.</p>
              <div class="fields">
                <label>Password <input type="password" autocomplete="current-password" bind:value={deletePw} /></label>
                <button class="quiet" disabled={busy}>Confirm delete account</button>
                <button type="button" class="quiet" onclick={() => { deletingAccount = false; deletePw = ""; problems = []; }}>Cancel</button>
              </div>
            </form>
          {:else}
            <div><button class="quiet" onclick={() => { deletingAccount = true; problems = []; changed = false; }}>Delete account</button></div>
          {/if}
        </div>
      </section>
      {#if problemsIn === "other" && problems.length}
        <p role="alert" class="panel-alert">{problems.join(" ")}</p>
      {/if}
      </div>
    {:else if screen === "holding" && selected}
            {@const other = unitOf(vault, selected) !== vault.currency}
      {@const nowWorth = worth(vault, selected)}
      <div class="hist" data-testid="history">
      <div class="titlebar">
        <div class="crumb">
          {@render back_("Holdings", "holdings")}
          <span aria-hidden="true">/</span>
          <h1>{selected.name}</h1>
        </div>
        <div class="acts">
          <button class="plain" onclick={() => { renaming = true; newName = selected.name; problems = []; }}>Rename</button>
          {#if !selected.archived}
            <button class="plain" onclick={() => archive(selected)} disabled={busy}>Archive</button>
          {:else}
            <button class="plain" onclick={() => unarchive(selected)} disabled={busy}>Undo archive</button>
          {/if}
          {#if !selected.archived && active.length}
            <button class="main" onclick={startRecording}>Record values</button>
          {/if}
        </div>
      </div>
      {#if selected.archived}<p class="note">Archived</p>{/if}
      {#if renaming}
        <div class="acts">
          <label>Name <input autocomplete="off" bind:value={newName} /></label>
          <button class="quiet" onclick={() => saveName(selected)} disabled={busy}>Save name</button>
        </div>
      {/if}
      {#if problems.length}
        <p role="alert">{problems.join(" ")}</p>
      {/if}
      <div class="now">
        {#if nowWorth !== null}
          <div class="big" data-testid="holding-worth">{formatUnits(nowWorth, vault.formats.thousands)} <span class="cur">{vault.currency}</span></div>
        {/if}
        {#if other && lastValue(selected)}
          <div class="muted">{amount(selected, lastValue(selected)?.value ?? "0")} {unitLabel(unitOf(vault, selected))}, {@render when(lastValue(selected)?.date ?? "")}</div>
        {/if}
        {#if vault.dimensions.length}
          <div data-testid="filing" class="filing">
            {#each vault.dimensions as d (d.id)}
              <label class="inline"><span>{d.name}</span>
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
      </div>
      <section class="card">
        <div class="tw"><table class="t">
          <thead><tr>
            <th scope="col" class="w13">Date</th><th scope="col">Age</th>
            <th scope="col" class="r">{other ? unitCode(unitOf(vault, selected)) : vault.currency}</th>
            {#if other}<th scope="col" class="r">Rate</th><th scope="col" class="r">{vault.currency}</th>{/if}
            <th scope="col" class="r">Change</th><th scope="col" class="r"><span class="sr">Actions</span></th>
          </tr></thead>
          <tbody>
            {#each selected.values as v, i (v.id)}
              {@const mine = inMain(vault, selected, v)}
              {@const prev = selected.values[i + 1] ? inMain(vault, selected, selected.values[i + 1]) : null}
              <tr data-testid="value" class="vrow">
                <th scope="row">{formatDate(v.date, vault.formats.dateOrder)}</th>
                <td class="muted" data-testid="age">{age(v.date, today())}</td>
                {#if correcting === v.id}
                  <td class="r" colspan={other ? 4 : 2}>
                    <span class="corr">
                      <label>Value <input class="cell" inputmode="decimal" autocomplete="off" bind:value={correction} /></label>
                      {#if other}
                        <label>Rate <input class="cell" inputmode="decimal" autocomplete="off" bind:value={corrRate} /></label>
                        {@render sharedNote(sharingRate(vault, unitOf(vault, selected), v.date, corrRate, selected), v.date)}
                        {@render rateNote(recordedRate(vault, unitOf(vault, selected), v.date)?.rate, market(unitOf(vault, selected), v.date), corrRate, () => (corrRate = market(unitOf(vault!, selected), v.date)?.rate ?? corrRate), unitOf(vault, selected), v.date)}
                        {#if failed(unitOf(vault, selected), v.date)}
                          <span role="alert">The rates could not be looked up. Enter the rate yourself.</span>
                        {:else if noRate(unitOf(vault, selected), v.date)}
                          <span role="status">No market rate exists for that date.</span>
                        {/if}
                      {/if}
                    </span>
                  </td>
                  <td class="r">
                    <span class="racts3">
                      <button class="quiet" onclick={() => saveCorrection(selected, v)} disabled={busy}>Save correction</button>
                      <button class="quiet" onclick={() => { correcting = null; removingValue = null; problems = []; }}>Cancel</button>
                      <button class="link apart" onclick={() => (removingValue = v.id)} disabled={busy}>Remove</button>
                    </span>
                  </td>
                {:else}
                  <td class="r">{amount(selected, v.value)}</td>
                  {#if other}
                    <td class="r muted">{recordedRate(vault, unitOf(vault, selected), v.date)?.rate ?? ""}</td>
                    <td class="r">{mine === null ? "" : formatUnits(mine, vault.formats.thousands)}</td>
                  {/if}
                  <td class="r">{mine !== null && prev !== null ? signed(mine - prev) : ""}</td>
                  <td class="r">
                    <span class="racts">
                      <button class="link" onclick={() => { forgetMarket(v.date); correcting = v.id; correction = v.value; corrRate = recordedRate(vault!, unitOf(vault!, selected), v.date)?.rate ?? ""; problems = []; }}>Correct</button>
                    </span>
                  </td>
                {/if}
              </tr>
              {#if correcting === v.id && removingValue === v.id}
                <tr>
                  <td colspan={other ? 7 : 5} class="wrap">
                    <div class="confirm">
                      <span>Remove the value {amount(selected, v.value)} of {formatDate(v.date, vault.formats.dateOrder)}?</span>
                      <span class="acts">
                        <button class="quiet" onclick={() => removeOne(selected, v)} disabled={busy}>Confirm remove</button>
                        <button class="quiet" onclick={() => (removingValue = null)}>Cancel</button>
                      </span>
                    </div>
                  </td>
                </tr>
              {/if}
            {/each}
          </tbody>
        </table></div>
      </section>
      <div class="danger">
        <button class="plain" onclick={() => { confirmDelete = true; }}>Delete</button>
        {#if confirmDelete}
          <div class="confirm">
            <span>Delete {selected.name} with its {selected.values.length === 1 ? "1 value" : `${selected.values.length} values`}?</span>
            <span class="acts">
              <button class="quiet" onclick={() => remove(selected)} disabled={busy}>Confirm delete</button>
              <button class="quiet" onclick={() => (confirmDelete = false)}>Cancel</button>
            </span>
          </div>
        {/if}
      </div>
      </div>
    {:else if screen === "record"}
      {@const title = recOpen === null ? `New recording ${formatDate(upDate || today(), vault.formats.dateOrder)}` : `Existing recording ${formatDate(recOpen, vault.formats.dateOrder)}`}
      {#if pending}
        <section class="card" role="alertdialog" aria-label="Unsaved changes">
          <p>You have unsaved changes.</p>
          <p class="acts">
            <button class="main" onclick={saveAndProceed} disabled={busy}>Save</button>
            <button class="quiet" onclick={discardAndProceed}>Discard</button>
            <button class="quiet" onclick={() => (pending = null)}>Keep editing</button>
          </p>
          {#if problems.length}
            <p role="alert">{problems.join(" ")}</p>
          {/if}
        </section>
      {/if}
      <div class="rec">
        <details class="rec-list" open={window.innerWidth >= 900}>
          <summary>Recordings</summary>
          <div data-testid="recordings">
            <button type="button" class="quiet new" onclick={() => newRecording()}>New recording</button>
            <ul>
              {#each recList as r (r.date)}
                <li>
                  <button type="button" class="quiet entry" data-testid="recording" aria-current={recOpen === r.date ? "true" : undefined} class:on={recOpen === r.date} onclick={() => openRecording(r.date)}>
                    <span class="date">{formatDate(r.date, vault.formats.dateOrder)}{#if recOpen === r.date} <span class="open-mark">(open)</span>{/if}</span>
                    <span class="fig" data-testid="recording-net-worth">{formatUnits(r.net, vault.formats.thousands)}</span>
                    <span class="date fig" data-testid="recording-change">{r.change === null ? "" : signed(r.change)}</span>
                  </button>
                </li>
              {/each}
            </ul>
          </div>
        </details>
        <div class="rec-main">
          <form class="upd" id="rec-form" onsubmit={saveValues} aria-label={title} novalidate>
            <div class="rec-head">
              <h1 data-testid="recording-title">{recOpen === null ? "New recording" : "Existing recording"}</h1>
              <div class="head-tool">
                <DateField label="Date" bind:value={upDate} order={vault.formats.dateOrder} max={today()} marked={recDates} onpick={pickedDay} />
                {#if recOpen !== null}
                  <button type="button" class="quiet" onclick={changeDate} disabled={busy}>Change date</button>
                {/if}
              </div>
              {#if upUnits.length}
                <div class="rates" data-testid="rates">
                  {#each upUnits as u (u)}
                    <div class="rate" data-testid="rate-row">
                      <label>Rate {unitCode(u)}
                        <input
                          inputmode="decimal"
                          autocomplete="off"
                          bind:value={upRates[u]}
                          oninput={() => { upTouched[u] = true; ratesEdited = true; }}
                        />
                      </label>
                      {@render rateNote(recordedRate(vault, u, rowsDate)?.rate, market(u, rowsDate), upRates[u] ?? "", () => { upRates[u] = market(u, rowsDate)?.rate ?? ""; upTouched[u] = true; ratesEdited = true; }, u, rowsDate)}
                    </div>
                  {/each}
                </div>
              {/if}
            </div>
            {#if upUnits.some((u) => failed(u, rowsDate))}
              <p role="alert">The rates could not be looked up. Enter them yourself.</p>
            {:else if upUnits.some((u) => noRate(u, rowsDate))}
              <p role="status">No market rate exists for that date.</p>
            {/if}
            {#if recOpen === null && recDates.has(upDate)}
              <p class="note" data-testid="recording-note">This date already has a recording. Values you leave empty keep their recorded value, and saving replaces the ones you typed.</p>
            {/if}
            <section class="card rec-form">
              {#each [["Assets", upSheet.assets], ["Debts", upSheet.debts]] as [heading, list] (heading)}
                {#if (list as Holding[]).length}
                  <h2>{heading}</h2>
                  <div class="tw"><table class="t">
                    <thead>
                      <tr><th scope="col">Holding</th><th scope="col">Last recorded</th><th scope="col" class="r">Value</th><th scope="col"><span class="sr">Unchanged</span></th><th scope="col" class="r">Change in {vault.currency}</th></tr>
                    </thead>
                    <tbody>
                      {#each list as Holding[] as h (h.id)}
                        {@const gray = grayOf(h)}
                        {@const before = valueBefore(h, rowsDate)}
                        {@const there = valueOn(h, rowsDate)}
                        {@const moved = entryChange(vault, h, upValues, upRates, rowsDate)}
                        <tr data-testid="update-row">
                          <th scope="row"><span class="name">{h.name}</span></th>
                          <td class="muted">{#if before}{@render when(before.date)}{/if}</td>
                          <td class="r">
                            <span class="vcell">
                              <input
                                aria-label={h.name}
                                data-field
                                inputmode="decimal"
                                autocomplete="off"
                                placeholder={gray ? amount(h, gray.value) : ""}
                                bind:value={upValues[h.id]}
                                onkeydown={(e) => fieldKey(e, h)}
                              />
                              <span class="unit">{unitCode(unitOf(vault, h))}</span>
                            </span>
                            {#if recOpen === null && there && (upValues[h.id] ?? "").trim() && (parseValue(upValues[h.id] ?? "") ?? upValues[h.id]) !== there.value}
                              <span class="date" data-testid="recorded-beside">Recorded: {amount(h, there.value)}</span>
                            {/if}
                          </td>
                          <td>
                            {#if gray && !(upValues[h.id] ?? "").trim()}
                              <button type="button" class="link" tabindex="-1" onclick={() => confirmGray(h)}>Unchanged</button>
                            {/if}
                          </td>
                          <td class="r" data-testid="row-change">{moved === null ? "" : signed(moved)}</td>
                        </tr>
                      {/each}
                    </tbody>
                  </table></div>
                {/if}
              {/each}
            </section>
            {#if recOpen !== null}
              <div class="danger">
                <button type="button" class="quiet" onclick={() => (deletingRec = true)}>Delete recording</button>
                {#if deletingRec}
                  {@const n = holdingsOf(vault, recOpen).filter((h) => h.values.some((x) => x.date === recOpen)).length}
                  <div class="confirm">
                    <span>Delete the recording of {formatDate(recOpen, vault.formats.dateOrder)} with its {n === 1 ? "1 value" : `${n} values`}?</span>
                    <span class="acts">
                      <button type="button" class="quiet" onclick={removeRecording} disabled={busy}>Confirm delete</button>
                      <button type="button" class="quiet" onclick={() => (deletingRec = false)}>Keep recording</button>
                    </span>
                  </div>
                {/if}
              </div>
            {/if}
          </form>
        </div>
      </div>
      <div class="result-bar" data-testid="result-bar">
        <div class="res">
          <span class="res-label">Net worth with these values</span>
          <span class="res-net" data-testid="result-net-worth">{formatUnits(upResult.net, vault.formats.thousands)}</span>
          <span class="res-change"><strong data-testid="result-change">{upResult.change === null ? "" : signed(upResult.change)}</strong>{#if upSince} <span class="date">since {formatDate(upSince, vault.formats.dateOrder)}</span>{/if}</span>
        </div>
        {#if problems.length && !pending}
          <p role="alert" class="res-alert">{problems.join(" ")}</p>
        {/if}
        {#if !pending}
          <div class="acts">
          <button class="quiet" onclick={() => back("overview")}>Cancel</button>
          <button class="main" disabled={busy} type="submit" form="rec-form">Save</button>
        </div>
        {/if}
      </div>
    {:else if screen === "add"}
      <h1>Add holding</h1>
      <section class="card add-panel" data-testid="add-panel">
        <form onsubmit={add} novalidate>
            <div class="add-grid">
              <label class="g-name">Name <input name="name" autocomplete="off" bind:value={name} /></label>
              <label class="g-value">Value <input name="value" inputmode="decimal" autocomplete="off" bind:value /></label>
              <div class="g-date"><DateField label="Date" name="date" bind:value={date} order={vault.formats.dateOrder} max={today()} /></div>
              <div class="field-row g-unit">
                <label for="unit">Unit</label>
                <select id="unit" bind:value={unitPick}>
                  {#each CURRENCIES as c (c)}<option value={c}>{c}</option>{/each}
                  {#each METALS as m (m.code)}<option value={m.code}>{m.label}</option>{/each}
                  <option value="other">Other unit…</option>
                </select>
              </div>
              {#if unitPick === "other"}
                <label class="g-uname">Unit name <input autocomplete="off" bind:value={unitName} /></label>
              {/if}
              {#if addUnit !== vault.currency}
                <label class="g-rate">Rate <input inputmode="decimal" autocomplete="off" bind:value={addRate} oninput={() => (addTouched = true)} /></label>
              {/if}
            </div>
            {#if addUnit !== vault.currency}
              <div data-testid="rate-row">
              {@render sharedNote(sharingRate(vault, addUnit, date, addRate), date)}
              {@render rateNote(recordedRate(vault, addUnit, date)?.rate, market(addUnit, date), addRate, () => { addRate = market(addUnit, date)?.rate ?? addRate; addTouched = true; }, addUnit, date)}
              </div>
              {#if failed(addUnit, date)}
                <p role="alert">The rates could not be looked up. Enter the rate yourself.</p>
              {:else if noRate(addUnit, date)}
                <p role="status">No market rate exists for that date.</p>
              {/if}
            {/if}
            {#if vault.dimensions.length}
              <div class="filing" data-testid="add-filing">
                {#each vault.dimensions as d (d.id)}
                  <label class="inline"><span>{d.name}</span>
                    <select aria-label={d.name} value={addFiled[d.id] ?? ""} onchange={(e) => (addFiled[d.id] = e.currentTarget.value)}>
                      <option value="">Not filed</option>
                      {#each d.categories as c (c.id)}<option value={c.id}>{c.name}</option>{/each}
                    </select>
                  </label>
                {/each}
              </div>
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
      <div class="titlebar">
        <h1>Holdings</h1>
        <div class="acts">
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
            <button class="main" onclick={startRecording}>Record values</button>
          {/if}
        </div>
      </div>
      <div class="sheet">
        <section class="card" data-testid="assets">
          <div class="total"><h2>Assets</h2><span data-testid="assets-total" class="fig">{formatUnits(balance.assetsTotal, vault.formats.thousands)}</span></div>
          <div class="tw"><table class="t">
            {@render holdingHead()}
            <tbody>
              {#if groups}
                {#each groups as g (g.key)}
                  <tr class="grp" data-testid="group">
                    <th scope="row"><span class="swatch" data-testid="group-colour" aria-hidden="true" style:background-color={g.colour} style:background-image={g.pattern}></span><h3>{g.name ?? "Not filed"}</h3></th>
                    <td></td>
                    <td class="r"><span class="fig">{formatUnits(g.total, vault.formats.thousands)}</span></td>
                    <td class="share" data-testid="group-share">{shareLabel(g.total, balance.assetsTotal) ?? ""}</td>
                  </tr>
                  {#each g.holdings as h (h.id)}{@render row(h)}{/each}
                {/each}
              {:else}
                {#each balance.assets as h (h.id)}{@render row(h)}{/each}
              {/if}
            </tbody>
          </table></div>
        </section>
        <div class="side">
          <section class="card" data-testid="debts">
            <div class="total"><h2>Debts</h2><span data-testid="debts-total" class="fig">{formatUnits(balance.debtsTotal, vault.formats.thousands)}</span></div>
            <div class="tw"><table class="t">
              {@render holdingHead()}
              <tbody>{#each balance.debts as h (h.id)}{@render row(h)}{/each}</tbody>
            </table></div>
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
                      <button class="plain name" onclick={() => openHistory(h)}>{h.name}</button>
                    </li>
                  {/each}
                </ul>
              </details>
            </section>
          {/if}
        </div>
      </div>
    {/if}
    </main>
  {/if}
</div>

<style>
  .app {
    min-height: 100vh;
  }
  .center {
    display: block;
    max-width: 1096px;
    margin: 0 auto;
    padding: 0 1rem;
  }
  .center .card {
    margin-top: 2rem;
  }
  .page {
    display: flex;
    flex-direction: column;
    gap: 16px;
    padding: 22px 28px;
    min-width: 0;
    width: 100%;
    max-width: 1600px;
    margin: 0 auto;
  }
  .page > * {
    flex: none;
    min-width: 0;
  }
  .page.fill {
    min-height: 100vh;
  }
  .hist {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .top {
    background: #fff;
    border-bottom: 1px solid var(--line);
    padding: 10px 16px;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 16px;
  }
  .brand {
    font-size: 16px;
    font-weight: 600;
  }
  nav {
    display: flex;
    flex-wrap: wrap;
    gap: 2px 4px;
    flex: 1;
  }
  nav a {
    color: var(--muted);
    text-decoration: none;
    display: flex;
    align-items: center;
    min-height: 34px;
    padding: 0 12px;
    border-radius: 6px;
  }
  nav a[aria-current="page"] {
    background: var(--page);
    color: var(--ink);
    text-decoration: underline;
    text-underline-offset: 6px;
    font-weight: 600;
  }
  @media (min-width: 900px) {
    .app:has(> .top) {
      display: grid;
      grid-template-columns: 208px minmax(0, 1fr);
      align-items: start;
    }
    .top {
      position: sticky;
      top: 0;
      height: 100vh;
      flex-direction: column;
      flex-wrap: nowrap;
      align-items: stretch;
      gap: 18px;
      padding: 18px 12px;
      border-bottom: 0;
      border-right: 1px solid var(--line);
    }
    .brand {
      padding: 0 12px;
    }
    nav {
      flex-direction: column;
      flex-wrap: nowrap;
      flex: 1;
    }
    .lock {
      padding: 0 4px;
    }
  }
  h1 {
    font-weight: 500;
    font-size: 22px;
    margin: 0;
  }
  h2 {
    font-weight: 600;
    font-size: 16px;
    margin: 0 0 0.5rem;
  }
  .card {
    background: #fff;
    border: 1px solid var(--line);
    border-radius: 8px;
    padding: 12px 16px;
  }
  .titlebar {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 10px 16px;
  }
  .crumb {
    display: flex;
    align-items: baseline;
    gap: 8px;
    color: var(--muted);
  }
  .overview {
    display: flex;
    flex-direction: column;
    gap: 16px;
    flex: 1 1 auto;
    min-height: 0;
  }
  .ov-top {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: flex-start;
    gap: 16px;
  }
  .ov-top h1.label {
    font-size: 14px;
    font-weight: 400;
    margin: 0;
  }
  .fill-chart {
    flex: 1 1 0;
    min-height: 240px;
    position: relative;
  }
  .fill-chart > :global(.chart-link) {
    position: absolute;
    inset: 0;
    height: auto;
    min-height: 0;
  }
  .head {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 10px 16px;
  }
  .head-left {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0 12px;
  }
  .now {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px 28px;
  }
  .now .big {
    font-size: 28px;
    font-weight: 300;
    font-variant-numeric: tabular-nums;
  }
  .filing {
    display: flex;
    gap: 16px;
  }
  .tw {
    position: relative;
    overflow-x: auto;
  }
  .t {
    border-collapse: separate;
    border-spacing: 0;
    width: 100%;
    font-variant-numeric: tabular-nums;
  }
  .t td,
  .t th {
    border-top: 1px solid var(--line);
    padding: 0 12px;
    height: 36px;
    font-weight: 400;
    text-align: left;
    white-space: nowrap;
  }
  .t thead th {
    border-top: 0;
    height: 30px;
    font-size: 13px;
    color: var(--muted);
  }
  .t .r {
    text-align: right;
  }
  .t .w34 { width: 34%; }
  .t .w20 { width: 20%; }
  .t .w18 { width: 18%; }
  .t .w28 { width: 28%; }
  .t .w13 { width: 13%; }
  .t tbody tr:hover td,
  .t tbody tr:hover th {
    background: #f4f9fa;
  }
  .t th.ind {
    padding-left: 30px;
  }
  .hrow {
    cursor: pointer;
  }
  .grp th,
  .grp td {
    background: #f4f9fa;
    font-weight: 600;
  }
  .grp h3 {
    display: inline;
    margin: 0;
    font-size: 14px;
    font-weight: 600;
  }
  .grp .swatch {
    display: inline-block;
    vertical-align: middle;
    margin-right: 8px;
    width: 10px;
    height: 10px;
    border-radius: 2px;
  }
  .when > span:first-child::after {
    content: ",";
  }
  .muted {
    color: var(--muted);
  }
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  .racts {
    display: inline-flex;
    gap: 12px;
    opacity: 0;
  }
  .vrow:hover .racts,
  .vrow:focus-within .racts {
    opacity: 1;
  }
  @media (pointer: coarse) {
    .racts {
      opacity: 1;
    }
  }
  .corr {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
  .corr label {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 6px;
  }
  .corr input {
    width: 8rem;
  }
  .note {
    font-size: 13px;
    color: var(--muted);
    margin: 0;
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
    font-size: 14px;
    min-height: 32px;
    padding: 0 8px;
    border: 1px solid var(--border);
    border-radius: 6px;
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
    font-size: 14px;
    cursor: pointer;
    min-height: 32px;
    border-radius: 6px;
    padding: 0 12px;
  }
  button.plain,
  button.link {
    background: none;
    border: 0;
    color: var(--ink);
    padding: 0 8px;
  }
  button.link {
    padding: 0;
    text-decoration: underline;
    text-underline-offset: 3px;
    text-decoration-color: var(--border);
  }
  button.name {
    font-weight: 500;
    padding: 0;
  }
  @media (pointer: coarse) {
    button,
    input:not([type="checkbox"]),
    select,
    nav a,
    summary {
      min-height: 44px;
    }
    .t td,
    .t th {
      height: 44px;
    }
    .t thead th {
      height: 36px;
    }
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
    font-size: 80px;
    letter-spacing: -0.035em;
    line-height: 1.1;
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
    font-size: 16px;
    margin: 0 0 0 0.6rem;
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
  .field-row {
    display: grid;
    gap: 0.25rem;
    font-size: 14px;
    color: var(--muted);
  }
  .sheet {
    display: flex;
    flex-wrap: wrap;
    gap: 16px;
    align-items: flex-start;
  }
  .sheet > section {
    flex: 3 1 520px;
    min-width: 0;
  }
  .side {
    flex: 2 1 400px;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .total,
  dl div {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 0.75rem;
  }
  .total h2 {
    margin: 0;
    flex-grow: 1;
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
    font-size: 14px;
  }
  .net-row dd {
    font-size: 20px;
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
  .unit {
    font-size: 14px;
    color: var(--muted);
  }
  .rec {
    display: flex;
    flex-wrap: wrap;
    gap: 16px 20px;
    align-items: flex-start;
  }
  .rec > * {
    min-width: 0;
  }
  .rec-list {
    flex: 0 0 240px;
  }
  .rec-main {
    flex: 1 1 560px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .upd {
    gap: 12px;
  }
  .rec-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px 16px;
  }
  .rec-head .head-tool {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .rec-head .head-tool :global(.datefield) {
    flex-direction: row;
    align-items: center;
    gap: 8px;
  }
  .rec-head :global(.datefield label) {
    color: var(--muted);
  }
  .rec-head :global(.datefield input) {
    width: 116px;
  }
  .rates {
    flex: 1 1 auto;
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    align-items: center;
    gap: 10px 16px;
  }
  .rate {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .rate label {
    display: flex;
    align-items: center;
    gap: 8px;
    white-space: nowrap;
  }
  .rate input {
    width: 84px;
    text-align: right;
  }
  .confirm {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 16px;
  }
  .rec-form {
    background: #fff;
    border: 1px solid var(--line);
    border-radius: 8px;
    padding: 0 0 4px;
  }
  .rec-form h2 {
    margin: 0;
    padding: 12px 12px 0;
  }
  .rec-form h2:not(:first-child) {
    padding-top: 16px;
  }
  .vcell {
    display: inline-flex;
    align-items: center;
    justify-content: flex-end;
    gap: 8px;
  }
  .vcell input {
    width: 120px;
    min-height: 28px;
    height: 28px;
    text-align: right;
  }
  .vcell .unit {
    min-width: 3ch;
    text-align: left;
    font-size: 13px;
  }
  .rec-list ul {
    list-style: none;
    margin: 0.5rem 0 0;
    padding: 0;
    display: grid;
    gap: 2px;
  }
  .rec-list li {
    display: block;
    padding: 0;
    border: 0;
  }
  .entry {
    width: 100%;
    display: grid;
    grid-template-columns: 1fr auto auto;
    gap: 0 8px;
    align-items: center;
    text-align: left;
    border: 0;
    font-variant-numeric: tabular-nums;
  }
  .entry.on {
    background: var(--ink);
    color: #fff;
    font-weight: 500;
  }
  .entry.on .date {
    color: #fff;
  }
  .rec-list .new {
    margin-bottom: 4px;
  }
  .note {
    font-size: 14px;
    color: var(--muted);
  }
  .result-bar {
    position: sticky;
    bottom: 0;
    z-index: 2;
    margin: 0 -28px -22px;
    padding: 10px 28px;
    background: #fff;
    border-top: 1px solid var(--line);
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px 24px;
  }
  .res {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 2px 14px;
  }
  .res > * {
    white-space: nowrap;
  }
  .res-label {
    color: var(--muted);
  }
  .res-change strong {
    display: inline-block;
    min-width: 1ch;
    min-height: 1.4em;
    vertical-align: bottom;
  }
  .res-net {
    font-size: 28px;
    font-weight: 300;
    letter-spacing: -0.02em;
    font-variant-numeric: tabular-nums;
  }
  .res-alert {
    flex: 1 1 100%;
    order: 3;
  }
  .result-bar .acts {
    flex-wrap: nowrap;
  }
  @media (min-width: 900px) {
    .rec-list summary {
      display: none;
    }
  }
  @media (max-width: 600px) {
    .result-bar {
      margin: 0 -12px -16px;
      padding: 8px 12px;
    }
    .rates {
      justify-content: flex-start;
    }
    .rec-form .tw {
      overflow-x: visible;
    }
    .rec-form .t,
    .rec-form .t tbody {
      display: block;
    }
    .rec-form .t thead {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }
    .rec-form .t tr {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: center;
      column-gap: 12px;
      padding: 6px 12px;
      border-top: 1px solid var(--line);
    }
    .rec-form .t td,
    .rec-form .t th {
      border-top: 0;
      height: auto;
      min-height: 28px;
      padding: 2px 0;
    }
    .rec-form .t th[scope="row"] {
      grid-column: 1 / 3;
      grid-row: 1;
      overflow-wrap: anywhere;
    }
    .rec-form .t td:nth-child(2) {
      grid-column: 1;
      grid-row: 2;
    }
    .rec-form .t td:nth-child(3) {
      grid-column: 1;
      grid-row: 3;
      text-align: left;
    }
    .rec-form .t td:nth-child(4) {
      grid-column: 2;
      grid-row: 3;
    }
    .rec-form .t td:nth-child(5) {
      grid-column: 2;
      grid-row: 2;
    }
    .rec-form .t .vcell {
      justify-content: flex-start;
    }
  }
  .add-panel {
    max-width: 480px;
    width: 100%;
  }
  .add-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.9rem;
    align-items: start;
  }
  .add-grid > * {
    min-width: 0;
  }
  .g-name {
    grid-column: 1 / 3;
  }
  .g-value {
    grid-column: 1;
    grid-row: 2;
  }
  .g-unit {
    grid-column: 2;
    grid-row: 2;
  }
  .g-date {
    grid-column: 1;
    grid-row: 3;
  }
  .g-uname {
    grid-column: 2;
    grid-row: 3;
  }
  .g-rate {
    grid-column: 1;
    grid-row: 4;
  }
  .panel {
    padding: 0;
  }
  .sec {
    display: grid;
    grid-template-columns: 180px minmax(0, 1fr);
    gap: 10px 32px;
    padding: 18px 20px;
    border-top: 1px solid var(--line);
  }
  .sec:first-child {
    border-top: 0;
  }
  .sec h2 {
    margin: 0;
  }
  .sec-body {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-width: 0;
  }
  .panel-alert {
    padding: 0 20px 16px;
  }
  .fields {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    align-items: flex-end;
  }
  .fields input:not([type="checkbox"]):not([type="file"]),
  .fields select {
    width: 240px;
    max-width: 100%;
  }
  .plain-text {
    margin: 0;
    color: var(--ink);
  }
  .dims th {
    white-space: normal;
  }
  .dims th .name-form {
    margin-top: 4px;
  }
  .name-form {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .name-form input {
    width: 220px;
    max-width: 100%;
  }
  .dims td.ind {
    padding-left: 30px;
  }
  .t td.wrap {
    white-space: normal;
  }
  .dims td.wrap {
    white-space: normal;
  }
  .apart {
    margin-left: 32px;
  }
  .danger {
    margin-top: 24px;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }
  .racts3 {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    white-space: nowrap;
  }
  .racts2 {
    display: inline-flex;
    justify-content: flex-end;
  }
  .figs {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 28px;
  }
  .figs .label,
  .figs :global(.change),
  .titlebar .label {
    margin: 0;
  }
  .fill-chart.ot {
    min-height: min-content;
  }
  @media (max-width: 899px) {
    .sec {
      grid-template-columns: minmax(0, 1fr);
    }
  }
  summary {
    cursor: pointer;
    min-height: 44px;
    display: flex;
    align-items: center;
    font-weight: 500;
  }
  @media (max-width: 600px) {
    .when {
      display: flex;
      flex-wrap: wrap;
      column-gap: 0.4em;
    }
    .when > span {
      white-space: nowrap;
    }
    .t td,
    .t th {
      white-space: normal;
      padding: 4px 6px;
    }
    .t th.ind {
      padding-left: 12px;
    }
    .page {
      padding: 16px 12px;
    }
  }
  @media (max-width: 420px) {
    li {
      grid-template-columns: 1fr auto;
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
