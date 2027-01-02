import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { DB } from "../../web/playwright.config";
import type { Browser, Locator, Page } from "@playwright/test";
import { STRONG, expect, invite } from "./fixtures";

let counter = 0;
/** A username no other test uses. */
export function uniqueName(prefix = "user"): string {
  counter += 1;
  return `${prefix}${Date.now().toString(36)}${counter}`;
}

/** Removes digit grouping and spaces so that "CHF 1'000" and "1000" compare equal. */
export function norm(text: string): string {
  return text.replace(/−/g, "-").replace(/['’   , ]/g, "");
}

/** The first number shown in an element, without grouping, as a string such as "-500000". */
export async function figure(locator: Locator): Promise<string | undefined> {
  const text = norm(await locator.innerText());
  return text.match(/-?\d+(\.\d+)?/)?.[0];
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

/** A local date as yyyy-mm-dd, `days` days and `years` years from today. */
export function isoDate(days = 0, years = 0): string {
  const d = new Date();
  d.setFullYear(d.getFullYear() + years);
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Whether `text` shows the date `iso` in any common notation. */
export function showsDate(text: string, iso: string): boolean {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  const candidates = [
    iso,
    `${d}.${m}.${y}`,
    `${pad(d)}.${pad(m)}.${y}`,
    `${d}/${m}/${y}`,
    `${pad(d)}/${pad(m)}/${y}`,
    `${m}/${d}/${y}`,
    `${pad(m)}/${pad(d)}/${y}`,
    ...["en-US", "en-GB", "de-CH", "de-DE"].flatMap((l) => [
      date.toLocaleDateString(l),
      date.toLocaleDateString(l, { dateStyle: "medium" }),
      date.toLocaleDateString(l, { dateStyle: "long" }),
    ]),
  ];
  const hay = norm(text);
  return candidates.some((c) => hay.includes(norm(c)));
}

/*
 * UI conventions the scenario tests rely on for date fields and date formats.
 *
 * - A date field (labelled "Date", "From" or "To") is a text input with the
 *   accessible name of its label. It shows and accepts dates in the format the
 *   vault uses, so a test types the date written in that format. Without a
 *   chosen format the format is 2026-12-31, so typing an ISO date works.
 * - Next to every date field, inside the same parent element, is a button
 *   "Open calendar". It opens an element with role dialog that holds the
 *   buttons "Previous month" and "Next month", column headers for the weekdays
 *   starting with Monday (role columnheader) and one button per day of the shown
 *   month, named by the day number ("7"). Days after today are disabled. Picking
 *   a day closes the dialog and fills the field. The calendar starts on the
 *   month of the date in the field.
 * - Settings has a select labelled "Date format" whose options are labelled by
 *   example dates: "31.12.2026", "31/12/2026", "12/31/2026", "2026-12-31" and
 *   "31 Dec 2026".
 * - A date that cannot be read leaves the field marked invalid and shows an
 *   element with role alert that names the expected format, such as 31.12.2026.
 */

export type DateFormat =
  "31.12.2026" | "31/12/2026" | "12/31/2026" | "2026-12-31" | "31 Dec 2026";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** An ISO date written in one of the date formats, such as "07.03.2026". */
export function formatDate(
  iso: string,
  format: DateFormat = "2026-12-31",
): string {
  const [y, m, d] = iso.split("-");
  switch (format) {
    case "31.12.2026":
      return `${d}.${m}.${y}`;
    case "31/12/2026":
      return `${d}/${m}/${y}`;
    case "12/31/2026":
      return `${m}/${d}/${y}`;
    case "31 Dec 2026":
      return `${d} ${MONTHS[Number(m) - 1]} ${y}`;
    default:
      return iso;
  }
}

/** Types an ISO date, written in the date format, into a date field and moves on. */
export async function fillDate(
  field: Locator,
  iso: string,
  format: DateFormat = "2026-12-31",
): Promise<void> {
  await field.fill(formatDate(iso, format));
  await field.press("Tab");
}

/** Types text as it is into a date field and moves on. */
export async function typeDate(field: Locator, text: string): Promise<void> {
  await field.fill(text);
  await field.press("Tab");
}

/** Opens the calendar of a date field and returns it. */
export async function openCalendar(field: Locator): Promise<Locator> {
  await field
    .locator("xpath=..")
    .getByRole("button", { name: "Open calendar" })
    .click();
  const calendar = field.page().getByRole("dialog");
  await expect(calendar).toBeVisible();
  return calendar;
}

/*
 * UI conventions the scenario tests rely on for recordings and for managing
 * holdings.
 *
 * Recordings (all values of one date, with their rates):
 * - "Record values" (Overview and Holdings) opens the recording screen: a new
 *   recording for today, or the recording of today if there is one. The screen
 *   shows, from left to right on a computer, the list of recordings, the form
 *   and the resulting net worth with the rates; on a phone they stack.
 * - The form has the role form, and its accessible name is its title:
 *   "New recording <date>" or "Existing recording <date>", the date written in
 *   the date format of the vault.
 * - The list has testid "recordings". It starts with a button "New recording",
 *   then one entry per recording, newest first, each with testid "recording"
 *   (a button; clicking it opens the recording). An entry shows the date and
 *   holds "recording-net-worth" (figure) and "recording-change" (signed
 *   figure; nothing but zero, or no digit at all, when no recording lies
 *   before). The open entry has aria-current="true", no other entry has it. On
 *   a phone the list is folded away behind a toggle with the text "Recordings"
 *   until the user opens it.
 * - The form has a field labelled "Date" (a date field, see below). In an
 *   existing recording a button "Change date" moves the whole recording at
 *   once to the date in the field (no "Save" needed); a date that has a
 *   recording, or one in the future, is refused with an element of role alert.
 * - One row per active holding, plus the archived holdings that have a value in
 *   the recording (testid "update-row", assets before debts), showing the name,
 *   the unit, the date (any written form) and age (testid "age") of the last
 *   value before the date of the recording (only when there is one), and one
 *   input labelled exactly by the name of the holding. A last value that is not
 *   part of the recording is the placeholder of the input (the gray value),
 *   and the row then has a button "Unchanged". Enter in such a field confirms
 *   it and moves to the next field. After confirming, the input holds the value
 *   and the row has no "Unchanged" button. The buttons never take the Tab key.
 * - A new recording on a date that has a recording shows an element with
 *   testid "recording-note" saying that this date has a recording. Inside the
 *   row of a holding whose typed value differs from the recorded one, an
 *   element "recorded-beside" shows the recorded value; there is none in other
 *   rows.
 * - Rates are inputs labelled "Rate <CODE>" in elements with testid "rate-row",
 *   beside the table (not necessarily inside the form).
 * - Beside the form: the resulting net worth (testid "result-net-worth") and
 *   its change (testid "result-change", written like "+200", "+0" or "-50", or
 *   without a digit for no change), and the buttons "Save", "Cancel"
 *   and, in an existing recording, "Delete recording" (a button at the end of
 *   the form, below the last holding row, asking with "Confirm delete" and
 *   "Keep recording"; Escape cancels).
 * - Saving a new recording leads to Overview, an existing one stays open.
 *   "Cancel" leads to the screen the user came from. When there are unsaved
 *   changes, leaving the form (another recording, "New recording", the menu,
 *   "Cancel") asks with buttons "Save" and "Discard"; without changes nothing
 *   is asked. Errors and failures appear in an element with role alert.
 * - In the calendar of the date field, a day that has a recording has
 *   data-recorded="true" and "recording" in its accessible name (such as
 *   "7, recording"); other days have neither.
 *
 * Holdings:
 * - Opening a holding's history: a link or button named exactly after the holding. The
 *   history (testid "history") holds one row per recorded value (testid "value")
 *   with its value and date, plus buttons "Rename", "Archive" and a way back ("Back" or "Holdings", link or button).
 *   Each value row has a button "Correct". After "Correct" the row shows a field
 *   labelled "Value" (holding the value as entered) and the buttons "Save correction",
 *   "Cancel" and "Remove" (set apart, at least 24 pixels from the others).
 *   "Remove" asks "Remove the value <value> of <date>?" with "Confirm remove" and
 *   "Cancel" elsewhere than "Remove". "Rename" shows a field labelled "Name" and a
 *   button "Save name". Both fields are inside the history.
 * - The button "Delete" stands at the end of the screen, below the history (not
 *   necessarily inside it). It asks "Delete <name> with its <n> values?" with
 *   "Confirm delete" and "Cancel", not where "Delete" stood; Escape cancels.
 * - Active holdings are rows with testid "holding"; archived ones are rows with
 *   testid "archived-holding", and a button named after the holding opens its history.
 */

/** The row of an active holding in the list. */
export function holdingRow(page: Page, name: string): Locator {
  return page.getByTestId("holding").filter({ hasText: name });
}

export type Screen = "Overview" | "Holdings" | "Over time" | "Settings";

const SCREEN_HASH: Record<Screen, string> = {
  Overview: "#/overview",
  Holdings: "#/holdings",
  "Over time": "#/over-time",
  Settings: "#/settings",
};

/** The menu of an open vault. */
export function menu(page: Page): Locator {
  return page.getByRole("navigation", { name: "Menu" });
}

/** Waits until Solvent has finished saving, which it shows with `aria-busy`. */
export async function settled(page: Page): Promise<void> {
  await expect(page.locator("main[aria-busy=true]")).toHaveCount(0);
}

/** Goes to a screen of the menu by its entry, unless it is shown already. */
export async function goTo(page: Page, screen: Screen): Promise<void> {
  await settled(page);
  if (new URL(page.url()).hash !== SCREEN_HASH[screen]) {
    await menu(page).getByRole("link", { name: screen, exact: true }).click();
    // Unsaved changes of a recording are asked about first: discard them.
    const discard = page.getByRole("button", { name: "Discard", exact: true });
    await expect(async () => {
      if (await discard.isVisible()) await discard.click();
      expect(new URL(page.url()).hash).toBe(SCREEN_HASH[screen]);
    }).toPass();
  }
  await expect(
    menu(page).getByRole("link", { name: screen, exact: true }),
  ).toHaveAttribute("aria-current", "page");
}

/** Opens Over time from the menu. */
export async function openOverTime(page: Page): Promise<void> {
  await goTo(page, "Over time");
  await expect(page.getByTestId("start-net-worth")).toBeVisible();
}

/** The form of the recording that is open. */
export function recordingForm(page: Page): Locator {
  return page.getByRole("form", { name: /recording/i });
}

/** The entries of the list of recordings, newest first. */
export function recordingEntries(page: Page): Locator {
  return page.getByTestId("recording");
}

/** The entry of the list for the recording of `iso`. */
export function recordingEntry(
  page: Page,
  iso: string,
  format: DateFormat = "2026-12-31",
): Locator {
  return recordingEntries(page).filter({ hasText: formatDate(iso, format) });
}

/** The row of a holding in the form of a recording. */
export function updateRow(page: Page, name: string): Locator {
  return recordingForm(page)
    .getByTestId("update-row")
    .filter({ hasText: name });
}

/** The field for the value of a holding in the form of a recording. */
export function valueField(page: Page, name: string): Locator {
  return recordingForm(page).getByLabel(name, { exact: true });
}

/** The date field of the form of a recording. */
export function recordingDate(page: Page): Locator {
  return recordingForm(page).getByLabel("Date", { exact: true });
}

/** The field for the rate of a unit beside the table, such as "USD". */
export function rateField(page: Page, code: string): Locator {
  return page.getByLabel(`Rate ${code}`, { exact: true });
}

/** The gray last value in a field (its placeholder), without grouping. */
export async function grayValue(field: Locator): Promise<string> {
  return norm((await field.getAttribute("placeholder")) ?? "");
}

/** Unfolds the list of recordings where it is folded away, as on a phone. */
export async function unfoldRecordings(page: Page): Promise<void> {
  if (await page.getByTestId("recording").first().isVisible()) return;
  await page.getByText("Recordings", { exact: true }).click();
  await expect(page.getByTestId("recording").first()).toBeVisible();
}

/** Opens the recording screen with "Record values" from Overview or Holdings. */
export async function pressRecordValues(
  page: Page,
  from: "Overview" | "Holdings" = "Holdings",
): Promise<Locator> {
  await goTo(page, from);
  await page
    .getByRole("button", { name: "Record values", exact: true })
    .click();
  const form = recordingForm(page);
  await expect(form).toBeVisible();
  return form;
}

/** Opens a new recording (for today) from Overview or Holdings. */
export async function openUpdate(
  page: Page,
  from: "Overview" | "Holdings" = "Holdings",
): Promise<Locator> {
  const form = recordingForm(page);
  if (!(await form.isVisible())) await pressRecordValues(page, from);
  const existing = page.getByRole("button", { name: "Delete recording" });
  if ((await existing.count()) > 0) {
    await unfoldRecordings(page);
    await page
      .getByRole("button", { name: "New recording", exact: true })
      .click();
  }
  await expect(form).toHaveAccessibleName(/new recording/i);
  return form;
}

/** Opens the existing recording of `iso` from the list of recordings. */
export async function openRecording(
  page: Page,
  iso: string,
  format: DateFormat = "2026-12-31",
): Promise<Locator> {
  const form = recordingForm(page);
  if (!(await form.isVisible())) await pressRecordValues(page);
  await unfoldRecordings(page);
  await recordingEntry(page, iso, format).click();
  await expect(form).toHaveAccessibleName(
    new RegExp(`existing recording.*${formatDate(iso, format)}`, "i"),
  );
  return form;
}

/** Records values in a new recording, optionally for a date, and saves it. */
export async function updateAll(
  page: Page,
  values: Record<string, string>,
  date?: string,
  format: DateFormat = "2026-12-31",
): Promise<Locator> {
  const form = await openUpdate(page);
  if (date) await fillDate(recordingDate(page), date, format);
  for (const [name, value] of Object.entries(values)) {
    await valueField(page, name).fill(value);
  }
  await page.getByRole("button", { name: "Save", exact: true }).click();
  // Saving a new recording leads to Overview; a failure keeps the form with an alert.
  await page.waitForFunction(
    () =>
      document.querySelector('form[aria-label*="recording" i]') === null ||
      document.querySelector('[role="alert"]') !== null,
  );
  if ((await page.getByRole("alert").count()) === 0)
    await goTo(page, "Holdings");
  return form;
}

/** The figure of the resulting net worth shown while a recording is open. */
export async function resultNetWorth(
  form: Locator,
): Promise<string | undefined> {
  return figure(form.page().getByTestId("result-net-worth"));
}

/** The change of the resulting net worth as written, such as "+200", "+0" or "-50". */
export async function resultChange(form: Locator): Promise<string | undefined> {
  const text = norm(await form.page().getByTestId("result-change").innerText());
  return text.match(/[+-]\d+(\.\d+)?/)?.[0];
}

/** Whether a written change says there is none: no digit other than zero. */
export function isNoChange(text: string): boolean {
  return !/[1-9]/.test(norm(text));
}

/** Chooses "Cancel" and then "Discard" in the question about unsaved changes. */
export async function cancelAndDiscard(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await page.getByRole("button", { name: "Discard", exact: true }).click();
}

/** The dates of a holding's history rows, as the history shows them, with its values. */
export async function historyTexts(
  page: Page,
  name: string,
): Promise<string[]> {
  const history = await openHistory(page, name);
  const rows = await history.getByTestId("value").allInnerTexts();
  await closeHistory(page);
  return rows;
}

/** Opens the history of a holding, active or archived, from Holdings. */
export async function openHistory(page: Page, name: string): Promise<Locator> {
  await settled(page);
  if (!(await page.getByTestId("history").isVisible())) {
    await goTo(page, "Holdings");
    const open = holdingOpener(page, name);
    if (!(await open.isVisible())) {
      await page.getByText("Archived holdings", { exact: true }).click();
    }
    await open.click();
  }
  const history = page.getByTestId("history");
  await expect(history).toBeVisible();
  return history;
}

/** The name of a holding in a list: plain text that opens it, a link or a button. */
export function holdingOpener(page: Page, name: string): Locator {
  return page
    .getByRole("link", { name, exact: true })
    .or(page.getByRole("button", { name, exact: true }))
    .first();
}

/** The way back from a single holding to Holdings, a link or button. */
export function backToHoldings(page: Page): Locator {
  const history = page.getByTestId("history");
  return history
    .getByRole("button", { name: "Back", exact: true })
    .or(history.getByRole("link", { name: "Back", exact: true }))
    .or(history.getByRole("link", { name: "Holdings", exact: true }))
    .or(history.getByRole("button", { name: "Holdings", exact: true }))
    .first();
}

/** Whether an element is really shown: drawn, not hidden and not transparent. */
export async function isShown(locator: Locator): Promise<boolean> {
  if (!(await locator.isVisible())) return false;
  return locator.evaluate((el) => {
    for (let e: Element | null = el; e; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.visibility === "hidden" || s.display === "none") return false;
      if (parseFloat(s.opacity) < 0.5) return false;
    }
    return true;
  });
}

/** Leaves an open history with its way back to Holdings. */
export async function closeHistory(page: Page): Promise<void> {
  await settled(page);
  await backToHoldings(page).click();
  await expect(page.getByTestId("history")).toHaveCount(0);
}

/** Creates a vault through the UI from a fresh invite link and leaves it open. */
export async function createVault(
  page: Page,
  opts: {
    username?: string;
    password?: string;
    currency?: string;
    link?: string;
  } = {},
): Promise<{ username: string; password: string }> {
  const username = opts.username ?? uniqueName();
  const password = opts.password ?? STRONG;
  await page.goto(opts.link ?? invite());
  await fillCreateForm(page, {
    username,
    password,
    currency: opts.currency ?? "CHF",
  });
  await page
    .getByLabel("I understand that a lost password cannot be recovered")
    .check();
  await page.getByRole("button", { name: "Create vault" }).click();
  await expect(page.getByTestId("net-worth")).toBeVisible();
  return { username, password };
}

export async function fillCreateForm(
  page: Page,
  f: { username: string; password: string; currency: string },
): Promise<void> {
  await page.getByLabel("Username").fill(f.username);
  await page.getByLabel("Password", { exact: true }).fill(f.password);
  await page.getByLabel("Repeat password", { exact: true }).fill(f.password);
  await page.getByLabel("Main currency").selectOption(f.currency);
}

/** Opens the screen for adding a holding from Holdings. */
export async function openAdd(page: Page): Promise<void> {
  if (new URL(page.url()).hash !== "#/add") {
    await goTo(page, "Holdings");
    await page
      .getByRole("button", { name: "Add holding", exact: true })
      .click();
    await page.waitForURL((u) => u.hash === "#/add");
  }
}

/** Waits until saving a new holding led back to Holdings, or failed with an alert. */
async function settledAfterAdding(page: Page): Promise<void> {
  await page.waitForFunction(
    () =>
      location.hash === "#/holdings" ||
      document.querySelector('[role="alert"]') !== null,
  );
}

/** Adds a holding on the screen of its own and waits for the list of Holdings. */
export async function addHolding(
  page: Page,
  name: string,
  value: string,
  date?: string,
  format: DateFormat = "2026-12-31",
): Promise<void> {
  await openAdd(page);
  await page.getByLabel("Name", { exact: true }).fill(name);
  await page.getByLabel("Value", { exact: true }).fill(value);
  if (date) await fillDate(page.getByLabel("Date"), date, format);
  await page.getByRole("button", { name: "Add holding" }).click();
  await settledAfterAdding(page);
}

/** Adds a holding with its categories chosen in the form, and waits for the list of Holdings. */
export async function addFiledHolding(
  page: Page,
  name: string,
  value: string,
  filing: Record<string, string>,
): Promise<void> {
  await openAdd(page);
  await page.getByLabel("Name", { exact: true }).fill(name);
  await page.getByLabel("Value", { exact: true }).fill(value);
  for (const [dimension, category] of Object.entries(filing)) {
    await page
      .getByLabel(dimension, { exact: true })
      .selectOption({ label: category });
  }
  await page.getByRole("button", { name: "Add holding" }).click();
  await settledAfterAdding(page);
}

export async function signIn(
  page: Page,
  username: string,
  password: string,
): Promise<void> {
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Open vault" }).click();
}

export async function lock(page: Page): Promise<void> {
  await settled(page);
  await page.getByRole("button", { name: "Lock", exact: true }).click();
  await expect(page.getByRole("button", { name: "Open vault" })).toBeVisible();
}

/** Goes to Overview and locks, for tests about what happens after signing in, not about the screen. */
export async function lockOnOverview(page: Page): Promise<void> {
  await goTo(page, "Overview");
  await lock(page);
}

/** A fresh browser: no storage, no cookies shared with other contexts. */
export async function freshPage(
  browser: Browser,
  baseURL: string | undefined,
): Promise<Page> {
  const context = await browser.newContext({ baseURL });
  return context.newPage();
}

export async function hasNoHorizontalOverflow(page: Page): Promise<boolean> {
  return page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth,
  );
}

/** The decimal strings shown as values inside an element (dates and names are not values). */
export async function shownValues(holding: Locator): Promise<string[]> {
  return holding.evaluate((el) => {
    const out: string[] = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const t = (n.textContent ?? "")
        .replace(/CHF|EUR|USD/g, "")
        .replace(/−/g, "-")
        .replace(/['’   , ]/g, "");
      if (/^-?\d+([.]\d+)?$/.test(t)) out.push(t);
    }
    return out;
  });
}

/** The right edge in pixels of the text that shows the value inside a holding. */
export async function valueRightEdge(holding: Locator): Promise<number> {
  return holding.evaluate((el) => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const t = (n.textContent ?? "")
        .replace(/CHF|EUR|USD/g, "")
        .replace(/−/g, "-")
        .replace(/['’   , ]/g, "");
      if (/^-?\d+([.]\d+)?$/.test(t)) {
        const range = document.createRange();
        range.selectNodeContents(n);
        const rects = range.getClientRects();
        return rects[rects.length - 1].right;
      }
    }
    return Number.NaN;
  });
}

/** Everything the page keeps in browser storage, as one searchable string. */
export async function browserStorageDump(page: Page): Promise<string> {
  return page.evaluate(async () => {
    const out: string[] = [];
    const ser = (v: unknown): string =>
      JSON.stringify(v, (_k, x) => {
        if (typeof CryptoKey !== "undefined" && x instanceof CryptoKey)
          return "[CryptoKey]";
        const bytes =
          x instanceof ArrayBuffer
            ? new Uint8Array(x)
            : ArrayBuffer.isView(x)
              ? new Uint8Array(x.buffer, x.byteOffset, x.byteLength)
              : null;
        if (bytes) {
          let s = "";
          for (const b of bytes) s += String.fromCharCode(b);
          return `${s} ${btoa(s)}`;
        }
        return x;
      });
    out.push(ser({ ...localStorage }), ser({ ...sessionStorage }));
    const wrap = <T>(r: IDBRequest<T>) =>
      new Promise<T>((res, rej) => {
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      });
    const dbs = (await indexedDB.databases?.()) ?? [];
    for (const info of dbs) {
      if (!info.name) continue;
      out.push(info.name);
      const db = await wrap(indexedDB.open(info.name));
      for (const store of Array.from(db.objectStoreNames)) {
        const s = db.transaction(store, "readonly").objectStore(store);
        out.push(
          store,
          ser(await wrap(s.getAll())),
          ser(await wrap(s.getAllKeys())),
        );
      }
      db.close();
    }
    for (const name of await caches.keys()) {
      out.push(name);
      const cache = await caches.open(name);
      for (const req of await cache.keys()) {
        out.push(req.url);
        const res = await cache.match(req);
        if (res) out.push(await res.clone().text());
      }
    }
    return out.join("\n");
  });
}

/*
 * UI conventions the scenario tests rely on for Settings.
 *
 * - The menu entry "Settings" opens Settings (testid "settings") with the fields "Current password" and
 *   "New password" and "Repeat new password", and a button "Change password". Success shows an element
 *   with role status containing "Password changed". Failures show role alert:
 *   a wrong current password contains "current password is wrong", a weak new
 *   password shows the messages of vault creation ("too easy to guess").
 * - Settings has a button "Delete account" that reveals a field
 *   "Password" and the buttons "Confirm delete account" and "Cancel". A wrong
 *   password shows role alert containing "password is wrong"; success returns
 *   to the sign-in screen.
 * - The API: POST /api/account/password with JSON {auth_key, new_auth_key,
 *   new_salt, new_kdf, logins} and DELETE /api/account with JSON {auth_key}, both
 *   needing the header X-Solvent-Request: 1 and the session cookie. A wrong
 *   current password gives 403, too many wrong ones give 429.
 */

/** Opens Settings from the open vault. */
export async function openAccount(page: Page): Promise<Locator> {
  await goTo(page, "Settings");
  const settings = page.getByTestId("settings");
  await expect(settings).toBeVisible();
  return settings;
}

/** Leaves Settings for Overview through the menu. */
export async function closeAccount(page: Page): Promise<void> {
  await goTo(page, "Overview");
  await expect(page.getByTestId("settings")).toHaveCount(0);
}

/*
 * UI conventions the scenario tests rely on for units and rates.
 *
 * - The add form has a select labelled exactly "Unit". It starts as the main
 *   currency. Its options are labelled exactly by currency code ("USD", "EUR",
 *   "JPY", ...), the metals "Gold (g)", "Gold (troy oz)", "Silver (g)",
 *   "Silver (troy oz)", "Platinum (g)", "Platinum (troy oz)", "Palladium (g)",
 *   "Palladium (troy oz)", and "Other unit…". Choosing
 *   "Other unit…" reveals a field labelled "Unit name".
 * - While the unit is not the main currency, the add form has a field labelled
 *   exactly "Rate" (price of one unit in the main currency). Once the unit and
 *   the date are known, Solvent looks up the market rate of that date and puts
 *   it into the field, and shows the text "Rate of <date>" next to it, with
 *   <date> the day the figure is for. Nothing is proposed for a named unit.
 * - A row in the list of holdings shows the unit as written in the select
 *   ("USD", "Silver (troy oz)", "Gold (g)", or the unit name).
 * - The update-all form has one row per unit other than the main currency
 *   (testid "rate-row") with an input labelled "Rate <unit>", where <unit> is
 *   the currency code, "XAU-g" for gold in grams, "XAU" for gold in troy
 *   ounces, "XAG", "XPT", "XPD" for the other metals in troy ounces ("XAG-g",
 *   "XPT-g", "XPD-g" in grams), or the unit name. The
 *   input holds the proposed market rate, or the rate already saved for the
 *   chosen date. A proposed market rate is accompanied by the text
 *   "Rate of <date>" in the row. No row is shown for the main currency, and
 *   no "Rate of" text for a named unit. Changing "Date" looks up again.
 * - Values of other units in the history (testid "value") show their rate as
 *   text, such as "0.85". "Correct" also shows a field labelled "Rate" for
 *   them. If the market rate of that date differs from the typed rate, the
 *   history shows the text "market rate 0.88" with a button "Use market rate"
 *   that puts it into the "Rate" field.
 * - Failing lookups show an element with role alert containing
 *   "could not be looked up"; the form still saves with typed rates. Missing
 *   or invalid rates show role alert containing "rate".
 * - The browser asks GET /api/rates?date=YYYY-MM-DD and nothing else, answered
 *   with {"rates": {"USD": {"per_eur": "1", "day": "2024-01-05"}, ...}}: the
 *   amount of the unit per 1 EUR (metals per troy ounce), and the day the
 *   figure is for. The rate in the main currency is per_eur[main]/per_eur[unit]
 *   (EUR counts as 1); per gram of gold it is the rate per troy ounce divided
 *   by 31.1034768.
 */

type Table = Record<string, string | { per_eur: string; day: string }>;

export interface RateMock {
  /** What the lookup answers, per requested date; units not listed have no rate. */
  table: Table | ((date: string) => Table);
  /** While true, every lookup answers 502. */
  fail: boolean;
  /** Every lookup the browser made. */
  requests: { method: string; url: string; body: string | null }[];
}

/** Answers the browser's rate lookups. Install it before the page loads. */
export async function mockRates(page: Page, table: RateMock["table"] = {}) {
  const mock: RateMock = { table, fail: false, requests: [] };
  await page.route(/\/api\/rates/, async (route) => {
    const req = route.request();
    mock.requests.push({
      method: req.method(),
      url: req.url(),
      body: req.postData(),
    });
    if (mock.fail) {
      await route.fulfill({ status: 502, body: "lookup failed" });
      return;
    }
    const date = new URL(req.url()).searchParams.get("date") ?? "";
    const t = typeof mock.table === "function" ? mock.table(date) : mock.table;
    const rates = Object.fromEntries(
      Object.entries(t).map(([unit, v]) => [
        unit,
        typeof v === "string" ? { per_eur: v, day: date } : v,
      ]),
    );
    await route.fulfill({ json: { rates } });
  });
  return mock;
}

/** The unit as the "Unit" select labels it, or a named unit of the user. */
export type Unit = string | { named: string };

/**
 * Types a rate once the app has settled the proposed market rate into the
 * field (it does so asynchronously and would otherwise land in the middle of
 * typing). Without a market rate the field stays empty, so waiting is bounded.
 */
async function fillRate(input: Locator, rate: string): Promise<void> {
  await expect(input)
    .not.toHaveValue("", { timeout: 1500 })
    .catch(() => {});
  await expect(async () => {
    await input.fill(rate);
    await expect(input).toHaveValue(rate, { timeout: 300 });
  }).toPass({ timeout: 5000 });
}

/** Adds a holding in any unit. `rate` is typed into the "Rate" field if given. */
export async function addHoldingIn(
  page: Page,
  name: string,
  value: string,
  unit: Unit,
  rate?: string,
  date?: string,
): Promise<void> {
  await openAdd(page);
  await page.getByLabel("Name", { exact: true }).fill(name);
  await page.getByLabel("Value", { exact: true }).fill(value);
  if (date) await page.getByLabel("Date").fill(date);
  const select = page.getByLabel("Unit", { exact: true });
  if (typeof unit === "string") {
    await select.selectOption({ label: unit });
  } else {
    await select.selectOption({ label: "Other unit…" });
    await page.getByLabel("Unit name", { exact: true }).fill(unit.named);
  }
  if (rate !== undefined) {
    await fillRate(page.getByLabel("Rate", { exact: true }), rate);
  }
  await page.getByRole("button", { name: "Add holding" }).click();
  await settledAfterAdding(page);
}

/** The most recent Saturday that is at least a week ago, as yyyy-mm-dd. */
export function pastSaturday(): { saturday: string; friday: string } {
  let days = -7;
  while (new Date(isoDate(days) + "T12:00:00").getDay() !== 6) days -= 1;
  return { saturday: isoDate(days), friday: isoDate(days - 1) };
}

/*
 * UI conventions the scenario tests rely on for dimensions.
 *
 * - Settings holds a section (testid "dimensions") with one table. Errors and
 *   failures appear in an element with role alert. A field for a name is shown
 *   only after asking for it: the button "Add dimension" shows a field labelled
 *   "Name"; "Add category" (in the row of a dimension) shows a field labelled
 *   "Category name"; "Edit" shows a field labelled "Name". Enter in such a
 *   field submits it.
 * - Each dimension is a group of rows with testid "dimension", its first row
 *   showing its name and holding the buttons "Edit" and "Add category". Each
 *   category is a row with testid "category" showing its name, with the button
 *   "Edit". After "Edit" the row shows the field "Name" and the buttons "Save",
 *   "Cancel" and "Delete" (at least 24 pixels from "Save" and "Cancel"). "Delete"
 *   asks "Delete <name>? <n> holdings are filed in it." with "Confirm delete" and
 *   "Cancel".
 * - The history of a holding (testid "history") holds an element with testid
 *   "filing" with one select per dimension, labelled with the dimension's name,
 *   with the option "Not filed" and one option per category. Choosing an option
 *   saves at once. After a failed save the select shows the old choice again and
 *   an alert appears.
 * - The filing is read on the screen of the holding (its history), also for an
 *   archived holding: the select of a dimension shows the chosen option, which
 *   is "Not filed" for a holding not filed along it. Rows of the list of
 *   holdings show no filing.
 */

/** Opens Settings and returns its dimensions section. */
export async function openDimensions(page: Page): Promise<Locator> {
  await goTo(page, "Settings");
  const section = page.getByTestId("dimensions");
  await expect(section).toBeVisible();
  return section;
}

/** Leaves Settings for Holdings through the menu. */
export async function closeDimensions(page: Page): Promise<void> {
  await goTo(page, "Holdings");
  await expect(page.getByTestId("dimensions")).toHaveCount(0);
}

/** The element of a dimension in the open dimensions section. */
export function dimensionEl(page: Page, name: string): Locator {
  return page
    .getByTestId("dimensions")
    .getByTestId("dimension")
    .filter({ hasText: name });
}

/** The row of a dimension itself (not of its categories) in the dimensions table. */
export function dimensionRow(page: Page, name: string): Locator {
  return dimensionEl(page, name).getByRole("row").first();
}

/** The row of a category of a dimension. */
export function categoryRow(
  page: Page,
  dimension: string,
  category: string,
): Locator {
  return dimensionEl(page, dimension)
    .getByTestId("category")
    .filter({ hasText: category });
}

/**
 * Chooses "Edit" in the row of a dimension or category and returns that row,
 * found by position because the name may move from the text into a field.
 */
async function editRow(
  page: Page,
  kind: "dimension" | "category",
  name: string,
  inDimension?: string,
): Promise<Locator> {
  const scope = inDimension
    ? dimensionEl(page, inDimension)
    : page.getByTestId("dimensions");
  const all = scope.getByTestId(kind);
  const texts = await all.allInnerTexts();
  const index = texts.findIndex(
    (t) =>
      t
        .trim()
        .split(/[\t\n]/)[0]
        .trim() === name,
  );
  expect(index, `row of ${name}`).toBeGreaterThanOrEqual(0);
  const at = all.nth(index);
  const target = kind === "dimension" ? at.getByRole("row").first() : at;
  await target.getByRole("button", { name: "Edit", exact: true }).click();
  await expect(target.getByLabel("Name", { exact: true })).toBeVisible();
  return target;
}

/** Renames a dimension through "Edit", "Name" and "Save". */
export async function renameDimension(
  page: Page,
  from: string,
  to: string,
): Promise<void> {
  const row = await editRow(page, "dimension", from);
  await row.getByLabel("Name", { exact: true }).fill(to);
  await row.getByRole("button", { name: "Save", exact: true }).click();
}

/** Renames a category through "Edit", "Name" and "Save". */
export async function renameCategory(
  page: Page,
  dimension: string,
  from: string,
  to: string,
): Promise<void> {
  const row = await editRow(page, "category", from, dimension);
  await row.getByLabel("Name", { exact: true }).fill(to);
  await row.getByRole("button", { name: "Save", exact: true }).click();
}

/** Asks to delete a dimension ("Edit", "Delete") and confirms or cancels. */
export async function deleteDimension(
  page: Page,
  name: string,
  confirm: boolean,
): Promise<void> {
  const row = await editRow(page, "dimension", name);
  await row.getByRole("button", { name: "Delete", exact: true }).click();
  await page
    .getByRole("button", { name: confirm ? "Confirm delete" : "Cancel" })
    .last()
    .click();
}

/** Asks to delete a category ("Edit", "Delete") and confirms or cancels. */
export async function deleteCategory(
  page: Page,
  dimension: string,
  category: string,
  confirm: boolean,
): Promise<void> {
  const row = await editRow(page, "category", category, dimension);
  await row.getByRole("button", { name: "Delete", exact: true }).click();
  await page
    .getByRole("button", { name: confirm ? "Confirm delete" : "Cancel" })
    .last()
    .click();
}

/** Opens "Edit" of a dimension or, with `category`, of a category; returns its row. */
export async function openEdit(
  page: Page,
  dimension: string,
  category?: string,
): Promise<Locator> {
  return category
    ? editRow(page, "category", category, dimension)
    : editRow(page, "dimension", dimension);
}

/** Deletes the holding on the open screen of its history and confirms. */
export async function deleteOpenHolding(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByRole("button", { name: "Confirm delete" }).click();
}

/** Asks for the field for a new dimension name, types `name` and submits with Enter. */
export async function typeNewDimension(
  page: Page,
  name: string,
): Promise<Locator> {
  const section = page.getByTestId("dimensions");
  await section
    .getByRole("button", { name: "Add dimension", exact: true })
    .click();
  const field = section.getByLabel("Name", { exact: true });
  await field.fill(name);
  await field.press("Enter");
  return section;
}

/** Asks for the field for a new category of a dimension, types `category` and submits with Enter. */
export async function typeNewCategory(
  page: Page,
  dimension: string,
  category: string,
): Promise<void> {
  await dimensionRow(page, dimension)
    .getByRole("button", { name: "Add category", exact: true })
    .click();
  const field = dimensionEl(page, dimension).getByLabel("Category name", {
    exact: true,
  });
  await field.fill(category);
  await field.press("Enter");
}

/** Adds a category to a dimension in the open dimensions section. */
export async function addCategory(
  page: Page,
  dimension: string,
  category: string,
): Promise<void> {
  await typeNewCategory(page, dimension, category);
}

/** Adds a dimension with categories in the open dimensions section. */
export async function addDimension(
  page: Page,
  name: string,
  categories: string[] = [],
): Promise<void> {
  await typeNewDimension(page, name);
  await expect(dimensionEl(page, name)).toHaveCount(1);
  for (const category of categories) {
    await addCategory(page, name, category);
    await expect(
      dimensionEl(page, name).getByTestId("category").filter({
        hasText: category,
      }),
    ).toHaveCount(1);
  }
}

/** Opens the dimensions, defines them, and closes the section again. */
export async function defineDimensions(
  page: Page,
  dimensions: Record<string, string[]>,
): Promise<void> {
  await openDimensions(page);
  for (const [name, categories] of Object.entries(dimensions)) {
    await addDimension(page, name, categories);
  }
  await closeDimensions(page);
}

/** Files a holding in a category (or "Not filed") through its history. */
export async function fileHolding(
  page: Page,
  holding: string,
  dimension: string,
  category: string,
): Promise<void> {
  const history = await openHistory(page, holding);
  await history
    .getByTestId("filing")
    .getByLabel(dimension, { exact: true })
    .selectOption({ label: category });
  await closeHistory(page);
}

/** The category a holding is filed in along a dimension, read on its screen ("Not filed" if none). */
export async function filingOf(
  page: Page,
  holding: string,
  dimension: string,
): Promise<string> {
  const history = await openHistory(page, holding);
  const text = await history
    .getByTestId("filing")
    .getByLabel(dimension, { exact: true })
    .locator("option:checked")
    .innerText();
  await closeHistory(page);
  return text.trim();
}

/*
 * UI conventions the scenario tests rely on for formats and ages.
 *
 * - Settings has a select labelled "Date format" (options as described for
 *   date fields) and a select
 *   labelled "Thousands mark" (options "None", "Apostrophe", "Comma", "Point",
 *   "Space"). A choice is saved at once; a failed save shows role alert
 *   containing "not saved" and the select shows the old choice again.
 * - Every value shown (in holdings and in the history) is accompanied by an
 *   element with testid "age" that states its age, such as "today" or
 *   "3 days ago".
 */

/** Chooses formats in Settings and returns to Overview. */
export async function chooseFormats(
  page: Page,
  formats: { date?: DateFormat; mark?: string },
): Promise<void> {
  const account = await openAccount(page);
  if (formats.date) {
    await account
      .getByLabel("Date format", { exact: true })
      .selectOption({ label: formats.date });
  }
  if (formats.mark) {
    await account
      .getByLabel("Thousands mark", { exact: true })
      .selectOption({ label: formats.mark });
  }
  await closeAccount(page);
}

/** A local date as yyyy-mm-dd, `months` calendar months before today. */
export function isoMonthsAgo(months: number): string {
  const d = new Date();
  d.setMonth(d.getMonth() - months);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/*
 * UI conventions the scenario tests rely on for the period and the change.
 *
 * - The main screen has the buttons "12 months", "5 years", "Everything" and
 *   "Custom range" to choose the period. "Custom range" shows fields labelled
 *   "From" and "To" (date fields) that apply on change.
 * - The element with testid "period" states the dates the period covers, start
 *   and end, in the chosen date format.
 * - The element with testid "change" shows the change of the net worth over the
 *   period as signed whole units with the currency, such as "+800 CHF" or
 *   "-600 CHF".
 * - Over time (not the main screen) has the elements with testid
 *   "start-net-worth" and "end-net-worth", showing the net worth at the start
 *   and at the end of the period, in whole units.
 * - Archiving a holding records the current day of the browser, so the tests
 *   set the browser clock to archive on an earlier day.
 */

/** Chooses one of the named periods: "12 months", "5 years" or "Everything". */
export async function choosePeriod(
  page: Page,
  name: "12 months" | "5 years" | "Everything",
): Promise<void> {
  await page.getByRole("button", { name, exact: true }).click();
}

/** Chooses a custom range from `from` to `to`, both yyyy-mm-dd, typed in `format`. */
export async function chooseRange(
  page: Page,
  from: string,
  to: string,
  format: DateFormat = "2026-12-31",
): Promise<void> {
  await page.getByRole("button", { name: "Custom range", exact: true }).click();
  await fillDate(page.getByLabel("From", { exact: true }), from, format);
  await fillDate(page.getByLabel("To", { exact: true }), to, format);
}

/** The change shown for the period, as a signed whole number such as "+800". */
export async function changeFigure(page: Page): Promise<string | undefined> {
  const text = norm(await page.getByTestId("change").innerText());
  return text.match(/[+-]\d+/)?.[0];
}

/** Records new values of holdings on a date in a new recording and waits until Overview is back. */
export async function recordValues(
  page: Page,
  values: Record<string, string>,
  date?: string,
  rates: Record<string, string> = {},
): Promise<void> {
  const form = await openUpdate(page, "Overview");
  if (date) await fillDate(recordingDate(page), date);
  for (const [name, rate] of Object.entries(rates)) {
    await fillRate(rateField(page, name), rate);
  }
  for (const [name, value] of Object.entries(values)) {
    await valueField(page, name).fill(value);
  }
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(form).toHaveCount(0);
  await expect(page).toHaveURL(/#\/overview$/);
}

/**
 * Archives a holding as of the day `iso`. Only the page's notion of today moves
 * (`new Date()` without arguments); `Date.now()` keeps running, so the jump does
 * not look like an idle computer to the vault's idle lock.
 */
export async function archiveOn(
  page: Page,
  name: string,
  iso: string,
): Promise<void> {
  const fake = new Date(`${iso}T12:00:00`).getTime();
  await page.evaluate((fake) => {
    const Real = Date;
    const w = window as unknown as { __RealDate?: DateConstructor };
    w.__RealDate = Real;
    class Fake extends Real {
      constructor(...args: unknown[]) {
        // @ts-expect-error spread into the Date constructor
        super(...(args.length ? args : [fake]));
      }
    }
    window.Date = Fake as unknown as DateConstructor;
  }, fake);
  const history = await openHistory(page, name);
  await history.getByRole("button", { name: "Archive" }).click();
  if (await page.getByTestId("history").isVisible()) await closeHistory(page);
  await page.evaluate(() => {
    const w = window as unknown as { __RealDate?: DateConstructor };
    if (w.__RealDate) window.Date = w.__RealDate;
  });
  await goTo(page, "Holdings");
  await expect(page.getByTestId("archived-holding")).toContainText(name);
  await goTo(page, "Overview");
}

/*
 * UI conventions the scenario tests rely on for the chart of net worth.
 *
 * - The chart is an element with testid "chart" that can be focused (role "img"
 *   or similar, accessible name "Net worth chart"). Without any value to chart,
 *   it is absent and the main screen says there is nothing to chart yet.
 * - Marked recorded dates are elements with testid "chart-mark", one for every
 *   date within the period on which a value was recorded or a holding archived,
 *   not counting the start and the end of the period.
 * - An element with testid "chart-readout" writes out the date and the figures
 *   of every band and the net worth at the point the keyboard focus is on, or
 *   the mouse points at. Arrow keys step through the points; pointing at the
 *   x position of a "chart-mark" shows that date.
 * - On Over time, the chart (testid "chart") is drawn in these elements:
 *   every band is an element "chart-band" with the attributes data-name (its
 *   name, "Other debts" for the combined debts, "Not filed" for unfiled assets,
 *   any name for the single asset band without a split), data-kind ("asset" or
 *   "debt"), and the attributes "fill", "stroke" and "stroke-width" (the colour
 *   is read from the computed style). The zero line is "chart-zero-line", the
 *   net worth line "chart-net-line" (stroke, stroke-width). Both exist on the
 *   main screen too. In the mode "Net worth only" there is no "chart-band".
 * - Next to the right end of the chart, every band has a label "chart-label"
 *   with data-name and data-kind (as its band) holding its name and its current
 *   figure, debts with a minus. The net worth has a label
 *   "chart-label-net-worth" (not "chart-label") holding "Net worth" and its
 *   figure; it is bold, the other labels are not.
 * - The choice of chart is two buttons named exactly "Assets and debts" and
 *   "Net worth only", the pressed one having aria-pressed="true". The scale of
 *   the chart is written out in elements "chart-scale", one per figure of the
 *   scale, each holding its number.
 * - The select labelled "Split by" has the option "None" and one option per
 *   dimension, labelled with its name. It starts as the first dimension, and is
 *   absent without dimensions.
 * - Over time holds a closed disclosure with the text "Show as table" (a
 *   details summary or a button); the table inside has testid "chart-table" and
 *   is hidden until the user opens it. Its header cells are "Date" first, then
 *   one per band, "Net worth" last; every row of tbody is one point, the last
 *   being the end of the period.
 */

/** The numbers of the chart as rows of cell texts, without the header, after opening the table. */
export async function chartRows(page: Page): Promise<string[][]> {
  const table = await openChartTable(page);
  return table
    .locator("tbody tr")
    .evaluateAll((rows) =>
      rows.map((r) =>
        Array.from(r.querySelectorAll("th, td")).map((c) =>
          (c.textContent ?? "").trim(),
        ),
      ),
    );
}

/** Opens Over time and its table, if they are not open yet, and returns the table. */
async function openChartTable(page: Page): Promise<Locator> {
  await openOverTime(page);
  const table = page.getByTestId("chart-table");
  if (!(await table.isVisible())) {
    await page.getByText("Show as table", { exact: true }).click();
  }
  await expect(table).toBeVisible();
  return table;
}

/** The names in the header of the table of the chart. */
export async function chartHeaders(page: Page): Promise<string[]> {
  const table = await openChartTable(page);
  return table
    .locator("thead th")
    .evaluateAll((cells) => cells.map((c) => (c.textContent ?? "").trim()));
}

/** The bands of the chart on Over time, of one kind and name if given. */
export function chartBands(
  page: Page,
  kind?: "asset" | "debt",
  name?: string,
): Locator {
  const kindSel = kind ? `[data-kind="${kind}"]` : "";
  const nameSel = name ? `[data-name="${name}"]` : "";
  return page.locator(`[data-testid="chart-band"]${kindSel}${nameSel}`);
}

/** The names of the bands of the chart on Over time, of one kind if given. */
export async function bandNames(
  page: Page,
  kind?: "asset" | "debt",
): Promise<string[]> {
  return chartBands(page, kind).evaluateAll((els) =>
    els.map((e) => e.getAttribute("data-name") ?? ""),
  );
}

/** The labels next to the right end of the chart on Over time, of one kind if given (not the net worth). */
export function chartLabels(page: Page, kind?: "asset" | "debt"): Locator {
  const kindSel = kind ? `[data-kind="${kind}"]` : "";
  return page.locator(`[data-testid="chart-label"]${kindSel}`);
}

/** The label of the band called `name` on Over time. */
export function chartLabel(page: Page, name: string): Locator {
  return page.locator(`[data-testid="chart-label"][data-name="${name}"]`);
}

/** The number in a table cell, without grouping, as a string such as "1800". */
export function cellFigure(text: string): string | undefined {
  return norm(text).match(/-?\d+(\.\d+)?/)?.[0];
}

/**
 * Creates a dimension "Liquidity" with the categories "Cash" and "Locked" and
 * adds the holdings, each filed in its category or left unfiled.
 */
export async function setupLiquidity(
  page: Page,
  holdings: { name: string; value: string; category?: string }[],
): Promise<void> {
  await defineDimensions(page, { Liquidity: ["Cash", "Locked"] });
  for (const h of holdings) {
    const before = await page.getByTestId("holding").count();
    await addHolding(page, h.name, h.value);
    await expect(page.getByTestId("holding")).toHaveCount(before + 1);
    if (h.category) await fileHolding(page, h.name, "Liquidity", h.category);
  }
}

/*
 * UI conventions the scenario tests rely on for backups.
 *
 * - Settings (testid "settings") has a button "Download backup". Clicking
 *   it makes the browser download one file named "solvent-backup-<date>.json".
 *   The file is JSON with a top-level number field "format" (the format version).
 * - Settings has a restore form with a file input labelled
 *   "Backup file", a password field labelled "Backup password" and a button
 *   "Restore backup". The restore takes as long as the key derivation needs.
 * - A successful restore shows an element with role status containing
 *   "Backup restored" in Settings. Overview shows the restored
 *   vault once the user goes there through the menu.
 * - Failures show role alert: a wrong password contains "does not open", a
 *   damaged file contains "cannot be restored", a file that is no backup
 *   contains "not a backup", and a newer file contains "newer version".
 * - The sign-in screen has no file input and no text "restore".
 * - The API: PUT /api/records with JSON {"records": [...]} replaces all records
 *   of the account; it needs the header X-Solvent-Request: 1 and the session
 *   cookie, and answers 401 without the cookie.
 */

export interface Backup {
  file: Buffer;
  password: string;
}

/** Downloads a backup from Settings and returns to Overview and returns the file's bytes. */
export async function downloadBackup(page: Page): Promise<Buffer> {
  const account = await openAccount(page);
  const download = page.waitForEvent("download");
  await account.getByRole("button", { name: "Download backup" }).click();
  const path = await (await download).path();
  await closeAccount(page);
  return readFileSync(path);
}

/** Makes a vault in a browser of its own with the holdings, and returns its backup. */
export async function makeBackup(
  browser: Browser,
  baseURL: string | undefined,
  holdings: Record<string, string>,
  opts: { currency?: string } = {},
): Promise<Backup> {
  const page = await freshPage(browser, baseURL);
  const { password } = await createVault(page, opts);
  for (const [name, value] of Object.entries(holdings)) {
    const before = await page.getByTestId("holding").count();
    await addHolding(page, name, value);
    await expect(page.getByTestId("holding")).toHaveCount(before + 1);
  }
  const file = await downloadBackup(page);
  await page.context().close();
  return { file, password };
}

/** Fills the restore form in Settings (opening it if needed) and submits it. */
export async function restoreBackup(
  page: Page,
  file: Buffer | string,
  password: string,
): Promise<Locator> {
  const account = page.getByTestId("settings");
  if (!(await account.isVisible())) await openAccount(page);
  await account.getByLabel("Backup file", { exact: true }).setInputFiles({
    name: "solvent-backup.json",
    mimeType: "application/json",
    buffer: Buffer.from(file),
  });
  await account.getByLabel("Backup password", { exact: true }).fill(password);
  await account.getByRole("button", { name: "Restore backup" }).click();
  return account;
}

/** The names of the active holdings in the list. */
export async function holdingNames(page: Page): Promise<string[]> {
  return page.getByTestId("holding").allInnerTexts();
}

/*
 * UI conventions the scenario tests rely on for the chart on the main screen.
 *
 * - The chart on the main screen is the element with testid "chart" inside a
 *   link or button with testid "overview-chart" that can be focused and leads
 *   to Over time on a click and on Enter.
 * - The three labels at the right end have the testids "chart-label-assets",
 *   "chart-label-net-worth" and "chart-label-debts". Each holds its name and
 *   its figure with the currency. The net worth label is bold. The debts
 *   figure carries a minus sign when it is not 0.
 * - The area of the assets has testid "chart-assets-area" and the area of the
 *   debts "chart-debts-area" (an area that is empty may be absent or have no
 *   height). The zero line has testid "chart-zero-line", the net worth line
 *   "chart-net-line" and its dot at the end "chart-end-dot". Their look is
 *   read from the computed style (fill, fill-opacity, opacity, stroke,
 *   stroke-width). A value stays in effect until the next recorded date, so
 *   the areas change at the marked dates and not in between.
 * - Every "chart-mark" has the attribute data-date with its date as
 *   yyyy-mm-dd. Every written-out date of the chart has testid "chart-date",
 *   in the order of the dates.
 */

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The smallest box around every element matching `locator`, or undefined if none is drawn. */
export async function unionBox(locator: Locator): Promise<Box | undefined> {
  const boxes = await locator.evaluateAll((els) =>
    els
      .map((e) => e.getBoundingClientRect())
      .map((r) => ({ x: r.x, y: r.y, width: r.width, height: r.height })),
  );
  if (boxes.length === 0) return undefined;
  const x = Math.min(...boxes.map((b) => b.x));
  const y = Math.min(...boxes.map((b) => b.y));
  const right = Math.max(...boxes.map((b) => b.x + b.width));
  const bottom = Math.max(...boxes.map((b) => b.y + b.height));
  return { x, y, width: right - x, height: bottom - y };
}

/** Computed style of the first element matching `locator`. */
export async function styleOf(
  locator: Locator,
  props: string[],
): Promise<Record<string, string>> {
  return locator.first().evaluate((el, names) => {
    const cs = getComputedStyle(el);
    return Object.fromEntries(
      names.map((n) => [n, cs.getPropertyValue(n).trim()]),
    );
  }, props);
}

/** Whether two boxes overlap. */
export function overlaps(a: Box, b: Box): boolean {
  return (
    a.x < b.x + b.width &&
    b.x < a.x + a.width &&
    a.y < b.y + b.height &&
    b.y < a.y + a.height
  );
}

/** The dates of the marks of the chart, yyyy-mm-dd. */
export async function markDates(page: Page): Promise<string[]> {
  return page
    .getByTestId("chart-mark")
    .evaluateAll((els) => els.map((e) => e.getAttribute("data-date") ?? ""));
}

/*
 * UI conventions the scenario tests rely on for the list of holdings as a
 * balance sheet.
 *
 * - Assets stand in an element with testid "assets" with its total in
 *   "assets-total"; debts in "debts" with "debts-total". The assets are on the
 *   left, the debts to the right of them. Rows keep testid "holding". The value
 *   in the main currency is in "holding-value" inside the row, the value in the
 *   own unit in "holding-unit-value" (absent for a holding in the main currency).
 * - Below the debts, "sum" holds "sum-assets", "sum-debts" and "sum-net".
 *   Archived holdings are folded away below the sum.
 * - A select labelled "Group by" chooses the dimension that groups the assets,
 *   with the option "None" for no grouping; it is absent without dimensions.
 *   Each group heading has testid "group" and shows the category name (or
 *   "Not filed") and its total; the rows of the group follow below it. Inside
 *   it an element "group-colour" has the colour as CSS background-color, and a
 *   pattern as background-image when the colour alone is not enough.
 */

/** The text of the group heading above a row of the assets, or undefined if none. */
export async function groupOfRow(
  page: Page,
  name: string,
): Promise<string | undefined> {
  const row = await holdingRow(page, name).first().boundingBox();
  if (!row) return undefined;
  const heads = page.getByTestId("group");
  const n = await heads.count();
  let best: { y: number; text: string } | undefined;
  for (let i = 0; i < n; i++) {
    const box = await heads.nth(i).boundingBox();
    if (box && box.y <= row.y && (!best || box.y > best.y)) {
      best = { y: box.y, text: await heads.nth(i).innerText() };
    }
  }
  return best?.text;
}

/** The heading of a group of the assets by its category name. */
export function groupHeading(page: Page, category: string): Locator {
  return page.getByTestId("group").filter({ hasText: category });
}

/** Converts #rrggbb to the computed form rgb(r, g, b). */
export function rgb(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
}

/**
 * Makes a vault in a browser of its own, chooses the date format, adds a holding
 * "Savings" with a value recorded on `iso`, and returns its backup.
 */
export async function makeBackupWithFormat(
  browser: Browser,
  baseURL: string | undefined,
  format: DateFormat,
  iso: string,
): Promise<Backup> {
  const page = await freshPage(browser, baseURL);
  const { password } = await createVault(page);
  await chooseFormats(page, { date: format });
  await addHolding(page, "Savings", "1250", iso, format);
  await expect(page.getByTestId("holding")).toHaveCount(1);
  const file = await downloadBackup(page);
  await page.context().close();
  return { file, password };
}

/** Goes back in an open calendar to the month of `iso`, from the month of today. */
export async function gotoMonth(calendar: Locator, iso: string): Promise<void> {
  const now = new Date();
  const [y, m] = iso.split("-").map(Number);
  const back = now.getFullYear() * 12 + now.getMonth() + 1 - (y * 12 + m);
  for (let i = 0; i < back; i++) {
    await calendar.getByRole("button", { name: "Previous month" }).click();
  }
}

/** The button of a day, by its number, in an open calendar. */
export function calendarDay(calendar: Locator, iso: string): Locator {
  return calendar.getByRole("button", {
    name: new RegExp(`^${Number(iso.slice(8))}\\b`),
  });
}

/** Stores records that cannot be read in the open vault, as a broken disk would leave them. */
export async function damageRecords(page: Page, count: number): Promise<void> {
  for (let i = 0; i < count; i++) {
    const id = `damaged-${uniqueName("r")}`.slice(0, 40);
    const response = await page.request.put(`/api/records/${id}`, {
      headers: {
        "Content-Type": "application/json",
        "X-Solvent-Request": "1",
      },
      data: {
        id,
        type: "value",
        version: 1,
        schema_version: 1,
        data: "bm90IGEgcmVhZGFibGUgcmVjb3Jk",
      },
    });
    expect(response.ok()).toBe(true);
  }
}

/** Runs a Python snippet against the scenario server's database. `argv` is passed as JSON. */
export function vaultSql(code: string, ...argv: unknown[]): string {
  return execFileSync(
    "python3",
    [
      "-c",
      `import sqlite3,sys,json\nargs=json.loads(sys.argv[1])\nc=sqlite3.connect(${JSON.stringify(DB)},timeout=30)\n${code}\nc.commit()`,
      JSON.stringify(argv),
    ],
    { encoding: "utf8" },
  ).trim();
}

/** What the server's storage holds for a vault: its records and its list of records. */
export interface StoredVault {
  records: unknown[][];
  manifest: string | null;
  seq: number;
}

/** A copy of the server's storage for the vault. */
export function copyStorage(username: string): StoredVault {
  return JSON.parse(
    vaultSql(
      `a=c.execute("select id,manifest,manifest_seq from accounts where username=?",(args[0],)).fetchone()
r=[list(x) for x in c.execute("select id,type,version,schema_version,data from records where account_id=?",(a[0],))]
print(json.dumps({"records":r,"manifest":a[1],"seq":a[2]}))`,
      username,
    ),
  ) as StoredVault;
}

/** Puts the whole storage of the vault back to a copy, records and list together. */
export function putBackStorage(username: string, copy: StoredVault): void {
  vaultSql(
    `a=c.execute("select id from accounts where username=?",(args[0],)).fetchone()[0]
c.execute("delete from records where account_id=?",(a,))
c.executemany("insert into records (account_id,id,type,version,schema_version,data) values (?,?,?,?,?,?)",[[a]+r for r in args[1]["records"]])
c.execute("update accounts set manifest=?, manifest_seq=? where id=?",(args[1]["manifest"],args[1]["seq"],a))`,
    username,
    copy,
  );
}

/** Removes a record of the given type from the server's storage, without a new list. */
export function removeStoredRecord(username: string, type: string): void {
  vaultSql(
    `a=c.execute("select id from accounts where username=?",(args[0],)).fetchone()[0]
i=c.execute("select id from records where account_id=? and type=? limit 1",(a,args[1])).fetchone()[0]
c.execute("delete from records where account_id=? and id=?",(a,i))`,
    username,
    type,
  );
}

/** Makes the vault one from before the list existed. */
export function removeStoredList(username: string): void {
  vaultSql(
    `c.execute("update accounts set manifest=NULL, manifest_seq=0 where username=?",(args[0],))`,
    username,
  );
}

/** The text that says records are missing, added or replaced. */
export const INTEGRITY_NOTICE =
  /records? (is|are) missing|records? (was|were) added|replaced by an earlier/i;

/** The bounding box of a visible element. */
export async function boxOf(
  locator: Locator,
): Promise<{ x: number; y: number; width: number; height: number }> {
  await expect(locator).toBeVisible();
  const b = await locator.boundingBox();
  expect(b).not.toBeNull();
  return b!;
}

/** The shortest distance in pixels between the boxes of two visible elements, 0 when they touch or overlap. */
export async function distanceBetween(a: Locator, b: Locator): Promise<number> {
  const p = await boxOf(a);
  const q = await boxOf(b);
  const dx = Math.max(p.x - (q.x + q.width), q.x - (p.x + p.width), 0);
  const dy = Math.max(p.y - (q.y + q.height), q.y - (p.y + p.height), 0);
  return Math.hypot(dx, dy);
}

/*
 * UI conventions the scenario tests rely on for the order of dimensions and
 * categories: the row of each dimension and of each category holds the buttons
 * "Move up" and "Move down" (their accessible names may name the item). A button
 * that cannot move the item further is not offered at all.
 */

/** The first line of the text of a row, which is the name of its dimension or category. */
function firstLine(text: string): string {
  return text
    .trim()
    .split(/[\t\n]/)[0]
    .trim();
}

/** The names of the dimensions in the open dimensions section, from top to bottom. */
export async function dimensionOrder(page: Page): Promise<string[]> {
  const texts = await page
    .getByTestId("dimensions")
    .getByTestId("dimension")
    .allInnerTexts();
  return texts.map(firstLine);
}

/** The names of the categories of a dimension, from top to bottom. */
export async function categoryOrder(
  page: Page,
  dimension: string,
): Promise<string[]> {
  const texts = await dimensionEl(page, dimension)
    .getByTestId("category")
    .allInnerTexts();
  return texts.map(firstLine);
}

/** Presses "Move up" or "Move down" in the row of a dimension. */
export async function moveDimension(
  page: Page,
  name: string,
  direction: "up" | "down",
): Promise<void> {
  await dimensionRow(page, name)
    .getByRole("button", { name: new RegExp(`Move ${direction}`) })
    .click();
}

/** Presses "Move up" or "Move down" in the row of a category. */
export async function moveCategory(
  page: Page,
  dimension: string,
  category: string,
  direction: "up" | "down",
): Promise<void> {
  await categoryRow(page, dimension, category)
    .getByRole("button", { name: new RegExp(`Move ${direction}`) })
    .click();
}
