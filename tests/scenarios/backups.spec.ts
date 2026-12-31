import { STRONG, expect, test } from "./fixtures";
import {
  addHolding,
  closeAccount,
  createVault,
  dimensionEl,
  downloadBackup,
  figure,
  freshPage,
  lock,
  makeBackup,
  openAccount,
  openDimensions,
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
    await account.getByLabel("New password").fill(NEW);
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

    await lock(page);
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

  // The first version that offered backups is the version under test: no older
  // file exists yet, so the file is one that this version downloads.
  test("backups / Backups from other versions / File of an earlier version", async ({
    page,
    browser,
    baseURL,
  }) => {
    const backup = await makeBackup(browser, baseURL, { Savings: "1250" });
    await createVault(page);
    await addHolding(page, "Car", "9000");
    await expect(page.getByTestId("holding")).toHaveCount(1);

    await restoreBackup(page, backup.file, backup.password);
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
});
