import { api, type StoredRecord } from "./api";
import { loadArgon2id } from "./argon";
import {
  SCHEMA_VERSION,
  deriveKeys,
  fromB64,
  openRecord,
  sealRecord,
  unwrapDataKey,
} from "./crypto";
import { loadVault, type Vault } from "./vault";

/** The version of the file layout. */
export const BACKUP_FORMAT = 1;

/** The vault as stored: encrypted records and the data key wrapped by the password. */
export interface BackupFile {
  format: number;
  account_id: string;
  salt: string;
  wrapped_key: string;
  records: StoredRecord[];
}

export type RestoreFailure =
  "not_a_backup" | "newer_version" | "wrong_password" | "damaged";

export class RestoreError extends Error {
  constructor(readonly failure: RestoreFailure) {
    super(failure);
  }
}

/** The whole vault as one file, locked by the password the vault has now. */
export async function makeBackup(vault: Vault): Promise<BackupFile> {
  const own = await api.account();
  const records = await api.records();
  return {
    format: BACKUP_FORMAT,
    account_id: vault.accountId,
    salt: own.salt,
    wrapped_key: own.wrapped_key,
    records,
  };
}

const isText = (x: unknown): x is string => typeof x === "string";
const isCount = (x: unknown): x is number =>
  typeof x === "number" && Number.isInteger(x) && x >= 1;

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
    !isText(f.wrapped_key) ||
    !Array.isArray(f.records)
  )
    throw new RestoreError("not_a_backup");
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
    const keys = await deriveKeys(
      await loadArgon2id(),
      password,
      fromB64(file.salt),
    );
    source = await unwrapDataKey(
      keys.master,
      file.account_id,
      file.wrapped_key,
    );
  } catch {
    throw new RestoreError("wrong_password");
  }
  const sealed: StoredRecord[] = [];
  try {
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
  await api.replaceRecords(sealed);
  return loadVault(vault.accountId, vault.key);
}
