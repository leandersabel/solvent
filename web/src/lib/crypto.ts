import type { Argon2id } from "./argon";

/** What a new vault uses. The password is normalized before use. */
export const KDF = { v: 2, m: 65536, t: 3, p: 1 } as const;
/** What accounts and backups made before the settings were recorded used. */
export const EARLIER_KDF: Kdf = { v: 2, m: 65536, t: 3, p: 1 };
const KDF_MAX = { m: 1048576, t: 16, p: 4 } as const;

export interface Kdf {
  v: number;
  m: number;
  t: number;
  p: number;
}

export class WeakProtection extends Error {
  constructor() {
    super("weak_protection");
  }
}

/** Whether the recorded settings are well formed. */
export function validKdf(k: unknown): k is Kdf {
  if (!k || typeof k !== "object") return false;
  const x = k as Record<string, unknown>;
  return (
    x.v === 2 &&
    ["m", "t", "p"].every((n) => Number.isInteger(x[n]) && (x[n] as number) > 0)
  );
}

/** Throws unless the settings are at least as strong as a new vault's and not absurdly large. */
export function checkKdf(k: Kdf): void {
  if (
    k.m < KDF.m ||
    k.t < KDF.t ||
    k.p < KDF.p ||
    k.m > KDF_MAX.m ||
    k.t > KDF_MAX.t ||
    k.p > KDF_MAX.p
  )
    throw new WeakProtection();
}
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
  kdf: Kdf = KDF,
): Promise<Keys> {
  checkKdf(kdf);
  // A letter is written the same way however the device does.
  const text = password.normalize("NFC");
  const raw = argon2id({
    password: enc.encode(text),
    salt,
    memorySize: kdf.m,
    passes: kdf.t,
    parallelism: kdf.p,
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

/**
 * Throws when the record was altered or moved to another place, or its version was changed.
 * An earlier version of the record still opens: the vault's list of records tells them apart.
 */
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

/** One way to sign in. Its private key is locked by that way's master key. */
export interface Login {
  id: string;
  type: "password";
  /** Base64 SPKI of an ECDH P-256 key. */
  public_key: string;
  /** The PKCS8 private key wrapped by the master key. */
  private_key: string;
  /** The data key encrypted for the public key. */
  vault_key: string;
}

const ECDH = { name: "ECDH", namedCurve: "P-256" } as const;

const loginAad = (accountId: string, id: string) =>
  enc.encode(`login\x1f${accountId}\x1f${id}`);

async function sharedKey(
  priv: CryptoKey,
  pub: CryptoKey,
  usage: "encrypt" | "decrypt",
): Promise<CryptoKey> {
  const bits = await subtle().deriveBits(
    { name: "ECDH", public: pub },
    priv,
    256,
  );
  const base = await subtle().importKey("raw", bits, "HKDF", false, [
    "deriveKey",
  ]);
  return subtle().deriveKey(
    {
      name: "HKDF",
      hash: "SHA-256",
      salt: new Uint8Array(0),
      info: enc.encode("solvent vault key"),
    },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    [usage],
  );
}

/** Makes the password's way to sign in for a raw data key. */
export async function newLogin(
  master: CryptoKey,
  accountId: string,
  rawDataKey: Uint8Array<ArrayBuffer>,
): Promise<Login> {
  const id = newId();
  const pair = await subtle().generateKey(ECDH, true, ["deriveBits"]);
  const publicKey = new Uint8Array(
    await subtle().exportKey("spki", pair.publicKey),
  );
  const iv = randomBytes(12);
  const wrappedPrivate = new Uint8Array(
    await subtle().wrapKey("pkcs8", pair.privateKey, master, {
      name: "AES-GCM",
      iv,
      additionalData: loginAad(accountId, id),
    }),
  );
  const privateKey = new Uint8Array(12 + wrappedPrivate.length);
  privateKey.set(iv);
  privateKey.set(wrappedPrivate, 12);
  const ephemeral = await subtle().generateKey(ECDH, true, ["deriveBits"]);
  const ephemeralPublic = new Uint8Array(
    await subtle().exportKey("raw", ephemeral.publicKey),
  );
  const aes = await sharedKey(ephemeral.privateKey, pair.publicKey, "encrypt");
  const iv2 = randomBytes(12);
  const sealed = new Uint8Array(
    await subtle().encrypt(
      { name: "AES-GCM", iv: iv2, additionalData: enc.encode(accountId) },
      aes,
      rawDataKey,
    ),
  );
  const vaultKey = new Uint8Array(65 + 12 + sealed.length);
  vaultKey.set(ephemeralPublic);
  vaultKey.set(iv2, 65);
  vaultKey.set(sealed, 77);
  return {
    id,
    type: "password",
    public_key: toB64(publicKey),
    private_key: toB64(privateKey),
    vault_key: toB64(vaultKey),
  };
}

/** Makes a new data key with its first way to sign in. */
export async function newVaultKey(
  master: CryptoKey,
  accountId: string,
): Promise<{ key: CryptoKey; logins: Login[] }> {
  const raw = randomBytes(32);
  const login = await newLogin(master, accountId, raw);
  const key = await importDataKey(raw);
  raw.fill(0);
  return { key, logins: [login] };
}

const importDataKey = (raw: Uint8Array<ArrayBuffer>) =>
  subtle().importKey("raw", raw, { name: "AES-GCM", length: 256 }, false, [
    "encrypt",
    "decrypt",
  ]);

async function openLoginRaw(
  master: CryptoKey,
  accountId: string,
  login: Login,
): Promise<Uint8Array<ArrayBuffer>> {
  const wrapped = fromB64(login.private_key);
  const priv = await subtle().unwrapKey(
    "pkcs8",
    wrapped.slice(12),
    master,
    {
      name: "AES-GCM",
      iv: wrapped.slice(0, 12),
      additionalData: loginAad(accountId, login.id),
    },
    ECDH,
    false,
    ["deriveBits"],
  );
  const bytes = fromB64(login.vault_key);
  const ephemeral = await subtle().importKey(
    "raw",
    bytes.slice(0, 65),
    ECDH,
    false,
    [],
  );
  const aes = await sharedKey(priv, ephemeral, "decrypt");
  return new Uint8Array(
    await subtle().decrypt(
      {
        name: "AES-GCM",
        iv: bytes.slice(65, 77),
        additionalData: enc.encode(accountId),
      },
      aes,
      bytes.slice(77),
    ),
  );
}

/** Opens the data key through the password's way to sign in. */
export async function openLogin(
  master: CryptoKey,
  accountId: string,
  logins: Login[],
): Promise<CryptoKey> {
  const login = logins.find((l) => l.type === "password");
  if (!login) throw new Error("no way to sign in with a password");
  const raw = await openLoginRaw(master, accountId, login);
  try {
    return await importDataKey(raw);
  } finally {
    raw.fill(0);
  }
}

/** Locks the private keys again under a new master key. The rest stays. */
export async function rewrapLogins(
  oldMaster: CryptoKey,
  newMaster: CryptoKey,
  accountId: string,
  logins: Login[],
): Promise<Login[]> {
  return Promise.all(
    logins.map(async (login) => {
      const wrapped = fromB64(login.private_key);
      const priv = await subtle().unwrapKey(
        "pkcs8",
        wrapped.slice(12),
        oldMaster,
        {
          name: "AES-GCM",
          iv: wrapped.slice(0, 12),
          additionalData: loginAad(accountId, login.id),
        },
        ECDH,
        true,
        ["deriveBits"],
      );
      const iv = randomBytes(12);
      const out = new Uint8Array(
        await subtle().wrapKey("pkcs8", priv, newMaster, {
          name: "AES-GCM",
          iv,
          additionalData: loginAad(accountId, login.id),
        }),
      );
      const joined = new Uint8Array(12 + out.length);
      joined.set(iv);
      joined.set(out, 12);
      return { ...login, private_key: toB64(joined) };
    }),
  );
}

/** Makes the ways to sign in of an account of an earlier version, from its wrapped data key. */
export async function loginsFromEarlier(
  oldMaster: CryptoKey,
  newMaster: CryptoKey,
  accountId: string,
  wrapped: string,
): Promise<Login[]> {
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
  const raw = new Uint8Array(await subtle().exportKey("raw", key));
  try {
    return [await newLogin(newMaster, accountId, raw)];
  } finally {
    raw.fill(0);
  }
}
