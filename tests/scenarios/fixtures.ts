import { test as base, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { DB } from "../../web/playwright.config";

export { expect };

const env = {
  ...process.env,
  SOLVENT_DB: DB,
  SOLVENT_SECRET:
    "scenario-test-secret-padded-to-be-long-enough-for-the-minimum",
  SOLVENT_BASE_URL: "http://localhost:8765",
};

/** Runs `solvent invite` on the server machine and returns the invite link. `expiresIn` is in seconds. */
export function invite(expiresIn?: number): string {
  const args = ["run", "--project", "../server", "solvent", "invite"];
  if (expiresIn !== undefined) args.push("--expires-in", String(expiresIn));
  return execFileSync("uv", args, { env, encoding: "utf8" }).trim();
}

/** All bytes of the server's database files, as latin1 text for substring search. */
export function databaseText(): string {
  const dir = dirname(DB);
  return readdirSync(dir)
    .map((f) => readFileSync(join(dir, f)).toString("latin1"))
    .join("\n");
}

export const STRONG = "copper lantern drifts past seven quiet harbors";

export const test = base;
