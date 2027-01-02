import { execFileSync, spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { STRONG, expect, test } from "./fixtures";
import { KDF } from "./registration";
import {
  addHolding,
  createVault,
  freshPage,
  goTo,
  lock,
  signIn,
  uniqueName,
} from "./helpers";

/*
 * Every test runs against a server of its own, because whether an
 * administrator exists is a property of the whole installation.
 *
 * Assumed interface: `solvent admin` prints the first administrator's invite
 * link (`<base>/#/invite/<token>`), or no link and a message containing
 * "administrator exists" with a non-zero exit. The administrator invite page
 * has the fields "Username" and "Password" and a button "Create administrator".
 * The administration screen is testid "admin-screen"; in it the button
 * "invite-create", the new link in "invite-link", open invites as "invite-row"
 * (text includes the expiry) each with a button "invite-revoke". The button
 * "invite-create-admin" creates an administrator invite (link in
 * "invite-link"); the text of its row includes "administrator". Accounts are
 * rows "account-row" (text includes the username), each with a button
 * "account-remove" that opens a confirmation with the buttons "Confirm remove"
 * and "Cancel". Refusals appear in role alert; the last-administrator refusal
 * contains "last administrator". The API: POST /api/invites {"kind":"admin"},
 * GET /api/accounts, DELETE /api/accounts/<id>. In each "account-row" a
 * button "End all sign-ins" opens a confirmation with the buttons "Confirm end
 * sign-ins" and "Cancel"; DELETE /api/accounts/<id>/sessions ends all sign-ins
 * of an account (administrators only, 403 otherwise). The rows of GET
 * /api/accounts stay {id, username, role}.
 */

const JSON_HEADERS = {
  "Content-Type": "application/json",
  "X-Solvent-Request": "1",
};
const SECRET = "administration-secret-padded-to-be-long-enough-for-the-minimum";
const NEW = "violet anchor hums beyond eleven calm rivers";
const WRONG = "this is definitely not the password 12345";
const UV = ["run", "--project", "../server", "solvent"];

type Server = { base: string; db: string; dir: string; output: () => string };

let nextPort = 8820;

async function withServer(body: (s: Server) => Promise<void>): Promise<void> {
  const port = nextPort++;
  const dir = mkdtempSync(join(tmpdir(), "solvent-admin-"));
  const base = `http://localhost:${port}`;
  const db = join(dir, "solvent.db");
  const child = spawn("uv", [...UV, "serve"], {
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

function cli(s: Server, command: string) {
  const r = spawnSync("uv", [...UV, command], {
    env: {
      ...process.env,
      SOLVENT_DB: s.db,
      SOLVENT_SECRET: SECRET,
      SOLVENT_BASE_URL: s.base,
    },
    encoding: "utf8",
  });
  return { status: r.status, text: `${r.stdout}\n${r.stderr}` };
}

const LINK = /\S*#\/invite\/\S+/;

function adminLink(s: Server): string {
  const r = cli(s, "admin");
  expect(r.status).toBe(0);
  return r.text.match(LINK)![0];
}

function userLink(s: Server): string {
  return cli(s, "invite").text.match(LINK)![0];
}

const tokenOf = (link: string) => link.split("/").pop()!;

async function createAdmin(
  s: Server,
  page: Page,
  username = uniqueName("boss"),
  password = STRONG,
): Promise<{ username: string; password: string }> {
  await page.goto(adminLink(s));
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Repeat password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Create administrator" }).click();
  await expect(page.getByTestId("admin-screen")).toBeVisible();
  return { username, password };
}

/** Creates an invite on the administration screen and returns its link. */
async function createInvite(page: Page): Promise<string> {
  await page.getByTestId("invite-create").click();
  const shown = page.getByTestId("invite-link");
  await expect(shown).toBeVisible();
  const text = (await shown.innerText()) || (await shown.inputValue());
  return text.match(LINK)![0];
}

/** Creates an administrator invite on the administration screen. */
async function createAdminInvite(page: Page): Promise<string> {
  await page.getByTestId("invite-create-admin").click();
  const shown = page.getByTestId("invite-link");
  await expect(shown).toBeVisible();
  const text = (await shown.innerText()) || (await shown.inputValue());
  return text.match(LINK)![0];
}

/** Locks and signs in again, so that the screen shows the current state. */
async function reopen(page: Page, username: string, password: string) {
  await lock(page);
  await signIn(page, username, password);
  await expect(page.getByTestId("admin-screen")).toBeVisible();
}

/** Fills the password change on the administration screen and submits it. */
async function changeAdminPassword(page: Page, current: string, next: string) {
  const screen = page.getByTestId("admin-screen");
  await screen.getByLabel("Current password").fill(current);
  await screen.getByLabel("New password", { exact: true }).fill(next);
  await screen.getByLabel("Repeat new password", { exact: true }).fill(next);
  await screen.getByRole("button", { name: "Change password" }).click();
}

function accountRow(page: Page, username: string) {
  return page.getByTestId("account-row").filter({ hasText: username });
}

async function removeAccount(page: Page, username: string, confirm: boolean) {
  await accountRow(page, username).getByTestId("account-remove").click();
  await page
    .getByRole("button", { name: confirm ? "Confirm remove" : "Cancel" })
    .click();
}

/** The sign-in of a browser that holds nothing, true when the vault opens. */
async function canSignIn(
  s: Server,
  browser: Parameters<typeof freshPage>[0],
  username: string,
  password: string,
  expectIn: string,
): Promise<boolean> {
  const p = await freshPage(browser, s.base);
  await p.goto(s.base);
  await signIn(p, username, password);
  const ok = await p
    .getByTestId(expectIn)
    .waitFor({ timeout: 5000 })
    .then(
      () => true,
      () => false,
    );
  await p.context().close();
  return ok;
}

async function fileText(dir: string): Promise<string> {
  return readdirSync(dir)
    .map((f) => {
      try {
        return readFileSync(join(dir, f)).toString("latin1");
      } catch {
        return "";
      }
    })
    .join("\n");
}

test.describe("administration", () => {
  test("administration / First administrator / Link on the machine", async ({
    page,
  }) => {
    await withServer(async (s) => {
      const r = cli(s, "admin");
      expect(r.status).toBe(0);
      const link = r.text.match(LINK)?.[0];
      expect(link).toBeTruthy();
      await page.goto(link!);
      await expect(page.getByLabel("Username")).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Create administrator" }),
      ).toBeVisible();
    });
  });

  test("administration / First administrator / Administrator already exists", async ({
    page,
  }) => {
    await withServer(async (s) => {
      await createAdmin(s, page);
      const r = cli(s, "admin");
      expect(r.status).not.toBe(0);
      expect(r.text).not.toMatch(LINK);
      expect(r.text).toMatch(/administrator exists/i);
    });
  });

  test("administration / First administrator / No way over the network", async () => {
    await withServer(async (s) => {
      const attempts: [string, string, unknown][] = [
        ["POST", "/api/invites", { admin: true }],
        ["POST", "/api/invites", { role: "admin" }],
        ["POST", "/api/admin/invite", {}],
        ["POST", "/api/admin", {}],
        ["POST", "/api/invite", { admin: true }],
      ];
      for (const [method, path, data] of attempts) {
        const res = await fetch(`${s.base}${path}`, {
          method,
          headers: JSON_HEADERS,
          body: JSON.stringify(data),
        });
        expect(res.status).toBeGreaterThanOrEqual(400);
        expect(res.status).not.toBe(500);
      }
      // No invite was made: a first link can still be created on the machine,
      // and the database holds no invite before that.
      const r = cli(s, "admin");
      expect(r.status).toBe(0);
    });
  });

  test("administration / Creating an administrator account / Administrator created", async ({
    page,
  }) => {
    await withServer(async (s) => {
      await page.goto(adminLink(s));
      await page.getByLabel("Username").fill(uniqueName("boss"));
      await page.getByLabel("Password", { exact: true }).fill(STRONG);
      await page.getByLabel("Repeat password", { exact: true }).fill(STRONG);
      await expect(page.getByLabel("Main currency")).toHaveCount(0);
      await expect(
        page.getByLabel(
          "I understand that a lost password cannot be recovered",
        ),
      ).toHaveCount(0);
      await page.getByRole("button", { name: "Create administrator" }).click();
      await expect(page.getByTestId("admin-screen")).toBeVisible();
    });
  });

  test("administration / Creating an administrator account / Weak password", async ({
    page,
  }) => {
    await withServer(async (s) => {
      const link = adminLink(s);
      await page.goto(link);
      await page.getByLabel("Username").fill(uniqueName("boss"));
      await page
        .getByLabel("Password", { exact: true })
        .fill("passwordpassword");
      await page
        .getByLabel("Repeat password", { exact: true })
        .fill("passwordpassword");
      await page.getByRole("button", { name: "Create administrator" }).click();
      await expect(page.getByRole("alert")).toContainText(/too easy to guess/i);
      await expect(page.getByTestId("admin-screen")).toHaveCount(0);
      // No account was created: the same link still creates one.
      await page.getByLabel("Password", { exact: true }).fill(STRONG);
      await page.getByLabel("Repeat password", { exact: true }).fill(STRONG);
      await page.getByRole("button", { name: "Create administrator" }).click();
      await expect(page.getByTestId("admin-screen")).toBeVisible();
    });
  });

  test("administration / Creating an administrator account / Used link", async ({
    page,
    browser,
  }) => {
    await withServer(async (s) => {
      const link = adminLink(s);
      await page.goto(link);
      await page.getByLabel("Username").fill(uniqueName("boss"));
      await page.getByLabel("Password", { exact: true }).fill(STRONG);
      await page.getByLabel("Repeat password", { exact: true }).fill(STRONG);
      await page.getByRole("button", { name: "Create administrator" }).click();
      await expect(page.getByTestId("admin-screen")).toBeVisible();
      const other = await freshPage(browser, s.base);
      await other.goto(link);
      await expect(other.getByText(/not valid/i)).toBeVisible();
      await expect(
        other.getByRole("button", { name: "Create administrator" }),
      ).toHaveCount(0);
      await other.context().close();
    });
  });

  test("administration / Administrators hold no vault / Administration screen", async ({
    page,
  }) => {
    await withServer(async (s) => {
      const { username, password } = await createAdmin(s, page);
      await lock(page);
      await signIn(page, username, password);
      await expect(page.getByTestId("admin-screen")).toBeVisible();
      await expect(page.getByTestId("holding")).toHaveCount(0);
      await expect(page.getByTestId("net-worth")).toHaveCount(0);
      await expect(page.getByText(/vault/i)).toHaveCount(0);
    });
  });

  test("administration / Administrators hold no vault / Records refused", async ({
    page,
  }) => {
    await withServer(async (s) => {
      await createAdmin(s, page);
      const get = await page.request.get(`${s.base}/api/records`);
      expect(get.status()).toBe(403);
      const put = await page.request.put(`${s.base}/api/records/rec-1`, {
        headers: JSON_HEADERS,
        data: { version: 1, payload: "x" },
      });
      expect(put.status()).toBe(403);
      const del = await page.request.delete(`${s.base}/api/records/rec-1`, {
        headers: JSON_HEADERS,
      });
      expect(del.status()).toBe(403);
    });
  });

  test("administration / Administrators sign in like users / Wrong password", async ({
    page,
    browser,
  }) => {
    await withServer(async (s) => {
      await createAdmin(s, page, "boss");
      await lock(page);
      const userPage = await freshPage(browser, s.base);
      await createVault(userPage, { username: "anna", link: userLink(s) });
      await lock(userPage);
      await userPage.context().close();

      const message = async (name: string) => {
        const p = await freshPage(browser, s.base);
        await p.goto(s.base);
        await signIn(p, name, "a completely different long password");
        const alert = p.getByRole("alert");
        await expect(alert).toBeVisible();
        const text = (await alert.innerText()).trim();
        await p.context().close();
        return text;
      };
      const boss = await message("boss");
      const anna = await message("anna");
      expect(boss.length).toBeGreaterThan(0);
      expect(boss).toBe(anna);

      const shape = async (res: Response) => {
        let keys: string[];
        try {
          keys = Object.keys((await res.json()) as object).sort();
        } catch {
          keys = ["<not json>"];
        }
        return { status: res.status, keys };
      };
      const login = async (u: string) =>
        shape(
          await fetch(`${s.base}/api/login`, {
            method: "POST",
            headers: JSON_HEADERS,
            body: JSON.stringify({
              username: u,
              auth_key: randomBytes(32).toString("base64"),
            }),
          }),
        );
      const wrongBoss = await login("boss");
      const wrongAnna = await login("anna");
      expect(wrongBoss).toEqual(wrongAnna);
      expect(wrongBoss.status).toBeGreaterThanOrEqual(400);
    });
  });

  test("administration / Administrators sign in like users / Locked after leaving", async ({
    page,
    browser,
  }) => {
    await withServer(async (s) => {
      const userPage = await freshPage(browser, s.base);
      await createVault(userPage, { username: "anna", link: userLink(s) });
      await userPage.context().close();
      await createAdmin(s, page, "boss");
      await lock(page);
      await expect(page.getByTestId("admin-screen")).toHaveCount(0);
      const html = await page.content();
      const text = await page.evaluate(() => document.body.innerText);
      for (const name of ["anna"]) {
        expect(html).not.toContain(name);
        expect(text).not.toContain(name);
      }
    });
  });

  test("administration / Inviting a user / Invite created", async ({
    page,
    browser,
  }) => {
    await withServer(async (s) => {
      await createAdmin(s, page);
      const link = await createInvite(page);
      const other = await freshPage(browser, s.base);
      await other.goto(link);
      await expect(other.getByLabel("Main currency")).toBeVisible();
      await expect(
        other.getByRole("button", { name: "Create vault" }),
      ).toBeVisible();
      await other.context().close();
    });
  });

  test("administration / Inviting a user / Not an administrator", async ({
    page,
  }) => {
    await withServer(async (s) => {
      await createVault(page, { link: userLink(s) });
      const list = await page.request.get(`${s.base}/api/invites`);
      expect(list.status()).toBe(403);
      const create = await page.request.post(`${s.base}/api/invites`, {
        headers: JSON_HEADERS,
        data: {},
      });
      expect(create.status()).toBe(403);
    });
  });

  test("administration / Open invites / List", async ({ page, browser }) => {
    await withServer(async (s) => {
      const { username, password } = await createAdmin(s, page);
      const used = await createInvite(page);
      await createInvite(page);
      const other = await freshPage(browser, s.base);
      await createVault(other, { link: used });
      await other.context().close();
      await lock(page);
      await signIn(page, username, password);
      await expect(page.getByTestId("admin-screen")).toBeVisible();
      const rows = page.getByTestId("invite-row");
      await expect(rows).toHaveCount(1);
      await expect(rows.first()).toContainText(/\d/);
    });
  });

  test("administration / Open invites / Call back", async ({
    page,
    browser,
  }) => {
    await withServer(async (s) => {
      await createAdmin(s, page);
      const link = await createInvite(page);
      await expect(page.getByTestId("invite-row")).toHaveCount(1);
      await page
        .getByTestId("invite-row")
        .first()
        .getByTestId("invite-revoke")
        .click();
      await expect(page.getByTestId("invite-row")).toHaveCount(0);
      const other = await freshPage(browser, s.base);
      await other.goto(link);
      await expect(other.getByText(/not valid/i)).toBeVisible();
      await expect(
        other.getByRole("button", { name: "Create vault" }),
      ).toHaveCount(0);
      await other.context().close();
    });
  });

  test("administration / Invites cannot be read from the server / Link fragment", async ({
    page,
    browser,
  }) => {
    await withServer(async (s) => {
      const sent: string[] = [];
      const watch = (p: Page) =>
        p.on("request", (r) => {
          if (r.url().startsWith(s.base)) sent.push(r.url());
        });
      await createAdmin(s, page);
      const link = await createInvite(page);
      const token = tokenOf(link);
      const other = await freshPage(browser, s.base);
      watch(other);
      await other.goto(link);
      await expect(other.getByLabel("Username")).toBeVisible();
      expect(sent.join("\n")).not.toContain(token);
      expect(s.output()).not.toContain(token);
      await other.context().close();
    });
  });

  test("administration / Invites cannot be read from the server / Database", async ({
    page,
  }) => {
    await withServer(async (s) => {
      await createAdmin(s, page);
      const token = tokenOf(await createInvite(page));
      const db = await fileText(s.dir);
      expect(db.length).toBeGreaterThan(0);
      expect(db).not.toContain(token);
    });
  });

  test("administration / Open invites / Administrator invite listed", async ({
    page,
  }) => {
    await withServer(async (s) => {
      const { username, password } = await createAdmin(s, page);
      await createAdminInvite(page);
      await reopen(page, username, password);
      const rows = page.getByTestId("invite-row");
      await expect(rows).toHaveCount(1);
      await expect(rows.first()).toContainText(/administrator/i);
    });
  });

  test("administration / Inviting an administrator / Administrator invite created", async ({
    page,
    browser,
  }) => {
    await withServer(async (s) => {
      await createAdmin(s, page);
      const link = await createAdminInvite(page);
      const other = await freshPage(browser, s.base);
      await other.goto(link);
      await expect(
        other.getByRole("button", { name: "Create administrator" }),
      ).toBeVisible();
      await expect(other.getByLabel("Main currency")).toHaveCount(0);
      await other.context().close();
    });
  });

  test("administration / Inviting an administrator / Not an administrator", async ({
    page,
    browser,
  }) => {
    await withServer(async (s) => {
      const admin = await createAdmin(s, page);
      const userPage = await freshPage(browser, s.base);
      await createVault(userPage, { link: userLink(s) });
      const res = await userPage.request.post(`${s.base}/api/invites`, {
        headers: JSON_HEADERS,
        data: { kind: "admin" },
      });
      expect(res.status()).toBe(403);
      await userPage.context().close();
      await reopen(page, admin.username, admin.password);
      await expect(page.getByTestId("invite-row")).toHaveCount(0);
    });
  });

  test("administration / Removing an account / Account removed", async ({
    page,
    browser,
  }) => {
    await withServer(async (s) => {
      const admin = await createAdmin(s, page);
      const userPage = await freshPage(browser, s.base);
      const user = await createVault(userPage, {
        username: "anna",
        link: userLink(s),
      });
      await addHolding(userPage, "Savings", "1000");
      await lock(userPage);
      await userPage.context().close();
      await reopen(page, admin.username, admin.password);
      await expect(accountRow(page, "anna")).toHaveCount(1);
      await removeAccount(page, "anna", true);
      await expect(accountRow(page, "anna")).toHaveCount(0);
      await reopen(page, admin.username, admin.password);
      await expect(accountRow(page, "anna")).toHaveCount(0);
      expect(
        await canSignIn(s, browser, user.username, user.password, "net-worth"),
      ).toBe(false);
    });
  });

  test("administration / Removing an account / Not confirmed", async ({
    page,
    browser,
  }) => {
    await withServer(async (s) => {
      const admin = await createAdmin(s, page);
      const userPage = await freshPage(browser, s.base);
      const user = await createVault(userPage, {
        username: "anna",
        link: userLink(s),
      });
      await lock(userPage);
      await userPage.context().close();
      await reopen(page, admin.username, admin.password);
      await removeAccount(page, "anna", false);
      await expect(accountRow(page, "anna")).toHaveCount(1);
      expect(
        await canSignIn(s, browser, user.username, user.password, "net-worth"),
      ).toBe(true);
    });
  });

  test("administration / Removing an account / Remove apart from End all sign-ins", async ({
    page,
    browser,
  }) => {
    await withServer(async (s) => {
      const admin = await createAdmin(s, page);
      const userPage = await freshPage(browser, s.base);
      await createVault(userPage, { username: "anna", link: userLink(s) });
      await lock(userPage);
      await userPage.context().close();
      await reopen(page, admin.username, admin.password);
      const row = accountRow(page, "anna");
      const remove = row.getByTestId("account-remove");
      const end = row.getByRole("button", { name: "End all sign-ins" });
      await expect(remove).toBeVisible();
      await expect(end).toBeVisible();
      const a = (await remove.boundingBox())!;
      const b = (await end.boundingBox())!;
      const dx = Math.max(a.x - (b.x + b.width), b.x - (a.x + a.width), 0);
      const dy = Math.max(a.y - (b.y + b.height), b.y - (a.y + a.height), 0);
      expect(Math.hypot(dx, dy)).toBeGreaterThanOrEqual(24);
    });
  });

  test("administration / Removing an account / Not an administrator", async ({
    page,
    browser,
  }) => {
    await withServer(async (s) => {
      await createVault(page, { username: "anna", link: userLink(s) });
      const otherPage = await freshPage(browser, s.base);
      const other = await createVault(otherPage, {
        username: "bert",
        link: userLink(s),
      });
      await lock(otherPage);
      await otherPage.context().close();
      const list = await page.request.get(`${s.base}/api/accounts`);
      expect(list.status()).toBe(403);
      for (const id of [1, 2, 3, 4, 5]) {
        const res = await page.request.delete(`${s.base}/api/accounts/${id}`, {
          headers: JSON_HEADERS,
        });
        expect(res.status()).toBe(403);
      }
      expect(
        await canSignIn(
          s,
          browser,
          other.username,
          other.password,
          "net-worth",
        ),
      ).toBe(true);
    });
  });

  test("administration / The last administrator stays / Only administrator", async ({
    page,
  }) => {
    await withServer(async (s) => {
      const admin = await createAdmin(s, page);
      await removeAccount(page, admin.username, true);
      await expect(page.getByRole("alert")).toContainText(
        /last administrator/i,
      );
      await expect(accountRow(page, admin.username)).toHaveCount(1);
      await reopen(page, admin.username, admin.password);
      await expect(accountRow(page, admin.username)).toHaveCount(1);
    });
  });

  test("administration / The last administrator stays / Another administrator exists", async ({
    page,
    browser,
  }) => {
    await withServer(async (s) => {
      const first = await createAdmin(s, page, "boss");
      const link = await createAdminInvite(page);
      const otherPage = await freshPage(browser, s.base);
      await otherPage.goto(link);
      const second = {
        username: "chief",
        password: STRONG,
      };
      await otherPage.getByLabel("Username").fill(second.username);
      await otherPage.getByLabel("Password", { exact: true }).fill(STRONG);
      await otherPage
        .getByLabel("Repeat password", { exact: true })
        .fill(STRONG);
      await otherPage
        .getByRole("button", { name: "Create administrator" })
        .click();
      await expect(otherPage.getByTestId("admin-screen")).toBeVisible();
      await otherPage.context().close();
      await reopen(page, first.username, first.password);
      await removeAccount(page, second.username, true);
      await expect(accountRow(page, second.username)).toHaveCount(0);
      expect(
        await canSignIn(
          s,
          browser,
          second.username,
          second.password,
          "admin-screen",
        ),
      ).toBe(false);
      expect(
        await canSignIn(
          s,
          browser,
          first.username,
          first.password,
          "admin-screen",
        ),
      ).toBe(true);
    });
  });

  test("administration / An idle administration screen locks / Left idle", async ({
    page,
    browser,
  }) => {
    await withServer(async (s) => {
      const userPage = await freshPage(browser, s.base);
      await createVault(userPage, { username: "anna", link: userLink(s) });
      await userPage.context().close();
      await page.clock.install();
      await createAdmin(s, page, "boss");
      await page.clock.fastForward("05:01");
      await expect(page.getByTestId("admin-screen")).toHaveCount(0);
      await expect(page.getByLabel("Password", { exact: true })).toBeVisible();
      const html = await page.content();
      const text = await page.evaluate(() => document.body.innerText);
      expect(html).not.toContain("anna");
      expect(text).not.toContain("anna");
      const list = await page.request.get(`${s.base}/api/accounts`);
      expect(list.status()).toBe(401);
    });
  });

  test("administration / An idle administration screen locks / Leaving the page", async ({
    page,
  }) => {
    await withServer(async (s) => {
      await createAdmin(s, page, "boss");
      await page.goto("about:blank");
      const fresh = await page.context().newPage();
      await fresh.goto(s.base);
      await expect(fresh.getByTestId("admin-screen")).toHaveCount(0);
      await expect(fresh.getByLabel("Password", { exact: true })).toBeVisible();
      const list = await fresh.request.get(`${s.base}/api/accounts`);
      expect(list.status()).toBe(401);
    });
  });

  test("administration / An idle administration screen locks / Server ends an unused sign-in", async ({
    page,
  }) => {
    await withServer(async (s) => {
      await createAdmin(s, page, "boss");
      expect((await page.request.get(`${s.base}/api/accounts`)).status()).toBe(
        200,
      );
      // The server clock cannot be moved from here, so the time since the
      // last request is moved instead: every timestamp of a session goes
      // 31 minutes into the past.
      execFileSync(
        "python3",
        [
          "-c",
          `import sqlite3,sys
c=sqlite3.connect(sys.argv[1],timeout=30)
cols=[r[1] for r in c.execute("pragma table_info(sessions)") if r[1].endswith("_at") or r[1].endswith("_seen")]
for col in cols:
    c.execute(f"update sessions set {col} = {col} - 1860")
c.commit()`,
          s.db,
        ],
        { encoding: "utf8" },
      );
      const list = await page.request.get(`${s.base}/api/accounts`);
      expect(list.status()).toBe(401);
    });
  });

  test("administration / An administrator's new password is typed twice / Administrator created with a repeated password", async ({
    page,
  }) => {
    await withServer(async (s) => {
      await page.goto(adminLink(s));
      await page.getByLabel("Username").fill(uniqueName("boss"));
      await page.getByLabel("Password", { exact: true }).fill(STRONG);
      await page.getByLabel("Repeat password", { exact: true }).fill(STRONG);
      await page.getByRole("button", { name: "Create administrator" }).click();
      await expect(page.getByTestId("admin-screen")).toBeVisible();
    });
  });

  test("administration / An administrator's new password is typed twice / Different passwords when creating an administrator", async ({
    page,
  }) => {
    await withServer(async (s) => {
      await page.goto(adminLink(s));
      await page.getByLabel("Username").fill("boss");
      await page.getByLabel("Password", { exact: true }).fill(STRONG);
      await page.getByLabel("Repeat password", { exact: true }).fill(NEW);
      await page.getByRole("button", { name: "Create administrator" }).click();
      await expect(page.getByRole("alert")).toContainText(/not the same/i);
      await expect(page.getByTestId("admin-screen")).toHaveCount(0);
      await expect(page.getByLabel("Username")).toHaveValue("boss");
    });
  });

  test("administration / An administrator's new password is typed twice / Different new passwords when changing", async ({
    page,
    browser,
  }) => {
    await withServer(async (s) => {
      const { username, password } = await createAdmin(s, page);
      const screen = page.getByTestId("admin-screen");
      await screen.getByLabel("Current password").fill(password);
      await screen.getByLabel("New password", { exact: true }).fill(NEW);
      await screen
        .getByLabel("Repeat new password", { exact: true })
        .fill(`${NEW} again`);
      await screen.getByRole("button", { name: "Change password" }).click();
      await expect(page.getByRole("alert")).toContainText(/not the same/i);
      await expect(screen.getByLabel("Current password")).toHaveValue(password);
      await lock(page);
      expect(await canSignIn(s, browser, username, NEW, "admin-screen")).toBe(
        false,
      );
      expect(
        await canSignIn(s, browser, username, password, "admin-screen"),
      ).toBe(true);
    });
  });

  test("administration / An administrator's new password is typed twice / Password changed with a repeated password", async ({
    page,
    browser,
  }) => {
    await withServer(async (s) => {
      const { username, password } = await createAdmin(s, page);
      await changeAdminPassword(page, password, NEW);
      await expect(page.getByRole("status")).toContainText("Password changed");
      await lock(page);
      expect(await canSignIn(s, browser, username, NEW, "admin-screen")).toBe(
        true,
      );
    });
  });

  test("administration / Administrators change their password / Password changed", async ({
    page,
    browser,
  }) => {
    await withServer(async (s) => {
      const { username, password } = await createAdmin(s, page);
      await changeAdminPassword(page, password, NEW);
      await expect(page.getByRole("status")).toContainText("Password changed");
      await expect(page.getByTestId("admin-screen")).toBeVisible();
      await lock(page);
      expect(
        await canSignIn(s, browser, username, password, "admin-screen"),
      ).toBe(false);
      expect(await canSignIn(s, browser, username, NEW, "admin-screen")).toBe(
        true,
      );
    });
  });

  test("administration / Administrators change their password / Wrong current password", async ({
    page,
    browser,
  }) => {
    await withServer(async (s) => {
      const { username, password } = await createAdmin(s, page);
      await changeAdminPassword(page, WRONG, NEW);
      await expect(page.getByRole("alert")).toContainText(
        "current password is wrong",
      );
      await lock(page);
      expect(
        await canSignIn(s, browser, username, password, "admin-screen"),
      ).toBe(true);
    });
  });

  test("administration / Administrators change their password / Weak new password", async ({
    page,
    browser,
  }) => {
    await withServer(async (s) => {
      const { username, password } = await createAdmin(s, page);
      await changeAdminPassword(page, password, "passwordpassword");
      await expect(page.getByRole("alert")).toContainText("too easy to guess");
      await lock(page);
      expect(
        await canSignIn(
          s,
          browser,
          username,
          "passwordpassword",
          "admin-screen",
        ),
      ).toBe(false);
      expect(
        await canSignIn(s, browser, username, password, "admin-screen"),
      ).toBe(true);
    });
  });

  test("administration / Administrators change their password / Other sign-ins end", async ({
    page,
    browser,
  }) => {
    await withServer(async (s) => {
      const { username, password } = await createAdmin(s, page);
      const other = await freshPage(browser, s.base);
      await other.goto(s.base);
      await signIn(other, username, password);
      await expect(other.getByTestId("admin-screen")).toBeVisible();
      expect((await other.request.get(`${s.base}/api/accounts`)).status()).toBe(
        200,
      );
      await changeAdminPassword(page, password, NEW);
      await expect(page.getByRole("status")).toContainText("Password changed");
      expect((await other.request.get(`${s.base}/api/accounts`)).status()).toBe(
        401,
      );
      expect((await page.request.get(`${s.base}/api/accounts`)).status()).toBe(
        200,
      );
      await other.context().close();
    });
  });

  test("administration / Administrators change their password / Wrong current passwords are limited", async ({
    page,
  }) => {
    await withServer(async (s) => {
      const { username, password } = await createAdmin(s, page);
      // Learn the right key from the sign-in, then send changes by hand.
      let authKey = "";
      page.on("request", (r) => {
        if (r.url().endsWith("/api/login"))
          authKey = (r.postDataJSON() as { auth_key: string }).auth_key;
      });
      await lock(page);
      await signIn(page, username, password);
      await expect(page.getByTestId("admin-screen")).toBeVisible();
      expect(authKey).not.toBe("");
      const change = (key: string) =>
        page.request.post(`${s.base}/api/account/password`, {
          headers: JSON_HEADERS,
          data: {
            auth_key: key,
            new_auth_key: randomBytes(32).toString("base64"),
            new_salt: randomBytes(16).toString("base64"),
            new_kdf: KDF,
          },
        });
      for (let i = 0; i < 10; i++)
        expect(
          (await change(randomBytes(32).toString("base64"))).status(),
        ).toBe(403);
      expect((await change(authKey)).status()).toBe(429);
    });
  });

  test("administration / Administrators change their password / Passwords stay in the browser", async ({
    page,
  }) => {
    await withServer(async (s) => {
      const sent: string[] = [];
      page.on("request", (r) => {
        sent.push(
          r.url(),
          JSON.stringify(r.headers()),
          r.postDataBuffer()?.toString("latin1") ?? "",
        );
      });
      const { password } = await createAdmin(s, page);
      await changeAdminPassword(page, password, NEW);
      await expect(page.getByRole("status")).toContainText("Password changed");
      const all = sent.join("\n");
      for (const secret of [password, NEW]) {
        expect(all).not.toContain(secret);
        expect(all).not.toContain(encodeURIComponent(secret));
      }
    });
  });

  /** Two browsers signed in as a user with a holding, as `name`. */
  async function userInTwoBrowsers(
    s: Server,
    browser: Parameters<typeof freshPage>[0],
    name: string,
  ) {
    const first = await freshPage(browser, s.base);
    const { password } = await createVault(first, {
      username: name,
      link: userLink(s),
    });
    await addHolding(first, "Sealed holding", "1234");
    const second = await freshPage(browser, s.base);
    await second.goto(s.base);
    await signIn(second, name, password);
    await expect(second.getByTestId("net-worth")).toBeVisible();
    return { first, second, password };
  }

  const recordsStatus = async (p: Page) =>
    (await p.request.get("/api/records", { failOnStatusCode: false })).status();

  async function endAllSignIns(page: Page, username: string, confirm: boolean) {
    await accountRow(page, username)
      .getByRole("button", { name: "End all sign-ins" })
      .click();
    await page
      .getByRole("button", {
        name: confirm ? "Confirm end sign-ins" : "Cancel",
      })
      .click();
  }

  test("administration / Ending all sign-ins of an account / Sign-ins ended", async ({
    page,
    browser,
  }) => {
    await withServer(async (s) => {
      const { first, second, password } = await userInTwoBrowsers(
        s,
        browser,
        "anna",
      );
      await createAdmin(s, page);
      await endAllSignIns(page, "anna", true);
      await expect.poll(() => recordsStatus(first)).toBe(401);
      expect(await recordsStatus(second)).toBe(401);
      await second.reload();
      await signIn(second, "anna", password);
      await expect(second.getByTestId("net-worth")).toBeVisible();
      await goTo(second, "Holdings");
      await expect(second.getByTestId("holding")).toContainText(
        "Sealed holding",
      );
      await first.context().close();
      await second.context().close();
    });
  });

  test("administration / Ending all sign-ins of an account / Not confirmed", async ({
    page,
    browser,
  }) => {
    await withServer(async (s) => {
      const { first, second } = await userInTwoBrowsers(s, browser, "anna");
      await createAdmin(s, page);
      await endAllSignIns(page, "anna", false);
      expect(await recordsStatus(first)).toBe(200);
      expect(await recordsStatus(second)).toBe(200);
      await first.context().close();
      await second.context().close();
    });
  });

  test("administration / Ending all sign-ins of an account / No count", async ({
    page,
    browser,
  }) => {
    await withServer(async (s) => {
      const { first, second } = await userInTwoBrowsers(s, browser, "anna");
      await createAdmin(s, page);
      const row = await accountRow(page, "anna").innerText();
      expect(row.replace("anna", "")).not.toMatch(/\d/);
      const list = await page.request.get(`${s.base}/api/accounts`);
      const body = await list.json();
      for (const account of body.accounts ?? body)
        expect(Object.keys(account).sort()).toEqual(["id", "role", "username"]);
      await first.context().close();
      await second.context().close();
    });
  });

  test("administration / Ending all sign-ins of an account / Not an administrator", async ({
    page,
    browser,
  }) => {
    await withServer(async (s) => {
      const anna = await userInTwoBrowsers(s, browser, "anna");
      const bert = await freshPage(browser, s.base);
      await createVault(bert, { username: "bert", link: userLink(s) });
      const adminPage = await freshPage(browser, s.base);
      await createAdmin(s, adminPage);
      const list = await (
        await adminPage.request.get(`${s.base}/api/accounts`)
      ).json();
      const id = (list.accounts ?? list).find(
        (a: { username: string }) => a.username === "bert",
      ).id;
      const res = await anna.first.request.delete(
        `${s.base}/api/accounts/${id}/sessions`,
        { headers: JSON_HEADERS, failOnStatusCode: false },
      );
      expect(res.status()).toBe(403);
      expect(await recordsStatus(bert)).toBe(200);
      await page.close();
      await anna.first.context().close();
      await anna.second.context().close();
      await bert.context().close();
      await adminPage.context().close();
    });
  });

  test("screens / Screens before the vault is open / Administration as tables", async ({
    page,
    browser,
  }) => {
    await withServer(async (s) => {
      const admin = await createAdmin(s, page);
      await createInvite(page);
      const other = await freshPage(browser, s.base);
      await createVault(other, { username: "anna", link: userLink(s) });
      await other.context().close();
      await lock(page);
      await signIn(page, admin.username, admin.password);
      const screen = page.getByTestId("admin-screen");
      await expect(screen).toBeVisible();
      await expect(page.getByRole("navigation")).toHaveCount(0);
      const invites = screen.getByRole("table").filter({
        has: page.getByTestId("invite-row"),
      });
      const accounts = screen.getByRole("table").filter({
        has: page.getByTestId("account-row"),
      });
      await expect(invites).toHaveCount(1);
      await expect(accounts).toHaveCount(1);
      await expect(invites.getByTestId("invite-row")).toHaveCount(1);
      await expect(accounts.getByTestId("account-row")).toHaveCount(2);
      await expect(accounts).toContainText("anna");
    });
  });
});
