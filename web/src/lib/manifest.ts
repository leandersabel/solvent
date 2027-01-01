import type { StoredRecord } from "./api";
import { openRecord, sealRecord } from "./crypto";

/** The id of the list of records. It is sealed like a record but never stored as one. */
export const MANIFEST_ID = "manifest0000";

export interface Entry {
  id: string;
  type: string;
  version: number;
}

/** What is found against the list the vault keeps. */
export interface Integrity {
  missing: number;
  added: number;
  replaced: number;
}

export const entryKey = (e: Entry) => `${e.type}\x1f${e.id}\x1f${e.version}`;

export function sameList(a: Entry[], b: Entry[]): boolean {
  const x = a.map(entryKey).sort();
  const y = b.map(entryKey).sort();
  return x.length === y.length && x.every((k, i) => k === y[i]);
}

export const entriesOf = (records: Entry[]): Entry[] =>
  records.map((r) => ({ id: r.id, type: r.type, version: r.version }));

const isObj = (x: unknown): x is Record<string, unknown> =>
  !!x && typeof x === "object" && !Array.isArray(x);

/** Whether a decrypted list is a list of records. */
export function validList(list: unknown): list is Entry[] {
  return (
    Array.isArray(list) &&
    list.every(
      (e) =>
        isObj(e) &&
        typeof e.id === "string" &&
        typeof e.type === "string" &&
        Number.isInteger(e.version) &&
        (e.version as number) >= 1,
    )
  );
}

const meta = (accountId: string) => ({
  accountId,
  type: "manifest",
  id: MANIFEST_ID,
  version: 1,
});

/** The list of records with their versions, sealed with the data key. */
export async function sealManifest(
  key: CryptoKey,
  accountId: string,
  list: Entry[],
): Promise<string> {
  return (await sealRecord(key, meta(accountId), list)).data;
}

/** The list, or null when it cannot be opened. */
export async function openManifest(
  key: CryptoKey,
  accountId: string,
  data: string,
): Promise<Entry[] | null> {
  try {
    const list = await openRecord<unknown>(key, meta(accountId), data);
    return validList(list) ? list : null;
  } catch {
    return null;
  }
}

/** Counts the records the list names that are gone, the records it does not name and those with another version. */
export function compare(list: Entry[], held: StoredRecord[]): Integrity {
  const have = new Map(held.map((r) => [r.id, r]));
  const named = new Set(list.map((e) => e.id));
  let missing = 0;
  let replaced = 0;
  for (const e of list) {
    const r = have.get(e.id);
    if (!r) missing++;
    else if (r.version !== e.version || r.type !== e.type) replaced++;
  }
  const added = held.filter((r) => !named.has(r.id)).length;
  return { missing, added, replaced };
}

/** The notice for what differs, one sentence for each kind that does. */
export function integrityText(i: Integrity): string {
  const parts: string[] = [];
  if (i.missing)
    parts.push(
      i.missing === 1
        ? "1 record is missing."
        : `${i.missing} records are missing.`,
    );
  if (i.added)
    parts.push(
      i.added === 1 ? "1 record was added." : `${i.added} records were added.`,
    );
  if (i.replaced)
    parts.push(
      i.replaced === 1
        ? "1 record was replaced by an earlier version."
        : `${i.replaced} records were replaced by earlier versions.`,
    );
  return parts.join(" ");
}
