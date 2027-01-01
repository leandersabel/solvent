import { execFileSync, spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PORT } from "../../web/playwright.config";
import { expect, invite, test } from "./fixtures";
import { KDF, opaqueLogins } from "./registration";

const BASE = `http://localhost:${PORT}`;
const JSON_HEADERS = {
  "Content-Type": "application/json",
  "X-Solvent-Request": "1",
};

type Account = { username: string; authKey: string; cookie?: string };

function registerWith(username: string) {
  const authKey = randomBytes(32).toString("base64");
  return fetch(`${BASE}/api/register`, {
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
  }).then((res) => ({ res, account: { username, authKey } as Account }));
}

const SECRET =
  "limits-documented-secret-padded-to-be-long-enough-for-the-minimum";
type Server = { base: string; db: string };
let nextPort = 9500 + (process.pid % 500) * 20;

/** Starts a server of its own with the sign-in rate limits out of the way. */
async function withServer(body: (s: Server) => Promise<void>): Promise<void> {
  const port = nextPort++;
  const dir = mkdtempSync(join(tmpdir(), "solvent-limitsdoc-"));
  const base = `http://localhost:${port}`;
  const db = join(dir, "solvent.db");
  const child = spawn(
    "uv",
    ["run", "--project", "../server", "solvent", "serve"],
    {
      env: {
        ...process.env,
        SOLVENT_DB: db,
        SOLVENT_SECRET: SECRET,
        SOLVENT_PORT: String(port),
        SOLVENT_STATIC: join(dir, "static"),
        SOLVENT_BASE_URL: base,
        SOLVENT_USER_LIMIT: "1000",
        SOLVENT_USER_LONG_LIMIT: "1000",
        SOLVENT_ADDRESS_LIMIT: "100000",
      },
      detached: true,
      stdio: "ignore",
    },
  );
  try {
    let up = false;
    for (let i = 0; i < 120 && !up; i++) {
      try {
        await fetch(`${base}/api/salt`, {
          method: "POST",
          headers: JSON_HEADERS,
          body: JSON.stringify({ username: "x" }),
        });
        up = true;
      } catch {
        await new Promise((r) => setTimeout(r, 500));
      }
    }
    expect(up).toBe(true);
    await body({ base, db });
  } finally {
    process.kill(-child.pid!, "SIGTERM");
  }
}

function inviteToken(s: Server): string {
  const link = execFileSync(
    "uv",
    ["run", "--project", "../server", "solvent", "invite"],
    {
      env: {
        ...process.env,
        SOLVENT_DB: s.db,
        SOLVENT_SECRET: SECRET,
        SOLVENT_BASE_URL: s.base,
      },
      encoding: "utf8",
    },
  ).trim();
  return link.split("/").pop()!;
}

async function register(s: Server): Promise<Account> {
  const account: Account = {
    username: `lim${randomBytes(6).toString("hex")}`,
    authKey: randomBytes(32).toString("base64"),
  };
  const res = await fetch(`${s.base}/api/register`, {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify({
      username: account.username,
      token: inviteToken(s),
      account_id: `acc-${randomBytes(8).toString("hex")}`,
      salt: randomBytes(16).toString("base64"),
      auth_key: account.authKey,
      kdf: KDF,
      logins: opaqueLogins(),
      records: [],
    }),
  });
  expect(res.status).toBe(200);
  account.cookie = cookieOf(res);
  return account;
}

const login = (s: Server, a: Account) =>
  fetch(`${s.base}/api/login`, {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify({ username: a.username, auth_key: a.authKey }),
  });
const cookieOf = (res: Response) => res.headers.getSetCookie()[0].split(";")[0];
const records = (s: Server, cookie: string) =>
  fetch(`${s.base}/api/records`, { headers: { Cookie: cookie } });

/** Registering is the account's first sign-in, so n - 1 more make n. */
async function signInTimes(
  s: Server,
  a: Account,
  n: number,
): Promise<string[]> {
  const cookies = [a.cookie!];
  // The clock counts whole seconds: keep the first sign-in clearly the oldest.
  await new Promise((r) => setTimeout(r, 1500));
  for (let i = 1; i < n; i++) {
    const res = await login(s, a);
    expect(res.status).toBe(200);
    cookies.push(cookieOf(res));
  }
  return cookies;
}

test.describe("vault-access limits", () => {
  test("vault-access / Usernames are checked / Longest username", async () => {
    const { res } = await registerWith(
      `a${randomBytes(32).toString("hex").slice(0, 63)}`,
    );
    expect(res.status).toBe(200);
  });

  test("vault-access / Usernames are checked / Username too long", async () => {
    const name = `a${randomBytes(33).toString("hex").slice(0, 64)}`;
    expect(name).toHaveLength(65);
    const { res } = await registerWith(name);
    expect(res.status).toBe(400);
  });

  test("vault-access / Usernames are checked / Empty username", async () => {
    const { res } = await registerWith("    ");
    expect(res.status).toBe(400);
  });

  test("vault-access / Usernames are checked / Capital letters", async () => {
    const name = `cap${randomBytes(6).toString("hex")}`;
    const first = await registerWith(name);
    expect(first.res.status).toBe(200);
    const second = await registerWith(
      `${name[0].toUpperCase()}${name.slice(1)}`,
    );
    expect(second.res.status).toBe(409);
  });

  test("vault-access / Password checks are limited for the whole server / Many sign-ins at once", async () => {
    await withServer(async (s) => {
      const a = await register(s);
      const cookie = cookieOf(await login(s, a));
      const flood = Array.from({ length: 40 }, () =>
        login(s, {
          username: `nobody${randomBytes(6).toString("hex")}`,
          authKey: randomBytes(32).toString("base64"),
        }),
      );
      const started = Date.now();
      const res = await records(s, cookie);
      const took = Date.now() - started;
      expect(res.status).toBe(200);
      expect(took).toBeLessThan(500);
      for (const r of await Promise.all(flood)) {
        expect([401, 429, 503]).toContain(r.status);
      }
    });
  });

  test("vault-access / An account holds a limited number of sign-ins / Ten sign-ins", async () => {
    await withServer(async (s) => {
      const a = await register(s);
      const cookies = await signInTimes(s, a, 10);
      for (const c of cookies) expect((await records(s, c)).status).toBe(200);
    });
  });

  test("vault-access / An account holds a limited number of sign-ins / An eleventh sign-in", async () => {
    await withServer(async (s) => {
      const a = await register(s);
      const cookies = await signInTimes(s, a, 10);
      const eleventh = await login(s, a);
      expect(eleventh.status).toBe(200);
      // The first sign-in was unused for the longest time.
      expect((await records(s, cookies[0])).status).toBe(401);
      for (const c of [...cookies.slice(1), cookieOf(eleventh)]) {
        expect((await records(s, c)).status).toBe(200);
      }
    });
  });
});
