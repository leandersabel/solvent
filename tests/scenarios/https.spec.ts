import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import http from "node:http";
import net from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "@playwright/test";

/*
 * Assumed interface: SOLVENT_TLS_CERT and SOLVENT_TLS_KEY name PEM files,
 * SOLVENT_ACME_DOMAIN names a domain for Let's Encrypt, SOLVENT_ACME_DIRECTORY
 * is the ACME directory URL, SOLVENT_ACME_PORT is the port where Solvent
 * answers HTTP-01, SOLVENT_TLS_CHECK_SECONDS is the interval of the
 * certificate check. Let's Encrypt state lives in `tls/` next to SOLVENT_DB
 * (cert.pem, key.pem). Logs go to stderr. The ACME test server is pebble.
 */

const ROOT = join(process.cwd(), "..");
const SECRET = "https-secret-padded-to-be-long-enough-for-the-minimum-x";
const UV = ["run", "--project", "../server", "solvent"];

let nextPort = 9100;
const port = () => nextPort++;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function tmp(): string {
  return mkdtempSync(join(tmpdir(), "solvent-https-"));
}

/** Writes a self-signed certificate for localhost and its key. */
function makeCert(dir: string, name: string, days = 30) {
  const cert = join(dir, `${name}.crt.pem`);
  const key = join(dir, `${name}.key.pem`);
  const r = spawnSync(
    "openssl",
    [
      "req",
      "-x509",
      "-newkey",
      "ec",
      "-pkeyopt",
      "ec_paramgen_curve:prime256v1",
      "-nodes",
      "-keyout",
      key,
      "-out",
      cert,
      "-days",
      String(days),
      "-subj",
      "/CN=localhost",
      "-addext",
      "subjectAltName=DNS:localhost",
    ],
    { encoding: "utf8" },
  );
  expect(r.status, r.stderr).toBe(0);
  return { cert, key };
}

type Server = { child: ChildProcess; log: () => string; stop: () => void };

function solvent(env: Record<string, string>, dir: string, p: number): Server {
  let log = "";
  const child = spawn("uv", [...UV, "serve"], {
    env: {
      PATH: process.env.PATH,
      HOME: process.env.HOME,
      SOLVENT_SECRET: SECRET,
      SOLVENT_DB: join(dir, "solvent.db"),
      SOLVENT_PORT: String(p),
      SOLVENT_STATIC: join(process.cwd(), "dist"),
      ...env,
    },
    detached: true,
    stdio: ["ignore", "pipe", "pipe"],
  });
  child.stdout!.on("data", (d) => (log += d));
  child.stderr!.on("data", (d) => (log += d));
  return {
    child,
    log: () => log,
    stop: () => {
      try {
        process.kill(-child.pid!, "SIGTERM");
      } catch {
        /* already gone */
      }
    },
  };
}

/** Runs `solvent serve` to its end and returns the exit status and output. */
function solventExits(env: Record<string, string>, dir: string) {
  const r = spawnSync("uv", [...UV, "serve"], {
    env: {
      PATH: process.env.PATH,
      HOME: process.env.HOME,
      SOLVENT_SECRET: SECRET,
      SOLVENT_DB: join(dir, "solvent.db"),
      SOLVENT_PORT: String(port()),
      SOLVENT_STATIC: join(process.cwd(), "dist"),
      ...env,
    },
    encoding: "utf8",
    timeout: 60_000,
  });
  return {
    status: r.status,
    signal: r.signal,
    out: `${r.stdout}\n${r.stderr}`,
  };
}

/**
 * The certificate (fingerprint and issuer) a TLS connection receives, or null.
 * It reads the certificate with openssl, which only shows it and trusts nothing.
 */
function peer(p: number): Promise<{ fp: string; issuer: string } | null> {
  return new Promise((resolve) => {
    const client = spawn(
      "openssl",
      ["s_client", "-connect", `localhost:${p}`, "-servername", "localhost"],
      {
        stdio: ["pipe", "pipe", "ignore"],
      },
    );
    const show = spawn(
      "openssl",
      ["x509", "-noout", "-fingerprint", "-sha256", "-issuer"],
      {
        stdio: ["pipe", "pipe", "ignore"],
      },
    );
    let out = "";
    client.stdout.pipe(show.stdin);
    client.stdin.end();
    show.stdin.on("error", () => undefined);
    show.stdout.on("data", (d) => (out += d));
    const timer = setTimeout(() => {
      client.kill();
      show.kill();
    }, 5000);
    show.on("close", () => {
      clearTimeout(timer);
      const fp = /Fingerprint=(\S+)/i.exec(out)?.[1];
      const issuer = /issuer\s*=\s*(.*)/i.exec(out)?.[1];
      resolve(fp && issuer ? { fp, issuer } : null);
    });
    client.on("error", () => show.kill());
    show.on("error", () => resolve(null));
  });
}

async function waitPeer(p: number, seconds = 60) {
  for (let i = 0; i < seconds * 2; i++) {
    const c = await peer(p);
    if (c) return c;
    await sleep(500);
  }
  return null;
}

async function waitFor(
  check: () => Promise<boolean> | boolean,
  seconds: number,
) {
  for (let i = 0; i < seconds * 2; i++) {
    if (await check()) return true;
    await sleep(500);
  }
  return false;
}

/** Status and body of a plain HTTP request, or null if it fails. */
function plainGet(p: number): Promise<{ status: number; body: string } | null> {
  return new Promise((resolve) => {
    const req = http.get(
      { host: "localhost", port: p, path: "/", agent: false, timeout: 3000 },
      (res) => {
        let body = "";
        res.on("data", (d) => (body += d));
        res.on("end", () => resolve({ status: res.statusCode ?? 0, body }));
        res.on("error", () => resolve(null));
      },
    );
    req.on("error", () => resolve(null));
    req.on("timeout", () => {
      req.destroy();
      resolve(null);
    });
  });
}

/* pebble, the ACME test server */

const PEBBLE_CANDIDATES = ["/tmp/gobin/pebble"];

function goEnv(name: string): string {
  const r = spawnSync("go", ["env", name], { encoding: "utf8" });
  return (r.stdout ?? "").trim();
}

function findPebble(): { bin: string; testDir: string } {
  let bin = PEBBLE_CANDIDATES.find((b) => existsSync(b));
  if (!bin) {
    const r = spawnSync(
      "go",
      ["install", "github.com/letsencrypt/pebble/v2/cmd/pebble@latest"],
      {
        env: { ...process.env, GOBIN: "/tmp/gobin" },
        encoding: "utf8",
        timeout: 300_000,
      },
    );
    expect(r.status, r.stderr).toBe(0);
    bin = "/tmp/gobin/pebble";
  }
  const mod = goEnv("GOMODCACHE");
  const base = join(mod, "github.com", "letsencrypt");
  const found = spawnSync(
    "sh",
    ["-c", `ls -d ${base}/pebble*/test 2>/dev/null | sort -V | tail -1`],
    {
      encoding: "utf8",
    },
  ).stdout.trim();
  expect(
    found,
    "pebble test certificates not found in the Go module cache",
  ).not.toBe("");
  return { bin, testDir: found };
}

type Pebble = { directory: string; ca: string; stop: () => void };

/** Starts pebble; validation connects to `validationPort` on the domain. */
async function startPebble(validationPort: number): Promise<Pebble> {
  const { bin, testDir } = findPebble();
  const dir = tmp();
  const listen = port();
  const config = join(dir, "pebble.json");
  // Own CA and server certificate, with the key identifiers strict X.509 checks ask for.
  const sh = (args: string[]) => {
    const r = spawnSync("openssl", args, { encoding: "utf8", cwd: dir });
    expect(r.status, r.stderr).toBe(0);
  };
  writeFileSync(
    join(dir, "ca.ext"),
    "basicConstraints=critical,CA:TRUE\nkeyUsage=critical,keyCertSign,cRLSign\nsubjectKeyIdentifier=hash\nauthorityKeyIdentifier=keyid:always\n",
  );
  writeFileSync(
    join(dir, "srv.ext"),
    "basicConstraints=CA:FALSE\nkeyUsage=critical,digitalSignature\nextendedKeyUsage=serverAuth\nsubjectAltName=DNS:localhost,IP:127.0.0.1\nsubjectKeyIdentifier=hash\nauthorityKeyIdentifier=keyid:always\n",
  );
  sh([
    "req",
    "-x509",
    "-newkey",
    "ec",
    "-pkeyopt",
    "ec_paramgen_curve:prime256v1",
    "-nodes",
    "-keyout",
    "ca.key",
    "-out",
    "ca.pem",
    "-days",
    "2",
    "-subj",
    "/CN=test ca",
    "-addext",
    "subjectKeyIdentifier=hash",
    "-addext",
    "basicConstraints=critical,CA:TRUE",
    "-addext",
    "keyUsage=critical,keyCertSign,cRLSign",
  ]);
  sh([
    "req",
    "-newkey",
    "ec",
    "-pkeyopt",
    "ec_paramgen_curve:prime256v1",
    "-nodes",
    "-keyout",
    "srv.key",
    "-out",
    "srv.csr",
    "-subj",
    "/CN=localhost",
  ]);
  sh([
    "x509",
    "-req",
    "-in",
    "srv.csr",
    "-CA",
    "ca.pem",
    "-CAkey",
    "ca.key",
    "-CAcreateserial",
    "-out",
    "srv.pem",
    "-days",
    "2",
    "-extfile",
    "srv.ext",
  ]);
  writeFileSync(
    config,
    JSON.stringify({
      pebble: {
        listenAddress: `127.0.0.1:${listen}`,
        managementListenAddress: `127.0.0.1:${port()}`,
        certificate: join(dir, "srv.pem"),
        privateKey: join(dir, "srv.key"),
        httpPort: validationPort,
        tlsPort: port(),
        ocspResponderURL: "",
        externalAccountBindingRequired: false,
      },
    }),
  );
  const child = spawn(bin, ["-config", config], {
    env: {
      PATH: process.env.PATH,
      HOME: process.env.HOME,
      PEBBLE_VA_NOSLEEP: "1",
      PEBBLE_WFE_NONCEREJECT: "0",
    },
    detached: true,
    stdio: "ignore",
  });
  const ca = join(dir, "ca.pem");
  const up = await waitFor(
    () =>
      new Promise<boolean>((resolve) => {
        const s = net.connect(listen, "127.0.0.1");
        s.on("connect", () => {
          s.destroy();
          resolve(true);
        });
        s.on("error", () => resolve(false));
      }),
    30,
  );
  expect(up, "pebble did not start").toBe(true);
  return {
    directory: `https://localhost:${listen}/dir`,
    ca,
    stop: () => {
      try {
        process.kill(-child.pid!, "SIGTERM");
      } catch {
        /* gone */
      }
    },
  };
}

function acmeEnv(pb: Pebble, acmePort: number): Record<string, string> {
  return {
    SOLVENT_ACME_DOMAIN: "localhost",
    SOLVENT_ACME_DIRECTORY: pb.directory,
    SOLVENT_ACME_PORT: String(acmePort),
    SOLVENT_TLS_CHECK_SECONDS: "1",
    REQUESTS_CA_BUNDLE: pb.ca,
    SSL_CERT_FILE: pb.ca,
    CURL_CA_BUNDLE: pb.ca,
  };
}

test.describe("installation: serving HTTPS", () => {
  test.use({ ignoreHTTPSErrors: true });
  test.describe.configure({ timeout: 300_000 });

  test("installation / Serve HTTPS with an own certificate / HTTPS with a provided certificate", async ({
    page,
  }) => {
    const dir = tmp();
    const p = port();
    const c = makeCert(dir, "a");
    const s = solvent(
      { SOLVENT_TLS_CERT: c.cert, SOLVENT_TLS_KEY: c.key },
      dir,
      p,
    );
    try {
      expect(await waitPeer(p), s.log()).not.toBeNull();
      await page.goto(`https://localhost:${p}/`);
      await expect(page.getByLabel("Username")).toBeVisible();
      await expect(page.getByLabel("Password", { exact: true })).toBeVisible();
      const plain = await plainGet(p);
      const served =
        plain !== null &&
        plain.status === 200 &&
        /<html|<div id/i.test(plain.body);
      expect(served).toBe(false);
    } finally {
      s.stop();
    }
  });

  test("installation / Serve HTTPS with an own certificate / Renewed certificate is taken over", async () => {
    const dir = tmp();
    const p = port();
    const a = makeCert(dir, "a");
    const b = makeCert(dir, "b");
    const cert = join(dir, "live.crt.pem");
    const key = join(dir, "live.key.pem");
    copyFileSync(a.cert, cert);
    copyFileSync(a.key, key);
    const s = solvent(
      {
        SOLVENT_TLS_CERT: cert,
        SOLVENT_TLS_KEY: key,
        SOLVENT_TLS_CHECK_SECONDS: "1",
      },
      dir,
      p,
    );
    try {
      const first = await waitPeer(p);
      expect(first, s.log()).not.toBeNull();
      await sleep(1500);
      copyFileSync(b.key, key);
      copyFileSync(b.cert, cert);
      const taken = await waitFor(async () => {
        const c = await peer(p);
        return c !== null && c.fp !== first!.fp;
      }, 30);
      expect(taken, s.log()).toBe(true);
      expect(s.child.exitCode).toBeNull();
    } finally {
      s.stop();
    }
  });

  test("installation / Serve HTTPS with an own certificate / Unreadable certificate", async () => {
    const dir = tmp();
    const good = makeCert(dir, "a");
    const bad = join(dir, "not-a-certificate.pem");
    writeFileSync(bad, "this is not a certificate\n");
    const r = solventExits(
      { SOLVENT_TLS_CERT: bad, SOLVENT_TLS_KEY: good.key },
      dir,
    );
    expect(r.signal).toBeNull();
    expect(r.status).not.toBe(0);
    expect(r.out).toContain(bad);
    expect(r.out).toMatch(
      /(cannot|can't|could not|unable to|failed to)[^\n]*read|unreadable|not readable/i,
    );
  });

  test("installation / Serve HTTPS with an own certificate / Renewed certificate is broken", async () => {
    const dir = tmp();
    const p = port();
    const a = makeCert(dir, "a");
    const cert = join(dir, "live.crt.pem");
    const key = join(dir, "live.key.pem");
    copyFileSync(a.cert, cert);
    copyFileSync(a.key, key);
    const s = solvent(
      {
        SOLVENT_TLS_CERT: cert,
        SOLVENT_TLS_KEY: key,
        SOLVENT_TLS_CHECK_SECONDS: "1",
      },
      dir,
      p,
    );
    try {
      const first = await waitPeer(p);
      expect(first, s.log()).not.toBeNull();
      const before = s.log().length;
      await sleep(1500);
      writeFileSync(cert, "broken, not a certificate\n");
      const logged = await waitFor(
        () => s.log().slice(before).includes(cert),
        30,
      );
      expect(logged, s.log()).toBe(true);
      expect(s.log().slice(before)).toMatch(
        /cannot|can't|could not|unable|failed|invalid|error|read/i,
      );
      const after = await peer(p);
      expect(after).not.toBeNull();
      expect(after!.fp).toBe(first!.fp);
      expect(s.child.exitCode).toBeNull();
    } finally {
      s.stop();
    }
  });

  test("installation / Serve HTTPS with Let's Encrypt / Certificate fetched at first start", async ({
    page,
  }) => {
    const dir = tmp();
    const p = port();
    const acme = port();
    const pb = await startPebble(acme);
    const s = solvent(acmeEnv(pb, acme), dir, p);
    try {
      const c = await waitPeer(p, 120);
      expect(c, s.log()).not.toBeNull();
      expect(c!.issuer.toLowerCase()).toContain("pebble");
      await page.goto(`https://localhost:${p}/`);
      await expect(page.getByLabel("Username")).toBeVisible();
    } finally {
      s.stop();
      pb.stop();
    }
  });

  test("installation / Serve HTTPS with Let's Encrypt / Certificate renewed by itself", async () => {
    const dir = tmp();
    const p = port();
    const acme = port();
    const pb = await startPebble(acme);
    const staged = makeCert(dir, "staged", 5);
    const tls = join(dir, "tls");
    mkdirSync(tls, { recursive: true });
    copyFileSync(staged.cert, join(tls, "cert.pem"));
    copyFileSync(staged.key, join(tls, "key.pem"));
    const s = solvent(acmeEnv(pb, acme), dir, p);
    try {
      const first = await waitPeer(p, 120);
      expect(first, s.log()).not.toBeNull();
      const renewed = await waitFor(async () => {
        const c = await peer(p);
        return (
          c !== null &&
          c.fp !== first!.fp &&
          c.issuer.toLowerCase().includes("pebble")
        );
      }, 120);
      expect(renewed, s.log()).toBe(true);
      const last = await peer(p);
      expect(last!.issuer.toLowerCase()).toContain("pebble");
      expect(s.child.exitCode).toBeNull();
    } finally {
      s.stop();
      pb.stop();
    }
  });

  test("installation / Serve HTTPS with Let's Encrypt / Fetching fails", async () => {
    const dir = tmp();
    const p = port();
    const acme = port();
    // Pebble validates on a port where nothing answers, so it refuses.
    const nothing = port();
    const pb = await startPebble(nothing);
    const s = solvent(acmeEnv(pb, acme), dir, p);
    try {
      const logged = await waitFor(
        () =>
          /localhost/.test(s.log()) &&
          /fail|refus|invalid|unauthori|could not|cannot|unable|error|rejected/i.test(
            s.log(),
          ),
        90,
      );
      expect(logged, s.log()).toBe(true);
    } finally {
      s.stop();
      pb.stop();
    }
  });

  test("installation / Serve HTTPS with Let's Encrypt / No contact unless chosen", async () => {
    const dir = tmp();
    const listener = port();
    let connections = 0;
    const server = net.createServer((sock) => {
      connections++;
      sock.destroy();
    });
    await new Promise<void>((r) => server.listen(listener, "127.0.0.1", r));
    const own = makeCert(dir, "a");
    const variants: Record<string, string>[] = [
      {},
      { SOLVENT_TLS_CERT: own.cert, SOLVENT_TLS_KEY: own.key },
    ];
    try {
      for (const extra of variants) {
        const p = port();
        const s = solvent(
          {
            SOLVENT_ACME_DIRECTORY: `http://127.0.0.1:${listener}/dir`,
            SOLVENT_TLS_CHECK_SECONDS: "1",
            ...extra,
          },
          tmp(),
          p,
        );
        try {
          const up = await waitFor(
            async () =>
              (await plainGet(p)) !== null || (await peer(p)) !== null,
            60,
          );
          expect(up, s.log()).toBe(true);
          await sleep(4000);
        } finally {
          s.stop();
        }
      }
      expect(connections).toBe(0);
    } finally {
      server.close();
    }
  });

  test("installation / HTTPS is optional / Plain HTTP without HTTPS settings", async ({
    page,
  }) => {
    const dir = tmp();
    const p = port();
    const s = solvent({}, dir, p);
    try {
      const up = await waitFor(async () => (await plainGet(p)) !== null, 60);
      expect(up, s.log()).toBe(true);
      await page.goto(`http://localhost:${p}/`);
      await expect(page.getByLabel("Username")).toBeVisible();
      await expect(page.getByLabel("Password", { exact: true })).toBeVisible();
    } finally {
      s.stop();
    }
  });

  test("installation / HTTPS is optional / Both ways chosen", async () => {
    const dir = tmp();
    const c = makeCert(dir, "a");
    const r = solventExits(
      {
        SOLVENT_TLS_CERT: c.cert,
        SOLVENT_TLS_KEY: c.key,
        SOLVENT_ACME_DOMAIN: "localhost",
        SOLVENT_ACME_DIRECTORY: "https://localhost:1/dir",
      },
      dir,
    );
    expect(r.signal).toBeNull();
    expect(r.status).not.toBe(0);
    expect(r.out).toMatch(/only one/i);
  });

  test("installation / README states what Let's Encrypt needs / README names the needs", async () => {
    const readme = readFileSync(join(ROOT, "README.md"), "utf8");
    expect(readme).toMatch(/Let's Encrypt/);
    expect(readme).toMatch(/public domain/i);
    expect(readme).toMatch(
      /(reach(ed|able)|accessible)[^\n]*internet|internet[^\n]*(reach|access)/i,
    );
    expect(readme).toMatch(
      /outside contact|contacts? (outside|external)|external (service|contact)|contacts? Let's Encrypt|contact with Let's Encrypt/i,
    );
  });
});
