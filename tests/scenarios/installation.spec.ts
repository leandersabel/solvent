import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "./fixtures";

/*
 * Assumed interface: `solvent serve` without SOLVENT_SECRET exits with an
 * error naming SOLVENT_SECRET. The container image is built from the
 * repository root (`docker build`), listens on port 8000, keeps its data in
 * /data and its application in /app, runs the server as PID 1 under a user
 * other than root, and has `solvent admin` on its path. The TrueNAS app
 * definition is `truenas/app.yaml` in Compose format.
 */

const ROOT = join(process.cwd(), "..");
const IMAGE = "solvent-scenario";
const SECRET = "installation-secret-0123456789abcdef0123456789";
const UV = ["run", "--project", "../server", "solvent"];
const LINK = /\S*#\/invite\/(\S+)/;

let nextPort = 8850;
const containers: string[] = [];
const volumes: string[] = [];

function sh(command: string, args: string[], env?: NodeJS.ProcessEnv) {
  const r = spawnSync(command, args, {
    env: env ?? process.env,
    encoding: "utf8",
    cwd: ROOT,
    timeout: 120_000,
  });
  return { status: r.status, out: r.stdout ?? "", err: r.stderr ?? "" };
}

async function waitUp(base: string): Promise<boolean> {
  for (let i = 0; i < 120; i++) {
    try {
      const res = await fetch(base);
      if (res.status < 500) return true;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}

test.describe("installation: running from source", () => {
  test("installation / Few settings / Only the secret", async ({ page }) => {
    const port = nextPort++;
    const dir = mkdtempSync(join(tmpdir(), "solvent-install-"));
    const base = `http://localhost:${port}`;
    // Only the secret is a setting of Solvent; the rest places the test.
    const child = spawn("uv", [...UV, "serve"], {
      env: {
        PATH: process.env.PATH,
        HOME: process.env.HOME,
        SOLVENT_SECRET: SECRET,
        SOLVENT_DB: join(dir, "solvent.db"),
        SOLVENT_PORT: String(port),
        SOLVENT_STATIC: join(process.cwd(), "dist"),
      },
      detached: true,
      stdio: "ignore",
    });
    try {
      expect(await waitUp(base)).toBe(true);
      await page.goto(base);
      await expect(page.getByLabel("Username")).toBeVisible();
      await expect(page.getByLabel("Password", { exact: true })).toBeVisible();
    } finally {
      process.kill(-child.pid!, "SIGTERM");
    }
  });

  function startWith(secret: string) {
    const dir = mkdtempSync(join(tmpdir(), "solvent-install-"));
    const r = spawnSync("uv", [...UV, "serve"], {
      env: {
        PATH: process.env.PATH,
        HOME: process.env.HOME,
        SOLVENT_SECRET: secret,
        SOLVENT_DB: join(dir, "solvent.db"),
        SOLVENT_PORT: String(nextPort++),
        SOLVENT_STATIC: join(process.cwd(), "dist"),
      },
      encoding: "utf8",
      cwd: process.cwd(),
      timeout: 60_000,
    });
    expect(r.signal).toBeNull();
    expect(r.status).not.toBe(0);
    return `${r.stdout}\n${r.stderr}`;
  }

  test("installation / Strong secret / Short secret", async () => {
    const output = startWith("short-secret");
    expect(output).toContain("SOLVENT_SECRET");
    expect(output).toContain("32");
  });

  test("installation / Strong secret / Example secret", async () => {
    expect(startWith("choose-a-long-random-string")).toContain(
      "SOLVENT_SECRET",
    );
  });

  test("installation / Few settings / Missing secret", async () => {
    const dir = mkdtempSync(join(tmpdir(), "solvent-install-"));
    const r = spawnSync("uv", [...UV, "serve"], {
      env: {
        PATH: process.env.PATH,
        HOME: process.env.HOME,
        SOLVENT_DB: join(dir, "solvent.db"),
        SOLVENT_PORT: String(nextPort++),
        SOLVENT_STATIC: join(process.cwd(), "dist"),
      },
      encoding: "utf8",
      cwd: process.cwd(),
      timeout: 60_000,
    });
    expect(r.signal).toBeNull();
    expect(r.status).not.toBe(0);
    expect(`${r.stdout}\n${r.stderr}`).toContain("SOLVENT_SECRET");
  });
});

test.describe("installation: container image", () => {
  test.describe.configure({ mode: "serial" });

  test.beforeAll(async () => {
    test.setTimeout(15 * 60_000);
    const r = spawnSync("docker", ["build", "-t", IMAGE, ROOT], {
      encoding: "utf8",
      timeout: 14 * 60_000,
      maxBuffer: 64 * 1024 * 1024,
    });
    expect(r.status, `${r.stdout}\n${r.stderr}`).toBe(0);
  });

  test.afterAll(() => {
    for (const c of containers) sh("docker", ["rm", "-f", c]);
    for (const v of volumes) sh("docker", ["volume", "rm", "-f", v]);
  });

  /** Starts the image with only the secret and a fresh volume. */
  async function start(): Promise<{ name: string; base: string }> {
    const port = nextPort++;
    const name = `solvent-scenario-${port}-${Date.now()}`;
    const volume = `${name}-data`;
    volumes.push(volume);
    containers.push(name);
    const r = sh("docker", [
      "run",
      "-d",
      "--name",
      name,
      "-e",
      `SOLVENT_SECRET=${SECRET}`,
      "-v",
      `${volume}:/data`,
      "-p",
      `${port}:8000`,
      IMAGE,
    ]);
    expect(r.status, r.err).toBe(0);
    const base = `http://localhost:${port}`;
    expect(await waitUp(base), sh("docker", ["logs", name]).err).toBe(true);
    return { name, base };
  }

  /** Runs a shell script in a fresh container of the image, as its user. */
  function inImage(script: string, user?: string) {
    return sh("docker", [
      "run",
      "--rm",
      ...(user ? ["--user", user] : []),
      "--entrypoint",
      "sh",
      IMAGE,
      "-c",
      script,
    ]);
  }

  test("installation / Install with Docker / Start from the image", async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const { base } = await start();
    await page.goto(base);
    await expect(page.getByLabel("Username")).toBeVisible();
    await expect(page.getByLabel("Password", { exact: true })).toBeVisible();
  });

  test("installation / Install with Docker / First administrator from the container", async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const { name, base } = await start();
    const r = sh("docker", ["exec", name, "solvent", "admin"]);
    expect(r.status, r.err).toBe(0);
    const token = `${r.out}\n${r.err}`.match(LINK)?.[1];
    expect(token).toBeTruthy();
    await page.goto(`${base}/#/invite/${token}`);
    await expect(page.getByLabel("Username")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Create administrator" }),
    ).toBeVisible();
  });

  test("installation / The container protects itself / Not root", async () => {
    test.setTimeout(180_000);
    const { name } = await start();
    const r = sh("docker", [
      "exec",
      name,
      "sh",
      "-c",
      "grep '^Uid:' /proc/1/status",
    ]);
    expect(r.status, r.err).toBe(0);
    const ids = r.out.trim().split(/\s+/).slice(1);
    expect(ids.length).toBeGreaterThan(0);
    for (const id of ids) {
      expect(id).toMatch(/^\d+$/);
      expect(Number(id)).not.toBe(0);
    }
  });

  test("installation / The container protects itself / No setuid files", async () => {
    const r = inImage(
      "find / \\( -path /proc -o -path /sys -o -path /dev \\) -prune -o " +
        "-type f \\( -perm -4000 -o -perm -2000 \\) -print",
      "0",
    );
    expect(r.status, r.err).toBe(0);
    expect(r.out.trim()).toBe("");
  });

  test("installation / The container protects itself / Read-only except data", async () => {
    const r = inImage(
      [
        'test "$(id -u)" != 0 || echo ROOT',
        "test -d /app || echo NOAPP",
        "if touch /app/scenario-file 2>/dev/null; then echo APP_WRITABLE; fi",
        "touch /data/scenario-file && echo DATA_WRITABLE",
        'find / \\( -path /proc -o -path /sys -o -path /dev -o -path /data \\) -prune -o -user "$(id -u)" -print',
      ].join("; "),
    );
    expect(r.err).not.toContain("NOAPP");
    const lines = r.out.split("\n").map((l) => l.trim());
    expect(lines).not.toContain("ROOT");
    expect(lines).not.toContain("NOAPP");
    expect(lines).not.toContain("APP_WRITABLE");
    expect(lines).toContain("DATA_WRITABLE");
    // Nothing else is printed: no file outside the data folder is owned by
    // the Solvent user.
    expect(lines.filter((l) => l && l !== "DATA_WRITABLE")).toEqual([]);
  });

  test("installation / The container protects itself / One process", async () => {
    test.setTimeout(180_000);
    const { name } = await start();
    const r = sh("docker", ["top", name, "-o", "pid"]);
    expect(r.status, r.err).toBe(0);
    const lines = r.out.split("\n").filter((l) => l.trim() !== "");
    expect(lines.length - 1).toBe(1);
  });
});

test.describe("installation: TrueNAS app definition", () => {
  const FILE = join(ROOT, "truenas", "app.yaml");
  const BARE = { PATH: process.env.PATH, HOME: process.env.HOME };

  test("installation / Install through the TrueNAS screens / App definition asks for the secret only", async () => {
    const r = sh(
      "docker",
      ["compose", "-f", FILE, "config", "--format", "json"],
      { ...BARE, SOLVENT_SECRET: SECRET },
    );
    expect(r.status, r.err).toBe(0);
    const config = JSON.parse(r.out) as {
      services: Record<
        string,
        { volumes?: { target?: string }[]; environment?: object }
      >;
    };
    const services = Object.values(config.services);
    expect(services).toHaveLength(1);
    expect(services[0].volumes?.map((v) => v.target)).toContain("/data");
    // No variable other than the secret is required.
    const required = [
      ...readFileSync(FILE, "utf8").matchAll(/\$\{(\w+):?\?/g),
    ].map((m) => m[1]);
    expect(required.filter((n) => n !== "SOLVENT_SECRET")).toEqual([]);
  });

  test("installation / Install through the TrueNAS screens / App definition without a secret", async () => {
    const r = sh("docker", ["compose", "-f", FILE, "config"], BARE);
    expect(r.status).not.toBe(0);
    expect(r.err).toContain("SOLVENT_SECRET");
  });
});
