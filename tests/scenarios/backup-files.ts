import { readFileSync } from "node:fs";
import { join } from "node:path";
import setupWasm from "../../web/node_modules/argon2id/lib/setup.js";

/*
 * Reads and rewrites backup files outside the app, so a test can build files
 * that the app never makes: a file with a record taken out, swapped for an
 * older one, or sealed with contents the app cannot use. The layout is the
 * one of the backup file: a salt, the settings of the password protection and
 * the ways to sign in (format 2) or a wrapped data key (format 1), locked by the
 * password, and records sealed with the data key.
 */

const subtle = globalThis.crypto.subtle;
const enc = new TextEncoder();
const dec = new TextDecoder();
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
  wrapped_key?: string;
  kdf?: Kdf;
  logins?: Login[];
  records: StoredRecord[];
  manifest?: string;
}

const b64 = (bytes: Uint8Array) => Buffer.from(bytes).toString("base64");
const unb64 = (text: string) => new Uint8Array(Buffer.from(text, "base64"));

const wasm = (name: string) => async (imports: WebAssembly.Imports) =>
  WebAssembly.instantiate(readFileSync(join(dist, name)), imports);

export interface Kdf {
  v: number;
  m: number;
  t: number;
  p: number;
}

export interface Login {
  id: string;
  type: string;
  public_key: string;
  private_key: string;
  vault_key: string;
}

/** The settings of a file of format 1, which holds none. */
const EARLIER: Kdf = { v: 2, m: 65536, t: 3, p: 1 };

/**
 * The master key of a backup file: Argon2id of the password, normalized as
 * NFKC unless asTyped is set, then HKDF.
 */
async function masterKeyOf(
  doc: BackupDoc,
  password: string,
  usage: "unwrapKey" | "wrapKey" | "auth",
  kdf: Kdf = doc.kdf ?? EARLIER,
  asTyped = false,
): Promise<any> {
  const argon2id = (await setupWasm(
    wasm("simd.wasm"),
    wasm("no-simd.wasm"),
  )) as unknown as (input: Record<string, unknown>) => Uint8Array;
  const raw = argon2id({
    password: enc.encode(asTyped ? password : password.normalize("NFKC")),
    salt: unb64(doc.salt),
    memorySize: kdf.m,
    passes: kdf.t,
    parallelism: kdf.p,
    tagLength: 32,
  });
  const base = await subtle.importKey(
    "raw",
    raw as Uint8Array<ArrayBuffer>,
    "HKDF",
    false,
    ["deriveKey", "deriveBits"],
  );
  if (usage === "auth") {
    return b64(
      new Uint8Array(
        await subtle.deriveBits(
          {
            name: "HKDF",
            hash: "SHA-256",
            salt: new Uint8Array(0),
            info: enc.encode("solvent auth"),
          },
          base,
          256,
        ),
      ),
    );
  }
  return subtle.deriveKey(
    {
      name: "HKDF",
      hash: "SHA-256",
      salt: new Uint8Array(0),
      info: enc.encode("solvent master"),
    },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    [usage],
  );
}

/** The auth key (base64) of the password as typed, as an earlier version derived it. */
export async function asTypedAuthKey(
  doc: BackupDoc,
  password: string,
): Promise<string> {
  return masterKeyOf(doc, password, "auth", EARLIER, true);
}

/** The data key of a backup file of either format, opened with its password. */
export async function dataKeyOf(
  doc: BackupDoc,
  password: string,
  extractable = false,
): Promise<CryptoKey> {
  const master = await masterKeyOf(doc, password, "unwrapKey");
  const usages: KeyUsage[] = ["encrypt", "decrypt"];
  if (!doc.logins) {
    const bytes = unb64(doc.wrapped_key!);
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
      extractable,
      usages,
    );
  }
  const login = doc.logins[0];
  const wrapped = unb64(login.private_key);
  const priv = await subtle.unwrapKey(
    "pkcs8",
    wrapped.slice(12),
    master,
    {
      name: "AES-GCM",
      iv: wrapped.slice(0, 12),
      additionalData: enc.encode(`login\x1f${doc.account_id}\x1f${login.id}`),
    },
    { name: "ECDH", namedCurve: "P-256" },
    false,
    ["deriveBits"],
  );
  const sealed = unb64(login.vault_key);
  const ephemeral = await subtle.importKey(
    "raw",
    sealed.slice(0, 65),
    { name: "ECDH", namedCurve: "P-256" },
    false,
    [],
  );
  const bits = await subtle.deriveBits(
    { name: "ECDH", public: ephemeral },
    priv,
    256,
  );
  const base = await subtle.importKey("raw", bits, "HKDF", false, [
    "deriveKey",
  ]);
  const aes = await subtle.deriveKey(
    {
      name: "HKDF",
      hash: "SHA-256",
      salt: new Uint8Array(0),
      info: enc.encode("solvent vault key"),
    },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["decrypt"],
  );
  const rawKey = await subtle.decrypt(
    {
      name: "AES-GCM",
      iv: sealed.slice(65, 77),
      additionalData: enc.encode(doc.account_id),
    },
    aes,
    sealed.slice(77),
  );
  return subtle.importKey(
    "raw",
    rawKey,
    { name: "AES-GCM" },
    extractable,
    usages,
  );
}

/**
 * The file with its key protected by other settings, as a file of format 2
 * that opens with the same password: a new key pair, wrapped by the master
 * key of those settings, and the data key encrypted for it.
 */
export async function withKdf(
  doc: BackupDoc,
  password: string,
  kdf: Kdf,
): Promise<BackupDoc> {
  const dataKey = await dataKeyOf(doc, password, true);
  const master = await masterKeyOf(doc, password, "wrapKey", kdf);
  const pair = await subtle.generateKey(
    { name: "ECDH", namedCurve: "P-256" },
    true,
    ["deriveBits"],
  );
  const id = `login-${b64(globalThis.crypto.getRandomValues(new Uint8Array(6)))}`;
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const wrappedPrivate = new Uint8Array(
    await subtle.wrapKey("pkcs8", pair.privateKey, master, {
      name: "AES-GCM",
      iv,
      additionalData: enc.encode(`login\x1f${doc.account_id}\x1f${id}`),
    }),
  );
  const ephemeral = await subtle.generateKey(
    { name: "ECDH", namedCurve: "P-256" },
    true,
    ["deriveBits"],
  );
  const bits = await subtle.deriveBits(
    { name: "ECDH", public: pair.publicKey },
    ephemeral.privateKey,
    256,
  );
  const base = await subtle.importKey("raw", bits, "HKDF", false, [
    "deriveKey",
  ]);
  const aes = await subtle.deriveKey(
    {
      name: "HKDF",
      hash: "SHA-256",
      salt: new Uint8Array(0),
      info: enc.encode("solvent vault key"),
    },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt"],
  );
  const iv2 = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const sealedKey = new Uint8Array(
    await subtle.encrypt(
      { name: "AES-GCM", iv: iv2, additionalData: enc.encode(doc.account_id) },
      aes,
      await subtle.exportKey("raw", dataKey),
    ),
  );
  const ephemeralPublic = new Uint8Array(
    await subtle.exportKey("raw", ephemeral.publicKey),
  );
  const join = (...parts: Uint8Array[]) => {
    const out = new Uint8Array(parts.reduce((n, x) => n + x.length, 0));
    let at = 0;
    for (const x of parts) {
      out.set(x, at);
      at += x.length;
    }
    return out;
  };
  const login: Login = {
    id,
    type: "password",
    public_key: b64(
      new Uint8Array(await subtle.exportKey("spki", pair.publicKey)),
    ),
    private_key: b64(join(iv, wrappedPrivate)),
    vault_key: b64(join(ephemeralPublic, iv2, sealedKey)),
  };
  return { ...doc, format: 2, kdf, logins: [login] };
}

/**
 * The file as an earlier version made it: format 1, with the data key
 * wrapped by the master key of the password, and no settings. With asTyped
 * the password is not normalized, so the key is one that the app never derives
 * from a password written with separate marks.
 */
export async function asEarlierFile(
  doc: BackupDoc,
  password: string,
  asTyped = false,
): Promise<BackupDoc> {
  const key = await dataKeyOf(doc, password, true);
  const master = await masterKeyOf(
    { ...doc, kdf: EARLIER },
    password,
    "wrapKey",
    EARLIER,
    asTyped,
  );
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(
    await subtle.wrapKey("raw", key, master, {
      name: "AES-GCM",
      iv,
      additionalData: enc.encode(`wrap\x1f${doc.account_id}`),
    }),
  );
  const joined = new Uint8Array(12 + ct.length);
  joined.set(iv);
  joined.set(ct, 12);
  const { kdf: _kdf, logins: _logins, ...rest } = doc;
  return { ...rest, format: 1, wrapped_key: b64(joined) };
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
