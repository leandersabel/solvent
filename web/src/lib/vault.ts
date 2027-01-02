import { ApiError, api, setOpenAccount, type StoredRecord } from "./api";
import {
  compare,
  entriesOf,
  openManifest,
  sealManifest,
  type Entry,
  type Integrity,
} from "./manifest";
import { convert, toUnits } from "./money";
import { loadArgon2id } from "./argon";
import {
  KDF,
  checkKdf,
  deriveKeys,
  fromB64,
  loginsFromEarlier,
  newId,
  newVaultKey,
  openLogin,
  openRecord,
  randomBytes,
  rewrapLogins,
  sealRecord,
  toB64,
  unwrapDataKey,
  validKdf,
  type Keys,
  type Login,
} from "./crypto";

export interface Value {
  id: string;
  date: string;
  value: string;
  version: number;
}

/** What one unit of a currency, metal or named unit was worth in the main currency on a date. */
export interface Rate {
  id: string;
  unit: string;
  date: string;
  rate: string;
  version: number;
}

export interface Holding {
  id: string;
  name: string;
  /** A currency code, a metal code or "named:<name>". The main currency when missing. */
  unit?: string;
  /** The date from which the holding counts as zero. */
  archived?: string;
  /** The category the holding is filed in, by dimension id. */
  filed?: Record<string, string>;
  version: number;
  /** Newest date first. */
  values: Value[];
}

export interface Category {
  id: string;
  name: string;
}

/** A way of filing holdings, with named categories. */
export interface Dimension {
  id: string;
  name: string;
  categories: Category[];
  version: number;
}

/** The category a holding is filed in along a dimension. A deleted category counts as not filed. */
export function categoryOf(h: Holding, d: Dimension): Category | undefined {
  const id = h.filed?.[d.id];
  return id ? d.categories.find((c) => c.id === id) : undefined;
}

/** The last value of a holding, if it has one. */
export function lastValue(h: Holding): Value | undefined {
  return h.values[0];
}

/** ymd 2026-12-31, dmy 31.12.2026, dmy-slash 31/12/2026, mdy 12/31/2026, dmon 31 Dec 2026. */
export type DateOrder = "ymd" | "dmy" | "dmy-slash" | "mdy" | "dmon";
export type Thousands = "" | "'" | "," | "." | " ";

/** How dates and numbers are written. Display only. */
export interface Formats {
  dateOrder: DateOrder;
  thousands: Thousands;
}

export const DEFAULT_FORMATS: Formats = { dateOrder: "ymd", thousands: "" };

/** An open vault. It lives in memory only and is dropped when the vault locks. */
export interface Vault {
  accountId: string;
  key: CryptoKey;
  currency: string;
  holdings: Holding[];
  rates: Rate[];
  dimensions: Dimension[];
  formats: Formats;
  settingsVersion: number;
  /** How many records could not be read. */
  damaged: number;
  /** How the records differ from the list the vault keeps. */
  integrity: Integrity;
  /** The list of records as the vault keeps it, by record id. */
  entries: Map<string, Entry>;
  /** The counter of the list on the server. */
  manifestSeq: number;
}

const NOTHING_DIFFERS: Integrity = { missing: 0, added: 0, replaced: 0 };

const indexed = (list: Entry[]) => new Map(list.map((e) => [e.id, e]));

let queue: Promise<unknown> = Promise.resolve();

/** Saves or removes one record together with the new list, one change at a time. */
function commit(
  vault: Vault,
  change: { put: StoredRecord } | { remove: string },
): Promise<void> {
  const run = async () => {
    for (let attempt = 0; attempt < 5; attempt++) {
      const next = new Map(vault.entries);
      if ("put" in change) {
        const r = change.put;
        next.set(r.id, { id: r.id, type: r.type, version: r.version });
      } else next.delete(change.remove);
      const manifest = {
        data: await sealManifest(vault.key, vault.accountId, [
          ...next.values(),
        ]),
        base: vault.manifestSeq,
      };
      try {
        if ("put" in change) await api.put(change.put, manifest);
        else await api.remove(change.remove, manifest);
        vault.entries = next;
        vault.manifestSeq = manifest.base + 1;
        return;
      } catch (e) {
        if (!(e instanceof ApiError) || e.code !== "manifest_conflict") throw e;
        // Another device saved first. Its list is the base now; only this change is applied to it.
        const stored = await api.manifest();
        const list = stored
          ? await openManifest(vault.key, vault.accountId, stored.data)
          : null;
        if (stored && list) {
          vault.entries = indexed(list);
          vault.manifestSeq = stored.seq;
        } else vault.manifestSeq = stored?.seq ?? 0;
      }
    }
    throw new ApiError(409, "manifest_conflict");
  };
  const result = queue.then(run, run);
  queue = result.catch(() => undefined);
  return result;
}

const save = (vault: Vault, rec: StoredRecord) => commit(vault, { put: rec });
const drop = (vault: Vault, id: string) => commit(vault, { remove: id });

/** The unit of a holding. */
export function unitOf(vault: Vault, h: Holding): string {
  return h.unit ?? vault.currency;
}

/** The rate recorded for a unit on a date. */
export function recordedRate(
  vault: Vault,
  unit: string,
  date: string,
): Rate | undefined {
  return vault.rates.find((r) => r.unit === unit && r.date === date);
}

/** A value of a holding in the main currency, or null when its rate is missing. */
export function inMain(vault: Vault, h: Holding, v: Value): bigint | null {
  const unit = unitOf(vault, h);
  if (unit === vault.currency) return toUnits(v.value);
  const rate = recordedRate(vault, unit, v.date);
  return rate ? convert(v.value, rate.rate) : null;
}

interface HoldingData {
  name: string;
  unit?: string;
  archived?: string;
  filed?: Record<string, string>;
}
interface DimensionData {
  name: string;
  categories: Category[];
}
interface RateData {
  unit: string;
  date: string;
  rate: string;
}
interface ValueData {
  holding_id: string;
  date: string;
  value: string;
}
interface SettingsData {
  currency: string;
  dateOrder?: DateOrder;
  thousands?: Thousands;
}

const SETTINGS_ID = "settings000";

export async function createVault(
  token: string,
  username: string,
  password: string,
  currency: string,
): Promise<Vault> {
  const accountId = newId();
  const salt = randomBytes(16);
  const keys = await deriveKeys(await loadArgon2id(), password, salt);
  const { key, logins } = await newVaultKey(keys.master, accountId);
  const settings = await sealRecord(
    key,
    { accountId, type: "settings", id: SETTINGS_ID, version: 1 },
    { currency } satisfies SettingsData,
  );
  await api.register({
    username,
    token,
    account_id: accountId,
    salt: toB64(salt),
    kdf: KDF,
    auth_key: keys.auth,
    logins,
    records: [settings],
    manifest: {
      data: await sealManifest(key, accountId, entriesOf([settings])),
    },
  });
  setOpenAccount(accountId);
  return {
    accountId,
    key,
    currency,
    holdings: [],
    rates: [],
    dimensions: [],
    formats: DEFAULT_FORMATS,
    settingsVersion: 1,
    damaged: 0,
    integrity: NOTHING_DIFFERS,
    entries: indexed(entriesOf([settings])),
    manifestSeq: 1,
  };
}

/** Creates an administrator account. It has no vault, so nothing is derived beyond the sign-in. */
export async function createAdmin(
  token: string,
  username: string,
  password: string,
): Promise<void> {
  const accountId = newId();
  const salt = randomBytes(16);
  const keys = await deriveKeys(await loadArgon2id(), password, salt);
  await api.register({
    username,
    token,
    account_id: accountId,
    salt: toB64(salt),
    kdf: KDF,
    auth_key: keys.auth,
  });
}

/** Opens a user's vault. For an administrator it returns "admin" and keeps no key. */
export async function openVault(
  username: string,
  password: string,
): Promise<Vault | "admin"> {
  const { salt, kdf } = await api.salt(username);
  if (!validKdf(kdf)) throw new Error("unusable protection settings");
  checkKdf(kdf);
  const argon = await loadArgon2id();
  const keys = await deriveKeys(argon, password, fromB64(salt), kdf);
  const answer = await api.login(username, keys.auth);
  const { account_id: accountId, wrapped_key, logins, role } = answer;
  if (role === "admin") return "admin";
  try {
    let key: CryptoKey;
    if (logins) {
      key = await openLogin(keys.master, accountId, logins);
    } else {
      key = await unwrapDataKey(keys.master, accountId, wrapped_key);
      // Converted once. If it fails, the next sign-in tries again.
      void convertEarlier(argon, accountId, password, keys, wrapped_key);
    }
    return await loadVault(accountId, key);
  } catch (e) {
    // The server took the password, but the vault did not open: end the sign-in.
    await lock(false);
    throw e;
  }
}

/** Gives an account of an earlier version its recorded protection and its way to sign in. */
async function convertEarlier(
  argon: Awaited<ReturnType<typeof loadArgon2id>>,
  accountId: string,
  password: string,
  old: Keys,
  wrapped: string,
): Promise<void> {
  try {
    const salt = randomBytes(16);
    const fresh = await deriveKeys(argon, password, salt, KDF);
    const logins = await loginsFromEarlier(
      old.master,
      fresh.master,
      accountId,
      wrapped,
    );
    await api.convertAccount({
      auth_key: old.auth,
      new_auth_key: fresh.auth,
      new_salt: toB64(salt),
      new_kdf: KDF,
      logins,
    });
  } catch {
    // Nothing is lost: the vault is open and the conversion repeats at the next sign-in.
  }
}

/** Reads and opens all records of the signed-in account. */
export async function loadVault(
  accountId: string,
  key: CryptoKey,
): Promise<Vault> {
  setOpenAccount(accountId);
  const snapshot = await api.snapshot();
  const stored = snapshot.records;
  const { list, seq, integrity } = await checkList(
    accountId,
    key,
    stored,
    snapshot.manifest,
  );
  let currency = "";
  let formats = DEFAULT_FORMATS;
  let settingsVersion = 1;
  const found = new Map<string, { data: HoldingData; version: number }>();
  const rates: Rate[] = [];
  const dimensions: Dimension[] = [];
  const values: (ValueData & { id: string; version: number })[] = [];
  let damaged = 0;
  for (const rec of stored) {
    try {
      const meta = {
        accountId,
        type: rec.type,
        id: rec.id,
        version: rec.version,
      };
      if (rec.type === "settings") {
        const data = await openRecord<SettingsData>(key, meta, rec.data);
        currency = data.currency;
        formats = {
          dateOrder: data.dateOrder ?? DEFAULT_FORMATS.dateOrder,
          thousands: data.thousands ?? DEFAULT_FORMATS.thousands,
        };
        settingsVersion = rec.version;
      } else if (rec.type === "holding")
        found.set(rec.id, {
          data: await openRecord<HoldingData>(key, meta, rec.data),
          version: rec.version,
        });
      else if (rec.type === "dimension")
        dimensions.push({
          ...(await openRecord<DimensionData>(key, meta, rec.data)),
          id: rec.id,
          version: rec.version,
        });
      else if (rec.type === "rate")
        rates.push({
          ...(await openRecord<RateData>(key, meta, rec.data)),
          id: rec.id,
          version: rec.version,
        });
      else if (rec.type === "value")
        values.push({
          ...(await openRecord<ValueData>(key, meta, rec.data)),
          id: rec.id,
          version: rec.version,
        });
    } catch {
      damaged++;
    }
  }
  const holdings: Holding[] = [...found].map(([id, h]) => ({
    id,
    name: h.data.name,
    archived: h.data.archived,
    unit: h.data.unit,
    filed: h.data.filed,
    version: h.version,
    values: [],
  }));
  const byId = new Map(holdings.map((h) => [h.id, h]));
  for (const v of values) {
    byId.get(v.holding_id)?.values.push({
      id: v.id,
      date: v.date,
      value: v.value,
      version: v.version,
    });
  }
  for (const h of holdings) h.values.sort(byDateDesc);
  return {
    accountId,
    key,
    currency,
    holdings,
    rates,
    dimensions,
    formats,
    settingsVersion,
    damaged,
    integrity,
    entries: indexed(list),
    manifestSeq: seq,
  };
}

/**
 * Compares the records with the list the vault keeps. A vault without a readable list gets one
 * from the records it finds, and nothing is said about it.
 */
async function checkList(
  accountId: string,
  key: CryptoKey,
  held: StoredRecord[],
  stored: { data: string; seq: number } | null,
): Promise<{ list: Entry[]; seq: number; integrity: Integrity }> {
  let current = stored;
  for (let attempt = 0; attempt < 2; attempt++) {
    const list = current
      ? await openManifest(key, accountId, current.data)
      : null;
    if (current && list)
      return {
        list,
        seq: current.seq,
        integrity: compare(list, held),
      };
    const found = entriesOf(held);
    const base = current?.seq ?? 0;
    try {
      // Only a vault without a list takes this one. A conflict means another device was first.
      if (current) break;
      await api.seedManifest({
        data: await sealManifest(key, accountId, found),
        base,
      });
      return { list: found, seq: base + 1, integrity: NOTHING_DIFFERS };
    } catch (e) {
      if (!(e instanceof ApiError) || e.code !== "manifest_conflict") break;
      current = await api.manifest().catch(() => null);
      if (!current) break;
    }
  }
  return {
    list: entriesOf(held),
    seq: current?.seq ?? 0,
    integrity: NOTHING_DIFFERS,
  };
}

function byDateDesc(a: Value, b: Value): number {
  return a.date < b.date ? 1 : a.date > b.date ? -1 : 0;
}

function meta(vault: Vault, type: string, id: string, version: number) {
  return { accountId: vault.accountId, type, id, version };
}

async function putValue(
  vault: Vault,
  holdingId: string,
  v: Value,
): Promise<void> {
  const rec = await sealRecord(
    vault.key,
    meta(vault, "value", v.id, v.version),
    {
      holding_id: holdingId,
      date: v.date,
      value: v.value,
    } satisfies ValueData,
  );
  await save(vault, rec);
}

async function putHolding(vault: Vault, h: Holding): Promise<void> {
  const data: HoldingData = { name: h.name };
  if (h.unit) data.unit = h.unit;
  if (h.archived) data.archived = h.archived;
  if (h.filed && Object.keys(h.filed).length) data.filed = h.filed;
  await save(
    vault,
    await sealRecord(vault.key, meta(vault, "holding", h.id, h.version), data),
  );
}

/** Saves the rates of a date, new or changed. A rate that is already recorded is not written again. */
async function saveRatesNow(
  vault: Vault,
  entries: { unit: string; date: string; rate: string }[],
): Promise<void> {
  for (const e of entries) {
    const old = recordedRate(vault, e.unit, e.date);
    if (old?.rate === e.rate) continue;
    const next: Rate = old
      ? { ...old, rate: e.rate, version: old.version + 1 }
      : { id: newId(), ...e, version: 1 };
    await save(
      vault,
      await sealRecord(vault.key, meta(vault, "rate", next.id, next.version), {
        unit: next.unit,
        date: next.date,
        rate: next.rate,
      } satisfies RateData),
    );
    vault.rates = [...vault.rates.filter((r) => r.id !== next.id), next];
  }
}

/** Saves a holding with its first value. Nothing is kept in the vault when saving fails. */
async function addHoldingNow(
  vault: Vault,
  name: string,
  value: string,
  date: string,
  unit?: string,
  rate?: string,
): Promise<Holding> {
  if (unit && unit !== vault.currency && rate)
    await saveRatesNow(vault, [{ unit, date, rate }]);
  const holding: Holding = {
    id: newId(),
    name,
    unit: unit && unit !== vault.currency ? unit : undefined,
    version: 1,
    values: [{ id: newId(), date, value, version: 1 }],
  };
  // The value goes first: a value without its holding is ignored, a holding without a value is not.
  await putValue(vault, holding.id, holding.values[0]!);
  await putHolding(vault, holding);
  return holding;
}

/** Records values for one date. A holding with a value on that date gets it replaced. */
async function recordValuesNow(
  vault: Vault,
  entries: { holding: Holding; value: string }[],
  date: string,
): Promise<void> {
  for (const { holding, value } of entries) {
    const same = holding.values.find((v) => v.date === date);
    const next: Value = same
      ? { ...same, value, version: same.version + 1 }
      : { id: newId(), date, value, version: 1 };
    await putValue(vault, holding.id, next);
    setValue(holding, next);
  }
}

function setValue(holding: Holding, value: Value): void {
  holding.values = [
    ...holding.values.filter((v) => v.id !== value.id),
    value,
  ].sort(byDateDesc);
}

/**
 * Saves a recording: its rates first, then the values that are new or differ from the recorded one,
 * then the removal of cleared values.
 */
async function saveRecordingNow(
  vault: Vault,
  date: string,
  entries: { holding: Holding; value: string }[],
  cleared: Holding[],
  rates: { unit: string; date: string; rate: string }[],
): Promise<void> {
  await saveRatesNow(vault, rates);
  await recordValuesNow(
    vault,
    entries.filter(
      (e) => e.holding.values.find((v) => v.date === date)?.value !== e.value,
    ),
    date,
  );
  for (const holding of cleared) {
    const old = holding.values.find((v) => v.date === date);
    if (old) await removeValueNow(vault, holding, old);
  }
}

/**
 * Moves a whole recording to another date. The rates for the new date are written first,
 * then every value is written with the new date, then the old rates go. A failure in between
 * leaves duplicates that do no harm and can be moved again.
 */
async function moveRecordingNow(
  vault: Vault,
  from: string,
  to: string,
  rates: { unit: string; rate: string }[],
): Promise<void> {
  await saveRatesNow(
    vault,
    rates.map((r) => ({ ...r, date: to })),
  );
  for (const holding of vault.holdings) {
    const old = holding.values.find((v) => v.date === from);
    if (!old) continue;
    const next = { ...old, date: to, version: old.version + 1 };
    await putValue(vault, holding.id, next);
    setValue(holding, next);
  }
  for (const rate of vault.rates.filter((r) => r.date === from)) {
    await drop(vault, rate.id);
    vault.rates = vault.rates.filter((r) => r.id !== rate.id);
  }
}

/** Deletes the values and the rates of a date. The holdings stay. */
async function deleteRecordingNow(vault: Vault, date: string): Promise<void> {
  for (const holding of vault.holdings) {
    const old = holding.values.find((v) => v.date === date);
    if (old) await removeValueNow(vault, holding, old);
  }
  for (const rate of vault.rates.filter((r) => r.date === date)) {
    await drop(vault, rate.id);
    vault.rates = vault.rates.filter((r) => r.id !== rate.id);
  }
}

async function correctValueNow(
  vault: Vault,
  holding: Holding,
  old: Value,
  value: string,
): Promise<void> {
  const next = { ...old, value, version: old.version + 1 };
  await putValue(vault, holding.id, next);
  setValue(holding, next);
}

async function removeValueNow(
  vault: Vault,
  holding: Holding,
  old: Value,
): Promise<void> {
  await drop(vault, old.id);
  holding.values = holding.values.filter((v) => v.id !== old.id);
}

async function renameHoldingNow(
  vault: Vault,
  holding: Holding,
  name: string,
): Promise<void> {
  await putHolding(vault, { ...holding, name, version: holding.version + 1 });
  holding.name = name;
  holding.version += 1;
}

async function archiveHoldingNow(
  vault: Vault,
  holding: Holding,
  date: string,
): Promise<void> {
  await putHolding(vault, {
    ...holding,
    archived: date,
    version: holding.version + 1,
  });
  holding.archived = date;
  holding.version += 1;
}

/** Deletes the values first and the holding last, so a failure leaves a holding that can be deleted again. */
async function deleteHoldingNow(vault: Vault, holding: Holding): Promise<void> {
  for (const v of holding.values) await drop(vault, v.id);
  await drop(vault, holding.id);
}

async function putDimension(vault: Vault, d: Dimension): Promise<void> {
  await save(
    vault,
    await sealRecord(vault.key, meta(vault, "dimension", d.id, d.version), {
      name: d.name,
      categories: d.categories,
    } satisfies DimensionData),
  );
}

/** Applies a change to a copy of a dimension, saves it and only then replaces it in the vault. */
async function changeDimension(
  vault: Vault,
  d: Dimension,
  change: (next: Dimension) => void,
): Promise<void> {
  const next: Dimension = {
    ...d,
    categories: d.categories.map((c) => ({ ...c })),
    version: d.version + 1,
  };
  change(next);
  await putDimension(vault, next);
  vault.dimensions = vault.dimensions.map((x) => (x.id === d.id ? next : x));
}

export async function addDimension(
  vault: Vault,
  name: string,
): Promise<Dimension> {
  const d: Dimension = { id: newId(), name, categories: [], version: 1 };
  await putDimension(vault, d);
  vault.dimensions = [...vault.dimensions, d];
  return d;
}

export function renameDimension(
  vault: Vault,
  d: Dimension,
  name: string,
): Promise<void> {
  return changeDimension(vault, d, (n) => (n.name = name));
}

export async function deleteDimension(
  vault: Vault,
  d: Dimension,
): Promise<void> {
  await drop(vault, d.id);
  vault.dimensions = vault.dimensions.filter((x) => x.id !== d.id);
}

export function addCategory(
  vault: Vault,
  d: Dimension,
  name: string,
): Promise<void> {
  return changeDimension(vault, d, (n) =>
    n.categories.push({ id: newId(), name }),
  );
}

export function renameCategory(
  vault: Vault,
  d: Dimension,
  c: Category,
  name: string,
): Promise<void> {
  return changeDimension(vault, d, (n) => {
    const x = n.categories.find((k) => k.id === c.id);
    if (x) x.name = name;
  });
}

export function deleteCategory(
  vault: Vault,
  d: Dimension,
  c: Category,
): Promise<void> {
  return changeDimension(vault, d, (n) => {
    n.categories = n.categories.filter((k) => k.id !== c.id);
  });
}

/** Files a holding in a category of a dimension, or takes it out when `categoryId` is empty. */
async function fileHoldingNow(
  vault: Vault,
  holding: Holding,
  dimension: Dimension,
  categoryId: string,
): Promise<void> {
  const filed = { ...holding.filed };
  if (categoryId) filed[dimension.id] = categoryId;
  else delete filed[dimension.id];
  await putHolding(vault, { ...holding, filed, version: holding.version + 1 });
  holding.filed = filed;
  holding.version += 1;
}

/** Changes the password. The same data key stays, so no record changes. */
export async function changePassword(
  vault: Vault,
  current: string,
  next: string,
): Promise<void> {
  const own = await api.account();
  checkKdf(own.kdf);
  const argon = await loadArgon2id();
  const old = await deriveKeys(argon, current, fromB64(own.salt), own.kdf);
  const salt = randomBytes(16);
  const fresh = await deriveKeys(argon, next, salt, KDF);
  // A wrong password cannot unlock the keys. The server is still asked, so that the attempt counts and is refused.
  // Never stored: a wrong password is refused before the server reads this.
  const placeholder: Login = {
    id: "placeholder",
    type: "password",
    public_key: "-",
    private_key: "-",
    vault_key: "-",
  };
  const fallback = own.logins ?? [placeholder];
  const logins: Login[] = await (
    own.logins
      ? rewrapLogins(old.master, fresh.master, vault.accountId, own.logins)
      : loginsFromEarlier(
          old.master,
          fresh.master,
          vault.accountId,
          own.wrapped_key,
        )
  ).catch(() => fallback);
  await api.changePassword({
    auth_key: old.auth,
    new_auth_key: fresh.auth,
    new_salt: toB64(salt),
    new_kdf: KDF,
    logins,
  });
}

/** Changes an administrator's password. There is no vault, so nothing is wrapped again. */
export async function changeAdminPassword(
  current: string,
  next: string,
): Promise<void> {
  const own = await api.account();
  checkKdf(own.kdf);
  const argon = await loadArgon2id();
  const old = await deriveKeys(argon, current, fromB64(own.salt), own.kdf);
  const salt = randomBytes(16);
  const fresh = await deriveKeys(argon, next, salt, KDF);
  await api.changePassword({
    auth_key: old.auth,
    new_auth_key: fresh.auth,
    new_salt: toB64(salt),
    new_kdf: KDF,
  });
}

/** Saves how dates and numbers are written. */
async function saveFormatsNow(vault: Vault, formats: Formats): Promise<void> {
  const version = vault.settingsVersion + 1;
  await save(
    vault,
    await sealRecord(vault.key, meta(vault, "settings", SETTINGS_ID, version), {
      currency: vault.currency,
      ...formats,
    } satisfies SettingsData),
  );
  vault.formats = formats;
  vault.settingsVersion = version;
}

/** Ends one open sign-in of the account, or all of them, after proving the password. */
export async function endSignIns(
  password: string,
  target: { id: string } | { all: true },
): Promise<void> {
  const own = await api.account();
  const keys = await deriveKeys(
    await loadArgon2id(),
    password,
    fromB64(own.salt),
    own.kdf,
  );
  await api.endSignIns(keys.auth, target);
}

/** Deletes the account with everything in it. */
export async function deleteAccount(password: string): Promise<void> {
  const own = await api.account();
  const keys = await deriveKeys(
    await loadArgon2id(),
    password,
    fromB64(own.salt),
    own.kdf,
  );
  await api.deleteAccount(keys.auth);
}

let signOutPending = false;
let retryTimer: ReturnType<typeof setInterval> | undefined;
const tabs =
  typeof BroadcastChannel === "undefined"
    ? null
    : new BroadcastChannel("solvent-lock");

/** Ends the sign-in on the server. A failed attempt is repeated until the connection is back. */
async function signOut(): Promise<void> {
  try {
    await api.logout();
    signOutPending = false;
  } catch (e) {
    // The server answered, so the sign-in is gone already.
    signOutPending = !(e instanceof ApiError);
  }
  if (signOutPending && retryTimer === undefined)
    retryTimer = setInterval(() => void signOut(), 3000);
  if (!signOutPending && retryTimer !== undefined) {
    clearInterval(retryTimer);
    retryTimer = undefined;
  }
}
if (typeof addEventListener === "function")
  addEventListener("online", () => {
    if (signOutPending) void signOut();
  });

/** Runs when another tab of this browser locked or was closed. */
export function onOtherTabLocked(handler: () => void): void {
  if (tabs) tabs.onmessage = () => handler();
}

export async function lock(announce = true): Promise<void> {
  setOpenAccount(null);
  if (announce) tabs?.postMessage("lock");
  await signOut();
}

export interface Draft {
  name: string;
  value: string;
  date: string;
  /** What was typed into a recording: the open recording's date or null for a new one, values and rates by id or unit. */
  recording?: {
    open: string | null;
    date: string;
    values: Record<string, string>;
    rates: Record<string, string>;
  };
}

const DRAFT_ID = "draft000000";
let sealedDraft: { accountId: string; data: string } | null = null;

/** Keeps unsaved input through a lock: sealed with the data key, in page memory only. */
export async function stashDraft(vault: Vault, draft: Draft): Promise<void> {
  sealedDraft = null;
  if (!draft.name && !draft.value && !draft.recording) return;
  const rec = await sealRecord(
    vault.key,
    { accountId: vault.accountId, type: "draft", id: DRAFT_ID, version: 1 },
    draft,
  );
  sealedDraft = { accountId: vault.accountId, data: rec.data };
}

/** Returns the stashed input when it belongs to this vault. It is gone after one use. */
export async function takeDraft(vault: Vault): Promise<Draft | null> {
  const sealed = sealedDraft;
  sealedDraft = null;
  if (!sealed || sealed.accountId !== vault.accountId) return null;
  return openRecord<Draft>(
    vault.key,
    { accountId: vault.accountId, type: "draft", id: DRAFT_ID, version: 1 },
    sealed.data,
  ).catch(() => null);
}

/** Signs out when the page is being left, so it can finish after the page is gone. */
export function lockOnLeave(): void {
  tabs?.postMessage("lock");
  void fetch("/api/logout", {
    method: "POST",
    headers: { "X-Solvent-Request": "1", "Content-Type": "application/json" },
    body: "{}",
    credentials: "same-origin",
    keepalive: true,
  }).catch(() => undefined);
}

/** Reads the records again and replaces what the vault shows with them, so it includes what other devices saved. */
async function readAgain(vault: Vault): Promise<void> {
  const fresh = await loadVault(vault.accountId, vault.key);
  vault.currency = fresh.currency;
  // Holdings keep the order they are shown in; ones other devices added come last.
  const held = new Map(vault.holdings.map((h, i) => [h.id, i]));
  vault.holdings = fresh.holdings
    .map((h, i) => ({ h, at: held.get(h.id) ?? held.size + i }))
    .sort((a, b) => a.at - b.at)
    .map((x) => x.h);
  vault.rates = fresh.rates;
  // Dimensions keep the order they are shown in; ones other devices added come last.
  const position = new Map(vault.dimensions.map((d, i) => [d.id, i]));
  vault.dimensions = fresh.dimensions
    .map((d, i) => ({ d, at: position.get(d.id) ?? position.size + i }))
    .sort((a, b) => a.at - b.at)
    .map((x) => x.d);
  vault.formats = fresh.formats;
  vault.settingsVersion = fresh.settingsVersion;
  vault.damaged = fresh.damaged;
  vault.entries = fresh.entries;
  vault.manifestSeq = fresh.manifestSeq;
}

/** How the vault learns what other devices saved. Tests of the order of requests replace it. */
export const sync = { refresh: readAgain };

const working = new WeakSet<Vault>();

/**
 * Runs a change on what the server holds now: the last save wins, so a change neither fails
 * nor duplicates because another device saved first. Afterwards the vault shows what the server holds.
 */
async function synced<T>(vault: Vault, work: () => Promise<T>): Promise<T> {
  if (working.has(vault)) return work();
  working.add(vault);
  try {
    await sync.refresh(vault);
    const result = await work();
    await sync.refresh(vault).catch(() => undefined);
    return result;
  } finally {
    working.delete(vault);
  }
}

/** The holding as the vault holds it now, or the given one when it is gone. */
const live = (vault: Vault, h: Holding): Holding =>
  vault.holdings.find((x) => x.id === h.id) ?? h;

const liveValue = (h: Holding, v: Value): Value =>
  h.values.find((x) => x.id === v.id) ?? v;

export const saveRates = (
  vault: Vault,
  entries: { unit: string; date: string; rate: string }[],
) => synced(vault, () => saveRatesNow(vault, entries));

export const addHolding = (
  vault: Vault,
  name: string,
  value: string,
  date: string,
  unit?: string,
  rate?: string,
) => synced(vault, () => addHoldingNow(vault, name, value, date, unit, rate));

export const recordValues = (
  vault: Vault,
  entries: { holding: Holding; value: string }[],
  date: string,
) =>
  synced(vault, () =>
    recordValuesNow(
      vault,
      entries.map((e) => ({ ...e, holding: live(vault, e.holding) })),
      date,
    ),
  );

export const saveRecording = (
  vault: Vault,
  date: string,
  entries: { holding: Holding; value: string }[],
  cleared: Holding[],
  rates: { unit: string; date: string; rate: string }[],
) =>
  synced(vault, () =>
    saveRecordingNow(
      vault,
      date,
      entries.map((e) => ({ ...e, holding: live(vault, e.holding) })),
      cleared.map((h) => live(vault, h)),
      rates,
    ),
  );

export const moveRecording = (
  vault: Vault,
  from: string,
  to: string,
  rates: { unit: string; rate: string }[],
) => synced(vault, () => moveRecordingNow(vault, from, to, rates));

export const deleteRecording = (vault: Vault, date: string) =>
  synced(vault, () => deleteRecordingNow(vault, date));

export const correctValue = (
  vault: Vault,
  holding: Holding,
  old: Value,
  value: string,
) =>
  synced(vault, () => {
    const h = live(vault, holding);
    return correctValueNow(vault, h, liveValue(h, old), value);
  });

export const removeValue = (vault: Vault, holding: Holding, old: Value) =>
  synced(vault, () => {
    const h = live(vault, holding);
    return removeValueNow(vault, h, liveValue(h, old));
  });

export const renameHolding = (vault: Vault, holding: Holding, name: string) =>
  synced(vault, () => renameHoldingNow(vault, live(vault, holding), name));

export const archiveHolding = (vault: Vault, holding: Holding, date: string) =>
  synced(vault, () => archiveHoldingNow(vault, live(vault, holding), date));

export const deleteHolding = (vault: Vault, holding: Holding) =>
  synced(vault, () => deleteHoldingNow(vault, live(vault, holding)));

export const fileHolding = (
  vault: Vault,
  holding: Holding,
  dimension: Dimension,
  categoryId: string,
) =>
  synced(vault, () =>
    fileHoldingNow(vault, live(vault, holding), dimension, categoryId),
  );

export const saveFormats = (vault: Vault, formats: Formats) =>
  synced(vault, () => saveFormatsNow(vault, formats));
