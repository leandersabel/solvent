import { randomBytes } from "node:crypto";

/*
 * What a registration through the API holds besides the username and the
 * keys: the settings of the password protection and the ways to sign in. The
 * server cannot read the keys, so tests that talk to the API directly send
 * opaque strings.
 */

/** The settings of the password protection of a new vault. */
export const KDF = { v: 2, m: 65536, t: 3, p: 1 } as const;

/** A list with one way to sign in, a password, with keys that mean nothing. */
export function opaqueLogins() {
  return [
    {
      id: `login-${randomBytes(8).toString("hex")}`,
      type: "password",
      public_key: randomBytes(91).toString("base64"),
      private_key: randomBytes(100).toString("base64"),
      vault_key: randomBytes(105).toString("base64"),
    },
  ];
}
