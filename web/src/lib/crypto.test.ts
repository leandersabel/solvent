import { readFileSync } from "node:fs";
import setupWasm from "argon2id/lib/setup.js";
import { beforeAll, describe, expect, test } from "vitest";
import type { Argon2id } from "./argon";
import {
  deriveKeys,
  EARLIER_KDF,
  WeakProtection,
  loginsFromEarlier,
  newDataKey,
  newVaultKey,
  openLogin,
  openRecord,
  randomBytes,
  rewrapLogins,
  sealRecord,
  toB64,
  unwrapDataKey,
} from "./crypto";

let argon: Argon2id;
beforeAll(async () => {
  const file = (name: string) => (i: WebAssembly.Imports) =>
    WebAssembly.instantiate(
      readFileSync(`node_modules/argon2id/dist/${name}.wasm`),
      i,
    );
  argon = (await setupWasm(file("simd"), file("no-simd"))) as Argon2id;
});

const meta = { accountId: "acc", type: "holding", id: "h1", version: 1 };

describe("crypto", () => {
  test("keys depend on the password and salt", async () => {
    const salt = randomBytes(16);
    const a = await deriveKeys(argon, "one", salt);
    const b = await deriveKeys(argon, "one", salt);
    const c = await deriveKeys(argon, "two", salt);
    expect(a.auth).toBe(b.auth);
    expect(a.auth).not.toBe(c.auth);
    expect(atob(a.auth)).toHaveLength(32);
  });

  test("the data key opens only with the right master key", async () => {
    const m1 = await deriveKeys(argon, "one", randomBytes(16));
    const m2 = await deriveKeys(argon, "two", randomBytes(16));
    const { wrapped } = await newDataKey(m1.master, "acc");
    await expect(
      unwrapDataKey(m1.master, "acc", wrapped),
    ).resolves.toBeTruthy();
    await expect(unwrapDataKey(m2.master, "acc", wrapped)).rejects.toThrow();
    await expect(unwrapDataKey(m1.master, "other", wrapped)).rejects.toThrow();
  });

  test("a record round trips", async () => {
    const k = await deriveKeys(argon, "one", randomBytes(16));
    const { key } = await newDataKey(k.master, "acc");
    const sealed = await sealRecord(key, meta, { name: "Savings" });
    expect(sealed.data).not.toContain("Savings");
    await expect(openRecord(key, meta, sealed.data)).resolves.toEqual({
      name: "Savings",
    });
  });

  test("a sealed record's size hides the length of its content", async () => {
    const k = await deriveKeys(argon, "one", randomBytes(16));
    const { key } = await newDataKey(k.master, "acc");
    const size = async (content: unknown) =>
      atob((await sealRecord(key, meta, content)).data).length;
    expect(await size({ v: "1" })).toBe(await size({ v: "1250000.55" }));
    for (const n of [0, 1, 200, 255, 256, 700]) {
      const content = { v: "x".repeat(n) };
      const len = (await size(content)) - 12 - 16;
      expect(len % 256).toBe(0);
      const sealed = await sealRecord(key, meta, content);
      await expect(openRecord(key, meta, sealed.data)).resolves.toEqual(
        content,
      );
    }
  });

  test("a record sealed without padding still opens", async () => {
    const k = await deriveKeys(argon, "one", randomBytes(16));
    const { key } = await newDataKey(k.master, "acc");
    const iv = randomBytes(12);
    const aad = new TextEncoder().encode(
      ["acc", "holding", "h1", "1", "1"].join("\x1f"),
    );
    const raw = new Uint8Array(
      await globalThis.crypto.subtle.encrypt(
        { name: "AES-GCM", iv, additionalData: aad },
        key,
        new TextEncoder().encode('{"a":1}'),
      ),
    );
    const joined = new Uint8Array(12 + raw.length);
    joined.set(iv);
    joined.set(raw, 12);
    await expect(openRecord(key, meta, toB64(joined))).resolves.toEqual({
      a: 1,
    });
  });

  test("a moved, rolled back or altered record fails to open", async () => {
    const k = await deriveKeys(argon, "one", randomBytes(16));
    const { key } = await newDataKey(k.master, "acc");
    const sealed = await sealRecord(key, meta, { name: "Savings" });
    for (const other of [
      { ...meta, id: "h2" },
      { ...meta, type: "value" },
      { ...meta, accountId: "x" },
      { ...meta, version: 2 },
    ])
      await expect(openRecord(key, other, sealed.data)).rejects.toThrow();
    const bytes = atob(sealed.data).split("");
    bytes[20] = String.fromCharCode(bytes[20]!.charCodeAt(0) ^ 1);
    await expect(openRecord(key, meta, btoa(bytes.join("")))).rejects.toThrow();
  });

  test("ways to sign in open the data key and survive a new password", async () => {
    const oldKeys = await deriveKeys(argon, "old", randomBytes(16));
    const newKeys = await deriveKeys(argon, "new", randomBytes(16));
    const { key, logins } = await newVaultKey(oldKeys.master, "acc");
    const sealed = await sealRecord(key, meta, { a: 1 });
    const again = await rewrapLogins(
      oldKeys.master,
      newKeys.master,
      "acc",
      logins,
    );
    expect(again[0]!.public_key).toBe(logins[0]!.public_key);
    const reopened = await openLogin(newKeys.master, "acc", again);
    expect(await openRecord(reopened, meta, sealed.data)).toEqual({ a: 1 });
    await expect(openLogin(oldKeys.master, "acc", again)).rejects.toThrow();
    await expect(openLogin(newKeys.master, "other", again)).rejects.toThrow();
  });

  test("an earlier account becomes a way to sign in", async () => {
    const oldKeys = await deriveKeys(
      argon,
      "old",
      randomBytes(16),
      EARLIER_KDF,
    );
    const newKeys = await deriveKeys(argon, "new", randomBytes(16));
    const { key, wrapped } = await newDataKey(oldKeys.master, "acc");
    const sealed = await sealRecord(key, meta, { a: 1 });
    const logins = await loginsFromEarlier(
      oldKeys.master,
      newKeys.master,
      "acc",
      wrapped,
    );
    const opened = await openLogin(newKeys.master, "acc", logins);
    expect(await openRecord(opened, meta, sealed.data)).toEqual({ a: 1 });
  });

  test("a password is the same however the device writes it", async () => {
    const salt = randomBytes(16);
    const composed = await deriveKeys(argon, "caf\u00e9 au lait", salt);
    const separated = await deriveKeys(argon, "cafe\u0301 au lait", salt);
    expect(composed.auth).toBe(separated.auth);
  });

  test("weaker or absurd settings are refused", async () => {
    const salt = randomBytes(16);
    await expect(
      deriveKeys(argon, "x", salt, { v: 2, m: 8192, t: 3, p: 1 }),
    ).rejects.toThrow(WeakProtection);
    await expect(
      deriveKeys(argon, "x", salt, { v: 2, m: 65536, t: 1000, p: 1 }),
    ).rejects.toThrow(WeakProtection);
  });
});
