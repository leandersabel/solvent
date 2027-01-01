import { execFileSync, spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "./fixtures";
import { KDF, opaqueLogins } from "./registration";

const JSON_HEADERS = {
  "Content-Type": "application/json",
  "X-Solvent-Request": "1",
};
const SECRET = "sign-in-limits-secret-padded-to-be-long-enough-for-the-minimum";
const PROXY = {
  TRUSTED_PROXY_HOPS: "1",
  TRUSTED_PROXY_ADDRESSES: "127.0.0.1,::1",
};

type Server = { base: string; db: string; dir: string; output: () => string };
type Account = { username: string; authKey: string };

let nextPort = 8780;

/** Starts a server of its own, so that limits and database changes touch nothing else. */
async function withServer(
  env: Record<string, string>,
  body: (s: Server) => Promise<void>,
): Promise<void> {
  const port = nextPort++;
  const dir = mkdtempSync(join(tmpdir(), "solvent-limits-"));
  const base = `http://localhost:${port}`;
  const db = join(dir, "solvent.db");
  const child = spawn(
    "uv",
    ["run", "--project", "../server", "solvent", "serve"],
    {
      env: {
        ...process.env,
        PYTHONUNBUFFERED: "1",
        SOLVENT_DB: db,
        SOLVENT_SECRET: SECRET,
        SOLVENT_PORT: String(port),
        SOLVENT_STATIC: join(dir, "static"),
        SOLVENT_BASE_URL: base,
        ...env,
      },
      detached: true,
    },
  );
  let out = "";
  child.stdout.on("data", (d) => (out += d));
  child.stderr.on("data", (d) => (out += d));
  try {
    let up = false;
    for (let i = 0; i < 120 && !up; i++) {
      try {
        await fetch(`${base}/api/salt`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Solvent-Request": "1",
          },
          body: JSON.stringify({ username: "x" }),
        });
        up = true;
      } catch {
        await new Promise((r) => setTimeout(r, 500));
      }
    }
    expect(up).toBe(true);
    await body({ base, db, dir, output: () => out });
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

async function newAccount(s: Server): Promise<Account> {
  const username = `lim${randomBytes(6).toString("hex")}`;
  const authKey = randomBytes(32).toString("base64");
  const res = await fetch(`${s.base}/api/register`, {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify({
      username,
      token: inviteToken(s),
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

function signIn(
  s: Server,
  username: unknown,
  authKey: unknown = randomBytes(32).toString("base64"),
  from?: string,
) {
  return fetch(`${s.base}/api/login`, {
    method: "POST",
    headers: from ? { ...JSON_HEADERS, "X-Forwarded-For": from } : JSON_HEADERS,
    body: JSON.stringify({ username, auth_key: authKey }),
  });
}

const wrongKey = () => randomBytes(32).toString("base64");

/** Enters `n` wrong passwords for `username` and expects each to be answered as wrong. */
async function wrongPasswords(
  s: Server,
  username: string,
  n: number,
  from?: string,
) {
  for (let i = 0; i < n; i++)
    expect((await signIn(s, username, wrongKey(), from)).status).toBe(401);
}

/** Enters 30 wrong passwords from one connection, each for another username. */
async function lockConnection(s: Server, from?: string) {
  for (let i = 0; i < 30; i++) {
    const name = `nobody${randomBytes(6).toString("hex")}`;
    expect((await signIn(s, name, wrongKey(), from)).status).toBe(401);
  }
}

/** Runs Python against the server's database. */
function sql(s: Server, code: string, ...argv: unknown[]): string {
  return execFileSync(
    "python3",
    [
      "-c",
      `import sqlite3,sys,json\nargs=json.loads(sys.argv[1])\nc=sqlite3.connect(${JSON.stringify(s.db)},timeout=30)\n${code}\nc.commit()`,
      JSON.stringify(argv),
    ],
    { encoding: "utf8" },
  ).trim();
}

/** Moves every recorded attempt and refusal `seconds` into the past. */
function age(s: Server, seconds: number) {
  sql(
    s,
    `c.execute("update failures set at = at - ?", (args[0],))\nc.execute("update locks set until = until - ?", (args[0],))`,
    seconds,
  );
}

const retryAfter = (res: Response) => Number(res.headers.get("retry-after"));

test.describe("vault-access sign-in limits", () => {
  test.setTimeout(180_000);

  test("vault-access / Limited sign-in attempts / Refusal ends when the oldest wrong password is 15 minutes old", async () => {
    await withServer({}, async (s) => {
      const a = await newAccount(s);
      await wrongPasswords(s, a.username, 10);
      expect((await signIn(s, a.username, a.authKey)).status).toBe(429);
      sql(
        s,
        `c.execute("update failures set at = at - 901 where rowid = (select rowid from failures where scope='user' order by at, rowid limit 1)")`,
      );
      expect((await signIn(s, a.username, a.authKey)).status).toBe(200);
    });
  });

  test("vault-access / Limited sign-in attempts / Twenty wrong passwords within an hour", async () => {
    await withServer({}, async (s) => {
      const a = await newAccount(s);
      await wrongPasswords(s, a.username, 9);
      age(s, 1500);
      await wrongPasswords(s, a.username, 9);
      age(s, 1000);
      await wrongPasswords(s, a.username, 2);
      age(s, 14 * 60);
      expect((await signIn(s, a.username, a.authKey)).status).toBe(429);
      age(s, 2 * 60);
      expect((await signIn(s, a.username, a.authKey)).status).toBe(200);
    });
  });

  test("vault-access / Limited sign-in attempts / Attempts during a refusal", async () => {
    await withServer({}, async (s) => {
      const a = await newAccount(s);
      await wrongPasswords(s, a.username, 10);
      for (let i = 0; i < 15; i++)
        expect((await signIn(s, a.username, wrongKey())).status).toBe(429);
      expect((await signIn(s, a.username, a.authKey)).status).toBe(429);
      age(s, 901);
      expect((await signIn(s, a.username, a.authKey)).status).toBe(200);
    });
  });

  test("vault-access / Retry hint / Refused connection", async () => {
    await withServer(PROXY, async (s) => {
      const ip = "198.51.100.20";
      await lockConnection(s, ip);
      const refused = await signIn(s, "somebody", wrongKey(), ip);
      expect(refused.status).toBe(429);
      expect(retryAfter(refused)).toBeLessThanOrEqual(900);
      expect(retryAfter(refused)).toBeGreaterThan(800);
    });
  });

  test("vault-access / Limited sign-in attempts per connection / Many usernames from one connection", async () => {
    await withServer(PROXY, async (s) => {
      const a = await newAccount(s);
      const ip = "198.51.100.21";
      await lockConnection(s, ip);
      const refused = await signIn(s, a.username, a.authKey, ip);
      expect(refused.status).toBe(429);
      expect(refused.headers.get("set-cookie")).toBeNull();
    });
  });

  test("vault-access / Limited sign-in attempts per connection / Another connection", async () => {
    await withServer(PROXY, async (s) => {
      const a = await newAccount(s);
      await lockConnection(s, "198.51.100.22");
      const other = await signIn(s, a.username, a.authKey, "198.51.100.23");
      expect(other.status).toBe(200);
    });
  });

  test("vault-access / Limited sign-in attempts per connection / Refusal ends after 15 minutes", async () => {
    await withServer(PROXY, async (s) => {
      const a = await newAccount(s);
      const ip = "198.51.100.24";
      await lockConnection(s, ip);
      expect((await signIn(s, a.username, a.authKey, ip)).status).toBe(429);
      age(s, 901);
      expect((await signIn(s, a.username, a.authKey, ip)).status).toBe(200);
    });
  });

  test("vault-access / Refusals reveal nothing / Refusal of an existing and of an unknown username", async () => {
    await withServer({}, async (s) => {
      const a = await newAccount(s);
      const ghost = `ghost${randomBytes(6).toString("hex")}`;
      const seen = async (name: string) => {
        const res = await signIn(s, name, wrongKey());
        return { res, status: res.status, body: await res.text() };
      };
      for (let i = 0; i < 10; i++) {
        const known = await seen(a.username);
        const unknown = await seen(ghost);
        expect(known.status).toBe(unknown.status);
        expect(known.body).toBe(unknown.body);
      }
      const known = await seen(a.username);
      const unknown = await seen(ghost);
      expect(known.status).toBe(429);
      expect(unknown.status).toBe(429);
      expect(known.body).toBe(unknown.body);
      const diff = Math.abs(retryAfter(known.res) - retryAfter(unknown.res));
      expect(diff).toBeLessThanOrEqual(2);
      expect(retryAfter(known.res)).toBeGreaterThan(800);
      age(s, 901);
      const afterKnown = await seen(a.username);
      const afterUnknown = await seen(ghost);
      expect(afterKnown.status).toBe(afterUnknown.status);
      expect(afterKnown.body).toBe(afterUnknown.body);
    });
  });

  test("vault-access / Only wrong passwords count / Malformed sign-ins", async () => {
    await withServer({}, async (s) => {
      const a = await newAccount(s);
      const bodies: unknown[] = [
        { username: a.username },
        { username: a.username, auth_key: "short" },
        { username: a.username, auth_key: "!!!not base64!!!" },
        { username: a.username, auth_key: 12345 },
        { username: a.username, auth_key: null },
        { username: 42, auth_key: wrongKey() },
      ];
      for (let i = 0; i < 30; i++) {
        await fetch(`${s.base}/api/login`, {
          method: "POST",
          headers: JSON_HEADERS,
          body: JSON.stringify(bodies[i % bodies.length]),
        });
      }
      expect((await signIn(s, a.username, a.authKey)).status).toBe(200);
    });
  });

  test("vault-access / Connections are told apart without a readable address / Database holds no address", async () => {
    await withServer(PROXY, async (s) => {
      const ip = "203.0.113.77";
      await signIn(
        s,
        `nobody${randomBytes(4).toString("hex")}`,
        wrongKey(),
        ip,
      );
      const a = await newAccount(s);
      await wrongPasswords(s, a.username, 1, ip);
      await new Promise((r) => setTimeout(r, 1000));
      const text = readdirSync(s.dir)
        .filter((f) => f.startsWith("solvent.db"))
        .map((f) => readFileSync(join(s.dir, f)).toString("latin1"))
        .join("\n");
      expect(text.length).toBeGreaterThan(0);
      for (const readable of [ip, "127.0.0.1", "::1", "::ffff:"])
        expect(text).not.toContain(readable);
      const packed = Buffer.from(ip.split(".").map(Number)).toString("latin1");
      expect(text).not.toContain(packed);
      expect(text.toLowerCase()).not.toContain("cb00714d");
    });
  });

  test("vault-access / Connections are told apart without a readable address / Trusted proxy", async () => {
    await withServer(PROXY, async (s) => {
      const a = await newAccount(s);
      await lockConnection(s, "203.0.113.9, 198.51.100.4");
      const first = await signIn(
        s,
        a.username,
        a.authKey,
        "203.0.113.9, 198.51.100.4",
      );
      expect(first.status).toBe(429);
      const second = await signIn(
        s,
        a.username,
        a.authKey,
        "203.0.113.9, 198.51.100.5",
      );
      expect(second.status).toBe(200);
    });
  });

  test("vault-access / Connections are told apart without a readable address / Forwarded header ignored without a trusted proxy", async () => {
    await withServer({}, async (s) => {
      const a = await newAccount(s);
      await lockConnection(s);
      const refused = await signIn(s, a.username, a.authKey, "198.51.100.77");
      expect(refused.status).toBe(429);
    });
  });

  test("vault-access / Connections are told apart without a readable address / Forwarded header from a connection that is not a trusted proxy", async () => {
    await withServer(
      { TRUSTED_PROXY_HOPS: "1", TRUSTED_PROXY_ADDRESSES: "192.0.2.1" },
      async (s) => {
        const a = await newAccount(s);
        await lockConnection(s);
        const refused = await signIn(s, a.username, a.authKey, "198.51.100.78");
        expect(refused.status).toBe(429);
      },
    );
  });

  test("vault-access / Connections are told apart without a readable address / Forwarded address cannot be chosen by a direct client", async () => {
    await withServer(
      { TRUSTED_PROXY_HOPS: "1", TRUSTED_PROXY_ADDRESSES: "192.0.2.1" },
      async (s) => {
        const a = await newAccount(s);
        for (let i = 0; i < 30; i++)
          expect(
            (await signIn(s, `nobody${i}x`, wrongKey(), `198.51.100.${i + 1}`))
              .status,
          ).toBe(401);
        expect((await signIn(s, a.username, a.authKey)).status).toBe(429);
      },
    );
  });

  test("vault-access / Connections are told apart without a readable address / Same IPv6 network", async () => {
    await withServer(PROXY, async (s) => {
      const a = await newAccount(s);
      await lockConnection(s, "2001:db8:1:2::1");
      const same = await signIn(
        s,
        a.username,
        a.authKey,
        "2001:db8:1:2:ffff::9",
      );
      expect(same.status).toBe(429);
      const other = await signIn(s, a.username, a.authKey, "2001:db8:1:3::1");
      expect(other.status).toBe(200);
    });
  });

  test("vault-access / Connections are told apart without a readable address / IPv4 written as IPv6", async () => {
    await withServer(PROXY, async (s) => {
      const a = await newAccount(s);
      await lockConnection(s, "203.0.113.9");
      const refused = await signIn(
        s,
        a.username,
        a.authKey,
        "::ffff:203.0.113.9",
      );
      expect(refused.status).toBe(429);
    });
  });

  test("vault-access / Traces of failed attempts are deleted / Limits passed", async () => {
    await withServer(PROXY, async (s) => {
      const a = await newAccount(s);
      await wrongPasswords(s, a.username, 1, "198.51.100.30");
      age(s, 61 * 60);
      let left = "1";
      for (let i = 0; i < 25 && left !== "0"; i++) {
        await new Promise((r) => setTimeout(r, 1000));
        left = sql(
          s,
          `print(c.execute("select (select count(*) from failures) + (select count(*) from locks)").fetchone()[0])`,
        );
      }
      expect(left).toBe("0");
    });
  });

  test("vault-access / Traces of failed attempts are deleted / Limit still running", async () => {
    await withServer({ SOLVENT_USER_LONG_LIMIT: "2" }, async (s) => {
      const a = await newAccount(s);
      await wrongPasswords(s, a.username, 1);
      age(s, 30 * 60);
      await new Promise((r) => setTimeout(r, 25_000));
      await wrongPasswords(s, a.username, 1);
      expect((await signIn(s, a.username, a.authKey)).status).toBe(429);
    });
  });

  test("vault-access / A refusal is logged / Username locked", async () => {
    await withServer({}, async (s) => {
      const a = await newAccount(s);
      const target = a.username;
      await wrongPasswords(s, target, 10);
      await new Promise((r) => setTimeout(r, 1500));
      const warnings = s
        .output()
        .split("\n")
        .filter((l) => /warn/i.test(l) && l.includes(target));
      expect(warnings).toHaveLength(1);
      expect(warnings[0]).toMatch(/user/i);
    });
  });

  test("vault-access / A refusal is logged / Connection locked", async () => {
    await withServer(PROXY, async (s) => {
      const ip = "203.0.113.50";
      const before = s.output().length;
      await lockConnection(s, ip);
      await new Promise((r) => setTimeout(r, 1500));
      const warnings = s
        .output()
        .slice(before)
        .split("\n")
        .filter((l) => /warn/i.test(l) && /address|connection/i.test(l));
      expect(warnings).toHaveLength(1);
      for (const line of s
        .output()
        .split("\n")
        .filter((l) => !/Running on|Listening at/.test(l))) {
        expect(line).not.toContain(ip);
        expect(line).not.toContain("127.0.0.1");
      }
    });
  });

  test("vault-access / An untrusted forwarded header is logged / Header without a trusted proxy", async () => {
    await withServer({}, async (s) => {
      await signIn(s, "nobody", wrongKey(), "198.51.100.90");
      await new Promise((r) => setTimeout(r, 1500));
      const warnings = s
        .output()
        .split("\n")
        .filter((l) => /warn/i.test(l) && /forwarded/i.test(l));
      expect(warnings).toHaveLength(1);
      expect(warnings[0]).not.toContain("198.51.100.90");
      expect(warnings[0]).not.toContain("127.0.0.1");
      expect(warnings[0]).not.toContain("::1");
    });
  });

  test("vault-access / An untrusted forwarded header is logged / Header from a trusted proxy", async () => {
    await withServer(PROXY, async (s) => {
      await signIn(s, "nobody", wrongKey(), "198.51.100.91");
      await new Promise((r) => setTimeout(r, 1500));
      const warnings = s
        .output()
        .split("\n")
        .filter((l) => /warn/i.test(l) && /forwarded/i.test(l));
      expect(warnings).toHaveLength(0);
    });
  });

  test("vault-access / An untrusted forwarded header is logged / Header repeated within a minute", async () => {
    await withServer({}, async (s) => {
      for (let i = 0; i < 5; i++)
        await signIn(s, "nobody", wrongKey(), "198.51.100.92");
      await new Promise((r) => setTimeout(r, 1500));
      const warnings = s
        .output()
        .split("\n")
        .filter((l) => /warn/i.test(l) && /forwarded/i.test(l));
      expect(warnings).toHaveLength(1);
    });
  });

  test("vault-access / Limits are operator settings / Setting changed", async () => {
    await withServer({ SOLVENT_USER_LIMIT: "3" }, async (s) => {
      const a = await newAccount(s);
      await wrongPasswords(s, a.username, 3);
      expect((await signIn(s, a.username, a.authKey)).status).toBe(429);
    });
  });
});
