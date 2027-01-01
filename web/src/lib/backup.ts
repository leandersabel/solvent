import { api, type StoredRecord } from "./api";
import { loadArgon2id } from "./argon";
import {
  EARLIER_KDF,
  SCHEMA_VERSION,
  WeakProtection,
  checkKdf,
  deriveKeys,
  fromB64,
  openLogin,
  openRecord,
  sealRecord,
  unwrapDataKey,
  validKdf,
  type Kdf,
  type Login,
} from "./crypto";
import { loadVault, type Vault } from "./vault";

/** The version of the file layout. Files of format 1 hold a wrapped data key instead of ways to sign in. */
export const BACKUP_FORMAT = 2;

/** The vault as stored: encrypted records and the data key locked by the password. */
export interface BackupFile {
  format: number;
  account_id: string;
  salt: string;
  /** The protection of the password. Missing in files of format 1. */
  kdf?: Kdf;
  /** The ways to sign in. Missing in files of format 1. */
  logins?: Login[];
  /** The data key wrapped by the password. Only in files of format 1. */
  wrapped_key?: string;
  records: StoredRecord[];
  /** The list of records with their versions, sealed with the data key. Missing in older files. */
  manifest?: string;
}

const MANIFEST_ID = "manifest0000";

interface Entry {
  id: string;
  type: string;
  version: number;
}

const entryKey = (e: Entry) => `${e.type}\x1f${e.id}\x1f${e.version}`;

function sameList(a: Entry[], b: Entry[]): boolean {
  const x = a.map(entryKey).sort();
  const y = b.map(entryKey).sort();
  return x.length === y.length && x.every((k, i) => k === y[i]);
}

const isObj = (x: unknown): x is Record<string, unknown> =>
  !!x && typeof x === "object" && !Array.isArray(x);
const isNumber = (x: unknown) =>
  isText(x) && /^-?\d+(\.\d+)?$/.test((x as string).trim());

/** Whether the contents are what loadVault reads for that type. */
function usable(type: string, c: unknown): boolean {
  if (!isObj(c)) return false;
  switch (type) {
    case "settings":
      return isText(c.currency) && c.currency !== "";
    case "holding":
      return isText(c.name);
    case "dimension":
      return (
        isText(c.name) &&
        Array.isArray(c.categories) &&
        c.categories.every((k) => isObj(k) && isText(k.id) && isText(k.name))
      );
    case "rate":
      return isText(c.unit) && isText(c.date) && isNumber(c.rate);
    case "value":
      return isText(c.holding_id) && isText(c.date) && isNumber(c.value);
    default:
      return true;
  }
}

export type RestoreFailure =
  | "not_a_backup"
  | "newer_version"
  | "wrong_password"
  | "weak_protection"
  | "damaged";

export class RestoreError extends Error {
  constructor(readonly failure: RestoreFailure) {
    super(failure);
  }
}

/** The whole vault as one file, locked by the password the vault has now. */
export async function makeBackup(vault: Vault): Promise<BackupFile> {
  const own = await api.account();
  const records = await api.records();
  const list: Entry[] = records.map((r) => ({
    id: r.id,
    type: r.type,
    version: r.version,
  }));
  const manifest = await sealRecord(
    vault.key,
    {
      accountId: vault.accountId,
      type: "manifest",
      id: MANIFEST_ID,
      version: 1,
    },
    list,
  );
  const locked = own.logins
    ? { format: BACKUP_FORMAT, kdf: own.kdf, logins: own.logins }
    : { format: 1, wrapped_key: own.wrapped_key };
  return {
    ...locked,
    account_id: vault.accountId,
    salt: own.salt,
    records,
    manifest: manifest.data,
  };
}

const isText = (x: unknown): x is string => typeof x === "string";
const isCount = (x: unknown): x is number =>
  typeof x === "number" && Number.isInteger(x) && x >= 1;

const isLogin = (x: unknown): x is Login =>
  isObj(x) &&
  isText(x.id) &&
  x.type === "password" &&
  isText(x.public_key) &&
  isText(x.private_key) &&
  isText(x.vault_key);

/** Reads a backup file. Throws RestoreError when it is none or from a newer version. */
export function parseBackup(text: string): BackupFile {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new RestoreError("not_a_backup");
  }
  const f = data as Partial<BackupFile> | null;
  if (
    !f ||
    typeof f !== "object" ||
    !isCount(f.format) ||
    !isText(f.account_id) ||
    !isText(f.salt) ||
    !Array.isArray(f.records)
  )
    throw new RestoreError("not_a_backup");
  if (f.format >= 2) {
    if (
      !validKdf(f.kdf) ||
      !Array.isArray(f.logins) ||
      !f.logins.every(isLogin)
    )
      throw new RestoreError("not_a_backup");
  } else if (!isText(f.wrapped_key)) throw new RestoreError("not_a_backup");
  if (f.format > BACKUP_FORMAT) throw new RestoreError("newer_version");
  for (const r of f.records) {
    if (
      !r ||
      !isText(r.id) ||
      !isText(r.type) ||
      !isText(r.data) ||
      !isCount(r.version) ||
      !isCount(r.schema_version)
    )
      throw new RestoreError("not_a_backup");
    if (r.schema_version > SCHEMA_VERSION)
      throw new RestoreError("newer_version");
  }
  if (f.manifest !== undefined && !isText(f.manifest))
    throw new RestoreError("not_a_backup");
  return f as BackupFile;
}

/**
 * Replaces the vault with the backup. Everything is opened and sealed again
 * under the vault's own key before anything is sent, so a failure changes nothing.
 */
export async function restoreBackup(
  vault: Vault,
  text: string,
  password: string,
): Promise<Vault> {
  const file = parseBackup(text);
  let source: CryptoKey;
  try {
    const kdf = file.kdf ?? EARLIER_KDF;
    checkKdf(kdf);
    const keys = await deriveKeys(
      await loadArgon2id(),
      password,
      fromB64(file.salt),
      kdf,
    );
    source = file.logins
      ? await openLogin(keys.master, file.account_id, file.logins)
      : await unwrapDataKey(
          keys.master,
          file.account_id,
          file.wrapped_key as string,
        );
  } catch (e) {
    throw new RestoreError(
      e instanceof WeakProtection ? "weak_protection" : "wrong_password",
    );
  }
  const sealed: StoredRecord[] = [];
  try {
    if (file.manifest !== undefined) {
      const list = await openRecord<unknown>(
        source,
        {
          accountId: file.account_id,
          type: "manifest",
          id: MANIFEST_ID,
          version: 1,
        },
        file.manifest,
      );
      if (
        !Array.isArray(list) ||
        !list.every(
          (e) =>
            isObj(e) && isText(e.id) && isText(e.type) && isCount(e.version),
        ) ||
        !sameList(list as Entry[], file.records)
      )
        throw new Error("records differ from the list");
    }
    for (const r of file.records) {
      const content = await openRecord<unknown>(
        source,
        {
          accountId: file.account_id,
          type: r.type,
          id: r.id,
          version: r.version,
          schemaVersion: r.schema_version,
        },
        r.data,
      );
      if (!usable(r.type, content)) throw new Error("unusable contents");
      sealed.push(
        await sealRecord(
          vault.key,
          { accountId: vault.accountId, type: r.type, id: r.id, version: 1 },
          content,
        ),
      );
    }
  } catch {
    throw new RestoreError("damaged");
  }
  if (!sealed.some((r) => r.type === "settings"))
    throw new RestoreError("damaged");
  try {
    await api.replaceRecords(sealed);
  } catch (e) {
    // The answer is unclear: the server may have replaced the records. Read them before saying what happened.
    const held = await api.records().catch(() => null);
    if (
      !held ||
      !sameList(held, sealed) ||
      !held.every((h) => sealed.find((r) => r.id === h.id)?.data === h.data)
    )
      throw e;
  }
  return loadVault(vault.accountId, vault.key);
}
