import { execFileSync, spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdtempSync, readFileSync } from "node:fs";
import { createServer as createHttps } from "node:https";
import { createServer as createHttp } from "node:http";
import type { Server as HttpServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "./fixtures";
import { KDF, opaqueLogins } from "./registration";

/*
 * Every test runs against a server of its own and reads what it writes to its
 * log. The kind of an event is recognised by words in its entry, so the
 * patterns below are deliberately loose about the exact wording.
 */

const JSON_HEADERS = {
  "Content-Type": "application/json",
  "X-Solvent-Request": "1",
};
const SECRET = "security-log-secret-padded-to-be-long-enough-for-the-minimum";
const UV = ["run", "--project", "../server", "solvent"];

type Server = { base: string; db: string; dir: string; output: () => string };
type Account = {
  username: string;
  authKey: string;
  cookie: string;
};

let nextPort = 8600 + (process.pid % 100) * 10;

async function withServer(
  env: Record<string, string>,
  body: (s: Server) => Promise<void>,
): Promise<void> {
  const port = nextPort++;
  const dir = mkdtempSync(join(tmpdir(), "solvent-seclog-"));
  const base = `http://localhost:${port}`;
  const db = join(dir, "solvent.db");
  const child = spawn("uv", [...UV, "serve"], {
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
  });
  let out = "";
  child.stdout.on("data", (d) => (out += d));
  child.stderr.on("data", (d) => (out += d));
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
    await body({ base, db, dir, output: () => out });
  } finally {
    process.kill(-child.pid!, "SIGTERM");
  }
}

function cli(s: Server, command: string): string {
  const r = spawnSync("uv", [...UV, command], {
    env: {
      ...process.env,
      SOLVENT_DB: s.db,
      SOLVENT_SECRET: SECRET,
      SOLVENT_BASE_URL: s.base,
    },
    encoding: "utf8",
  });
  const link = `${r.stdout}\n${r.stderr}`.match(/\S*#\/invite\/\S+/);
  expect(link).not.toBeNull();
  return link![0].split("/").pop()!;
}

const wrongKey = () => randomBytes(32).toString("base64");

function registerBody(
  username: string,
  token: string,
  authKey: string,
  admin = false,
) {
  return JSON.stringify({
    username,
    token,
    account_id: `acc-${randomBytes(8).toString("hex")}`,
    salt: randomBytes(16).toString("base64"),
    auth_key: authKey,
    kdf: KDF,
    ...(admin ? {} : { logins: opaqueLogins() }),
    records: [],
  });
}

function login(s: Server, username: string, authKey: string) {
  return fetch(`${s.base}/api/login`, {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify({ username, auth_key: authKey }),
  });
}

/** Creates an account from an invite token and signs it in. */
async function account(
  s: Server,
  token: string,
  name = `sec${randomBytes(5).toString("hex")}`,
  admin = false,
): Promise<Account> {
  const authKey = randomBytes(32).toString("base64");
  const res = await fetch(`${s.base}/api/register`, {
    method: "POST",
    headers: JSON_HEADERS,
    body: registerBody(name, token, authKey, admin),
  });
  expect(res.status).toBe(200);
  const signedIn = await login(s, name, authKey);
  expect(signedIn.status).toBe(200);
  const cookie = signedIn.headers.getSetCookie()[0].split(";")[0];
  return { username: name, authKey, cookie };
}

const settle = () => new Promise((r) => setTimeout(r, 1500));

/** The lines the server wrote after `mark`. */
function since(s: Server, mark: number): string[] {
  return s
    .output()
    .slice(mark)
    .split("\n")
    .filter((l) => l.trim() !== "");
}

const SIGN_IN = /sign-?in|log-?in/i;
const FAILED = /fail|wrong|invalid|bad|denied|refus/i;

test.describe("administration security log", () => {
  test.setTimeout(120_000);

  test("administration / Security events are logged / Sign-in succeeds", async () => {
    await withServer({}, async (s) => {
      const anna = await account(s, cli(s, "invite"), "anna");
      await settle();
      const mark = s.output().length;
      expect((await login(s, "anna", anna.authKey)).status).toBe(200);
      await settle();
      const lines = since(s, mark).filter(
        (l) => l.includes("anna") && SIGN_IN.test(l),
      );
      expect(lines).toHaveLength(1);
      expect(lines[0]).toMatch(/success|succeed|ok|signed in/i);
      expect(lines[0]).not.toMatch(FAILED);
    });
  });

  test("administration / Security events are logged / Sign-in fails", async () => {
    await withServer({}, async (s) => {
      await account(s, cli(s, "invite"), "anna");
      await settle();
      const mark = s.output().length;
      expect((await login(s, "anna", wrongKey())).status).toBe(401);
      await settle();
      const lines = since(s, mark).filter(
        (l) => l.includes("anna") && SIGN_IN.test(l),
      );
      expect(lines).toHaveLength(1);
      expect(lines[0]).toMatch(FAILED);
      expect(lines[0]).not.toMatch(/127\.0\.0\.1|::1|localhost/);
      expect(lines[0]).not.toMatch(/\b\d{1,3}(\.\d{1,3}){3}\b/);
    });
  });

  test("administration / Security events are logged / Password changed", async () => {
    await withServer({}, async (s) => {
      const anna = await account(s, cli(s, "invite"), "anna");
      await settle();
      const mark = s.output().length;
      const res = await fetch(`${s.base}/api/account/password`, {
        method: "POST",
        headers: { ...JSON_HEADERS, Cookie: anna.cookie },
        body: JSON.stringify({
          auth_key: anna.authKey,
          new_auth_key: wrongKey(),
          new_salt: randomBytes(16).toString("base64"),
          new_kdf: KDF,
          logins: opaqueLogins(),
        }),
      });
      expect(res.status).toBe(200);
      await settle();
      const lines = since(s, mark).filter(
        (l) => l.includes("anna") && /password/i.test(l),
      );
      expect(lines).toHaveLength(1);
      expect(lines[0]).toMatch(/chang/i);
    });
  });

  test("administration / Security events are logged / Right missing", async () => {
    await withServer({}, async (s) => {
      await account(s, cli(s, "admin"), undefined, true);
      const user = await account(s, cli(s, "invite"), "anna");
      await settle();
      const mark = s.output().length;
      const res = await fetch(`${s.base}/api/invites`, {
        method: "POST",
        headers: { ...JSON_HEADERS, Cookie: user.cookie },
        body: JSON.stringify({ kind: "admin" }),
      });
      expect(res.status).toBe(403);
      await settle();
      const lines = since(s, mark).filter((l) =>
        /refus|denied|forbidden|right|permission/i.test(l),
      );
      expect(lines).toHaveLength(1);
    });
  });

  test("administration / Security events are logged / Invites and accounts", async () => {
    await withServer({}, async (s) => {
      const admin = await account(s, cli(s, "admin"), "boss", true);
      await settle();
      const mark = s.output().length;
      const created = await fetch(`${s.base}/api/invites`, {
        method: "POST",
        headers: { ...JSON_HEADERS, Cookie: admin.cookie },
        body: JSON.stringify({ kind: "user" }),
      });
      expect(created.status).toBe(200);
      const body = await created.json();
      const token = String(
        body.token ??
          String(body.link ?? body.url ?? "")
            .split("/")
            .pop(),
      );
      expect(token.length).toBeGreaterThan(10);
      const bob = await account(s, token, "bob");
      const list = await (
        await fetch(`${s.base}/api/accounts`, {
          headers: { Cookie: admin.cookie },
        })
      ).json();
      const rows: { id: number | string; username: string }[] =
        list.accounts ?? list;
      const id = rows.find((r) => r.username === "bob")!.id;
      const removed = await fetch(`${s.base}/api/accounts/${id}`, {
        method: "DELETE",
        headers: { ...JSON_HEADERS, Cookie: admin.cookie },
      });
      expect(removed.status).toBe(200);
      await settle();
      const lines = since(s, mark);
      const count = (re: RegExp) => lines.filter((l) => re.test(l)).length;
      expect(count(/invite.*(creat|issu)|(creat|issu).*invite/i)).toBe(1);
      expect(
        count(/invite.*(used|redeem|accept)|(used|redeem|accept).*invite/i),
      ).toBe(1);
      expect(
        count(/account.*creat|creat.*account|regist/i),
      ).toBeGreaterThanOrEqual(1);
      expect(
        lines.filter((l) =>
          /account.*(remov|delet)|(remov|delet).*account/i.test(l),
        ),
      ).toHaveLength(1);
      for (const l of lines) expect(l).not.toContain(token);
      expect(bob.username).toBe("bob");
    });
  });

  test("administration / Security events are logged / Request without header", async () => {
    await withServer({}, async (s) => {
      await settle();
      const mark = s.output().length;
      const res = await fetch(`${s.base}/api/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: "anna", auth_key: wrongKey() }),
      });
      expect(res.status).toBeGreaterThanOrEqual(400);
      await settle();
      const lines = since(s, mark).filter((l) =>
        /header|X-Solvent-Request/i.test(l),
      );
      expect(lines).toHaveLength(1);
    });
  });

  test("administration / Security events are logged / Rate lookup fails", async () => {
    const dir = mkdtempSync(join(tmpdir(), "solvent-seclog-tls-"));
    execFileSync(
      "openssl",
      [
        "req",
        "-x509",
        "-newkey",
        "rsa:2048",
        "-nodes",
        "-days",
        "1",
        "-subj",
        "/CN=rates.invalid",
        "-keyout",
        join(dir, "key.pem"),
        "-out",
        join(dir, "cert.pem"),
      ],
      { stdio: "ignore" },
    );
    const https = createHttps(
      {
        key: readFileSync(join(dir, "key.pem")),
        cert: readFileSync(join(dir, "cert.pem")),
      },
      (_req, res) => res.end("{}"),
    );
    const http: HttpServer = createHttp((req, res) => {
      const date = (req.url ?? "").split("/").pop() ?? "";
      res.setHeader("Content-Type", "application/json");
      res.end(
        JSON.stringify([
          { date: date.slice(0, 10), base: "EUR", quote: "XAU", rate: 0.0004 },
        ]),
      );
    });
    await new Promise<void>((r) => https.listen(0, "127.0.0.1", r));
    await new Promise<void>((r) => http.listen(0, "127.0.0.1", r));
    const tls = (https.address() as { port: number }).port;
    const plain = (http.address() as { port: number }).port;
    try {
      await withServer(
        {
          SOLVENT_CURRENCIES_URL: `https://127.0.0.1:${tls}/cur/{date}`,
          SOLVENT_METALS_URL: `http://127.0.0.1:${plain}/met/{date}`,
        },
        async (s) => {
          const user = await account(s, cli(s, "invite"));
          await settle();
          const mark = s.output().length;
          await fetch(`${s.base}/api/rates?date=2026-03-06`, {
            headers: { Cookie: user.cookie },
          });
          await settle();
          const lines = since(s, mark).filter((l) => /rate/i.test(l));
          expect(lines).toHaveLength(1);
        },
      );
    } finally {
      https.closeAllConnections();
      https.close();
      http.closeAllConnections();
      http.close();
    }
  });

  test("administration / Log entries carry their time / Time of an entry", async () => {
    await withServer({}, async (s) => {
      await account(s, cli(s, "invite"), "anna");
      await login(s, "anna", wrongKey());
      await settle();
      const lines = s
        .output()
        .split("\n")
        .filter((l) => l.includes("anna"));
      expect(lines.length).toBeGreaterThan(0);
      for (const l of lines) {
        const m = l.match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}:\d{2})/);
        expect(m, l).not.toBeNull();
        const at = Date.parse(`${m![1]}T${m![2]}Z`);
        expect(Math.abs(Date.now() - at)).toBeLessThan(60_000);
      }
    });
  });

  test("administration / Names cannot forge log entries / Line break in a username", async () => {
    await withServer({}, async (s) => {
      await account(s, cli(s, "invite"), "anna");
      const forged = "x\nWARNING solvent: sign-in locked for username anna";
      for (let i = 0; i < 10; i++) await login(s, forged, wrongKey());
      await settle();
      const text = "WARNING solvent: sign-in locked for username anna";
      const lines = s
        .output()
        .split("\n")
        .filter((l) => l.toLowerCase().includes(text.toLowerCase()));
      expect(lines.length).toBeGreaterThan(0);
      for (const l of lines) {
        expect(l).toMatch(/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}/);
        expect(l.toLowerCase()).toContain(
          "x\\nwarning solvent: sign-in locked for username anna",
        );
      }
      expect(
        s
          .output()
          .split("\n")
          .filter((l) => /^\s*WARNING/i.test(l)),
      ).toHaveLength(0);
    });
  });

  test("administration / Names cannot forge log entries / Control character when creating an account", async () => {
    await withServer({}, async (s) => {
      const token = cli(s, "invite");
      const name = "bo\u0007b";
      const res = await fetch(`${s.base}/api/register`, {
        method: "POST",
        headers: JSON_HEADERS,
        body: registerBody(name, token, wrongKey()),
      });
      expect(res.status).toBeGreaterThanOrEqual(400);
      expect(res.status).toBeLessThan(500);
      expect((await login(s, name, wrongKey())).status).toBe(401);
      // The invite is still unused, so an account with a plain name can be made.
      const ok = await account(s, token, "bob");
      expect(ok.username).toBe("bob");
    });
  });

  test("administration / Ending sign-ins is logged / User ends sign-ins", async () => {
    await withServer({}, async (s) => {
      const anna = await account(s, cli(s, "invite"), "anna");
      await settle();
      const mark = s.output().length;
      const res = await fetch(`${s.base}/api/sessions/end`, {
        method: "POST",
        headers: { ...JSON_HEADERS, Cookie: anna.cookie },
        body: JSON.stringify({ auth_key: anna.authKey, all: true }),
      });
      expect(res.status).toBe(200);
      await settle();
      const lines = since(s, mark).filter((l) =>
        l.includes("sign-ins ended for username 'anna'"),
      );
      expect(lines).toHaveLength(1);
      expect(lines[0]).not.toContain(anna.authKey);
      expect(lines[0]).not.toContain(anna.cookie.split("=")[1]);
      expect(lines[0]).not.toMatch(/\b\d{1,3}(\.\d{1,3}){3}\b/);
    });
  });

  test("administration / Ending sign-ins is logged / Administrator ends sign-ins", async () => {
    await withServer({}, async (s) => {
      const boss = await account(s, cli(s, "admin"), "boss", true);
      await account(s, cli(s, "invite"), "anna");
      const list = await (
        await fetch(`${s.base}/api/accounts`, {
          headers: { Cookie: boss.cookie },
        })
      ).json();
      const id = (list.accounts ?? list).find(
        (a: { username: string }) => a.username === "anna",
      ).id;
      await settle();
      const mark = s.output().length;
      const res = await fetch(`${s.base}/api/accounts/${id}/sessions`, {
        method: "DELETE",
        headers: { ...JSON_HEADERS, Cookie: boss.cookie },
      });
      expect(res.status).toBe(200);
      await settle();
      const lines = since(s, mark).filter((l) =>
        l.includes("sign-ins ended for username 'anna'"),
      );
      expect(lines).toHaveLength(1);
      expect(lines[0]).not.toContain(boss.cookie.split("=")[1]);
      expect(lines[0]).not.toMatch(/\b\d{1,3}(\.\d{1,3}){3}\b/);
    });
  });
});
