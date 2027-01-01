import { readFileSync } from "node:fs";
import { join } from "node:path";
import setupWasm from "../../web/node_modules/argon2id/lib/setup.js";

/*
 * Reads and rewrites backup files outside the app, so a test can build files
 * that the app never makes: a file with a record taken out, swapped for an
 * older one, or sealed with contents the app cannot use. The layout is the
 * one of the backup file: a salt and a wrapped data key, locked by the
 * password, and records sealed with the data key.
 */

const subtle = globalThis.crypto.subtle;
const enc = new TextEncoder();
const dec = new TextDecoder();
const KDF = { memorySize: 65536, passes: 3, parallelism: 1 } as const;
// The scenario tests run from web/.
const dist = join(process.cwd(), "node_modules", "argon2id", "dist");

export interface StoredRecord {
  id: string;
  type: string;
  version: number;
  schema_version: number;
  data: string;
}

export interface BackupDoc {
  format: number;
  account_id: string;
  salt: string;
  wrapped_key: string;
  records: StoredRecord[];
  manifest?: string;
}

const b64 = (bytes: Uint8Array) => Buffer.from(bytes).toString("base64");
const unb64 = (text: string) => new Uint8Array(Buffer.from(text, "base64"));

const wasm = (name: string) => async (imports: WebAssembly.Imports) =>
  WebAssembly.instantiate(readFileSync(join(dist, name)), imports);

/** The data key of a backup file, opened with its password. */
export async function dataKeyOf(
  doc: BackupDoc,
  password: string,
): Promise<CryptoKey> {
  const argon2id = (await setupWasm(
    wasm("simd.wasm"),
    wasm("no-simd.wasm"),
  )) as unknown as (input: Record<string, unknown>) => Uint8Array;
  const raw = argon2id({
    password: enc.encode(password),
    salt: unb64(doc.salt),
    ...KDF,
    tagLength: 32,
  });
  const base = await subtle.importKey(
    "raw",
    raw as Uint8Array<ArrayBuffer>,
    "HKDF",
    false,
    ["deriveKey"],
  );
  const master = await subtle.deriveKey(
    {
      name: "HKDF",
      hash: "SHA-256",
      salt: new Uint8Array(0),
      info: enc.encode("solvent master"),
    },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["unwrapKey"],
  );
  const bytes = unb64(doc.wrapped_key);
  return subtle.unwrapKey(
    "raw",
    bytes.slice(12),
    master,
    {
      name: "AES-GCM",
      iv: bytes.slice(0, 12),
      additionalData: enc.encode(`wrap\x1f${doc.account_id}`),
    },
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

const aad = (accountId: string, r: Omit<StoredRecord, "data">) =>
  enc.encode(
    [accountId, r.type, r.id, String(r.schema_version), String(r.version)].join(
      "\x1f",
    ),
  );

/** The contents of a record of a backup file. */
export async function contentOf(
  doc: BackupDoc,
  key: CryptoKey,
  r: StoredRecord,
): Promise<Record<string, unknown>> {
  const bytes = unb64(r.data);
  const plain = await subtle.decrypt(
    {
      name: "AES-GCM",
      iv: bytes.slice(0, 12),
      additionalData: aad(doc.account_id, r),
    },
    key,
    bytes.slice(12),
  );
  return JSON.parse(dec.decode(plain));
}

/** A record sealed with the key, with the content as given. */
export async function seal(
  doc: BackupDoc,
  key: CryptoKey,
  meta: { id: string; type: string; version: number },
  content: unknown,
): Promise<StoredRecord> {
  const bytes = enc.encode(JSON.stringify(content));
  const padded = new Uint8Array(
    Math.max(1, Math.ceil(bytes.length / 256)) * 256,
  );
  padded.fill(0x20);
  padded.set(bytes);
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const record = { ...meta, schema_version: 1 };
  const ct = new Uint8Array(
    await subtle.encrypt(
      {
        name: "AES-GCM",
        iv,
        additionalData: aad(doc.account_id, record),
      },
      key,
      padded,
    ),
  );
  const joined = new Uint8Array(12 + ct.length);
  joined.set(iv);
  joined.set(ct, 12);
  return { ...record, data: b64(joined) };
}

/** The id of the record that holds the name of the holding. */
export async function holdingRecord(
  doc: BackupDoc,
  key: CryptoKey,
  name: string,
): Promise<StoredRecord> {
  for (const r of doc.records.filter((x) => x.type === "holding")) {
    if ((await contentOf(doc, key, r)).name === name) return r;
  }
  throw new Error(`no holding ${name} in the backup`);
}

/** The value records of the holding with that name. */
export async function valueRecords(
  doc: BackupDoc,
  key: CryptoKey,
  name: string,
): Promise<StoredRecord[]> {
  const holding = await holdingRecord(doc, key, name);
  const found: StoredRecord[] = [];
  for (const r of doc.records.filter((x) => x.type === "value")) {
    if ((await contentOf(doc, key, r)).holding_id === holding.id) found.push(r);
  }
  return found;
}
