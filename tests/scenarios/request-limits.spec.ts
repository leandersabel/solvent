import { execFileSync, spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdtempSync } from "node:fs";
import { createServer, type Server as HttpServer } from "node:http";
import { connect } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "./fixtures";
import { KDF, opaqueLogins } from "./registration";

const JSON_HEADERS = {
  "Content-Type": "application/json",
  "X-Solvent-Request": "1",
};
const SECRET = "request-limits-secret-padded-to-be-long-enough-for-the-minimum";
const MIB = 1024 * 1024;

type Server = { base: string; db: string; dir: string };
type Account = { id: string; cookie: string };

// Each worker process gets its own port range, so that a restarted worker
// cannot collide with a server left over from an earlier one.
let nextPort = 8900 + (process.pid % 500) * 20;

/** Starts a server of its own, so that floods and database changes touch nothing else. */
async function withServer(
  env: Record<string, string>,
  body: (s: Server) => Promise<void>,
): Promise<void> {
  const port = nextPort++;
  const dir = mkdtempSync(join(tmpdir(), "solvent-reqlimits-"));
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
      stdio: "ignore",
    },
  );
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
    await body({ base, db, dir });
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

function registration(token: string, extra: Record<string, unknown> = {}) {
  return {
    username: `req${randomBytes(6).toString("hex")}`,
    token,
    account_id: `acc-${randomBytes(8).toString("hex")}`,
    salt: randomBytes(16).toString("base64"),
    auth_key: randomBytes(32).toString("base64"),
    kdf: KDF,
    logins: opaqueLogins(),
    records: [],
    ...extra,
  };
}

async function register(s: Server): Promise<Account> {
  const data = registration(inviteToken(s));
  const res = await fetch(`${s.base}/api/register`, {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify(data),
  });
  expect(res.status).toBe(200);
  return {
    id: data.account_id,
    cookie: res.headers.getSetCookie()[0].split(";")[0],
  };
}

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

function recordState(s: Server, a: Account): string {
  return sql(
    s,
    `print(c.execute("select count(*), coalesce(sum(length(data)),0), coalesce(sum(version),0) from records where account_id=?",(args[0],)).fetchone())`,
    a.id,
  );
}

function record(id: string, type: string, version: number, data: string) {
  return { id, type, version, schema_version: 1, data };
}

function put(s: Server, a: Account, id: string, version: number, data: string) {
  return fetch(`${s.base}/api/records/${id}`, {
    method: "PUT",
    headers: { ...JSON_HEADERS, Cookie: a.cookie },
    body: JSON.stringify(record(id, "holding", version, data)),
  });
}

/** Fills an account with `count` records of `size` characters each, plus one of `last` characters. */
function fill(s: Server, a: Account, count: number, size: number): void {
  sql(
    s,
    `a,n,s=args
c.executemany("insert into records (account_id,id,type,version,schema_version,data) values (?,?,?,?,?,?)",[(a,"fill%08d"%i,"holding",1,1,"x"*s) for i in range(n)])`,
    a.id,
    count,
    size,
  );
}

/** Holds exactly 32 MiB: a record of 1000 characters, one that makes up the rest, and full ones. */
function fillToTheLimit(s: Server, a: Account): void {
  const small = 1000;
  const full = 510;
  fill(s, a, full, 64 * 1024);
  sql(
    s,
    `a,n,m=args
c.execute("insert into records (account_id,id,type,version,schema_version,data) values (?,?,?,?,?,?)",(a,"small-one","holding",1,1,"x"*n))
c.execute("insert into records (account_id,id,type,version,schema_version,data) values (?,?,?,?,?,?)",(a,"rest-one","holding",1,1,"x"*m))`,
    a.id,
    small,
    32 * MIB - full * 64 * 1024 - small,
  );
  expect(recordState(s, a)).toMatch(new RegExp(`^\\(512, ${32 * MIB},`));
}

test.describe("vault-access", () => {
  test("vault-access / Size limits / Growing a record beyond the size", async () => {
    await withServer({}, async (s) => {
      const a = await register(s);
      fillToTheLimit(s, a);
      const before = recordState(s, a);
      const res = await put(s, a, "small-one", 2, "y".repeat(1001));
      expect(res.status).toBe(413);
      expect(recordState(s, a)).toBe(before);
    });
  });

  test("vault-access / Size limits / Shrinking a record in a full account", async () => {
    await withServer({}, async (s) => {
      const a = await register(s);
      fillToTheLimit(s, a);
      const res = await put(s, a, "small-one", 2, "y".repeat(500));
      expect(res.status).toBe(200);
      expect(
        sql(
          s,
          `print(c.execute("select version, length(data) from records where account_id=? and id='small-one'",(args[0],)).fetchone())`,
          a.id,
        ),
      ).toBe("(2, 500)");
    });
  });

  test("vault-access / Invite checked before hashing / Made-up invite", async () => {
    await withServer({}, async (s) => {
      const res = await fetch(`${s.base}/api/register`, {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify(registration(randomBytes(24).toString("hex"))),
      });
      expect(res.status).toBe(403);
      expect(
        sql(
          s,
          `print(c.execute("select count(*) from accounts").fetchone()[0])`,
        ),
      ).toBe("0");
    });
  });

  test("vault-access / Invite checked before hashing / Others are not held up", async () => {
    test.setTimeout(120_000);
    await withServer({}, async (s) => {
      const a = await register(s);
      let flooding = true;
      const flood = async () => {
        while (flooding) {
          try {
            await fetch(`${s.base}/api/register`, {
              method: "POST",
              headers: JSON_HEADERS,
              body: JSON.stringify(
                registration(randomBytes(24).toString("hex")),
              ),
              signal: AbortSignal.timeout(5000),
            });
          } catch {
            // The flood may hit a closed connection. It goes on.
          }
        }
      };
      const clients = Array.from({ length: 40 }, flood);
      try {
        await new Promise((r) => setTimeout(r, 1000));
        // A noisy runner can delay a single sample. A flood that is hashed
        // holds every request for seconds, so the fastest of several must
        // still be quick.
        const times: number[] = [];
        for (let i = 0; i < 5; i++) {
          const started = Date.now();
          const res = await fetch(`${s.base}/api/records`, {
            headers: { Cookie: a.cookie },
          });
          times.push(Date.now() - started);
          expect(res.status).toBe(200);
          await new Promise((r) => setTimeout(r, 100));
        }
        expect(Math.min(...times)).toBeLessThan(500);
      } finally {
        flooding = false;
        await Promise.all(clients);
      }
    });
  });

  test("vault-access / Request bodies are limited / Large body to sign in", async () => {
    await withServer({}, async (s) => {
      const res = await fetch(`${s.base}/api/login`, {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify({
          username: "x".repeat(MIB),
          auth_key: Buffer.alloc(32, 9).toString("base64"),
        }),
      });
      expect(res.status).toBe(413);
    });
  });

  test("vault-access / Request bodies are limited / Large body without a sign-in", async () => {
    await withServer({}, async (s) => {
      const a = await register(s);
      const before = recordState(s, a);
      const res = await fetch(`${s.base}/api/records`, {
        method: "PUT",
        headers: JSON_HEADERS,
        body: JSON.stringify({
          records: [record("big-record-1", "settings", 1, "x".repeat(MIB))],
        }),
      });
      expect([401, 413]).toContain(res.status);
      expect(recordState(s, a)).toBe(before);
      expect(
        sql(
          s,
          `print(c.execute("select count(*) from records").fetchone()[0])`,
        ),
      ).toBe("0");
    });
  });

  test("vault-access / Request bodies are limited / Large body of a signed-in account", async () => {
    await withServer({}, async (s) => {
      const a = await register(s);
      const records = [record("settings-one", "settings", 1, "s")];
      for (let i = 0; i < 18; i++)
        records.push(
          record(`held-record-${i}`, "holding", 1, "x".repeat(60_000)),
        );
      const body = JSON.stringify({ records });
      expect(body.length).toBeGreaterThan(MIB);
      const res = await fetch(`${s.base}/api/records`, {
        method: "PUT",
        headers: { ...JSON_HEADERS, Cookie: a.cookie },
        body,
      });
      expect(res.status).toBe(200);
      expect(recordState(s, a)).toMatch(/^\(19, /);
    });
  });

  test("vault-access / Request bodies are limited / Large list with one record", async () => {
    await withServer({}, async (s) => {
      const a = await register(s);
      const body = JSON.stringify({
        ...record("list-record-1", "holding", 1, "kept"),
        manifest: {
          data: randomBytes(900 * 1024).toString("base64"),
          base: 0,
        },
      });
      expect(body.length).toBeGreaterThan(MIB);
      const res = await fetch(`${s.base}/api/records/list-record-1`, {
        method: "PUT",
        headers: { ...JSON_HEADERS, Cookie: a.cookie },
        body,
      });
      expect(res.status).toBe(200);
      expect(recordState(s, a)).toMatch(/^\(1, /);
    });
  });

  test("vault-access / Request bodies are limited / Large body to save one record without a sign-in", async () => {
    await withServer({}, async (s) => {
      const a = await register(s);
      const before = recordState(s, a);
      const res = await fetch(`${s.base}/api/records/big-record-1`, {
        method: "PUT",
        headers: JSON_HEADERS,
        body: JSON.stringify(
          record("big-record-1", "holding", 1, "x".repeat(MIB)),
        ),
      });
      expect([401, 413]).toContain(res.status);
      expect(recordState(s, a)).toBe(before);
      expect(
        sql(
          s,
          `print(c.execute("select count(*) from records").fetchone()[0])`,
        ),
      ).toBe("0");
    });
  });

  test("vault-access / Request bodies are limited / Body beyond every limit", async () => {
    test.setTimeout(120_000);
    await withServer({}, async (s) => {
      const a = await register(s);
      expect((await put(s, a, "kept-one", 1, "kept")).status).toBe(200);
      const before = recordState(s, a);
      const status = await putRefused(s, a, 49 * MIB);
      expect(status).toBe(413);
      expect(recordState(s, a)).toBe(before);
    });
  });
});

/**
 * Declares a body of `size` bytes and returns the status the server answers
 * with. A server that refuses an oversized body answers from the headers and
 * closes while the client is still sending, which resets a client that writes
 * the whole body at once. So the request is a raw one whose headers announce
 * the size, and the status line is read as soon as it arrives.
 */
function putRefused(s: Server, a: Account, size: number): Promise<number> {
  return new Promise((resolve, reject) => {
    const url = new URL(s.base);
    const socket = connect(Number(url.port), url.hostname);
    let received = "";
    socket.on("connect", () =>
      socket.write(
        [
          "PUT /api/records HTTP/1.1",
          `Host: ${url.host}`,
          ...Object.entries(JSON_HEADERS).map(([k, v]) => `${k}: ${v}`),
          `Cookie: ${a.cookie}`,
          `Content-Length: ${size}`,
          "",
          "",
        ].join("\r\n"),
      ),
    );
    socket.on("data", (chunk) => {
      received += chunk.toString("latin1");
      const line = received.split("\r\n")[0];
      if (received.includes("\r\n")) {
        socket.destroy();
        resolve(Number(line.split(" ")[1]));
      }
    });
    socket.on("error", reject);
    socket.on("close", () => reject(new Error("closed without an answer")));
  });
}

/** A fake rate source that counts the lookups and answers after `delay` milliseconds. */
async function withSource(
  delay: number,
  body: (url: string, requests: string[]) => Promise<void>,
): Promise<void> {
  const requests: string[] = [];
  const http: HttpServer = createServer((req, res) => {
    requests.push(req.url ?? "");
    const date = (req.url ?? "").split("/").pop() ?? "";
    setTimeout(() => {
      res.setHeader("Content-Type", "application/json");
      res.end(
        req.url?.startsWith("/cur/")
          ? JSON.stringify({ date, rates: { USD: 1.1, CHF: 0.95 } })
          : JSON.stringify([
              {
                date: date.slice(0, 10),
                base: "EUR",
                quote: "XAU",
                rate: 0.0004,
              },
            ]),
      );
    }, delay);
  });
  await new Promise<void>((r) => http.listen(0, "127.0.0.1", r));
  const port = (http.address() as { port: number }).port;
  try {
    await body(`http://127.0.0.1:${port}`, requests);
  } finally {
    http.closeAllConnections();
    http.close();
  }
}

function sources(url: string): Record<string, string> {
  return {
    SOLVENT_CURRENCIES_URL: `${url}/cur/{date}`,
    SOLVENT_METALS_URL: `${url}/met/{date}`,
  };
}

test.describe("vault-access rates", () => {
  test("vault-access / Rate lookups are limited / Same date again", async () => {
    await withSource(0, async (url, requests) => {
      await withServer(sources(url), async (s) => {
        const a = await register(s);
        const ask = () =>
          fetch(`${s.base}/api/rates?date=2026-03-06`, {
            headers: { Cookie: a.cookie },
          });
        const first = await ask();
        expect(first.status).toBe(200);
        const firstBody = await first.text();
        expect(requests.length).toBeGreaterThan(0);
        const seen = requests.length;
        const second = await ask();
        expect(second.status).toBe(200);
        expect(await second.text()).toBe(firstBody);
        expect(requests.length).toBe(seen);
      });
    });
  });

  test("vault-access / Rate lookups are limited / Slow sources", async () => {
    test.setTimeout(120_000);
    await withSource(8000, async (url) => {
      await withServer(sources(url), async (s) => {
        const a = await register(s);
        const started = Date.now();
        const answers: { status: number; at: number }[] = [];
        const asks = Array.from({ length: 10 }, (_, i) =>
          fetch(
            `${s.base}/api/rates?date=2026-03-${String(i + 1).padStart(2, "0")}`,
            {
              headers: { Cookie: a.cookie },
            },
          ).then((r) => {
            answers.push({ status: r.status, at: Date.now() - started });
          }),
        );
        await new Promise((r) => setTimeout(r, 1000));
        const asked = Date.now();
        const res = await fetch(`${s.base}/api/records`, {
          headers: { Cookie: a.cookie },
        });
        const took = Date.now() - asked;
        expect(res.status).toBe(200);
        expect(took).toBeLessThan(500);
        const early = answers.filter((x) => x.status === 503 && x.at < 2000);
        expect(early.length).toBeGreaterThan(0);
        await Promise.all(asks);
      });
    });
  });
  test("vault-access / Rate lookups contact only the rate sources / Redirect", async () => {
    const hits: string[] = [];
    const target: HttpServer = createServer((req, res) => {
      hits.push(req.url ?? "");
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ date: "2026-03-06", rates: { USD: 9.9 } }));
    });
    await new Promise<void>((r) => target.listen(0, "127.0.0.1", r));
    const targetPort = (target.address() as { port: number }).port;
    try {
      await withSource(0, async (url) => {
        const redirecting: HttpServer = createServer((_req, res) => {
          res.statusCode = 302;
          res.setHeader("Location", `http://127.0.0.1:${targetPort}/elsewhere`);
          res.end();
        });
        await new Promise<void>((r) => redirecting.listen(0, "127.0.0.1", r));
        const port = (redirecting.address() as { port: number }).port;
        try {
          await withServer(
            {
              SOLVENT_CURRENCIES_URL: `http://127.0.0.1:${port}/cur/{date}`,
              SOLVENT_METALS_URL: `${url}/met/{date}`,
            },
            async (s) => {
              const a = await register(s);
              const res = await fetch(`${s.base}/api/rates?date=2026-03-06`, {
                headers: { Cookie: a.cookie },
              });
              expect(res.status).toBe(200);
              const text = (await res.text()).toLowerCase();
              expect(text).toContain("xau");
              expect(text).not.toContain("usd");
              expect(hits).toEqual([]);
            },
          );
        } finally {
          redirecting.closeAllConnections();
          redirecting.close();
        }
      });
    } finally {
      target.closeAllConnections();
      target.close();
    }
  });

  test("vault-access / Rate lookups contact only the rate sources / Unusable number", async () => {
    const bad: HttpServer = createServer((req, res) => {
      const date = (req.url ?? "").split("/").pop() ?? "";
      res.setHeader("Content-Type", "application/json");
      res.end(`{"date": "${date}", "rates": {"USD": 1e80000000, "CHF": 0.95}}`);
    });
    await new Promise<void>((r) => bad.listen(0, "127.0.0.1", r));
    const port = (bad.address() as { port: number }).port;
    try {
      await withSource(0, async (url) => {
        await withServer(
          {
            SOLVENT_CURRENCIES_URL: `http://127.0.0.1:${port}/cur/{date}`,
            SOLVENT_METALS_URL: `${url}/met/{date}`,
          },
          async (s) => {
            const a = await register(s);
            const res = await fetch(`${s.base}/api/rates?date=2026-03-06`, {
              headers: { Cookie: a.cookie },
            });
            expect(res.status).toBe(200);
            const text = (await res.text()).toLowerCase();
            expect(text).toContain("xau");
            expect(text).not.toContain("usd");
          },
        );
      });
    } finally {
      bad.closeAllConnections();
      bad.close();
    }
  });

  test("vault-access / A date is checked whole / Date with a line break", async () => {
    await withSource(0, async (url) => {
      await withServer(sources(url), async (s) => {
        const a = await register(s);
        const res = await fetch(`${s.base}/api/rates?date=2024-01-02%0A`, {
          headers: { Cookie: a.cookie },
        });
        expect(res.status).toBe(400);
      });
    });
  });
});
