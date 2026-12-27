import setupWasm from "argon2id/lib/setup.js";
import simdUrl from "argon2id/dist/simd.wasm?url";
import plainUrl from "argon2id/dist/no-simd.wasm?url";

export type Argon2id = (input: {
  password: Uint8Array;
  salt: Uint8Array;
  parallelism: number;
  passes: number;
  memorySize: number;
  tagLength: number;
}) => Uint8Array;

const load = (url: string) => (imports: WebAssembly.Imports) =>
  WebAssembly.instantiateStreaming(fetch(url), imports);

/** Loads Argon2id in the browser. A fresh instance each time, so its memory is freed afterwards. */
export async function loadArgon2id(): Promise<Argon2id> {
  return (await setupWasm(load(simdUrl), load(plainUrl))) as Argon2id;
}
