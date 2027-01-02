import { STRONG, expect, test } from "./fixtures";
import {
  type BackupDoc,
  asEarlierFile,
  withKdf,
  contentOf,
  dataKeyOf,
  holdingRecord,
  seal,
  valueRecords,
} from "./backup-files";
import {
  addHolding,
  closeAccount,
  closeHistory,
  createVault,
  damageRecords,
  removeStoredRecord,
  INTEGRITY_NOTICE,
  dimensionEl,
  downloadBackup,
  figure,
  freshPage,
  lock,
  lockOnOverview,
  makeBackup,
  openAccount,
  openDimensions,
  openHistory,
  restoreBackup,
  signIn,
  defineDimensions,
  goTo,
} from "./helpers";

const JSON_HEADERS = {
  "Content-Type": "application/json",
  "X-Solvent-Request": "1",
};

/** Waits for the holdings on Holdings to be exactly these names. */
async function expectHoldings(
  page: import("@playwright/test").Page,
  names: string[],
) {
  await goTo(page, "Holdings");
  const rows = page.getByTestId("holding");
  await expect(rows).toHaveCount(names.length);
  for (const name of names) {
    await expect(rows.filter({ hasText: name })).toHaveCount(1);
  }
}

test.describe("backups", () => {
  test("backups / Download a backup / Download", async ({ page }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1250");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    const file = await downloadBackup(page);
    expect(file.length).toBeGreaterThan(0);
    const text = file.toString("latin1");
    expect(text).not.toContain("Savings");
    expect(text).not.toContain("1250");
    const doc = JSON.parse(text);
    expect(typeof doc.manifest).toBe("string");
    expect(doc.manifest.length).toBeGreaterThan(0);
  });

  test("backups / Download a backup / Locked with the current password", async ({
    page,
  }) => {
    const NEW = "violet anchor hums beyond eleven calm rivers";
    const { password: OLD } = await createVault(page);
    await addHolding(page, "Savings", "1250");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    const before = await downloadBackup(page);

    const account = await openAccount(page);
    await account.getByLabel("Current password").fill(OLD);
    await account.getByLabel("New password", { exact: true }).fill(NEW);
    await account.getByLabel("Repeat new password", { exact: true }).fill(NEW);
    await account.getByRole("button", { name: "Change password" }).click();
    await expect(account.getByRole("status")).toContainText("Password changed");
    await closeAccount(page);
    const after = await downloadBackup(page);

    await restoreBackup(page, before, OLD);
    await expect(page.getByRole("status")).toContainText("Backup restored");
    await restoreBackup(page, after, OLD);
    await expect(page.getByRole("alert")).toContainText("does not open");
    await restoreBackup(page, after, NEW);
    await expect(page.getByRole("status")).toContainText("Backup restored");
    await closeAccount(page);
    await expectHoldings(page, ["Savings"]);
  });

  test("backups / Restore a backup / Restore replaces everything", async ({
    page,
    browser,
    baseURL,
  }) => {
    const backup = await makeBackup(
      browser,
      baseURL,
      { Savings: "1250" },
      { currency: "CHF" },
    );
    await createVault(page, { currency: "EUR" });
    await defineDimensions(page, { Liquidity: ["Cash"] });
    await addHolding(page, "Car", "9000");
    await expect(page.getByTestId("holding")).toHaveCount(1);

    await restoreBackup(page, backup.file, backup.password);
    await expect(page.getByRole("status")).toContainText("Backup restored");
    await closeAccount(page);

    await expect(page.getByTestId("net-worth")).toContainText("CHF");
    await expect(page.getByTestId("net-worth")).not.toContainText("EUR");
    expect(await figure(page.getByTestId("net-worth"))).toBe("1250");
    await expectHoldings(page, ["Savings"]);
    await openDimensions(page);
    await expect(dimensionEl(page, "Liquidity")).toHaveCount(0);
  });

  test("backups / A restore does not outlive its vault / Locked during a restore", async ({
    page,
    browser,
    baseURL,
  }) => {
    const backup = await makeBackup(browser, baseURL, {
      "Restored savings": "1250",
    });
    await createVault(page);
    await addHolding(page, "Own holding", "9000");
    await expect(page.getByTestId("holding")).toHaveCount(1);

    // The server takes the restore, but its answer reaches the page late.
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    await page.route("**/api/records", async (route) => {
      if (route.request().method() !== "PUT") return route.continue();
      const response = await route.fetch();
      await gate;
      await route.fulfill({ response });
    });
    const sent = page.waitForRequest(
      (r) => r.method() === "PUT" && r.url().endsWith("/api/records"),
    );
    await restoreBackup(page, backup.file, backup.password);
    await sent;
    await page.getByRole("button", { name: "Lock", exact: true }).click();
    await expect(
      page.getByRole("button", { name: "Open vault" }),
    ).toBeVisible();
    release();
    await page.waitForTimeout(1500);

    await expect(
      page.getByRole("button", { name: "Open vault" }),
    ).toBeVisible();
    await expect(page.getByTestId("net-worth")).toHaveCount(0);
    const text = await page.evaluate(
      () => document.documentElement.textContent ?? "",
    );
    for (const secret of ["Restored savings", "Own holding", "1250", "9000"])
      expect(text).not.toContain(secret);
  });

  test("backups / Restore a backup / Restore into another account", async ({
    page,
    browser,
    baseURL,
  }) => {
    const backup = await makeBackup(browser, baseURL, { Savings: "1250" });
    const ben = await createVault(page);
    await addHolding(page, "Car", "9000");
    await expect(page.getByTestId("holding")).toHaveCount(1);

    await restoreBackup(page, backup.file, backup.password);
    await expect(page.getByRole("status")).toContainText("Backup restored");
    await closeAccount(page);
    await expectHoldings(page, ["Savings"]);

    await lockOnOverview(page);
    await signIn(page, ben.username, ben.password);
    await expect(page.getByTestId("net-worth")).toBeVisible();
    expect(await figure(page.getByTestId("net-worth"))).toBe("1250");
    await expectHoldings(page, ["Savings"]);
  });

  test("backups / Restore is all or nothing / Wrong password for the file", async ({
    page,
    browser,
    baseURL,
  }) => {
    const backup = await makeBackup(browser, baseURL, { Savings: "1250" });
    await createVault(page);
    await addHolding(page, "Car", "9000");
    await expect(page.getByTestId("holding")).toHaveCount(1);

    await restoreBackup(page, backup.file, "a wrong password for this file 99");
    await expect(page.getByRole("alert")).toContainText("does not open");
    await closeAccount(page);
    await expectHoldings(page, ["Car"]);
    await page.reload();
    await expect(
      page.getByRole("button", { name: "Open vault" }),
    ).toBeVisible();
  });

  test("backups / Restore is all or nothing / Damaged file", async ({
    page,
    browser,
    baseURL,
  }) => {
    const backup = await makeBackup(browser, baseURL, { Savings: "1250" });
    const doc = JSON.parse(backup.file.toString("utf8"));
    // Change one character in the middle of the longest text of the file.
    let longest: { holder: Record<string, unknown>; key: string } | undefined;
    const walk = (node: unknown) => {
      if (node && typeof node === "object") {
        for (const [key, value] of Object.entries(node)) {
          if (
            typeof value === "string" &&
            value.length >
              (longest ? String(longest.holder[longest.key]).length : 0)
          ) {
            longest = { holder: node as Record<string, unknown>, key };
          }
          walk(value);
        }
      }
    };
    walk(doc);
    const text = String(longest!.holder[longest!.key]);
    const mid = Math.floor(text.length / 2);
    const swapped = text[mid] === "A" ? "B" : "A";
    longest!.holder[longest!.key] =
      text.slice(0, mid) + swapped + text.slice(mid + 1);

    await createVault(page);
    await addHolding(page, "Car", "9000");
    await expect(page.getByTestId("holding")).toHaveCount(1);

    await restoreBackup(page, JSON.stringify(doc), backup.password);
    await expect(page.getByRole("alert")).toContainText("cannot be restored");
    await closeAccount(page);
    await expectHoldings(page, ["Car"]);
  });

  test("backups / Restore is all or nothing / Record removed from the file", async ({
    page,
    browser,
    baseURL,
  }) => {
    const backup = await makeBackup(browser, baseURL, {
      Savings: "1500",
      Mortgage: "-500000",
    });
    const doc: BackupDoc = JSON.parse(backup.file.toString("utf8"));
    const key = await dataKeyOf(doc, backup.password);
    const [mortgageValue] = await valueRecords(doc, key, "Mortgage");
    expect(mortgageValue).toBeDefined();
    doc.records = doc.records.filter((r) => r.id !== mortgageValue!.id);

    await createVault(page);
    await addHolding(page, "Car", "9000");
    await expect(page.getByTestId("holding")).toHaveCount(1);

    await restoreBackup(page, JSON.stringify(doc), backup.password);
    await expect(page.getByRole("alert")).toContainText("cannot be restored");
    await closeAccount(page);
    await expectHoldings(page, ["Car"]);
  });

  test("backups / Restore is all or nothing / Record replaced by an older one", async ({
    page,
    browser,
    baseURL,
  }) => {
    const other = await freshPage(browser, baseURL);
    const { password } = await createVault(other);
    await addHolding(other, "Savings", "1000");
    await expect(other.getByTestId("holding")).toHaveCount(1);
    const earlier: BackupDoc = JSON.parse(
      (await downloadBackup(other)).toString("utf8"),
    );
    const history = await openHistory(other, "Savings");
    await history
      .getByTestId("value")
      .getByRole("button", { name: "Correct" })
      .click();
    await history.getByLabel("Value", { exact: true }).fill("1100");
    await history.getByRole("button", { name: "Save correction" }).click();
    await expect(history.getByTestId("value")).toContainText(/1\D?100/);
    await closeHistory(other);
    const later: BackupDoc = JSON.parse(
      (await downloadBackup(other)).toString("utf8"),
    );
    await other.context().close();

    const key = await dataKeyOf(later, password);
    const [now] = await valueRecords(later, key, "Savings");
    const [old] = await valueRecords(earlier, key, "Savings");
    expect(now!.id).toBe(old!.id);
    expect(now!.version).toBeGreaterThan(old!.version);
    later.records = later.records.map((r) => (r.id === old!.id ? old! : r));

    await createVault(page);
    await addHolding(page, "Car", "9000");
    await expect(page.getByTestId("holding")).toHaveCount(1);

    await restoreBackup(page, JSON.stringify(later), password);
    await expect(page.getByRole("alert")).toContainText("cannot be restored");
    await closeAccount(page);
    await expectHoldings(page, ["Car"]);
  });

  test("backups / Restore is all or nothing / Unusable contents", async ({
    page,
    browser,
    baseURL,
  }) => {
    const backup = await makeBackup(browser, baseURL, { Savings: "1250" });
    const doc: BackupDoc = JSON.parse(backup.file.toString("utf8"));
    const key = await dataKeyOf(doc, backup.password);
    const holding = await holdingRecord(doc, key, "Savings");
    // The holding is sealed again with the same key and version, but empty.
    // The list of records is left out, so only the contents can be refused.
    delete doc.manifest;
    doc.records = await Promise.all(
      doc.records.map((r) =>
        r.id === holding.id
          ? seal(doc, key, { id: r.id, type: r.type, version: r.version }, {})
          : r,
      ),
    );
    expect(
      await contentOf(
        doc,
        key,
        doc.records.find((r) => r.id === holding.id)!,
      ),
    ).toEqual({});

    await createVault(page);
    await addHolding(page, "Car", "9000");
    await expect(page.getByTestId("holding")).toHaveCount(1);

    await restoreBackup(page, JSON.stringify(doc), backup.password);
    await expect(page.getByRole("alert")).toContainText("cannot be restored");
    await closeAccount(page);
    await expectHoldings(page, ["Car"]);
  });

  test("backups / Restore is all or nothing / Unclear answer after the vault was replaced", async ({
    page,
    browser,
    baseURL,
  }) => {
    const backup = await makeBackup(browser, baseURL, { Savings: "1250" });
    await createVault(page);
    await addHolding(page, "Car", "9000");
    await expect(page.getByTestId("holding")).toHaveCount(1);

    // The server replaces the records, and the answer never arrives.
    await page.route(
      (url) => url.pathname === "/api/records",
      async (route) => {
        if (route.request().method() !== "PUT") return route.continue();
        await route.fetch();
        await route.abort("connectionreset");
      },
    );
    await restoreBackup(page, backup.file, backup.password);
    await expect(page.getByRole("status")).toContainText("Backup restored");
    await closeAccount(page);
    await expectHoldings(page, ["Savings"]);
  });

  test("backups / Restore is all or nothing / Unclear answer before the vault was replaced", async ({
    page,
    browser,
    baseURL,
  }) => {
    const backup = await makeBackup(browser, baseURL, { Savings: "1250" });
    await createVault(page);
    await addHolding(page, "Car", "9000");
    await expect(page.getByTestId("holding")).toHaveCount(1);

    // The request never reaches the server.
    await page.route(
      (url) => url.pathname === "/api/records",
      async (route) => {
        if (route.request().method() !== "PUT") return route.continue();
        await route.abort("connectionreset");
      },
    );
    await restoreBackup(page, backup.file, backup.password);
    await expect(page.getByRole("alert")).toContainText("not restored");
    await closeAccount(page);
    await expectHoldings(page, ["Car"]);
  });

  test("backups / Restore is all or nothing / Not a backup", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Car", "9000");
    await expect(page.getByTestId("holding")).toHaveCount(1);

    await restoreBackup(page, "This is just a note, not a backup.", STRONG);
    await expect(page.getByRole("alert")).toContainText("not a backup");
    await closeAccount(page);
    await expectHoldings(page, ["Car"]);
  });

  test("backups / Protection recorded in the backup / Settings in the file", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1250");
    const doc = JSON.parse((await downloadBackup(page)).toString("utf8"));
    expect(doc.kdf).toEqual({ v: 2, m: 65536, t: 3, p: 1 });
  });

  test("backups / Protection recorded in the backup / Weaker settings in the file", async ({
    page,
    browser,
    baseURL,
  }) => {
    const backup = await makeBackup(browser, baseURL, { Savings: "1250" });
    const made: BackupDoc = JSON.parse(backup.file.toString("utf8"));
    // The file opens with its password, but its protection is weaker.
    const doc = await withKdf(made, backup.password, {
      v: 2,
      m: 8192,
      t: 1,
      p: 1,
    });
    await createVault(page);
    await addHolding(page, "Car", "9000");
    await expect(page.getByTestId("holding")).toHaveCount(1);

    await restoreBackup(page, JSON.stringify(doc), backup.password);
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page.getByRole("status")).toHaveCount(0);
    await closeAccount(page);
    await expectHoldings(page, ["Car"]);
  });

  test("backups / Protection recorded in the backup / File of an earlier version", async ({
    page,
    browser,
    baseURL,
  }) => {
    const backup = await makeBackup(browser, baseURL, { Savings: "1250" });
    const doc: BackupDoc = JSON.parse(backup.file.toString("utf8"));
    const earlier = await asEarlierFile(doc, backup.password);
    expect(earlier.kdf).toBeUndefined();
    expect(earlier.format).toBe(1);
    await createVault(page);
    await addHolding(page, "Car", "9000");
    await expect(page.getByTestId("holding")).toHaveCount(1);

    await restoreBackup(page, JSON.stringify(earlier), backup.password);
    await expect(page.getByRole("status")).toContainText("Backup restored");
    await closeAccount(page);
    await expectHoldings(page, ["Savings"]);
  });

  // A file made without the list of records is a file that this version
  // downloads with its list taken out.
  test("backups / Backups from other versions / File of an earlier version", async ({
    page,
    browser,
    baseURL,
  }) => {
    const backup = await makeBackup(browser, baseURL, { Savings: "1250" });
    const doc = JSON.parse(backup.file.toString("utf8"));
    expect(typeof doc.manifest).toBe("string");
    delete doc.manifest;
    await createVault(page);
    await addHolding(page, "Car", "9000");
    await expect(page.getByTestId("holding")).toHaveCount(1);

    await restoreBackup(page, JSON.stringify(doc), backup.password);
    await expect(page.getByRole("status")).toContainText("Backup restored");
    await closeAccount(page);
    await expectHoldings(page, ["Savings"]);
  });

  test("backups / Backups from other versions / File of a newer version", async ({
    page,
    browser,
    baseURL,
  }) => {
    const backup = await makeBackup(browser, baseURL, { Savings: "1250" });
    const doc = JSON.parse(backup.file.toString("utf8"));
    expect(typeof doc.format).toBe("number");
    doc.format += 1;

    await createVault(page);
    await addHolding(page, "Car", "9000");
    await expect(page.getByTestId("holding")).toHaveCount(1);

    await restoreBackup(page, JSON.stringify(doc), backup.password);
    await expect(page.getByRole("alert")).toContainText("newer version");
    await closeAccount(page);
    await expectHoldings(page, ["Car"]);
  });

  test("backups / A backup is not a way in / Not offered when signed out", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(
      page.getByRole("button", { name: "Open vault" }),
    ).toBeVisible();
    await expect(page.locator("input[type=file]")).toHaveCount(0);
    await expect(page.getByText(/restore/i)).toHaveCount(0);
    await expect(page.getByRole("button", { name: /restore/i })).toHaveCount(0);
  });

  test("backups / A backup is not a way in / Restore does not change the password", async ({
    page,
    browser,
    baseURL,
  }) => {
    const first = "first backup password copper lantern drifts";
    const second = "second vault password violet anchor hums";
    const other = await freshPage(browser, baseURL);
    await createVault(other, { password: first });
    await addHolding(other, "Savings", "1250");
    await expect(other.getByTestId("holding")).toHaveCount(1);
    const file = await downloadBackup(other);
    await other.context().close();

    const user = await createVault(page, { password: second });
    await restoreBackup(page, file, first);
    await expect(page.getByRole("status")).toContainText("Backup restored");
    await closeAccount(page);
    await lock(page);

    await signIn(page, user.username, second);
    await expect(page.getByTestId("net-worth")).toBeVisible();
    await lock(page);
    await signIn(page, user.username, first);
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page.getByTestId("net-worth")).toHaveCount(0);
  });

  test("backups / A backup is not a way in / Server refuses without a session", async ({
    request,
  }) => {
    const response = await request.put("/api/records", {
      headers: JSON_HEADERS,
      data: { records: [] },
      failOnStatusCode: false,
    });
    expect(response.status()).toBe(401);
  });

  test("backups / Restore repairs a damaged vault / Restore into a damaged vault", async ({
    page,
    browser,
    baseURL,
  }) => {
    const backup = await makeBackup(browser, baseURL, { Savings: "1250" });
    const { username, password } = await createVault(page);
    await addHolding(page, "Car", "9000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await damageRecords(page, 1);
    await lockOnOverview(page);
    await signIn(page, username, password);
    await expect(page.getByTestId("net-worth")).toBeVisible();
    await expect(page.getByText("1 record is damaged")).toBeVisible();

    await restoreBackup(page, backup.file, backup.password);
    await expect(page.getByRole("status")).toContainText("Backup restored");
    await closeAccount(page);
    await expectHoldings(page, ["Savings"]);
    await expect(page.getByText(/damaged/i)).toHaveCount(0);
  });

  test("backups / A restore leaves the vault consistent / Restore into a vault with missing records", async ({
    page,
    browser,
    baseURL,
  }) => {
    const backup = await makeBackup(browser, baseURL, { Savings: "1250" });
    const { username, password } = await createVault(page);
    await addHolding(page, "Car", "9000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await lockOnOverview(page);
    removeStoredRecord(username, "holding");
    await signIn(page, username, password);
    await expect(page.getByTestId("net-worth")).toBeVisible();
    await expect(page.getByText("1 record is missing.")).toBeVisible();

    await restoreBackup(page, backup.file, backup.password);
    await expect(page.getByRole("status")).toContainText("Backup restored");
    await closeAccount(page);
    await expectHoldings(page, ["Savings"]);
    await expect(page.getByText(INTEGRITY_NOTICE)).toHaveCount(0);
  });
});
