import { execFileSync, spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { STRONG, expect, invite, test } from "./fixtures";
import { asEarlierFile, asTypedAuthKey, type BackupDoc } from "./backup-files";
import {
  addHolding,
  downloadBackup,
  createVault,
  fillCreateForm,
  freshPage,
  lock,
  openAccount,
  signIn,
  uniqueName,
  goTo,
  closeAccount,
} from "./helpers";
import { KDF, opaqueLogins } from "./registration";

const NEW = "violet anchor hums beyond eleven calm rivers";
const WRONG = "this is definitely not the password 12345";
const JSON_HEADERS = {
  "Content-Type": "application/json",
  "X-Solvent-Request": "1",
};
const SECRET = "account-secret-padded-to-be-long-enough-for-the-minimum";

type Server = { base: string; db: string };
type Account = {
  id: string;
  username: string;
  authKey: string;
  cookie: string;
};

let nextPort = 8860;

/** Starts a server of its own, so that limits and database checks touch nothing else. */
async function withServer(body: (s: Server) => Promise<void>): Promise<void> {
  const port = nextPort++;
  const dir = mkdtempSync(join(tmpdir(), "solvent-account-"));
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
        SOLVENT_STATIC: join(process.cwd(), "dist"),
        SOLVENT_BASE_URL: base,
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

async function login(s: Server, username: string, authKey: string) {
  return fetch(`${s.base}/api/login`, {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify({ username, auth_key: authKey }),
  });
}

/** Registers an account with a known key and signs it in. */
async function newAccount(s: Server): Promise<Account> {
  const username = `acc${randomBytes(6).toString("hex")}`;
  const authKey = randomBytes(32).toString("base64");
  const id = `acc-${randomBytes(8).toString("hex")}`;
  const res = await fetch(`${s.base}/api/register`, {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify({
      username,
      token: inviteToken(s),
      account_id: id,
      salt: randomBytes(16).toString("base64"),
      auth_key: authKey,
      kdf: KDF,
      logins: opaqueLogins(),
      records: [],
    }),
  });
  expect(res.status).toBe(200);
  const signedIn = await login(s, username, authKey);
  expect(signedIn.status).toBe(200);
  const cookie = signedIn.headers.getSetCookie()[0].split(";")[0];
  return { id, username, authKey, cookie };
}

const wrongKey = () => randomBytes(32).toString("base64");

function changePassword(s: Server, a: Account, authKey: string) {
  return fetch(`${s.base}/api/account/password`, {
    method: "POST",
    headers: { ...JSON_HEADERS, Cookie: a.cookie },
    body: JSON.stringify({
      auth_key: authKey,
      new_auth_key: randomBytes(32).toString("base64"),
      new_salt: randomBytes(16).toString("base64"),
      new_kdf: KDF,
      logins: opaqueLogins(),
    }),
  });
}

function deleteAccount(s: Server, a: Account, authKey: string) {
  return fetch(`${s.base}/api/account`, {
    method: "DELETE",
    headers: { ...JSON_HEADERS, Cookie: a.cookie },
    body: JSON.stringify({ auth_key: authKey }),
  });
}

/** Runs Python against the server's database and prints what it returns. */
function sql(s: Server, code: string, ...argv: unknown[]): string {
  return execFileSync(
    "uv",
    [
      "run",
      "--project",
      "../server",
      "python",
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

test.describe("vault-access account", () => {
  test.setTimeout(180_000);

  test("vault-access / A new password is typed twice / Vault created with a repeated password", async ({
    page,
  }) => {
    await page.goto(invite());
    await fillCreateForm(page, {
      username: uniqueName(),
      password: STRONG,
      currency: "CHF",
    });
    await page
      .getByLabel("I understand that a lost password cannot be recovered")
      .check();
    await page.getByRole("button", { name: "Create vault" }).click();
    await expect(page.getByTestId("net-worth")).toBeVisible();
    await expect(page.getByTestId("holding")).toHaveCount(0);
  });

  test("vault-access / A new password is typed twice / Different passwords when creating a vault", async ({
    page,
  }) => {
    const link = invite();
    await page.goto(link);
    await fillCreateForm(page, {
      username: "anna",
      password: STRONG,
      currency: "CHF",
    });
    await page.getByLabel("Repeat password", { exact: true }).fill(NEW);
    await page
      .getByLabel("I understand that a lost password cannot be recovered")
      .check();
    await page.getByRole("button", { name: "Create vault" }).click();
    await expect(page.getByRole("alert")).toContainText(/not the same/i);
    await expect(page.getByTestId("net-worth")).toHaveCount(0);
    await expect(page.getByLabel("Username")).toHaveValue("anna");
    await expect(page.getByLabel("Main currency")).toHaveValue("CHF");
    // The invite link stays usable, and no vault named anna was made.
    await page.goto(link);
    await fillCreateForm(page, {
      username: "anna",
      password: STRONG,
      currency: "CHF",
    });
    await page
      .getByLabel("I understand that a lost password cannot be recovered")
      .check();
    await page.getByRole("button", { name: "Create vault" }).click();
    await expect(page.getByTestId("net-worth")).toBeVisible();
  });

  test("vault-access / A new password is typed twice / Different new passwords when changing", async ({
    page,
  }) => {
    const { username, password } = await createVault(page);
    const account = await openAccount(page);
    await account.getByLabel("Current password").fill(password);
    await account.getByLabel("New password", { exact: true }).fill(NEW);
    await account
      .getByLabel("Repeat new password", { exact: true })
      .fill(`${NEW} again`);
    await account.getByRole("button", { name: "Change password" }).click();
    await expect(account.getByRole("alert")).toContainText(/not the same/i);
    await expect(account.getByLabel("Current password")).toHaveValue(password);
    await closeAccount(page);
    await lock(page);
    await signIn(page, username, NEW);
    await expect(page.getByTestId("net-worth")).toHaveCount(0);
    await signIn(page, username, password);
    await expect(page.getByTestId("net-worth")).toBeVisible();
  });

  test("vault-access / A new password is typed twice / Password changed with a repeated password", async ({
    page,
  }) => {
    const { username } = await createVault(page);
    const password = STRONG;
    const account = await openAccount(page);
    await account.getByLabel("Current password").fill(password);
    await account.getByLabel("New password", { exact: true }).fill(NEW);
    await account.getByLabel("Repeat new password", { exact: true }).fill(NEW);
    await account.getByRole("button", { name: "Change password" }).click();
    await expect(page.getByRole("status")).toContainText("Password changed");
    await closeAccount(page);
    await lock(page);
    await signIn(page, username, NEW);
    await expect(page.getByTestId("net-worth")).toBeVisible();
  });

  test("vault-access / A new password is typed twice / Signing in asks once", async ({
    page,
  }) => {
    await createVault(page);
    await lock(page);
    await expect(page.getByLabel("Password", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Repeat password")).toHaveCount(0);
  });

  test("vault-access / Changing the password / Password changed", async ({
    page,
  }) => {
    const { username, password } = await createVault(page);
    await addHolding(page, "Zurich savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    const account = await openAccount(page);
    await account.getByLabel("Current password").fill(password);
    await account.getByLabel("New password", { exact: true }).fill(NEW);
    await account.getByLabel("Repeat new password", { exact: true }).fill(NEW);
    await account.getByRole("button", { name: "Change password" }).click();
    await expect(page.getByRole("status")).toContainText("Password changed");
    await closeAccount(page);
    await expect(page.getByTestId("net-worth")).toBeVisible();
    await lock(page);
    await signIn(page, username, NEW);
    await goTo(page, "Holdings");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await expect(page.getByTestId("holding")).toContainText("Zurich savings");
    await lock(page);
    await signIn(page, username, password);
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page.getByTestId("net-worth")).toHaveCount(0);
  });

  test("vault-access / Changing the password / Wrong current password", async ({
    page,
  }) => {
    const { username, password } = await createVault(page);
    const account = await openAccount(page);
    await account.getByLabel("Current password").fill(WRONG);
    await account.getByLabel("New password", { exact: true }).fill(NEW);
    await account.getByLabel("Repeat new password", { exact: true }).fill(NEW);
    await account.getByRole("button", { name: "Change password" }).click();
    await expect(page.getByRole("alert")).toContainText(
      "current password is wrong",
    );
    await closeAccount(page);
    await lock(page);
    await signIn(page, username, password);
    await expect(page.getByTestId("net-worth")).toBeVisible();
  });

  test("vault-access / Changing the password / Weak new password", async ({
    page,
  }) => {
    const { username, password } = await createVault(page);
    const account = await openAccount(page);
    await account.getByLabel("Current password").fill(password);
    await account
      .getByLabel("New password", { exact: true })
      .fill("passwordpassword");
    await account
      .getByLabel("Repeat new password", { exact: true })
      .fill("passwordpassword");
    await account.getByRole("button", { name: "Change password" }).click();
    await expect(page.getByRole("alert")).toContainText("too easy to guess");
    await closeAccount(page);
    await lock(page);
    await signIn(page, username, "passwordpassword");
    await expect(page.getByTestId("net-worth")).toHaveCount(0);
    await signIn(page, username, password);
    await expect(page.getByTestId("net-worth")).toBeVisible();
  });

  test("vault-access / Changing the password / Other sign-ins end", async ({
    page,
    browser,
    baseURL,
  }) => {
    const { username, password } = await createVault(page);
    const other = await freshPage(browser, baseURL);
    await other.goto("/");
    await signIn(other, username, password);
    await expect(other.getByTestId("net-worth")).toBeVisible();
    expect((await other.request.get("/api/records")).status()).toBe(200);

    const account = await openAccount(page);
    await account.getByLabel("Current password").fill(password);
    await account.getByLabel("New password", { exact: true }).fill(NEW);
    await account.getByLabel("Repeat new password", { exact: true }).fill(NEW);
    await account.getByRole("button", { name: "Change password" }).click();
    await expect(page.getByRole("status")).toContainText("Password changed");

    expect((await other.request.get("/api/records")).status()).toBe(401);
    expect((await page.request.get("/api/records")).status()).toBe(200);
    await other.context().close();
  });

  test("vault-access / Changing the password / Current sign-in gets a new token", async () => {
    await withServer(async (s) => {
      const a = await newAccount(s);
      const res = await changePassword(s, a, a.authKey);
      expect(res.status).toBe(200);
      const fresh = res.headers.getSetCookie()[0].split(";")[0];
      expect(fresh).not.toBe(a.cookie);
      const records = (cookie: string) =>
        fetch(`${s.base}/api/records`, { headers: { Cookie: cookie } });
      expect((await records(a.cookie)).status).toBe(401);
      expect((await records(fresh)).status).toBe(200);
    });
  });

  test("vault-access / Changing the password / Replaced sign-in", async () => {
    await withServer(async (s) => {
      const first = await newAccount(s);
      const second = await newAccount(s);
      // The tab has the first vault open, but the browser now presents the second sign-in.
      const res = await fetch(`${s.base}/api/account/password`, {
        method: "POST",
        headers: {
          ...JSON_HEADERS,
          Cookie: second.cookie,
          "X-Solvent-Account": first.id,
        },
        body: JSON.stringify({
          auth_key: first.authKey,
          new_auth_key: randomBytes(32).toString("base64"),
          new_salt: randomBytes(16).toString("base64"),
          new_kdf: KDF,
          logins: opaqueLogins(),
        }),
      });
      expect(res.status).toBe(409);
      expect((await login(s, first.username, first.authKey)).status).toBe(200);
      expect((await login(s, second.username, second.authKey)).status).toBe(
        200,
      );
    });
  });

  test("vault-access / Changing the password / Wrong current passwords are limited", async () => {
    await withServer(async (s) => {
      const a = await newAccount(s);
      for (let i = 0; i < 10; i++)
        expect((await changePassword(s, a, wrongKey())).status).toBe(403);
      expect((await changePassword(s, a, a.authKey)).status).toBe(429);
      age(s, 901);
      expect((await login(s, a.username, a.authKey)).status).toBe(200);
    });
  });

  test("vault-access / Changing the password / Key not wrapped again", async ({
    page,
  }) => {
    const { username, password } = await createVault(page);
    await addHolding(page, "Zurich savings", "1000");
    const stored = (await (await page.request.get("/api/account")).json())
      .logins as unknown;
    // The browser sends the right current password but the keys as stored.
    let status = 0;
    await page.route("**/api/account/password", async (route) => {
      const sent = route.request().postDataJSON();
      const res = await route.fetch({
        postData: JSON.stringify({ ...sent, logins: stored }),
      });
      status = res.status();
      await route.fulfill({ response: res });
    });
    const account = await openAccount(page);
    await account.getByLabel("Current password").fill(password);
    await account.getByLabel("New password", { exact: true }).fill(NEW);
    await account.getByLabel("Repeat new password", { exact: true }).fill(NEW);
    await account.getByRole("button", { name: "Change password" }).click();
    await expect(page.getByRole("alert")).toBeVisible();
    expect(status).toBe(400);
    await page.unroute("**/api/account/password");
    await closeAccount(page);
    await lock(page);
    await signIn(page, username, NEW);
    await expect(page.getByTestId("net-worth")).toHaveCount(0);
    await signIn(page, username, password);
    await goTo(page, "Holdings");
    await expect(page.getByTestId("holding")).toContainText("Zurich savings");
  });

  test("vault-access / Changing the password / Passwords stay in the browser", async ({
    page,
  }) => {
    const sent: string[] = [];
    page.on("request", (r) => {
      sent.push(
        r.url(),
        JSON.stringify(r.headers()),
        r.postDataBuffer()?.toString("latin1") ?? "",
      );
    });
    const { password } = await createVault(page);
    const account = await openAccount(page);
    await account.getByLabel("Current password").fill(password);
    await account.getByLabel("New password", { exact: true }).fill(NEW);
    await account.getByLabel("Repeat new password", { exact: true }).fill(NEW);
    await account.getByRole("button", { name: "Change password" }).click();
    await expect(page.getByRole("status")).toContainText("Password changed");
    const all = sent.join("\n");
    for (const secret of [password, NEW]) {
      expect(all).not.toContain(secret);
      expect(all).not.toContain(encodeURIComponent(secret));
    }
  });

  test("vault-access / Deleting the account / Account deleted", async ({
    page,
  }) => {
    await withServer(async (s) => {
      const username = `del${randomBytes(6).toString("hex")}`;
      await createVault(page, {
        username,
        password: STRONG,
        link: `${s.base}/#/invite/${inviteToken(s)}`,
      });
      await addHolding(page, "Zurich savings", "1000");
      await expect(page.getByTestId("holding")).toHaveCount(1);
      expect(
        sql(
          s,
          `print(c.execute("select count(*) from records").fetchone()[0])`,
        ),
      ).not.toBe("0");
      const account = await openAccount(page);
      await account.getByRole("button", { name: "Delete account" }).click();
      await account.getByLabel("Password", { exact: true }).fill(STRONG);
      await account
        .getByRole("button", { name: "Confirm delete account" })
        .click();
      await expect(
        page.getByRole("button", { name: "Open vault" }),
      ).toBeVisible();
      await signIn(page, username, STRONG);
      await expect(page.getByRole("alert")).toBeVisible();
      await expect(page.getByTestId("net-worth")).toHaveCount(0);
      expect(
        sql(
          s,
          `print(c.execute("select (select count(*) from accounts where username=?), (select count(*) from records), (select count(*) from sessions)", (args[0],)).fetchone())`,
          username,
        ),
      ).toBe("(0, 0, 0)");
    });
  });

  test("vault-access / Deleting the account / Not confirmed", async ({
    page,
  }) => {
    const { username, password } = await createVault(page);
    const account = await openAccount(page);
    await account.getByRole("button", { name: "Delete account" }).click();
    await account.getByRole("button", { name: "Cancel" }).click();
    await closeAccount(page);
    await expect(page.getByTestId("net-worth")).toBeVisible();
    await lock(page);
    await signIn(page, username, password);
    await expect(page.getByTestId("net-worth")).toBeVisible();
  });

  test("vault-access / Deleting the account / Wrong password", async ({
    page,
  }) => {
    const { username, password } = await createVault(page);
    await addHolding(page, "Zurich savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    const account = await openAccount(page);
    await account.getByRole("button", { name: "Delete account" }).click();
    await account.getByLabel("Password", { exact: true }).fill(WRONG);
    await account
      .getByRole("button", { name: "Confirm delete account" })
      .click();
    await expect(page.getByRole("alert")).toContainText("password is wrong");
    await account.getByRole("button", { name: "Cancel" }).click();
    await closeAccount(page);
    await lock(page);
    await signIn(page, username, password);
    await goTo(page, "Holdings");
    await expect(page.getByTestId("holding")).toContainText("Zurich savings");
  });

  test("vault-access / Deleting the account / Other sign-ins end", async ({
    page,
    browser,
    baseURL,
  }) => {
    const { username, password } = await createVault(page);
    const other = await freshPage(browser, baseURL);
    await other.goto("/");
    await signIn(other, username, password);
    await expect(other.getByTestId("net-worth")).toBeVisible();
    expect((await other.request.get("/api/records")).status()).toBe(200);

    const account = await openAccount(page);
    await account.getByRole("button", { name: "Delete account" }).click();
    await account.getByLabel("Password", { exact: true }).fill(password);
    await account
      .getByRole("button", { name: "Confirm delete account" })
      .click();
    await expect(
      page.getByRole("button", { name: "Open vault" }),
    ).toBeVisible();

    expect((await other.request.get("/api/records")).status()).toBe(401);
    await other.context().close();
  });

  test("vault-access / Deleting the account / Wrong passwords are limited", async () => {
    await withServer(async (s) => {
      const a = await newAccount(s);
      for (let i = 0; i < 10; i++)
        expect((await deleteAccount(s, a, wrongKey())).status).toBe(403);
      expect((await deleteAccount(s, a, a.authKey)).status).toBe(429);
      expect(
        sql(
          s,
          `print(c.execute("select count(*) from accounts where username=?", (args[0],)).fetchone()[0])`,
          a.username,
        ),
      ).toBe("1");
    });
  });

  const CURRENT_KDF = { v: 2, m: 65536, t: 3, p: 1 };

  test("vault-access / Recorded password protection / Settings recorded", async ({
    page,
  }) => {
    const { username } = await createVault(page);
    const account = await (await page.request.get("/api/account")).json();
    expect(account.kdf).toEqual(CURRENT_KDF);
    const lookup = await page.request.post("/api/salt", {
      headers: { "X-Solvent-Request": "1" },
      data: { username },
    });
    expect((await lookup.json()).kdf).toEqual(CURRENT_KDF);
  });

  test("vault-access / Recorded password protection / Weaker settings", async ({
    page,
  }) => {
    const { username, password } = await createVault(page);
    await addHolding(page, "Zurich savings", "1000");
    await lock(page);
    // The lookup names a weaker protection than a new vault uses.
    await page.route("**/api/salt**", async (route) => {
      const res = await route.fetch();
      const body = await res.json();
      await route.fulfill({
        response: res,
        json: { ...body, kdf: { ...body.kdf, m: 8192, t: 1 } },
      });
    });
    await signIn(page, username, password);
    await expect(page.getByRole("alert")).toContainText("too weak");
    await expect(page.getByTestId("net-worth")).toHaveCount(0);
    expect((await page.request.get("/api/records")).status()).toBe(401);
    await page.unroute("**/api/salt**");
  });

  test("vault-access / Recorded password protection / New password uses current settings", async ({
    page,
  }) => {
    const { username, password } = await createVault(page);
    await addHolding(page, "Zurich savings", "1000");
    const account = await openAccount(page);
    await account.getByLabel("Current password").fill(password);
    await account.getByLabel("New password", { exact: true }).fill(NEW);
    await account.getByLabel("Repeat new password", { exact: true }).fill(NEW);
    await account.getByRole("button", { name: "Change password" }).click();
    await expect(page.getByRole("status")).toContainText("Password changed");
    await closeAccount(page);
    expect((await (await page.request.get("/api/account")).json()).kdf).toEqual(
      CURRENT_KDF,
    );
    await lock(page);
    await signIn(page, username, NEW);
    await goTo(page, "Holdings");
    await expect(page.getByTestId("holding")).toContainText("Zurich savings");
  });

  test("vault-access / Ways to sign in / One way for a new vault", async ({
    page,
  }) => {
    const { username, password } = await createVault(page);
    await addHolding(page, "Zurich savings", "1000");
    const account = await (await page.request.get("/api/account")).json();
    expect(account.logins).toHaveLength(1);
    const [login] = account.logins;
    expect(login.type).toBe("password");
    expect(login.public_key.length).toBeGreaterThan(0);
    expect(login.vault_key.length).toBeGreaterThan(0);
    await lock(page);
    await signIn(page, username, password);
    await goTo(page, "Holdings");
    await expect(page.getByTestId("holding")).toContainText("Zurich savings");
  });

  test("vault-access / Ways to sign in / Changed password keeps the vault", async ({
    page,
  }) => {
    const { username, password } = await createVault(page);
    await addHolding(page, "Zurich savings", "1000");
    const before = (await (await page.request.get("/api/account")).json())
      .logins;
    const account = await openAccount(page);
    await account.getByLabel("Current password").fill(password);
    await account.getByLabel("New password", { exact: true }).fill(NEW);
    await account.getByLabel("Repeat new password", { exact: true }).fill(NEW);
    await account.getByRole("button", { name: "Change password" }).click();
    await expect(page.getByRole("status")).toContainText("Password changed");
    await closeAccount(page);
    await lock(page);
    await signIn(page, username, NEW);
    await goTo(page, "Holdings");
    await expect(page.getByTestId("holding")).toContainText("Zurich savings");
    const after = (await (await page.request.get("/api/account")).json())
      .logins;
    expect(after).toHaveLength(1);
    expect(after[0].public_key).toBe(before[0].public_key);
  });

  test("vault-access / Existing vaults are converted / Earlier vault", async ({
    browser,
  }) => {
    await withServer(async (s) => {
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
      const page = await freshPage(browser, s.base);
      const { username, password } = await createVault(page, { link });
      await addHolding(page, "Zurich savings", "1000");
      await expect(page.getByTestId("holding")).toHaveCount(1);
      const doc: BackupDoc = JSON.parse(
        (await downloadBackup(page)).toString("utf8"),
      );
      await lock(page);
      // Turn the account into one that an earlier version made: no settings,
      // no ways to sign in, the data key wrapped by the password.
      const earlier = await asEarlierFile(doc, password);
      sql(
        s,
        `c.execute("update accounts set wrapped_key=?, kdf=NULL, logins=NULL where username=?", (args[0], args[1]))`,
        earlier.wrapped_key,
        username,
      );
      expect(
        sql(
          s,
          `print(c.execute("select count(*) from accounts where kdf is null and logins is null").fetchone()[0])`,
        ),
      ).toBe("1");

      await signIn(page, username, password);
      await expect(page.getByTestId("net-worth")).toBeVisible();
      await goTo(page, "Holdings");
      await expect(page.getByTestId("holding")).toContainText("Zurich savings");
      // The conversion runs after the vault opens.
      await expect
        .poll(async () => {
          const a = await (await page.request.get("/api/account")).json();
          return { kdf: a.kdf, logins: a.logins?.length };
        })
        .toEqual({ kdf: CURRENT_KDF, logins: 1 });

      await lock(page);
      await signIn(page, username, password);
      await goTo(page, "Holdings");
      await expect(page.getByTestId("holding")).toContainText("Zurich savings");
      await page.context().close();
    });
  });

  test("vault-access / Existing vaults are converted / Earlier vault with a password written with separate marks", async ({
    browser,
  }) => {
    await withServer(async (s) => {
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
      const page = await freshPage(browser, s.base);
      // "ü" as "u" and a separate combining diaeresis.
      const apart = "copper lantern drifts past seven quiet mu\u0308de harbors";
      expect(apart.normalize("NFC")).not.toBe(apart);
      const { username } = await createVault(page, { link, password: apart });
      await addHolding(page, "Zurich savings", "1000");
      await expect(page.getByTestId("holding")).toHaveCount(1);
      const doc: BackupDoc = JSON.parse(
        (await downloadBackup(page)).toString("utf8"),
      );
      await lock(page);
      // An earlier version derived the key from the password as typed.
      const earlier = await asEarlierFile(doc, apart, true);
      sql(
        s,
        `from argon2 import PasswordHasher\nc.execute("update accounts set wrapped_key=?, auth_hash=?, kdf=NULL, logins=NULL where username=?", (args[0], PasswordHasher().hash(args[1]), args[2]))`,
        earlier.wrapped_key,
        await asTypedAuthKey(doc, apart),
        username,
      );

      await signIn(page, username, WRONG);
      const wrongAlert = page.getByRole("alert");
      await expect(wrongAlert).toBeVisible();
      const wrongMessage = (await wrongAlert.innerText()).trim();
      await page.reload();

      await signIn(page, username, apart);
      await expect(page.getByRole("alert")).toBeVisible();
      expect((await page.getByRole("alert").innerText()).trim()).toBe(
        wrongMessage,
      );
      await expect(page.getByTestId("net-worth")).toHaveCount(0);
      expect((await page.request.get("/api/records")).status()).toBe(401);
      await page.context().close();
    });
  });
});
