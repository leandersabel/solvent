import { randomBytes } from "node:crypto";
import { PORT } from "../../web/playwright.config";
import { expect, invite, test } from "./fixtures";
import { KDF, opaqueLogins } from "./registration";

const BASE = `http://localhost:${PORT}`;
const JSON_HEADERS = {
  "Content-Type": "application/json",
  "X-Solvent-Request": "1",
};

type Account = { username: string; authKey: string };

async function register(): Promise<Account> {
  const username = `tok${randomBytes(6).toString("hex")}`;
  const authKey = randomBytes(32).toString("base64");
  const res = await fetch(`${BASE}/api/register`, {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify({
      username,
      token: invite().split("/").pop(),
      account_id: `acc-${randomBytes(8).toString("hex")}`,
      salt: randomBytes(16).toString("base64"),
      auth_key: authKey,
      kdf: KDF,
      logins: opaqueLogins(),
      records: [],
    }),
  });
  expect(res.status).toBe(200);
  return { username, authKey };
}

/** Signs in, optionally presenting the cookie the browser already holds. */
function login(a: Account, cookie?: string) {
  return fetch(`${BASE}/api/login`, {
    method: "POST",
    headers: cookie ? { ...JSON_HEADERS, Cookie: cookie } : JSON_HEADERS,
    body: JSON.stringify({ username: a.username, auth_key: a.authKey }),
  });
}

const cookieOf = (res: Response) => res.headers.getSetCookie()[0].split(";")[0];
const records = (cookie: string) =>
  fetch(`${BASE}/api/records`, { headers: { Cookie: cookie } });

test.describe("vault-access session tokens", () => {
  test("vault-access / A new sign-in replaces the previous one / Signing in again", async () => {
    const a = await register();
    const first = cookieOf(await login(a));
    expect((await records(first)).status).toBe(200);
    const again = await login(a, first);
    expect(again.status).toBe(200);
    const second = cookieOf(again);
    expect(second).not.toBe(first);
    expect((await records(first)).status).toBe(401);
    expect((await records(second)).status).toBe(200);
  });

  test("vault-access / A new sign-in replaces the previous one / Another browser stays signed in", async () => {
    const a = await register();
    const browserA = cookieOf(await login(a));
    const browserB = cookieOf(await login(a));
    expect((await records(browserA)).status).toBe(200);
    expect((await records(browserB)).status).toBe(200);
    const again = await login(a, browserA);
    expect(again.status).toBe(200);
    expect((await records(browserB)).status).toBe(200);
  });

  test("vault-access / Session cookie / Cookie set", async () => {
    const a = await register();
    const setCookie = (await login(a)).headers.getSetCookie()[0];
    const parts = setCookie.split(";").map((p) => p.trim());
    expect(parts[0]).toMatch(/^__Host-solvent_session=.+/);
    const flags = parts.slice(1).map((p) => p.toLowerCase());
    expect(flags).toContain("secure");
    expect(flags).toContain("httponly");
    expect(flags).toContain("samesite=lax");
    expect(flags).toContain("path=/");
    expect(flags.some((f) => f.startsWith("domain"))).toBe(false);
  });

  test("vault-access / Session cookie / Cookie deleted", async () => {
    const a = await register();
    const cookie = cookieOf(await login(a));
    const res = await fetch(`${BASE}/api/logout`, {
      method: "POST",
      headers: { ...JSON_HEADERS, Cookie: cookie },
      body: "{}",
    });
    expect(res.status).toBe(200);
    const setCookie = res.headers.getSetCookie()[0];
    const parts = setCookie.split(";").map((p) => p.trim().toLowerCase());
    expect(parts[0]).toMatch(/^__host-solvent_session=$/);
    expect(parts).toContain("secure");
    expect(
      parts.some((p) => p.startsWith("max-age=0") || p.startsWith("expires=")),
    ).toBe(true);
  });
});
