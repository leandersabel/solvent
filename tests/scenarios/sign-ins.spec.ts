import { execFileSync, spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { PORT } from "../../web/playwright.config";
import { expect, invite, test } from "./fixtures";
import {
  addHolding,
  createVault,
  freshPage,
  goTo,
  lock,
  openAccount,
  signIn,
  updateAll,
} from "./helpers";
import { KDF, opaqueLogins } from "./registration";

/*
 * Assumed interface: the open sign-ins of an account are GET /api/sessions,
 * answered with {"sessions":[{"id","began_at","current"}]}. POST
 * /api/sessions/end with {"auth_key","id"} ends one of them, with
 * {"auth_key","all":true} all of them including the current one. A wrong
 * password gives 403 {"error":"wrong_password"}, too many wrong ones 429.
 * Settings has a section "Sign-ins" with a row "session-row" for each open
 * sign-in (its text includes the time it began; the text of the current one
 * includes "This sign-in"), each with a button "End", and a button "End all
 * sign-ins". Both open a form with the field "Password" and the buttons
 * "Confirm end sign-in" and "Cancel". A wrong password shows a role alert
 * containing "password is wrong".
 */

const JSON_HEADERS = {
  "Content-Type": "application/json",
  "X-Solvent-Request": "1",
};
const WRONG = "this is definitely not the password 12345";
const SECRET = "sign-ins-secret-padded-to-be-long-enough-for-the-minimum";
const BASE = `http://localhost:${PORT}`;

type Account = { username: string; authKey: string; cookie: string };

let nextPort = 8900;

/** Starts a server of its own, so that limits touch nothing else. */
async function withServer(
  body: (base: string, token: () => string) => Promise<void>,
) {
  const port = nextPort++;
  const dir = mkdtempSync(join(tmpdir(), "solvent-signins-"));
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
          headers: JSON_HEADERS,
          body: JSON.stringify({ username: "x" }),
        });
        up = true;
      } catch {
        await new Promise((r) => setTimeout(r, 500));
      }
    }
    expect(up).toBe(true);
    const token = () =>
      execFileSync(
        "uv",
        ["run", "--project", "../server", "solvent", "invite"],
        {
          env: {
            ...process.env,
            SOLVENT_DB: db,
            SOLVENT_SECRET: SECRET,
            SOLVENT_BASE_URL: base,
          },
          encoding: "utf8",
        },
      )
        .trim()
        .split("/")
        .pop()!;
    await body(base, token);
  } finally {
    process.kill(-child.pid!, "SIGTERM");
  }
}

/** A fresh invite token of the shared scenario server. */
const serverInvite = () => invite().split("/").pop()!;

const login = (base: string, a: { username: string; authKey: string }) =>
  fetch(`${base}/api/login`, {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify({ username: a.username, auth_key: a.authKey }),
  });

const cookieOf = (res: Response) => res.headers.getSetCookie()[0].split(";")[0];

/** Registers an account with a known key and signs it in. */
async function register(base: string, token: string): Promise<Account> {
  const username = `sgn${randomBytes(6).toString("hex")}`;
  const authKey = randomBytes(32).toString("base64");
  const res = await fetch(`${base}/api/register`, {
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
      records: [],
    }),
  });
  expect(res.status).toBe(200);
  const signedIn = await login(base, { username, authKey });
  expect(signedIn.status).toBe(200);
  return { username, authKey, cookie: cookieOf(signedIn) };
}

/** A further sign-in of the same account, as another browser would make. */
async function signInAgain(base: string, a: Account): Promise<string> {
  const res = await login(base, a);
  expect(res.status).toBe(200);
  return cookieOf(res);
}

const records = (base: string, cookie: string) =>
  fetch(`${base}/api/records`, { headers: { Cookie: cookie } });

type Listed = { id: string; began_at: unknown; current: boolean };

async function listed(base: string, cookie: string): Promise<Listed[]> {
  const res = await fetch(`${base}/api/sessions`, {
    headers: { Cookie: cookie },
  });
  expect(res.status).toBe(200);
  return (await res.json()).sessions;
}

function endSessions(
  base: string,
  cookie: string,
  body: Record<string, unknown>,
) {
  return fetch(`${base}/api/sessions/end`, {
    method: "POST",
    headers: { ...JSON_HEADERS, Cookie: cookie },
    body: JSON.stringify(body),
  });
}

const wrongKey = () => randomBytes(32).toString("base64");

/** A vault through the UI, and a second browser signed in to it. */
async function twoBrowsers(
  page: Page,
  browser: Parameters<typeof freshPage>[0],
  baseURL: string | undefined,
) {
  const { username, password } = await createVault(page);
  const other = await freshPage(browser, baseURL);
  await other.goto("/");
  await signIn(other, username, password);
  await expect(other.getByTestId("net-worth")).toBeVisible();
  return { username, password, other };
}

const rows = (page: Page) => page.getByTestId("session-row");
const otherRow = (page: Page) =>
  rows(page).filter({ hasNotText: "This sign-in" });
const status = async (page: Page) =>
  (
    await page.request.get("/api/records", { failOnStatusCode: false })
  ).status();

async function confirmEnd(page: Page, password: string) {
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Confirm end sign-in" }).click();
}

test.describe("vault-access sign-ins", () => {
  test("vault-access / Open sign-ins are listed / Two sign-ins", async ({
    page,
    browser,
    baseURL,
  }) => {
    const { other } = await twoBrowsers(page, browser, baseURL);
    await openAccount(page);
    await expect(rows(page)).toHaveCount(2);
    await expect(rows(page).filter({ hasText: "This sign-in" })).toHaveCount(1);
    for (const row of await rows(page).all())
      expect((await row.innerText()).match(/\d/)).not.toBeNull();
    await other.context().close();
  });

  test("vault-access / Open sign-ins are listed / Nothing names a device", async () => {
    const a = await register(BASE, serverInvite());
    const second = await signInAgain(BASE, a);
    const sessions = await listed(BASE, a.cookie);
    expect(sessions).toHaveLength(2);
    for (const s of sessions) {
      expect(Object.keys(s).sort()).toEqual(["began_at", "current", "id"]);
      expect(typeof s.id).toBe("string");
      expect(typeof s.current).toBe("boolean");
      expect(s.began_at).toBeTruthy();
    }
    expect(sessions.filter((s) => s.current)).toHaveLength(1);
    expect((await listed(BASE, second)).filter((s) => s.current)).toHaveLength(
      1,
    );
  });

  test("vault-access / Open sign-ins are listed / Ended sign-in not listed", async ({
    page,
    browser,
    baseURL,
  }) => {
    const { other } = await twoBrowsers(page, browser, baseURL);
    await lock(other);
    await other.context().close();
    await openAccount(page);
    await expect(rows(page)).toHaveCount(1);
  });

  test("vault-access / Ending sign-ins / End one sign-in", async ({
    page,
    browser,
    baseURL,
  }) => {
    const { password, other } = await twoBrowsers(page, browser, baseURL);
    const settings = await openAccount(page);
    await expect(rows(page)).toHaveCount(2);
    await otherRow(page).getByRole("button", { name: "End" }).click();
    await confirmEnd(page, password);
    await expect(rows(page)).toHaveCount(1);
    await expect(settings).toBeVisible();
    expect(await status(page)).toBe(200);
    expect(await status(other)).toBe(401);
    await other.context().close();
  });

  test("vault-access / Ending sign-ins / End all sign-ins", async ({
    page,
    browser,
    baseURL,
  }) => {
    const { username, password, other } = await twoBrowsers(
      page,
      browser,
      baseURL,
    );
    await openAccount(page);
    await page.getByRole("button", { name: "End all sign-ins" }).click();
    await confirmEnd(page, password);
    await expect(
      page.getByRole("button", { name: "Open vault" }),
    ).toBeVisible();
    expect(await status(page)).toBe(401);
    expect(await status(other)).toBe(401);
    await signIn(page, username, password);
    await expect(page.getByTestId("net-worth")).toBeVisible();
    await other.context().close();
  });

  test("vault-access / Ending sign-ins / End the current sign-in", async ({
    page,
    browser,
    baseURL,
  }) => {
    const { password, other } = await twoBrowsers(page, browser, baseURL);
    await openAccount(page);
    await rows(page)
      .filter({ hasText: "This sign-in" })
      .getByRole("button", { name: "End" })
      .click();
    await confirmEnd(page, password);
    await expect(
      page.getByRole("button", { name: "Open vault" }),
    ).toBeVisible();
    expect(await status(other)).toBe(200);
    await other.context().close();
  });

  test("vault-access / Ending sign-ins / Ended sign-in locks on its next contact", async ({
    page,
    browser,
    baseURL,
  }) => {
    const { username, password } = await createVault(page);
    await addHolding(page, "Ended holding", "1618");
    const other = await freshPage(browser, baseURL);
    await other.goto("/");
    await signIn(other, username, password);
    await expect(other.getByTestId("net-worth")).toBeVisible();
    await expect(other.getByTestId("holding")).toHaveCount(0);
    await goTo(other, "Holdings");
    await expect(other.getByTestId("holding")).toContainText("Ended holding");
    await openAccount(page);
    await otherRow(page).getByRole("button", { name: "End" }).click();
    await confirmEnd(page, password);
    await expect(rows(page)).toHaveCount(1);
    await updateAll(other, { "Ended holding": "1700" });
    await expect(
      other.getByRole("button", { name: "Open vault" }),
    ).toBeVisible();
    await expect(other.getByTestId("net-worth")).toHaveCount(0);
    const text = await other.evaluate(() => document.body.innerText);
    for (const secret of ["Ended holding", "1618", "1700"])
      expect(text).not.toContain(secret);
    await other.context().close();
  });

  test("vault-access / Ending sign-ins / Wrong password", async ({
    page,
    browser,
    baseURL,
  }) => {
    const { other } = await twoBrowsers(page, browser, baseURL);
    await openAccount(page);
    await otherRow(page).getByRole("button", { name: "End" }).click();
    await confirmEnd(page, WRONG);
    await expect(page.getByRole("alert")).toContainText("password is wrong");
    expect(await status(page)).toBe(200);
    expect(await status(other)).toBe(200);
    await other.context().close();
  });

  test("vault-access / Ending sign-ins / Not confirmed", async ({
    page,
    browser,
    baseURL,
  }) => {
    const { other } = await twoBrowsers(page, browser, baseURL);
    await openAccount(page);
    await otherRow(page).getByRole("button", { name: "End" }).click();
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(rows(page)).toHaveCount(2);
    expect(await status(page)).toBe(200);
    expect(await status(other)).toBe(200);
    await other.context().close();
  });

  test("vault-access / Ending sign-ins / Wrong passwords are limited", async () => {
    await withServer(async (base, token) => {
      const a = await register(base, token());
      for (let i = 0; i < 10; i++)
        expect(
          (
            await endSessions(base, a.cookie, {
              auth_key: wrongKey(),
              all: true,
            })
          ).status,
        ).toBe(403);
      expect(
        (await endSessions(base, a.cookie, { auth_key: a.authKey, all: true }))
          .status,
      ).toBe(429);
      expect((await records(base, a.cookie)).status).toBe(200);
    });
  });

  test("vault-access / Ending sign-ins / Another account's sign-in", async () => {
    const a = await register(BASE, serverInvite());
    const b = await register(BASE, serverInvite());
    const theirs = (await listed(BASE, b.cookie))[0].id;
    await endSessions(BASE, a.cookie, { auth_key: a.authKey, id: theirs });
    expect((await records(BASE, b.cookie)).status).toBe(200);
    expect((await records(BASE, a.cookie)).status).toBe(200);
  });

  test("vault-access / Ending sign-ins / Password stays in the browser", async ({
    page,
    browser,
    baseURL,
  }) => {
    const { password, other } = await twoBrowsers(page, browser, baseURL);
    const sent: string[] = [];
    page.on("request", (r) =>
      sent.push(`${r.url()}\n${r.postDataBuffer()?.toString("latin1") ?? ""}`),
    );
    await openAccount(page);
    await otherRow(page).getByRole("button", { name: "End" }).click();
    const done = page.waitForResponse("**/api/sessions/end");
    await confirmEnd(page, password);
    expect((await done).status()).toBe(200);
    expect(sent.some((s) => s.includes("/api/sessions/end"))).toBe(true);
    for (const s of sent) {
      expect(s).not.toContain(password);
      expect(s).not.toContain(encodeURIComponent(password));
      expect(s).not.toContain(Buffer.from(password).toString("base64"));
    }
    await other.context().close();
  });
});
