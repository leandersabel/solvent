import type { Page } from "@playwright/test";
import { STRONG, databaseText, expect, invite, test } from "./fixtures";
import {
  addHolding,
  browserStorageDump,
  createVault,
  fillCreateForm,
  freshPage,
  lock,
  lockOnOverview,
  signIn,
  uniqueName,
  goTo,
  openAdd,
  menu,
  openAccount,
  closeAccount,
  pressRecordValues,
  recordingForm,
  openRecording,
  recordValues,
  deleteOpenHolding,
  valueField,
  rateField,
  mockRates,
  addHoldingIn,
  isoDate,
  damageRecords,
  copyStorage,
  putBackStorage,
  removeStoredRecord,
  removeStoredList,
  INTEGRITY_NOTICE,
  holdingNames,
  openHistory,
  closeHistory,
} from "./helpers";

/** The text of a snapshot of the page's memory, after a garbage collection. */
async function heapText(page: Page): Promise<string> {
  const cdp = await page.context().newCDPSession(page);
  const chunks: string[] = [];
  cdp.on("HeapProfiler.addHeapSnapshotChunk", (e) => chunks.push(e.chunk));
  try {
    await cdp.send("HeapProfiler.collectGarbage");
    await cdp.send("HeapProfiler.takeHeapSnapshot", {
      reportProgress: false,
    });
  } finally {
    await cdp.detach();
  }
  return chunks.join("");
}

const CONFIRM = "I understand that a lost password cannot be recovered";

test.describe("vault-access", () => {
  test("vault-access / Accounts need an invite / Valid invite", async ({
    page,
  }) => {
    await page.goto(invite());
    await expect(
      page.getByRole("button", { name: "Create vault" }),
    ).toBeVisible();
  });

  test("vault-access / Accounts need an invite / Used invite", async ({
    page,
    browser,
    baseURL,
  }) => {
    const link = invite();
    await createVault(page, { link });
    const other = await freshPage(browser, baseURL);
    await other.goto(link);
    await expect(other.getByText(/not valid/i)).toBeVisible();
    await expect(
      other.getByRole("button", { name: "Create vault" }),
    ).toHaveCount(0);
    await other.context().close();
  });

  test("vault-access / Accounts need an invite / Expired invite", async ({
    page,
  }) => {
    const link = invite(1);
    await page.waitForTimeout(2500);
    await page.goto(link);
    await expect(page.getByText(/not valid/i)).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Create vault" }),
    ).toHaveCount(0);
  });

  test("vault-access / Creating a vault / Vault created", async ({ page }) => {
    await createVault(page, { currency: "CHF" });
    const net = page.getByTestId("net-worth");
    await expect(net).toContainText("0");
    await expect(net).toContainText("CHF");
    await expect(page.getByTestId("holding")).toHaveCount(0);
  });

  test("vault-access / Creating a vault / Username taken", async ({
    page,
    browser,
    baseURL,
  }) => {
    const id = uniqueName("");
    await createVault(page, { username: `anna${id}` });
    const other = await freshPage(browser, baseURL);
    const link = invite();
    await other.goto(link);
    await fillCreateForm(other, {
      username: `Anna${id}`,
      password: STRONG,
      currency: "CHF",
    });
    await other.getByLabel(CONFIRM).check();
    await other.getByRole("button", { name: "Create vault" }).click();
    await expect(other.getByRole("alert")).toContainText(/taken/i);
    await expect(other.getByTestId("net-worth")).toHaveCount(0);
    // The invite link stays usable.
    await other.goto(link);
    await expect(
      other.getByRole("button", { name: "Create vault" }),
    ).toBeVisible();
    await other.context().close();
  });

  test("vault-access / Creating a vault / No currency preselected", async ({
    page,
  }) => {
    await page.goto(invite());
    const field = page.getByLabel("Main currency");
    await expect(field).toBeVisible();
    await expect(field.locator("option:checked")).toHaveText(
      "Choose a currency",
    );
    await expect(
      page.getByText(
        "Everything is converted into this currency. It cannot be changed later.",
      ),
    ).toBeVisible();
  });

  test("vault-access / Creating a vault / No currency chosen", async ({
    page,
  }) => {
    const link = invite();
    const username = uniqueName("anna");
    await page.goto(link);
    await page.getByLabel("Username").fill(username);
    await page.getByLabel("Password", { exact: true }).fill(STRONG);
    await page.getByLabel("Repeat password", { exact: true }).fill(STRONG);
    await page.getByLabel(CONFIRM).check();
    await page.getByRole("button", { name: "Create vault" }).click();
    await expect(page.getByTestId("net-worth")).toHaveCount(0);
    await expect(page.getByText(/currency/i).first()).toBeVisible();
    await expect(page.getByRole("alert")).toContainText(/currency/i);
    await expect(page.getByLabel("Username")).toHaveValue(username);
    // The invite link stays usable.
    await page.goto(link);
    await expect(
      page.getByRole("button", { name: "Create vault" }),
    ).toBeVisible();
  });

  test("vault-access / Lost password warning / Not confirmed", async ({
    page,
  }) => {
    const link = invite();
    await page.goto(link);
    await fillCreateForm(page, {
      username: uniqueName(),
      password: STRONG,
      currency: "CHF",
    });
    await page.getByRole("button", { name: "Create vault" }).click();
    await expect(page.getByRole("alert")).toContainText(
      /understand|confirm|recover/i,
    );
    await expect(page.getByTestId("net-worth")).toHaveCount(0);
    await page.goto(link);
    await expect(
      page.getByRole("button", { name: "Create vault" }),
    ).toBeVisible();
  });

  test("vault-access / Password strength / Short password", async ({
    page,
  }) => {
    await page.goto(invite());
    await fillCreateForm(page, {
      username: uniqueName(),
      password: "k7#Qm2$pL9z",
      currency: "CHF",
    });
    await page.getByLabel(CONFIRM).check();
    await page.getByRole("button", { name: "Create vault" }).click();
    await expect(page.getByRole("alert")).toContainText(/too short/i);
    await expect(page.getByTestId("net-worth")).toHaveCount(0);
  });

  test("vault-access / Password strength / Guessable password", async ({
    page,
  }) => {
    await page.goto(invite());
    await fillCreateForm(page, {
      username: uniqueName(),
      password: "passwordpassword",
      currency: "CHF",
    });
    await page.getByLabel(CONFIRM).check();
    await page.getByRole("button", { name: "Create vault" }).click();
    await expect(page.getByRole("alert")).toContainText(/too easy to guess/i);
    await expect(page.getByTestId("net-worth")).toHaveCount(0);
  });

  test("vault-access / Password strength / German words", async ({ page }) => {
    await page.goto(invite());
    await fillCreateForm(page, {
      username: uniqueName(),
      password: "versicherung2024", // gitleaks:allow
      currency: "CHF",
    });
    await page.getByLabel(CONFIRM).check();
    await page.getByRole("button", { name: "Create vault" }).click();
    await expect(page.getByRole("alert")).toContainText(/too easy to guess/i);
    await expect(page.getByTestId("net-worth")).toHaveCount(0);
  });

  test("vault-access / Password strength / Username as password", async ({
    page,
  }) => {
    const username = uniqueName("longusername");
    await page.goto(invite());
    await fillCreateForm(page, {
      username,
      password: username,
      currency: "CHF",
    });
    await page.getByLabel(CONFIRM).check();
    await page.getByRole("button", { name: "Create vault" }).click();
    await expect(page.getByRole("alert")).toContainText(/too easy to guess/i);
    await expect(page.getByTestId("net-worth")).toHaveCount(0);
  });

  test("vault-access / Password strength / Words of the product", async ({
    page,
  }) => {
    await page.goto(invite());
    await fillCreateForm(page, {
      username: uniqueName(),
      password: "solventvaulttruenas",
      currency: "CHF",
    });
    await page.getByLabel(CONFIRM).check();
    await page.getByRole("button", { name: "Create vault" }).click();
    await expect(page.getByRole("alert")).toContainText(/too easy to guess/i);
    await expect(page.getByTestId("net-worth")).toHaveCount(0);
  });

  test("vault-access / Password strength / Long phrase in lower case", async ({
    page,
  }) => {
    await createVault(page, {
      password: "copper lantern drifts past seven quiet harbors",
    });
    await expect(page.getByTestId("net-worth")).toBeVisible();
  });

  test("vault-access / Opening a vault / Correct password", async ({
    page,
  }) => {
    const { username, password } = await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await lockOnOverview(page);
    await signIn(page, username, password);
    await expect(page.getByTestId("net-worth")).toBeVisible();
    await goTo(page, "Holdings");
    await expect(page.getByTestId("holding")).toContainText("Savings");
  });

  test("vault-access / Opening a vault / Umlaut written in another form", async ({
    page,
    browser,
    baseURL,
  }) => {
    // "ü" as "u" and a combining diaeresis, then as one character.
    const apart = "copper lantern drifts past seven quiet mu\u0308de harbors";
    const whole = apart.normalize("NFC");
    expect(whole).not.toBe(apart);
    const { username } = await createVault(page, { password: apart });
    await addHolding(page, "Zurich savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);

    const other = await freshPage(browser, baseURL);
    await other.goto("/");
    await signIn(other, username, whole);
    await expect(other.getByTestId("net-worth")).toBeVisible();
    await goTo(other, "Holdings");
    await expect(other.getByTestId("holding")).toContainText("Zurich savings");
    await other.context().close();
  });

  test("vault-access / Opening a vault / Wrong password and unknown username", async ({
    page,
    browser,
    baseURL,
  }) => {
    const anna = `anna${uniqueName("")}`;
    const ghost = `ghost${uniqueName("")}`;
    await createVault(page, { username: anna });
    await lock(page);

    await signIn(page, anna, "a completely different long password");
    const wrongAlert = page.getByRole("alert");
    await expect(wrongAlert).toBeVisible();
    const wrongMessage = (await wrongAlert.innerText()).trim();
    await page.reload();
    await signIn(page, ghost, STRONG);
    await expect(page.getByRole("alert")).toBeVisible();
    const unknownMessage = (await page.getByRole("alert").innerText()).trim();
    expect(wrongMessage.length).toBeGreaterThan(0);
    expect(unknownMessage).toBe(wrongMessage);

    const api = (await freshPage(browser, baseURL)).request;
    const shape = async (res: Awaited<ReturnType<typeof api.get>>) => {
      let keys: string[] = [];
      try {
        keys = Object.keys((await res.json()) as object).sort();
      } catch {
        keys = ["<not json>"];
      }
      return { status: res.status(), keys };
    };
    const salt = async (u: string) =>
      shape(
        await api.post("/api/salt", {
          headers: { "X-Solvent-Request": "1" },
          data: { username: u },
        }),
      );
    expect(await salt(anna)).toEqual(await salt(ghost));
    const authKey = () =>
      Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString(
        "base64",
      );
    const login = async (u: string) =>
      shape(
        await api.post("/api/login", {
          headers: { "X-Solvent-Request": "1" },
          data: { username: u, auth_key: authKey() },
        }),
      );
    const wrong = await login(anna);
    const unknown = await login(ghost);
    expect(wrong).toEqual(unknown);
    expect(wrong.status).toBeGreaterThanOrEqual(400);
  });

  test("vault-access / Account creation reveals no usernames without an invite / Invalid invite with an existing and with a free username", async ({
    page,
    browser,
    baseURL,
  }) => {
    const anna = `anna${uniqueName("")}`;
    const ghost = `ghost${uniqueName("")}`;
    await createVault(page, { username: anna });
    const api = (await freshPage(browser, baseURL)).request;
    const b64 = (n: number) =>
      Buffer.from(crypto.getRandomValues(new Uint8Array(n))).toString("base64");
    const register = async (username: string) => {
      const res = await api.post("/api/register", {
        headers: { "X-Solvent-Request": "1" },
        data: {
          username,
          token: "not-a-valid-invite",
          account_id: `acc-${uniqueName("")}`,
          salt: b64(16),
          auth_key: b64(32),
          wrapped_key: "wrapped",
          records: [],
        },
      });
      let body: unknown;
      try {
        body = await res.json();
      } catch {
        body = await res.text();
      }
      return { status: res.status(), body };
    };
    const existing = await register(anna);
    const free = await register(ghost);
    expect(existing.status).toBeGreaterThanOrEqual(400);
    expect(existing).toEqual(free);
  });

  test("vault-access / Salt request stays out of the address / Salt requested by address", async ({
    page,
    browser,
    baseURL,
  }) => {
    const anna = `anna${uniqueName("")}`;
    await createVault(page, { username: anna });
    const api = (await freshPage(browser, baseURL)).request;
    const res = await api.get(`/api/salt?username=${anna}`);
    let body = "";
    try {
      body = await res.text();
    } catch {
      /* no body */
    }
    expect(res.status()).toBeGreaterThanOrEqual(400);
    expect(body).not.toMatch(/"salt"/);
  });

  test("vault-access / Locking a vault / Lock", async ({ page }) => {
    await createVault(page);
    await addHolding(page, "Lockable holding", "4242");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await lock(page);
    await expect(page.getByLabel("Username")).toBeVisible();
    const html = await page.content();
    const text = await page.evaluate(() => document.body.innerText);
    for (const s of ["Lockable holding", "4242"]) {
      expect(html).not.toContain(s);
      expect(text).not.toContain(s);
    }
    await expect(page.getByTestId("holding")).toHaveCount(0);
  });

  test("vault-access / Locking a vault / Reload", async ({ page }) => {
    await createVault(page);
    await page.reload();
    await expect(page.getByLabel("Password", { exact: true })).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Open vault" }),
    ).toBeVisible();
    await expect(page.getByTestId("net-worth")).toHaveCount(0);
  });

  test("vault-access / Nothing on the device opens a vault / Browser storage", async ({
    page,
  }) => {
    const { username, password } = await createVault(page);
    await addHolding(page, "Storage check holding", "31337");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    const dump = await browserStorageDump(page);
    expect(dump).not.toContain(password);
    expect(dump).not.toContain(encodeURIComponent(password));
    expect(dump).not.toContain("Storage check holding");
    expect(dump).not.toContain("31337");
    expect(dump).not.toContain("[CryptoKey]");
    expect(username.length).toBeGreaterThan(0);
  });

  test("vault-access / The server cannot read a vault / Requests", async ({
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
    const { username, password } = await createVault(page);
    await addHolding(page, "Zurich savings", "98765.43");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await lock(page);
    await signIn(page, username, password);
    await goTo(page, "Holdings");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    const all = sent.join("\n");
    for (const secret of [
      password,
      encodeURIComponent(password),
      "Zurich savings",
      "Zurich%20savings",
      "98765.43",
    ]) {
      expect(all).not.toContain(secret);
    }
  });

  test("vault-access / The server cannot read a vault / Database", async ({
    page,
  }) => {
    const { password } = await createVault(page);
    await addHolding(page, "Zurich savings", "98765.43");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    const db = databaseText();
    expect(db.length).toBeGreaterThan(0);
    for (const secret of [password, "Zurich savings", "98765.43"]) {
      expect(db).not.toContain(secret);
    }
  });

  test("vault-access / Vaults are separate / Two accounts", async ({
    page,
    browser,
    baseURL,
  }) => {
    const first = await createVault(page);
    await addHolding(page, "Private holding", "55555");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    // Watch what the server sends the first account when it signs in again.
    const tokens = new Set<string>();
    page.on("response", async (res) => {
      if (!res.url().includes("/api/records")) return;
      const body = await res.text().catch(() => "");
      for (const t of body.match(/[A-Za-z0-9+/_=-]{20,}/g) ?? []) tokens.add(t);
    });
    await lock(page);
    await signIn(page, first.username, first.password);
    await goTo(page, "Holdings");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    expect(tokens.size).toBeGreaterThan(0);

    const other = await freshPage(browser, baseURL);
    const received: string[] = [];
    other.on("response", async (res) => {
      if (!res.url().includes("/api/")) return;
      received.push(await res.text().catch(() => ""));
    });
    const second = await createVault(other);
    await lock(other);
    await signIn(other, second.username, second.password);
    await expect(other.getByTestId("net-worth")).toBeVisible();
    await goTo(other, "Holdings");
    await expect(other.getByTestId("holding")).toHaveCount(0);
    const got = received.join("\n");
    for (const t of tokens) expect(got).not.toContain(t);
    await other.context().close();
  });

  test("vault-access / Vaults are separate / Another account signed in in the same browser", async ({
    page,
  }) => {
    const first = await createVault(page);
    await addHolding(page, "Alpha holding", "111");
    await expect(page.getByTestId("holding")).toHaveCount(1);

    // A second tab of the same browser shares the cookies of the first.
    const tab = await page.context().newPage();
    const second = await createVault(tab);
    await addHolding(tab, "Beta holding", "222");
    await expect(tab.getByTestId("holding")).toHaveCount(1);

    // The first tab still shows its vault. Recording a value there is refused.
    await openAdd(page);
    await page.getByLabel("Name", { exact: true }).fill("Gamma holding");
    await page.getByLabel("Value", { exact: true }).fill("333");
    await page.getByRole("button", { name: "Add holding" }).click();
    await expect(
      page.getByRole("button", { name: "Open vault" }),
    ).toBeVisible();
    await expect(page.getByTestId("net-worth")).toHaveCount(0);

    // The second account's vault opens with its own records unchanged.
    await tab.goto("/");
    await signIn(tab, second.username, second.password);
    await goTo(tab, "Holdings");
    await expect(tab.getByTestId("holding")).toHaveCount(1);
    await expect(tab.getByTestId("holding")).toContainText("Beta holding");
    await expect(tab.getByText("Alpha holding")).toHaveCount(0);
    await expect(tab.getByText("Gamma holding")).toHaveCount(0);

    // Nothing of the refused value reached the first account either.
    await signIn(page, first.username, first.password);
    await goTo(page, "Holdings");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await expect(page.getByTestId("holding")).toContainText("Alpha holding");
    await expect(page.getByText("Gamma holding")).toHaveCount(0);
  });

  test("vault-access / Limited sign-in attempts / Too many wrong passwords", async ({
    page,
    request,
  }) => {
    const name = uniqueName("limit");
    await createVault(page, {
      username: name,
      password: STRONG,
      link: invite(),
    });
    const attempt = (key: string) =>
      request.post("/api/login", {
        headers: {
          "X-Solvent-Request": "1",
          "X-Forwarded-For": "198.51.100.201",
        },
        data: { username: name, auth_key: key },
      });
    const wrong = Buffer.alloc(32, 7).toString("base64");
    for (let i = 0; i < 10; i++)
      expect((await attempt(wrong)).status()).toBe(401);
    await lock(page);
    const refused = page.waitForResponse("**/api/login");
    await signIn(page, name, STRONG);
    const right = await refused;
    expect(right.status()).toBe(429);
    // No session started: the sign-in screen stays and the records stay closed.
    await expect(
      page.getByRole("button", { name: "Open vault" }),
    ).toBeVisible();
    await expect(page.getByTestId("net-worth")).toHaveCount(0);
    expect((await page.request.get("/api/records")).status()).toBe(401);
  });

  test("vault-access / An idle vault locks / Left idle", async ({ page }) => {
    await page.clock.install();
    await createVault(page);
    await addHolding(page, "Idle holding", "7351");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await page.clock.fastForward("05:01");
    await expect(
      page.getByRole("button", { name: "Open vault" }),
    ).toBeVisible();
    const text = await page.evaluate(() => document.body.innerText);
    expect(text).not.toContain("Idle holding");
    expect(text).not.toContain("7351");
    await expect(page.getByTestId("holding")).toHaveCount(0);
  });

  test("vault-access / An idle vault locks / Use keeps it open", async ({
    page,
  }) => {
    await page.clock.install();
    await createVault(page);
    await openAdd(page);
    const field = page.getByLabel("Name", { exact: true });
    for (let i = 0; i < 7; i++) {
      await page.clock.runFor(60_000);
      await field.pressSequentially("a");
    }
    await expect(
      page.getByRole("button", { name: "Lock", exact: true }),
    ).toBeVisible();
    await expect(menu(page)).toBeVisible();
    await expect(page.getByRole("button", { name: "Open vault" })).toHaveCount(
      0,
    );
  });

  test("vault-access / An idle vault locks / No way to switch it off", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Some holding", "10");
    const pattern = /idle|inactiv|time-?out|auto-?lock|lock after/i;
    const everyScreen = async () => {
      const text = await page.evaluate(() => document.body.innerText);
      expect(text).not.toMatch(pattern);
      const labels = await page
        .locator("input, select, button, [role=switch], [role=checkbox]")
        .evaluateAll((els) =>
          els.map(
            (e) =>
              `${e.getAttribute("aria-label") ?? ""} ${e.getAttribute("name") ?? ""} ${e.textContent ?? ""}`,
          ),
        );
      for (const l of labels) expect(l).not.toMatch(pattern);
    };
    await everyScreen();
    // Visit every other screen reachable by a button or link.
    const names = await page
      .locator("a, button")
      .evaluateAll((els) =>
        els.map((e) => (e.textContent ?? "").trim()).filter(Boolean),
      );
    for (const name of new Set(names)) {
      if (/^(lock|add holding|delete|remove)/i.test(name)) continue;
      const target = page
        .getByRole("link", { name, exact: true })
        .or(page.getByRole("button", { name, exact: true }))
        .first();
      if (!(await target.isVisible())) continue;
      await target.click();
      await everyScreen();
    }
    for (const screen of [
      "Overview",
      "Holdings",
      "Over time",
      "Settings",
    ] as const) {
      await goTo(page, screen);
      await everyScreen();
    }
  });

  test("vault-access / Leaving the page locks / Leaving and coming back", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Away holding", "8123");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await page.goto("about:blank");
    await page.goBack();
    await expect(
      page.getByRole("button", { name: "Open vault" }),
    ).toBeVisible();
    await expect(page.getByLabel("Password", { exact: true })).toBeVisible();
    const text = await page.evaluate(() => document.body.innerText);
    expect(text).not.toContain("Away holding");
    expect(text).not.toContain("8123");
  });

  test("vault-access / Unsaved input survives a lock / Input restored", async ({
    page,
  }) => {
    const { username, password } = await createVault(page);
    await openAdd(page);
    await page.getByLabel("Name", { exact: true }).fill("Car loan");
    await page.getByLabel("Value", { exact: true }).fill("-4200");
    await lock(page);
    await signIn(page, username, password);
    await expect(page.getByLabel("Name", { exact: true })).toHaveValue(
      "Car loan",
    );
    await expect(page.getByLabel("Value", { exact: true })).toHaveValue(
      "-4200",
    );
  });

  test("vault-access / Unsaved input survives a lock / Input unreadable while locked", async ({
    page,
  }) => {
    await createVault(page);
    await openAdd(page);
    await page.getByLabel("Name", { exact: true }).fill("Car loan");
    await page.getByLabel("Value", { exact: true }).fill("-4200");
    await lock(page);
    const dom = await page.evaluate(() => {
      const values = Array.from(document.querySelectorAll("input,textarea"))
        .map((e) => (e as HTMLInputElement).value)
        .join("\n");
      return `${document.documentElement.outerHTML}\n${values}`;
    });
    const stored = await browserStorageDump(page);
    for (const secret of ["Car loan", "4200"]) {
      expect(dom).not.toContain(secret);
      expect(stored).not.toContain(secret);
    }
  });

  test("vault-access / Unsaved input survives a lock / Recording input restored", async ({
    page,
  }) => {
    const mock = await mockRates(page);
    const { username, password } = await createVault(page, {
      currency: "CHF",
    });
    mock.table = { CHF: "0.9", USD: "1" };
    await addHoldingIn(page, "Brokerage", "1", "USD", "0.9", isoDate(-10));
    await addHolding(page, "Zurich savings", "1000");
    await pressRecordValues(page);
    await valueField(page, "Zurich savings").fill("5000");
    await valueField(page, "Brokerage").fill("5678");
    await rateField(page, "USD").fill("0.8731");
    await lock(page);
    await signIn(page, username, password);
    await expect(recordingForm(page)).toBeVisible();
    await expect(valueField(page, "Zurich savings")).toHaveValue("5000");
    await expect(valueField(page, "Brokerage")).toHaveValue("5678");
    await expect(rateField(page, "USD")).toHaveValue("0.8731");
  });

  test("vault-access / Unsaved input survives a lock / Recording input unreadable while locked", async ({
    page,
  }) => {
    const mock = await mockRates(page);
    const { username, password } = await createVault(page, {
      currency: "CHF",
    });
    mock.table = { CHF: "0.9", USD: "1" };
    await addHoldingIn(page, "Brokerage", "1", "USD", "0.9", isoDate(-10));
    await addHolding(page, "Zurich savings", "1000");
    await pressRecordValues(page);
    await valueField(page, "Zurich savings").fill("7318264");
    await valueField(page, "Brokerage").fill("6249817");
    await rateField(page, "USD").fill("0.86451937");
    const secrets = ["7318264", "6249817", "0.86451937"];
    const unreadable = async () => {
      const dom = await page.evaluate(() => {
        const values = Array.from(document.querySelectorAll("input,textarea"))
          .map((e) => (e as HTMLInputElement).value)
          .join("\n");
        return `${document.documentElement.outerHTML}\n${values}`;
      });
      const stored = await browserStorageDump(page);
      const heap = await heapText(page);
      for (const secret of secrets) {
        expect(dom).not.toContain(secret);
        expect(stored).not.toContain(secret);
        expect(heap.includes(secret), `heap has ${secret}`).toBe(false);
      }
    };
    await lock(page);
    await unreadable();
    // Unlocked and locked again.
    await signIn(page, username, password);
    await expect(recordingForm(page)).toBeVisible();
    await lock(page);
    await unreadable();
  });

  test("vault-access / Unsaved input survives a lock / Another vault", async ({
    page,
    browser,
    baseURL,
  }) => {
    const other = await freshPage(browser, baseURL);
    const second = await createVault(other);
    await other.context().close();
    const first = await createVault(page);
    await openAdd(page);
    await page.getByLabel("Name", { exact: true }).fill("Car loan");
    await page.getByLabel("Value", { exact: true }).fill("-4200");
    await lock(page);
    await signIn(page, second.username, second.password);
    await expect(page.getByTestId("net-worth")).toBeVisible();
    await expect(page).toHaveURL(/#\/overview$/);
    await openAdd(page);
    await expect(page.getByLabel("Name", { exact: true })).toHaveValue("");
    await expect(page.getByLabel("Value", { exact: true })).toHaveValue("");
    expect(first.username).not.toBe(second.username);
  });

  test("vault-access / The screen survives a lock / Screen returned", async ({
    page,
  }) => {
    const { username, password } = await createVault(page);
    await goTo(page, "Settings");
    await lock(page);
    await signIn(page, username, password);
    await expect(page.getByTestId("settings")).toBeVisible();
    await expect(page).toHaveURL(/#\/settings$/);
  });

  test("vault-access / The screen survives a lock / Holding returned", async ({
    page,
  }) => {
    const { username, password } = await createVault(page);
    await addHolding(page, "Zurich savings", "1000");
    await addHolding(page, "Brokerage", "2000");
    await openHistory(page, "Brokerage");
    await lock(page);
    await signIn(page, username, password);
    await expect(page.getByTestId("history")).toBeVisible();
    await expect(page.getByTestId("history")).toContainText("Brokerage");
    await expect(page.getByTestId("history")).not.toContainText(
      "Zurich savings",
    );
  });

  test("vault-access / The screen survives a lock / Recording returned without input", async ({
    page,
  }) => {
    const { username, password } = await createVault(page);
    await addHolding(page, "Zurich savings", "1000", isoDate(-30));
    await recordValues(page, { "Zurich savings": "1100" }, isoDate(-10));
    const form = await openRecording(page, isoDate(-10));
    await expect(form).toHaveAccessibleName(/existing recording/i);
    await lock(page);
    await signIn(page, username, password);
    await expect(recordingForm(page)).toBeVisible();
    await expect(recordingForm(page)).toHaveAccessibleName(
      /existing recording/i,
    );
    await expect(valueField(page, "Zurich savings")).toHaveValue("1100");
  });

  test("vault-access / The screen survives a lock / Locked by the user", async ({
    page,
  }) => {
    const { username, password } = await createVault(page);
    await addHolding(page, "Zurich savings", "1000");
    await goTo(page, "Over time");
    await lock(page);
    await signIn(page, username, password);
    await expect(page.getByTestId("start-net-worth")).toBeVisible();
    await expect(page).toHaveURL(/#\/over-time$/);
  });

  test("vault-access / The screen survives a lock / Page reloaded", async ({
    page,
  }) => {
    const { username, password } = await createVault(page);
    await goTo(page, "Settings");
    await page.reload();
    await expect(
      page.getByRole("button", { name: "Open vault" }),
    ).toBeVisible();
    await signIn(page, username, password);
    await expect(page.getByTestId("net-worth")).toBeVisible();
    await expect(page).toHaveURL(/#\/overview$/);
  });

  test("vault-access / The screen survives a lock / Holding gone", async ({
    page,
    browser,
    baseURL,
  }) => {
    const { username, password } = await createVault(page);
    await addHolding(page, "Brokerage", "2000");
    await openHistory(page, "Brokerage");
    await lock(page);
    const other = await freshPage(browser, baseURL);
    await other.goto("/");
    await signIn(other, username, password);
    await openHistory(other, "Brokerage");
    await deleteOpenHolding(other);
    await expect(other).toHaveURL(/#\/holdings$/);
    await expect(other.getByTestId("holding")).toHaveCount(0);
    await other.context().close();
    await signIn(page, username, password);
    await expect(page).toHaveURL(/#\/holdings$/);
    await expect(
      page.getByRole("button", { name: "Add holding", exact: true }),
    ).toBeVisible();
    await expect(page.getByTestId("history")).toHaveCount(0);
  });

  test("vault-access / The screen survives a lock / Recording gone", async ({
    page,
    browser,
    baseURL,
  }) => {
    const { username, password } = await createVault(page);
    await addHolding(page, "Zurich savings", "1000", isoDate(-30));
    await recordValues(page, { "Zurich savings": "1100" }, isoDate(-10));
    await openRecording(page, isoDate(-10));
    await lock(page);
    const other = await freshPage(browser, baseURL);
    await other.goto("/");
    await signIn(other, username, password);
    await openRecording(other, isoDate(-10));
    await other.getByRole("button", { name: "Delete recording" }).click();
    await other.getByRole("button", { name: "Confirm delete" }).click();
    await other.context().close();
    await signIn(page, username, password);
    await expect(recordingForm(page)).toBeVisible();
    await expect(recordingForm(page)).toHaveAccessibleName(/new recording/i);
  });

  test("vault-access / The screen survives a lock / Holding unreadable while locked", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Brokerage", "2000");
    await openHistory(page, "Brokerage");
    await lock(page);
    const dom = await page.evaluate(() => {
      const values = Array.from(document.querySelectorAll("input,textarea"))
        .map((e) => (e as HTMLInputElement).value)
        .join("\n");
      return `${document.documentElement.outerHTML}\n${values}`;
    });
    const stored = await browserStorageDump(page);
    const address = decodeURIComponent(page.url());
    for (const text of [dom, stored, address]) {
      expect(text).not.toContain("Brokerage");
    }
  });

  test("vault-access / The screen survives a lock / Password not kept", async ({
    page,
  }) => {
    const { username, password } = await createVault(page);
    const settings = await openAccount(page);
    await settings.getByLabel("Current password").fill("correct horse battery");
    await lock(page);
    await signIn(page, username, password);
    await expect(page.getByTestId("settings")).toBeVisible();
    await expect(
      page.getByTestId("settings").getByLabel("Current password"),
    ).toHaveValue("");
  });

  test("vault-access / An idle vault locks / Computer asleep", async ({
    page,
  }) => {
    await page.clock.install();
    await createVault(page);
    await addHolding(page, "Sleep holding", "6417");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    // The computer sleeps: its clock moves on while the page's timers stand still.
    await page.clock.setSystemTime(new Date(Date.now() + 8 * 3600_000));
    await page.clock.runFor(60_000);
    await expect(
      page.getByRole("button", { name: "Open vault" }),
    ).toBeVisible();
    const text = await page.evaluate(() => document.body.innerText);
    expect(text).not.toContain("Sleep holding");
    expect(text).not.toContain("6417");
    await expect(page.getByTestId("holding")).toHaveCount(0);
  });

  test("vault-access / An idle vault locks / First use after sleep", async ({
    page,
  }) => {
    await page.clock.install();
    await createVault(page);
    await addHolding(page, "Wake holding", "6418");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await page.clock.setSystemTime(new Date(Date.now() + 8 * 3600_000));
    await page.mouse.click(5, 5);
    await expect(
      page.getByRole("button", { name: "Open vault" }),
    ).toBeVisible();
    const text = await page.evaluate(() => document.body.innerText);
    expect(text).not.toContain("Wake holding");
    expect(text).not.toContain("6418");
    await expect(page.getByTestId("holding")).toHaveCount(0);
  });

  test("vault-access / Locking a vault / Locking without a connection", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Offline holding", "3141");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await page.context().setOffline(true);
    await lock(page);
    await page.context().setOffline(false);
    await expect
      .poll(
        async () =>
          (
            await page.request.get("/api/records", { failOnStatusCode: false })
          ).status(),
        { timeout: 20_000 },
      )
      .toBe(401);
  });

  test("vault-access / Locking a vault / Opening fails after the password was accepted", async ({
    page,
  }) => {
    const { username, password } = await createVault(page);
    await addHolding(page, "Unopened holding", "2718");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await lock(page);
    await page.route("**/api/records", (route) => route.abort());
    const accepted = page.waitForResponse("**/api/login");
    await signIn(page, username, password);
    expect((await accepted).status()).toBe(200);
    await expect(page.getByTestId("net-worth")).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Open vault" }),
    ).toBeVisible();
    await expect
      .poll(
        async () =>
          (
            await page.request.get("/api/records", { failOnStatusCode: false })
          ).status(),
        { timeout: 20_000 },
      )
      .toBe(401);
  });

  test("vault-access / Locking a vault / The sign-in ended on the server", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Ended holding", "1618");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await openAdd(page);
    await page.getByLabel("Name", { exact: true }).fill("Next holding");
    await page.getByLabel("Value", { exact: true }).fill("1619");
    // The server no longer knows this sign-in.
    await page.context().clearCookies();
    await page.getByRole("button", { name: "Add holding" }).click();
    await expect(
      page.getByRole("button", { name: "Open vault" }),
    ).toBeVisible();
    await expect(page.getByTestId("net-worth")).toHaveCount(0);
    const text = await page.evaluate(() => document.body.innerText);
    for (const secret of ["Ended holding", "1618"])
      expect(text).not.toContain(secret);
  });

  test("vault-access / Locking a vault / Locking one tab locks the others", async ({
    page,
  }) => {
    const { username, password } = await createVault(page);
    await addHolding(page, "Shared holding", "4242");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    const tab = await page.context().newPage();
    await tab.goto("/");
    await signIn(tab, username, password);
    await goTo(tab, "Holdings");
    await expect(tab.getByTestId("holding")).toHaveCount(1);

    await lock(page);
    await expect(tab.getByRole("button", { name: "Open vault" })).toBeVisible();
    await expect(tab.getByTestId("net-worth")).toHaveCount(0);
    const text = await tab.evaluate(() => document.body.innerText);
    expect(text).not.toContain("Shared holding");
    expect(text).not.toContain("4242");
  });

  test("vault-access / Locking a vault / Closing one tab locks the others", async ({
    page,
  }) => {
    const { username, password } = await createVault(page);
    await addHolding(page, "Shared holding", "4243");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    const tab = await page.context().newPage();
    await tab.goto("/");
    await signIn(tab, username, password);
    await goTo(tab, "Holdings");
    await expect(tab.getByTestId("holding")).toHaveCount(1);

    await page.close({ runBeforeUnload: true });
    await expect(tab.getByRole("button", { name: "Open vault" })).toBeVisible();
    await expect(tab.getByTestId("net-worth")).toHaveCount(0);
    const text = await tab.evaluate(() => document.body.innerText);
    expect(text).not.toContain("Shared holding");
    expect(text).not.toContain("4243");
  });

  test("vault-access / Nothing of a visit is left behind / Backup password cleared", async ({
    page,
  }) => {
    await createVault(page);
    const account = await openAccount(page);
    const field = account.getByLabel("Backup password", { exact: true });
    await field.fill("left in the field");
    await closeAccount(page);
    const again = await openAccount(page);
    await expect(
      again.getByLabel("Backup password", { exact: true }),
    ).toHaveValue("");
  });

  test("vault-access / Nothing of a visit is left behind / Invite link not kept", async ({
    page,
  }) => {
    const link = invite();
    const token = link.split("/invite/")[1]!;
    expect(token.length).toBeGreaterThan(10);
    await page.goto(link);
    await expect(
      page.getByRole("button", { name: "Create vault" }),
    ).toBeVisible();
    expect(page.url()).not.toContain(token);
    await page.goto("about:blank");
    await page.goBack();
    expect(page.url()).not.toContain(token);
  });

  test("vault-access / A locked vault leaves nothing readable in memory / Memory after a lock", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Memory holding", "6419731");
    // The snapshot can see such text while the vault is open.
    expect((await heapText(page)).includes("Memory holding")).toBe(true);
    await lock(page);
    const heap = await heapText(page);
    expect(heap.includes("Memory holding")).toBe(false);
    expect(heap.includes("6419731")).toBe(false);
  });

  test("vault-access / A locked vault leaves nothing readable in memory / Memory after creating a vault", async ({
    page,
  }) => {
    const password = `amber kettle ${uniqueName("")} drifts over nine hills`;
    await page.goto(invite());
    await fillCreateForm(page, {
      username: uniqueName(),
      password,
      currency: "CHF",
    });
    // The snapshot can see such text while it is typed.
    expect((await heapText(page)).includes(password)).toBe(true);
    await page.getByLabel(CONFIRM).check();
    await page.getByRole("button", { name: "Create vault" }).click();
    await expect(page.getByTestId("net-worth")).toBeVisible();
    await lock(page);
    expect((await heapText(page)).includes(password)).toBe(false);
  });

  test("vault-access / A locked vault leaves nothing readable in memory / Memory after changing the password", async ({
    page,
  }) => {
    const old = `slate orchard ${uniqueName("")} hums beyond six rivers`;
    const next = `velvet anchor ${uniqueName("")} rests under four moons`;
    await createVault(page, { password: old });
    const account = await openAccount(page);
    await account.getByLabel("Current password").fill(old);
    await account.getByLabel("New password", { exact: true }).fill(next);
    await account.getByLabel("Repeat new password", { exact: true }).fill(next);
    // The snapshot can see such text while it is typed.
    const typed = await heapText(page);
    expect(typed.includes(old)).toBe(true);
    expect(typed.includes(next)).toBe(true);
    await account.getByRole("button", { name: "Change password" }).click();
    await expect(page.getByRole("status")).toContainText("Password changed");
    await closeAccount(page);
    await lock(page);
    const heap = await heapText(page);
    expect(heap.includes(old)).toBe(false);
    expect(heap.includes(next)).toBe(false);
  });
  async function vaultWith(page: Page, names: string[], damaged: number) {
    const { username, password } = await createVault(page);
    for (const name of names) {
      const before = await page.getByTestId("holding").count();
      await addHolding(page, name, "100");
      await expect(page.getByTestId("holding")).toHaveCount(before + 1);
    }
    await damageRecords(page, damaged);
    await lockOnOverview(page);
    await signIn(page, username, password);
    await expect(page.getByTestId("net-worth")).toBeVisible();
  }

  test("vault-access / A damaged record does not block the vault / One damaged record", async ({
    page,
  }) => {
    await vaultWith(page, ["Savings", "Car"], 1);
    await goTo(page, "Holdings");
    await expect(page.getByTestId("holding")).toHaveCount(2);
    await expect(
      page.getByTestId("holding").filter({ hasText: "Savings" }),
    ).toHaveCount(1);
    await expect(
      page.getByTestId("holding").filter({ hasText: "Car" }),
    ).toHaveCount(1);
    await expect(page.getByText("1 record is damaged")).toBeVisible();
    await goTo(page, "Overview");
    await expect(page.getByText("1 record is damaged")).toBeVisible();
  });

  test("vault-access / A damaged record does not block the vault / Several damaged records", async ({
    page,
  }) => {
    await vaultWith(page, ["Savings"], 2);
    await goTo(page, "Holdings");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await expect(
      page.getByTestId("holding").filter({ hasText: "Savings" }),
    ).toHaveCount(1);
    await expect(page.getByText("2 records are damaged")).toBeVisible();
    await goTo(page, "Overview");
    await expect(page.getByText("2 records are damaged")).toBeVisible();
  });

  test("vault-access / A damaged record does not block the vault / Nothing damaged", async ({
    page,
  }) => {
    await vaultWith(page, ["Savings"], 0);
    await goTo(page, "Holdings");
    await expect(
      page.getByTestId("holding").filter({ hasText: "Savings" }),
    ).toHaveCount(1);
    await expect(page.getByText(/damaged/i)).toHaveCount(0);
  });

  async function reopen(page: Page, username: string, password: string) {
    await lockOnOverview(page);
    await signIn(page, username, password);
    await expect(page.getByTestId("net-worth")).toBeVisible();
  }

  async function correctValue(page: Page, name: string, value: string) {
    const history = await openHistory(page, name);
    await history
      .getByTestId("value")
      .getByRole("button", { name: "Correct" })
      .click();
    await history.getByLabel("Value", { exact: true }).fill(value);
    await history.getByRole("button", { name: "Save correction" }).click();
    await expect(history.getByTestId("value")).toContainText(value.slice(-2));
    await closeHistory(page);
  }

  async function addTwo(page: Page) {
    const vault = await createVault(page);
    for (const name of ["Savings", "Car"]) {
      const before = await page.getByTestId("holding").count();
      await addHolding(page, name, "100");
      await expect(page.getByTestId("holding")).toHaveCount(before + 1);
    }
    return vault;
  }

  test("vault-access / Missing, added and replaced records are noticed / Missing record", async ({
    page,
  }) => {
    const { username, password } = await addTwo(page);
    await lockOnOverview(page);
    removeStoredRecord(username, "holding");
    await signIn(page, username, password);
    await expect(page.getByTestId("net-worth")).toBeVisible();
    await expect(page.getByText("1 record is missing.")).toBeVisible();
    await goTo(page, "Holdings");
    await expect(page.getByText("1 record is missing.")).toBeVisible();
  });

  test("vault-access / Missing, added and replaced records are noticed / Added record", async ({
    page,
  }) => {
    const { username, password } = await createVault(page);
    await addHolding(page, "Savings", "100");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await damageRecords(page, 2);
    await reopen(page, username, password);
    await expect(page.getByText("2 records were added.")).toBeVisible();
    await goTo(page, "Holdings");
    await expect(page.getByText("2 records were added.")).toBeVisible();
  });

  test("vault-access / Missing, added and replaced records are noticed / Record replaced by an earlier version", async ({
    page,
  }) => {
    const { username, password } = await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await lockOnOverview(page);
    const before = copyStorage(username);
    await signIn(page, username, password);
    await expect(page.getByTestId("net-worth")).toBeVisible();
    await correctValue(page, "Savings", "1100");
    await lockOnOverview(page);
    const after = copyStorage(username);
    const earlier = after.records
      .map((r) => ({
        now: r,
        then: before.records.find((b) => b[0] === r[0]),
      }))
      .find((x) => x.then && x.then[4] !== x.now[4] && x.then[2] !== x.now[2]);
    expect(earlier).toBeTruthy();
    putBackStorage(username, {
      ...after,
      records: after.records.map((r) =>
        r[0] === earlier!.now[0] ? earlier!.then! : r,
      ),
    });
    await signIn(page, username, password);
    await expect(page.getByTestId("net-worth")).toBeVisible();
    await expect(
      page.getByText("1 record was replaced by an earlier version."),
    ).toBeVisible();
  });

  test("vault-access / Missing, added and replaced records are noticed / Nothing differs", async ({
    page,
  }) => {
    const { username, password } = await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await correctValue(page, "Savings", "1100");
    await addHolding(page, "Car", "500");
    await expect(page.getByTestId("holding")).toHaveCount(2);
    await openHistory(page, "Car");
    await page.getByRole("button", { name: "Delete", exact: true }).click();
    await page.getByRole("button", { name: "Confirm delete" }).click();
    await goTo(page, "Holdings");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await reopen(page, username, password);
    await goTo(page, "Holdings");
    expect(await holdingNames(page)).toHaveLength(1);
    await expect(page.getByText(INTEGRITY_NOTICE)).toHaveCount(0);
    await expect(page.getByTestId("integrity")).toHaveCount(0);
  });

  test("vault-access / Missing, added and replaced records are noticed / Whole earlier state", async ({
    page,
  }) => {
    const { username, password } = await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await lockOnOverview(page);
    const copy = copyStorage(username);
    await signIn(page, username, password);
    await expect(page.getByTestId("net-worth")).toBeVisible();
    await addHolding(page, "Car", "500");
    await expect(page.getByTestId("holding")).toHaveCount(2);
    await lockOnOverview(page);
    putBackStorage(username, copy);
    await signIn(page, username, password);
    await expect(page.getByTestId("net-worth")).toBeVisible();
    await goTo(page, "Holdings");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await expect(page.getByText(INTEGRITY_NOTICE)).toHaveCount(0);
    await expect(page.getByTestId("integrity")).toHaveCount(0);
  });

  test("vault-access / A change and the list are stored together / Two devices save at the same time", async ({
    page,
    browser,
    baseURL,
  }) => {
    const { username, password } = await createVault(page);
    const other = await freshPage(browser, baseURL);
    await other.goto("/");
    await signIn(other, username, password);
    await expect(other.getByTestId("net-worth")).toBeVisible();
    await Promise.all([
      addHolding(page, "Savings", "100"),
      addHolding(other, "Car", "200"),
    ]);
    await expect(page.getByRole("alert")).toHaveCount(0);
    await expect(other.getByRole("alert")).toHaveCount(0);
    await reopen(page, username, password);
    await goTo(page, "Holdings");
    await expect(page.getByTestId("holding")).toHaveCount(2);
    await expect(
      page.getByTestId("holding").filter({ hasText: "Savings" }),
    ).toHaveCount(1);
    await expect(
      page.getByTestId("holding").filter({ hasText: "Car" }),
    ).toHaveCount(1);
    await expect(page.getByText(INTEGRITY_NOTICE)).toHaveCount(0);
    await other.context().close();
  });

  test("vault-access / A change and the list are stored together / Save refused", async ({
    page,
  }) => {
    const { username } = await createVault(page);
    await addHolding(page, "Savings", "100");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    const before = JSON.stringify(copyStorage(username));
    await page.route(/\/api\/records\/[^/]+$/, (route) =>
      route.request().method() === "PUT" ||
      route.request().method() === "DELETE"
        ? route.continue({ method: "PUT", postData: "{}" })
        : route.continue(),
    );
    await openAdd(page);
    await page.getByLabel("Name", { exact: true }).fill("Car");
    await page.getByLabel("Value", { exact: true }).fill("200");
    await page.getByRole("button", { name: "Add holding" }).click();
    await expect(page.getByRole("alert").first()).toBeVisible();
    expect(JSON.stringify(copyStorage(username))).toBe(before);
  });

  test("vault-access / A change and the list are stored together / Connection lost after saving", async ({
    page,
    browser,
    baseURL,
  }) => {
    const { username, password } = await addTwo(page);
    let deletes = 0;
    await page.route(/\/api\/records\/[^/]+$/, (route) => {
      if (route.request().method() !== "DELETE") return route.continue();
      deletes++;
      return deletes === 1 ? route.continue() : route.abort();
    });
    await openHistory(page, "Savings");
    await page.getByRole("button", { name: "Delete", exact: true }).click();
    await page.getByRole("button", { name: "Confirm delete" }).click();
    await expect.poll(() => deletes).toBeGreaterThanOrEqual(2);
    await page.waitForTimeout(500);
    await page.context().close();
    const again = await freshPage(browser, baseURL);
    await again.goto("/");
    await signIn(again, username, password);
    await expect(again.getByTestId("net-worth")).toBeVisible();
    await expect(again.getByText(INTEGRITY_NOTICE)).toHaveCount(0);
    await goTo(again, "Holdings");
    await expect(again.getByText(INTEGRITY_NOTICE)).toHaveCount(0);
    await again.context().close();
  });

  test("vault-access / Existing vaults get their list / Vault without a list", async ({
    page,
  }) => {
    const { username, password } = await createVault(page);
    await addHolding(page, "Savings", "100");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await lockOnOverview(page);
    removeStoredList(username);
    await signIn(page, username, password);
    await expect(page.getByTestId("net-worth")).toBeVisible();
    await goTo(page, "Holdings");
    await expect(
      page.getByTestId("holding").filter({ hasText: "Savings" }),
    ).toHaveCount(1);
    await expect(page.getByText(INTEGRITY_NOTICE)).toHaveCount(0);
    await lockOnOverview(page);
    removeStoredRecord(username, "holding");
    await signIn(page, username, password);
    await expect(page.getByTestId("net-worth")).toBeVisible();
    await expect(page.getByText("1 record is missing.")).toBeVisible();
  });
});
