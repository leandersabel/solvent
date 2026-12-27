import { api } from "./api";
import { loadArgon2id } from "./argon";
import {
  deriveKeys,
  fromB64,
  newDataKey,
  newId,
  openRecord,
  randomBytes,
  sealRecord,
  toB64,
  unwrapDataKey,
} from "./crypto";

export interface Holding {
  id: string;
  name: string;
  value: string;
  date: string;
}

/** An open vault. It lives in memory only and is dropped when the vault locks. */
export interface Vault {
  accountId: string;
  key: CryptoKey;
  currency: string;
  holdings: Holding[];
}

interface HoldingData {
  name: string;
}
interface ValueData {
  holding_id: string;
  date: string;
  value: string;
}
interface SettingsData {
  currency: string;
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
  const { key, wrapped } = await newDataKey(keys.master, accountId);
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
    auth_key: keys.auth,
    wrapped_key: wrapped,
    records: [settings],
  });
  return { accountId, key, currency, holdings: [] };
}

export async function openVault(
  username: string,
  password: string,
): Promise<Vault> {
  const { salt } = await api.salt(username);
  const keys = await deriveKeys(await loadArgon2id(), password, fromB64(salt));
  const { account_id: accountId, wrapped_key } = await api.login(
    username,
    keys.auth,
  );
  const key = await unwrapDataKey(keys.master, accountId, wrapped_key);
  const stored = await api.records();
  let currency = "";
  const names = new Map<string, string>();
  const values: ValueData[] = [];
  for (const rec of stored) {
    const meta = {
      accountId,
      type: rec.type,
      id: rec.id,
      version: rec.version,
    };
    if (rec.type === "settings")
      currency = (await openRecord<SettingsData>(key, meta, rec.data)).currency;
    else if (rec.type === "holding")
      names.set(
        rec.id,
        (await openRecord<HoldingData>(key, meta, rec.data)).name,
      );
    else if (rec.type === "value")
      values.push(await openRecord<ValueData>(key, meta, rec.data));
  }
  return { accountId, key, currency, holdings: collect(names, values) };
}

function collect(names: Map<string, string>, values: ValueData[]): Holding[] {
  const latest = new Map<string, ValueData>();
  for (const v of values) {
    const seen = latest.get(v.holding_id);
    if (!seen || v.date >= seen.date) latest.set(v.holding_id, v);
  }
  return [...names].flatMap(([id, name]) => {
    const v = latest.get(id);
    return v ? [{ id, name, value: v.value, date: v.date }] : [];
  });
}

/** Saves a holding with its first value. Nothing is kept in the vault when saving fails. */
export async function addHolding(
  vault: Vault,
  name: string,
  value: string,
  date: string,
): Promise<Holding> {
  const holdingId = newId();
  const valueMeta = {
    accountId: vault.accountId,
    type: "value",
    id: newId(),
    version: 1,
  };
  const holdingMeta = {
    accountId: vault.accountId,
    type: "holding",
    id: holdingId,
    version: 1,
  };
  const valueRec = await sealRecord(vault.key, valueMeta, {
    holding_id: holdingId,
    date,
    value,
  } satisfies ValueData);
  const holdingRec = await sealRecord(vault.key, holdingMeta, {
    name,
  } satisfies HoldingData);
  // The value goes first: a value without its holding is ignored, a holding without a value is not.
  await api.put(valueRec);
  await api.put(holdingRec);
  return { id: holdingId, name, value, date };
}

export async function lock(): Promise<void> {
  await api.logout().catch(() => undefined);
}

export interface Draft {
  name: string;
  value: string;
  date: string;
}

const DRAFT_ID = "draft000000";
let sealedDraft: { accountId: string; data: string } | null = null;

/** Keeps unsaved input through a lock: sealed with the data key, in page memory only. */
export async function stashDraft(vault: Vault, draft: Draft): Promise<void> {
  sealedDraft = null;
  if (!draft.name && !draft.value) return;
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
  void fetch("/api/logout", {
    method: "POST",
    headers: { "X-Solvent-Request": "1", "Content-Type": "application/json" },
    body: "{}",
    credentials: "same-origin",
    keepalive: true,
  }).catch(() => undefined);
}
