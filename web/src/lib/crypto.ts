import type { Argon2id } from "./argon";

export const KDF = { memorySize: 65536, passes: 3, parallelism: 1 } as const;
export const SCHEMA_VERSION = 1;

const enc = new TextEncoder();
const dec = new TextDecoder();
const subtle = () => globalThis.crypto.subtle;

export function toB64(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

export function fromB64(text: string): Uint8Array<ArrayBuffer> {
  const s = atob(text);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

export function randomBytes(n: number): Uint8Array<ArrayBuffer> {
  return globalThis.crypto.getRandomValues(new Uint8Array(n));
}

export function newId(): string {
  return Array.from(randomBytes(16), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}

export interface Keys {
  /** Wraps the data key. Cannot be exported. */
  master: CryptoKey;
  /** Proves the password to the server. The server stores only a hash of it. */
  auth: string;
}

/** Argon2id of the password, split by HKDF into a master key and an auth key. */
export async function deriveKeys(
  argon2id: Argon2id,
  password: string,
  salt: Uint8Array,
): Promise<Keys> {
  const raw = argon2id({
    password: enc.encode(password),
    salt,
    ...KDF,
    tagLength: 32,
  });
  const base = await subtle().importKey(
    "raw",
    raw as Uint8Array<ArrayBuffer>,
    "HKDF",
    false,
    ["deriveBits", "deriveKey"],
  );
  raw.fill(0);
  const params = (info: string) => ({
    name: "HKDF",
    hash: "SHA-256",
    salt: new Uint8Array(0),
    info: enc.encode(info),
  });
  const master = await subtle().deriveKey(
    params("solvent master"),
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["wrapKey", "unwrapKey"],
  );
  const auth = new Uint8Array(
    await subtle().deriveBits(params("solvent auth"), base, 256),
  );
  return { master, auth: toB64(auth) };
}

function wrapAad(accountId: string): Uint8Array<ArrayBuffer> {
  return enc.encode(`wrap\x1f${accountId}`);
}

/** Makes a random data key and returns it with its form wrapped by the master key. */
export async function newDataKey(
  master: CryptoKey,
  accountId: string,
): Promise<{ key: CryptoKey; wrapped: string }> {
  const generated = await subtle().generateKey(
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt"],
  );
  const iv = randomBytes(12);
  const wrapped = new Uint8Array(
    await subtle().wrapKey("raw", generated, master, {
      name: "AES-GCM",
      iv,
      additionalData: wrapAad(accountId),
    }),
  );
  const joined = new Uint8Array(12 + wrapped.length);
  joined.set(iv);
  joined.set(wrapped, 12);
  const key = await unwrapDataKey(master, accountId, toB64(joined));
  return { key, wrapped: toB64(joined) };
}

export async function unwrapDataKey(
  master: CryptoKey,
  accountId: string,
  wrapped: string,
): Promise<CryptoKey> {
  const bytes = fromB64(wrapped);
  return subtle().unwrapKey(
    "raw",
    bytes.slice(12),
    master,
    {
      name: "AES-GCM",
      iv: bytes.slice(0, 12),
      additionalData: wrapAad(accountId),
    },
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export interface RecordMeta {
  accountId: string;
  type: string;
  id: string;
  version: number;
  /** The schema the record was sealed with. The current one when missing. */
  schemaVersion?: number;
}

function recordAad(m: RecordMeta): Uint8Array<ArrayBuffer> {
  return enc.encode(
    [
      m.accountId,
      m.type,
      m.id,
      String(m.schemaVersion ?? SCHEMA_VERSION),
      String(m.version),
    ].join("\x1f"),
  );
}

const PAD = 256;

/** JSON ignores trailing spaces, so padding keeps the record readable and hides its length. */
function padded(content: unknown): Uint8Array<ArrayBuffer> {
  const bytes = enc.encode(JSON.stringify(content));
  const out = new Uint8Array(Math.max(1, Math.ceil(bytes.length / PAD)) * PAD);
  out.fill(0x20);
  out.set(bytes);
  return out;
}

export async function sealRecord(
  key: CryptoKey,
  meta: RecordMeta,
  content: unknown,
) {
  const iv = randomBytes(12);
  const ct = new Uint8Array(
    await subtle().encrypt(
      { name: "AES-GCM", iv, additionalData: recordAad(meta) },
      key,
      padded(content),
    ),
  );
  const joined = new Uint8Array(12 + ct.length);
  joined.set(iv);
  joined.set(ct, 12);
  return {
    id: meta.id,
    type: meta.type,
    version: meta.version,
    schema_version: SCHEMA_VERSION,
    data: toB64(joined),
  };
}

/** Throws when the record was altered, moved to another place or rolled back. */
export async function openRecord<T>(
  key: CryptoKey,
  meta: RecordMeta,
  data: string,
): Promise<T> {
  const bytes = fromB64(data);
  const plain = await subtle().decrypt(
    {
      name: "AES-GCM",
      iv: bytes.slice(0, 12),
      additionalData: recordAad(meta),
    },
    key,
    bytes.slice(12),
  );
  return JSON.parse(dec.decode(plain)) as T;
}

/** Wraps the same data key under a new master key. The data key is only briefly exportable. */
export async function rewrapDataKey(
  oldMaster: CryptoKey,
  newMaster: CryptoKey,
  accountId: string,
  wrapped: string,
): Promise<string> {
  const bytes = fromB64(wrapped);
  const key = await subtle().unwrapKey(
    "raw",
    bytes.slice(12),
    oldMaster,
    {
      name: "AES-GCM",
      iv: bytes.slice(0, 12),
      additionalData: wrapAad(accountId),
    },
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"],
  );
  const iv = randomBytes(12);
  const out = new Uint8Array(
    await subtle().wrapKey("raw", key, newMaster, {
      name: "AES-GCM",
      iv,
      additionalData: wrapAad(accountId),
    }),
  );
  const joined = new Uint8Array(12 + out.length);
  joined.set(iv);
  joined.set(out, 12);
  return toB64(joined);
}
