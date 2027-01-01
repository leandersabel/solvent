import { spawn, spawnSync, execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdtempSync } from "node:fs";
import { connect } from "node:net";
import { networkInterfaces, tmpdir } from "node:os";
import { join } from "node:path";
import { DB, PORT } from "../../web/playwright.config";
import { expect, invite, test } from "./fixtures";
import { KDF, opaqueLogins } from "./registration";

const BASE = `http://localhost:${PORT}`;
const JSON_HEADERS = {
  "Content-Type": "application/json",
  "X-Solvent-Request": "1",
};

type Account = {
  id: string;
  cookie: string;
  setCookie: string;
  username: string;
};

/** Registers an account through the API and returns its session cookie. */
async function newAccount(base = BASE, link = invite()): Promise<Account> {
  const token = link.split("/").pop();
  const id = `acc-${randomBytes(8).toString("hex")}`;
  const username = `lim${randomBytes(6).toString("hex")}`;
  const res = await fetch(`${base}/api/register`, {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify({
      username,
      token,
      account_id: id,
      salt: randomBytes(16).toString("base64"),
      auth_key: randomBytes(32).toString("base64"),
      kdf: KDF,
      logins: opaqueLogins(),
      records: [],
    }),
  });
  expect(res.status).toBe(200);
  const setCookie = res.headers.getSetCookie()[0];
  return { id, cookie: setCookie.split(";")[0], setCookie, username };
}

/** Runs a Python snippet against the scenario database. `argv` is passed as JSON. */
function sql(code: string, ...argv: unknown[]): string {
  return execFileSync(
    "python3",
    [
      "-c",
      `import sqlite3,sys,json\nargs=json.loads(sys.argv[1])\nc=sqlite3.connect(${JSON.stringify(DB)},timeout=30)\n${code}\nc.commit()`,
      JSON.stringify(argv),
    ],
    { encoding: "utf8" },
  ).trim();
}

function put(a: Account, id: string, version: number, data: string) {
  return fetch(`${BASE}/api/records/${id}`, {
    method: "PUT",
    headers: { ...JSON_HEADERS, Cookie: a.cookie },
    body: JSON.stringify({
      id,
      type: "holding",
      version,
      schema_version: 1,
      data,
    }),
  });
}

function recordState(a: Account): string {
  return sql(
    `print(c.execute("select count(*), coalesce(sum(length(data)),0), coalesce(sum(version),0) from records where account_id=?",(args[0],)).fetchone())`,
    a.id,
  );
}

/** Fills an account with `count` records of `size` characters each. */
function fill(a: Account, count: number, size: number): void {
  sql(
    `a,n,s=args
c.executemany("insert into records (account_id,id,type,version,schema_version,data) values (?,?,?,?,?,?)",[(a,"fill%08d"%i,"holding",1,1,"x"*s) for i in range(n)])`,
    a.id,
    count,
    size,
  );
}

test.describe("vault-access", () => {
  test("vault-access / Size limits / Record too large", async () => {
    const a = await newAccount();
    const before = recordState(a);
    const res = await put(a, "big-record-1", 1, "x".repeat(64 * 1024 + 1));
    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(recordState(a)).toBe(before);
  });

  test("vault-access / Size limits / Account full", async () => {
    const a = await newAccount();
    fill(a, 512, 64 * 1024);
    const before = recordState(a);
    const res = await put(a, "one-more-1", 1, "x");
    expect(res.status).toBe(413);
    expect(recordState(a)).toBe(before);
  });

  test("vault-access / Size limits / Too many records", async () => {
    const a = await newAccount();
    fill(a, 50_000, 1);
    const before = recordState(a);
    const res = await put(a, "one-more-1", 1, "x");
    expect(res.status).toBe(413);
    expect(recordState(a)).toBe(before);
  });

  test("vault-access / Size limits / Malformed request that fails halfway", async () => {
    const a = await newAccount();
    const bad = await fetch(`${BASE}/api/records/bad-record-1`, {
      method: "PUT",
      headers: { ...JSON_HEADERS, Cookie: a.cookie },
      body: `{"id":"bad-record-1","type":"holding","version":${2n ** 70n},"schema_version":1,"data":"x"}`,
    });
    expect(bad.status).toBeGreaterThanOrEqual(400);
    const good = await put(a, "good-record-1", 1, "y");
    expect(good.status).toBe(200);
    const ids = () =>
      sql(
        `print(",".join(r[0] for r in c.execute("select id from records where account_id=? order by id",(args[0],))))`,
        a.id,
      );
    expect(ids()).toBe("good-record-1");
    const later = await put(a, "good-record-2", 1, "z");
    expect(later.status).toBe(200);
    expect(ids()).toBe("good-record-1,good-record-2");
  });

  test("vault-access / Size limits / Changing a record in a full account", async () => {
    const a = await newAccount();
    fill(a, 50_000, 1);
    const res = await put(a, "fill00000007", 2, "y");
    expect(res.status).toBe(200);
    expect(
      sql(
        `print(c.execute("select version, data from records where account_id=? and id='fill00000007'",(args[0],)).fetchone())`,
        a.id,
      ),
    ).toBe("(2, 'y')");
  });

  async function listAfterSignedIn(hoursAgo: number) {
    const a = await newAccount();
    // A real sign-in lasts 12 hours, in the cookie and in the stored session.
    expect(a.setCookie).toMatch(/Max-Age=43200/i);
    const expires = Number(
      sql(
        `print(c.execute("select expires_at from sessions where account_id=?",(args[0],)).fetchone()[0])`,
        a.id,
      ),
    );
    expect(Math.abs(expires - (Date.now() / 1000 + 12 * 3600))).toBeLessThan(
      60,
    );
    expect((await put(a, "kept-record-1", 1, "x")).status).toBe(200);
    // Move the sign-in `hoursAgo` hours into the past. At 12 hours the 12-hour mark has only just passed (one second).
    const ageSeconds = hoursAgo * 3600 + (hoursAgo >= 12 ? 1 : 0);
    sql(
      `import time
c.execute("update sessions set expires_at=? where account_id=?",(int(time.time())+12*3600-args[1],args[0]))`,
      a.id,
      ageSeconds,
    );
    return fetch(`${BASE}/api/records`, { headers: { Cookie: a.cookie } });
  }

  test("vault-access / A sign-in lasts 12 hours / Within 12 hours", async () => {
    const res = await listAfterSignedIn(11);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { records: { id: string }[] };
    expect(body.records.map((r) => r.id)).toContain("kept-record-1");
  });

  test("vault-access / A sign-in lasts 12 hours / After 12 hours", async () => {
    const res = await listAfterSignedIn(12);
    expect(res.status).toBe(401);
    expect(await res.text()).not.toContain("kept-record-1");
  });

  test("vault-access / Changes come from Solvent's own page / Request without the header", async () => {
    const a = await newAccount();
    expect((await put(a, "kept-record-1", 1, "x")).status).toBe(200);
    const before = recordState(a);
    const res = await fetch(`${BASE}/api/records/kept-record-1`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Cookie: a.cookie },
      body: JSON.stringify({
        id: "kept-record-1",
        type: "holding",
        version: 2,
        schema_version: 1,
        data: "changed",
      }),
    });
    expect(res.status).toBe(403);
    expect(recordState(a)).toBe(before);
  });

  test("vault-access / Safe response headers / Main page", async () => {
    const res = await fetch(`${BASE}/`);
    expect(res.status).toBe(200);
    const csp = res.headers.get("content-security-policy") ?? "";
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).not.toContain("unsafe-inline");
    expect(csp.replace("wasm-unsafe-eval", "")).not.toContain("unsafe-eval");
    expect(res.headers.get("strict-transport-security")).toContain(
      "includeSubDomains",
    );
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("referrer-policy")).toBe("no-referrer");
    expect(res.headers.get("cache-control")).toMatch(/no-store/i);
    expect(res.headers.get("access-control-allow-origin")).toBeNull();

    // Every answer of the API carries the same headers and is not cached.
    const a = await newAccount();
    const answers = [
      await fetch(`${BASE}/api/login`, {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify({
          username: "nobody-here",
          auth_key: Buffer.alloc(32, 9).toString("base64"),
        }),
      }),
      await fetch(`${BASE}/api/records`),
      await fetch(`${BASE}/api/records`, { headers: { Cookie: a.cookie } }),
    ];
    expect(answers[1].status).toBe(401);
    expect(answers[2].status).toBe(200);
    for (const r of answers) {
      const apiCsp = r.headers.get("content-security-policy") ?? "";
      expect(apiCsp).toContain("frame-ancestors 'none'");
      expect(r.headers.get("strict-transport-security")).toContain(
        "includeSubDomains",
      );
      expect(r.headers.get("x-content-type-options")).toBe("nosniff");
      expect(r.headers.get("referrer-policy")).toBe("no-referrer");
      expect(r.headers.get("cache-control")).toMatch(/no-store/i);
      expect(r.headers.get("access-control-allow-origin")).toBeNull();
    }
  });

  test("vault-access / Safe response headers / Answer written by the server itself", async () => {
    // Headers far beyond what the built-in server reads: it answers 431 itself.
    const raw = await new Promise<string>((resolve, reject) => {
      const socket = connect(PORT, "localhost");
      let received = "";
      socket.on("connect", () =>
        socket.write(
          [
            "GET / HTTP/1.1",
            `Host: localhost:${PORT}`,
            `X-Big: ${"a".repeat(300_000)}`,
            "Connection: close",
            "",
            "",
          ].join("\r\n"),
        ),
      );
      socket.on("data", (c) => (received += c.toString("latin1")));
      socket.on("end", () => resolve(received));
      socket.on("close", () => resolve(received));
      socket.on("error", (e) => (received ? resolve(received) : reject(e)));
    });
    const [head] = raw.split("\r\n\r\n");
    const lines = head.split("\r\n");
    expect(lines[0]).toContain("431");
    const header = (name: string) =>
      lines
        .find((l) => l.toLowerCase().startsWith(`${name}:`))
        ?.split(":")
        .slice(1)
        .join(":")
        .trim();
    expect(header("content-security-policy")).toContain(
      "frame-ancestors 'none'",
    );
    expect(header("content-security-policy")).not.toContain("unsafe-inline");
    expect(header("strict-transport-security")).toContain("includeSubDomains");
    expect(header("x-content-type-options")).toBe("nosniff");
    expect(header("referrer-policy")).toBe("no-referrer");
  });

  test("vault-access / Older record versions are refused / Same version sent again", async () => {
    const a = await newAccount();
    expect((await put(a, "same-version-1", 1, "first")).status).toBe(200);
    const before = recordState(a);
    const res = await put(a, "same-version-1", 1, "other");
    expect(res.status).toBe(409);
    expect(recordState(a)).toBe(before);
    expect(
      sql(
        `print(c.execute("select data from records where account_id=? and id='same-version-1'",(args[0],)).fetchone()[0])`,
        a.id,
      ),
    ).toBe("first");
  });

  test("vault-access / Retry hint / Refused after too many wrong passwords", async () => {
    const a = await newAccount();
    const attempt = () =>
      fetch(`${BASE}/api/login`, {
        method: "POST",
        headers: { ...JSON_HEADERS, "X-Forwarded-For": "198.51.100.200" },
        body: JSON.stringify({
          username: a.username,
          auth_key: Buffer.alloc(32, 7).toString("base64"),
        }),
      });
    for (let i = 0; i < 10; i++) expect((await attempt()).status).toBe(401);
    const refused = await attempt();
    expect(refused.status).toBe(429);
    const retryAfter = Number(refused.headers.get("retry-after"));
    expect(retryAfter).toBeLessThanOrEqual(900);
    expect(retryAfter).toBeGreaterThan(800);
  });

  /** Lines that show the client's loopback address. Startup lines naming the bound address do not count. */
  function clientTraces(out: string): string[] {
    return out
      .split("\n")
      .filter((l) => !/Running on|Listening at/.test(l))
      .filter((l) => /127\.0\.0\.1|::1|localhost/.test(l));
  }

  /** Waits for the server, sends requests incl. a failed sign-in from the loopback address. */
  async function exercise(client: string): Promise<void> {
    let up = false;
    for (let i = 0; i < 120 && !up; i++) {
      try {
        await fetch(`${client}/api/salt`, {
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
    await fetch(`${client}/api/salt`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Solvent-Request": "1" },
      body: JSON.stringify({ username: "somebody" }),
    });
    await fetch(`${client}/api/login`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({
        username: "somebody",
        auth_key: randomBytes(32).toString("base64"),
      }),
    });
    await fetch(`${client}/api/records`);
    await new Promise((r) => setTimeout(r, 1000));
  }

  /** Starts the built-in server and returns all it wrote. */
  async function outputOf(command: string[], port: number): Promise<string> {
    const dir = mkdtempSync(join(tmpdir(), "solvent-log-"));
    const env = {
      ...process.env,
      PYTHONUNBUFFERED: "1",
      SOLVENT_DB: join(dir, "solvent.db"),
      SOLVENT_SECRET:
        "log-test-secret-padded-to-be-long-enough-for-the-minimum",
      SOLVENT_HOST: "0.0.0.0",
      SOLVENT_PORT: String(port),
      SOLVENT_STATIC: join(dir, "static"),
      SOLVENT_BASE_URL: `http://127.0.0.1:${port}`,
    };
    const child = spawn("uv", ["run", "--project", "../server", ...command], {
      env,
      detached: true,
    });
    let out = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (out += d));
    try {
      await exercise(`http://127.0.0.1:${port}`);
    } finally {
      process.kill(-child.pid!, "SIGTERM");
    }
    return out;
  }

  test("vault-access / No client address in logs / Built-in server", async () => {
    test.setTimeout(120_000);
    const out = await outputOf(["solvent", "serve"], 8771);
    expect(clientTraces(out)).toEqual([]);
  });

  test("vault-access / No client address in logs / Container server", async () => {
    test.setTimeout(900_000);
    const root = join(process.cwd(), "..");
    const tag = "solvent-logtest";
    const name = `solvent-logtest-${randomBytes(4).toString("hex")}`;
    execFileSync("docker", ["build", "-t", tag, root], { stdio: "inherit" });
    execFileSync("docker", [
      "run",
      "-d",
      "--name",
      name,
      "-p",
      "127.0.0.1::8000",
      "-e",
      "SOLVENT_SECRET=log-test-secret-padded-to-be-long-enough-for-the-minimum",
      tag,
    ]);
    try {
      const mapped = execFileSync("docker", ["port", name, "8000/tcp"], {
        encoding: "utf8",
      })
        .trim()
        .split("\n")[0];
      const port = mapped.split(":").pop();
      await exercise(`http://127.0.0.1:${port}`);
      const logs = spawnSync("docker", ["logs", name], { encoding: "utf8" });
      const text = `${logs.stdout}\n${logs.stderr}`;
      expect(clientTraces(text)).toEqual([]);
      // In a container the client shows up as the bridge gateway or a host address.
      const nets = JSON.parse(
        execFileSync(
          "docker",
          ["inspect", "-f", "{{json .NetworkSettings.Networks}}", name],
          {
            encoding: "utf8",
          },
        ),
      ) as Record<
        string,
        { Gateway?: string; IPAddress?: string; GlobalIPv6Address?: string }
      >;
      const own = new Set(["0.0.0.0"]);
      const client = new Set<string>();
      for (const n of Object.values(nets)) {
        if (n.IPAddress) own.add(n.IPAddress);
        if (n.Gateway) client.add(n.Gateway);
      }
      for (const list of Object.values(networkInterfaces()))
        for (const i of list ?? []) if (!i.internal) client.add(i.address);
      for (const addr of own) client.delete(addr);
      const lines = text
        .split("\n")
        .filter((l) => !/Running on|Listening at/.test(l))
        .filter((l) => [...client].some((a) => l.includes(a)));
      expect(lines).toEqual([]);
      // Any other address literal in a log line would also be a client address.
      const literals = text
        .split("\n")
        .filter((l) => !/Running on|Listening at/.test(l))
        .flatMap((l) => l.match(/\b\d{1,3}(?:\.\d{1,3}){3}\b/g) ?? [])
        .filter((a) => !own.has(a));
      expect(literals).toEqual([]);
    } finally {
      spawnSync("docker", ["rm", "-f", name]);
    }
  });

  type Device = { cookie: string };
  type Rec = { id: string; version: number; type?: string };

  const rec = (r: Rec) => ({
    id: r.id,
    type: r.type ?? "holding",
    version: r.version,
    schema_version: 1,
    data: `data-${r.id}-${r.version}`,
  });

  /** Registers an account with records and returns its first sign-in and its credentials. */
  async function restoreAccount(records: Rec[]) {
    const token = invite().split("/").pop();
    const username = `rst${randomBytes(6).toString("hex")}`;
    const authKey = randomBytes(32).toString("base64");
    const res = await fetch(`${BASE}/api/register`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({
        username,
        token,
        account_id: `acc-${randomBytes(8).toString("hex")}`,
        salt: randomBytes(16).toString("base64"),
        auth_key: authKey,
        kdf: KDF,
        logins: opaqueLogins(),
        records: records.map(rec),
      }),
    });
    expect(res.status).toBe(200);
    const first: Device = {
      cookie: res.headers.getSetCookie()[0].split(";")[0],
    };
    const signIn = async (): Promise<Device> => {
      const r = await fetch(`${BASE}/api/login`, {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify({ username, auth_key: authKey }),
      });
      expect(r.status).toBe(200);
      return { cookie: r.headers.getSetCookie()[0].split(";")[0] };
    };
    return { first, signIn };
  }

  const load = async (d: Device) => {
    const r = await fetch(`${BASE}/api/records`, {
      headers: { Cookie: d.cookie },
    });
    expect(r.status).toBe(200);
    return ((await r.json()) as { records: { id: string; version: number }[] })
      .records;
  };
  const state = async (d: Device) =>
    (await load(d))
      .map((r) => `${r.id}@${r.version}`)
      .sort()
      .join(",");

  const restore = (d: Device, records: Rec[]) =>
    fetch(`${BASE}/api/records`, {
      method: "PUT",
      headers: { ...JSON_HEADERS, Cookie: d.cookie },
      body: JSON.stringify({ records: records.map(rec) }),
    });

  const save = (d: Device, r: Rec) =>
    fetch(`${BASE}/api/records/${r.id}`, {
      method: "PUT",
      headers: { ...JSON_HEADERS, Cookie: d.cookie },
      body: JSON.stringify(rec(r)),
    });

  const settings = (version = 1): Rec => ({
    id: "settings-1",
    type: "settings",
    version,
  });

  test("vault-access / A restore outdates earlier sign-ins / Outdated device saves a changed record", async () => {
    const { first, signIn } = await restoreAccount([
      settings(),
      { id: "holding-1", version: 3 },
    ]);
    const second = await signIn();
    await load(first);
    await load(second);
    expect(
      (await restore(first, [settings(), { id: "holding-1", version: 1 }]))
        .status,
    ).toBe(200);
    const res = await save(second, { id: "holding-1", version: 4 });
    expect(res.status).toBe(409);
    expect(await state(first)).toBe("holding-1@1,settings-1@1");
  });

  test("vault-access / A restore outdates earlier sign-ins / Outdated device adds a record", async () => {
    const { first, signIn } = await restoreAccount([
      settings(),
      { id: "holding-1", version: 1 },
      { id: "holding-2", version: 1 },
    ]);
    const second = await signIn();
    await load(first);
    await load(second);
    expect(
      (await restore(first, [settings(), { id: "holding-1", version: 1 }]))
        .status,
    ).toBe(200);
    const res = await save(second, { id: "holding-3", version: 1 });
    expect(res.status).toBe(409);
    expect(await state(first)).toBe("holding-1@1,settings-1@1");
  });

  test("vault-access / A restore outdates earlier sign-ins / Outdated device deletes a record", async () => {
    const { first, signIn } = await restoreAccount([
      settings(),
      { id: "holding-1", version: 1 },
    ]);
    const second = await signIn();
    await load(first);
    await load(second);
    expect(
      (await restore(first, [settings(), { id: "holding-1", version: 1 }]))
        .status,
    ).toBe(200);
    const res = await fetch(`${BASE}/api/records/holding-1`, {
      method: "DELETE",
      headers: { ...JSON_HEADERS, Cookie: second.cookie },
    });
    expect(res.status).toBe(409);
    expect(await state(first)).toBe("holding-1@1,settings-1@1");
  });

  test("vault-access / A restore outdates earlier sign-ins / Outdated device loads again", async () => {
    const { first, signIn } = await restoreAccount([
      settings(),
      { id: "holding-1", version: 3 },
    ]);
    const second = await signIn();
    await load(first);
    await load(second);
    expect(
      (await restore(first, [settings(), { id: "holding-1", version: 1 }]))
        .status,
    ).toBe(200);
    expect(await state(second)).toBe("holding-1@1,settings-1@1");
    const res = await save(second, { id: "holding-1", version: 2 });
    expect(res.status).toBe(200);
    expect(await state(second)).toBe("holding-1@2,settings-1@1");
  });

  test("vault-access / A restore outdates earlier sign-ins / Sign-in after a restore", async () => {
    const { first, signIn } = await restoreAccount([
      settings(),
      { id: "holding-1", version: 3 },
    ]);
    await load(first);
    expect(
      (await restore(first, [settings(), { id: "holding-1", version: 1 }]))
        .status,
    ).toBe(200);
    const again = await signIn();
    const res = await save(again, { id: "holding-1", version: 2 });
    expect(res.status).toBe(200);
    expect(await state(again)).toBe("holding-1@2,settings-1@1");
  });
});
