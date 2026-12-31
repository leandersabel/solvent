import type { Browser, Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import {
  addHolding,
  addHoldingIn,
  chooseFormats,
  closeAccount,
  fillDate,
  formatDate,
  hasNoHorizontalOverflow,
  makeBackupWithFormat,
  openAdd,
  restoreBackup,
  typeDate,
  openCalendar,
  type DateFormat,
  createVault,
  holdingRow,
  isoDate,
  isoMonthsAgo,
  lock,
  mockRates,
  openAccount,
  openHistory,
  openUpdate,
  pastSaturday,
  signIn,
  updateAll,
  goTo,
} from "./helpers";

const OLD = /\b(old|stale|outdated|overdue|expired)\b/i;

test.describe("net-worth", () => {
  test("net-worth / Order of dates / Default order", async ({ page }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000", "2026-03-07");
    const row = holdingRow(page, "Savings");
    await expect(row).toBeVisible();
    await expect(row).toContainText("2026-03-07");
  });

  async function showsDateAs(
    page: Page,
    format: DateFormat,
    written: string,
  ): Promise<void> {
    await createVault(page);
    await addHolding(page, "Savings", "1000", "2026-03-07");
    await expect(holdingRow(page, "Savings")).toBeVisible();
    await chooseFormats(page, { date: format });
    await goTo(page, "Holdings");
    const row = holdingRow(page, "Savings");
    await expect(row).toContainText(written);
    await expect(row).not.toContainText("2026-03-07");
  }

  test("net-worth / Order of dates / Order chosen", async ({ page }) => {
    await showsDateAs(page, "31.12.2026", "07.03.2026");
  });

  test("net-worth / Order of dates / Month first", async ({ page }) => {
    await showsDateAs(page, "12/31/2026", "03/07/2026");
  });

  test("net-worth / Order of dates / Slashes with day first", async ({
    page,
  }) => {
    await showsDateAs(page, "31/12/2026", "07/03/2026");
  });

  test("net-worth / Order of dates / Month as a word", async ({ page }) => {
    await showsDateAs(page, "31 Dec 2026", "07 Mar 2026");
  });

  test("net-worth / Order of dates / Formats shown as examples", async ({
    page,
  }) => {
    await createVault(page);
    const settings = await openAccount(page);
    const options = settings
      .getByLabel("Date format", { exact: true })
      .locator("option");
    expect((await options.allInnerTexts()).map((t) => t.trim()).sort()).toEqual(
      [
        "31.12.2026",
        "31/12/2026",
        "12/31/2026",
        "2026-12-31",
        "31 Dec 2026",
      ].sort(),
    );
    expect(await settings.innerText()).not.toMatch(/day-month-year/i);
    expect(await settings.innerText()).not.toMatch(/month-day-year/i);
    expect(await settings.innerText()).not.toMatch(/year-month-day/i);
  });

  test("net-worth / Order of dates / Day of a rate", async ({ page }) => {
    const { saturday, friday } = pastSaturday();
    await mockRates(page, {
      CHF: { per_eur: "0.9", day: friday },
      USD: { per_eur: "1", day: friday },
    });
    await createVault(page);
    await addHoldingIn(page, "Dollars", "100", "USD", "0.9", isoDate(-60));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await chooseFormats(page, { date: "31.12.2026" });
    const form = await openUpdate(page);
    await fillDate(form.getByLabel("Date"), saturday, "31.12.2026");
    const row = form.getByTestId("rate-row");
    await expect(row.getByLabel("Rate USD", { exact: true })).toHaveValue(
      "0.9",
    );
    const text = await row.innerText();
    expect(text).toContain(`Rate of ${formatDate(friday, "31.12.2026")}`);
    expect(text).not.toContain(friday);
  });

  test("net-worth / Order of dates / Date field shows the format", async ({
    browser,
    baseURL,
  }) => {
    const context = await browser.newContext({ baseURL, locale: "de-DE" });
    const page = await context.newPage();
    await createVault(page);
    await chooseFormats(page, { date: "12/31/2026" });
    await openAdd(page);
    await expect(page.getByLabel("Date")).toHaveValue(
      formatDate(isoDate(), "12/31/2026"),
    );
    await context.close();
  });

  test("net-worth / Order of dates / Date field in the update", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await chooseFormats(page, { date: "31.12.2026" });
    const form = await openUpdate(page);
    await expect(form.getByLabel("Date")).toHaveValue(
      formatDate(isoDate(), "31.12.2026"),
    );
  });

  test("net-worth / Order of dates / Date field in the custom range", async ({
    page,
  }) => {
    await createVault(page);
    await chooseFormats(page, { date: "31 Dec 2026" });
    await page
      .getByRole("button", { name: "Custom range", exact: true })
      .click();
    const word =
      /^\d{2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4}$/;
    expect(await page.getByLabel("From", { exact: true }).inputValue()).toMatch(
      word,
    );
    expect(await page.getByLabel("To", { exact: true }).inputValue()).toMatch(
      word,
    );
  });

  test("net-worth / Order of dates / Typing without leading zeros", async ({
    page,
  }) => {
    await createVault(page);
    await chooseFormats(page, { date: "31.12.2026" });
    await openAdd(page);
    const field = page.getByLabel("Date");
    await typeDate(field, "7.3.2026");
    await expect(field).toHaveValue("07.03.2026");
    await page.getByLabel("Name", { exact: true }).fill("Savings");
    await page.getByLabel("Value", { exact: true }).fill("1000");
    await page.getByRole("button", { name: "Add holding" }).click();
    await page.waitForURL((u) => u.hash === "#/holdings");
    await expect(holdingRow(page, "Savings")).toContainText("07.03.2026");
    await chooseFormats(page, { date: "2026-12-31" });
    await goTo(page, "Holdings");
    await expect(holdingRow(page, "Savings")).toContainText("2026-03-07");
  });

  test("net-worth / Order of dates / Typing a month as a number", async ({
    page,
  }) => {
    await createVault(page);
    await chooseFormats(page, { date: "31 Dec 2026" });
    await openAdd(page);
    const field = page.getByLabel("Date");
    await typeDate(field, "7 3 2026");
    await expect(field).toHaveValue("07 Mar 2026");
    await page.getByLabel("Name", { exact: true }).fill("Savings");
    await page.getByLabel("Value", { exact: true }).fill("1000");
    await page.getByRole("button", { name: "Add holding" }).click();
    await page.waitForURL((u) => u.hash === "#/holdings");
    await expect(holdingRow(page, "Savings")).toContainText("07 Mar 2026");
    await chooseFormats(page, { date: "2026-12-31" });
    await goTo(page, "Holdings");
    await expect(holdingRow(page, "Savings")).toContainText("2026-03-07");
  });

  test("net-worth / Order of dates / Date that cannot be read", async ({
    page,
  }) => {
    await createVault(page);
    await chooseFormats(page, { date: "31.12.2026" });
    await openAdd(page);
    await page.getByLabel("Name", { exact: true }).fill("Savings");
    await page.getByLabel("Value", { exact: true }).fill("1000");
    await typeDate(page.getByLabel("Date"), "2026-03-07");
    await page.getByRole("button", { name: "Add holding" }).click();
    await expect(page.getByRole("alert").first()).toContainText("31.12.2026");
    await expect(page).toHaveURL(/#\/add$/);
    await goTo(page, "Holdings");
    await expect(page.getByTestId("holding")).toHaveCount(0);
  });

  test("net-worth / Order of dates / Picking from the calendar", async ({
    page,
  }) => {
    await createVault(page);
    await chooseFormats(page, { date: "31.12.2026" });
    await openAdd(page);
    const field = page.getByLabel("Date");
    const calendar = await openCalendar(field);
    // Days after today cannot be picked, so early in a month go back one month.
    const today = new Date();
    const early = today.getDate() < 7;
    if (early)
      await calendar.getByRole("button", { name: "Previous month" }).click();
    await calendar.getByRole("button", { name: "7", exact: true }).click();
    await expect(calendar).toHaveCount(0);
    const month = new Date(
      today.getFullYear(),
      today.getMonth() - (early ? 1 : 0),
      7,
    );
    const iso = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}-07`;
    await expect(field).toHaveValue(formatDate(iso, "31.12.2026"));
  });

  test("net-worth / Order of dates / Calendar starts on Monday", async ({
    page,
  }) => {
    await createVault(page);
    await openAdd(page);
    const calendar = await openCalendar(page.getByLabel("Date"));
    const heads = await calendar.getByRole("columnheader").allInnerTexts();
    expect(heads).toHaveLength(7);
    expect(heads[0]).toMatch(/^mo/i);
    expect(heads[6]).toMatch(/^su/i);
  });

  test("net-worth / Order of dates / No days after today", async ({ page }) => {
    await createVault(page);
    await openAdd(page);
    const calendar = await openCalendar(page.getByLabel("Date"));
    const today = new Date();
    const tomorrow = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() + 1,
    );
    if (tomorrow.getMonth() === today.getMonth()) {
      await expect(
        calendar.getByRole("button", {
          name: String(tomorrow.getDate()),
          exact: true,
        }),
      ).toBeDisabled();
    } else {
      const next = calendar.getByRole("button", { name: "Next month" });
      if (await next.isEnabled()) {
        await next.click();
        await expect(
          calendar.getByRole("button", { name: "1", exact: true }),
        ).toBeDisabled();
      } else {
        await expect(next).toBeDisabled();
      }
    }
  });

  test("net-worth / Order of dates / Keyboard only", async ({ page }) => {
    await createVault(page);
    await chooseFormats(page, { date: "31.12.2026" });
    await openAdd(page);
    await page.getByLabel("Name", { exact: true }).focus();
    await page.keyboard.press("Tab"); // Value
    await page.keyboard.type("1000");
    await page.keyboard.press("Tab"); // Date
    const field = page.getByLabel("Date");
    await expect(field).toBeFocused();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.type("7.3.2026");
    await page.keyboard.press("Tab");
    await expect(field).toHaveValue("07.03.2026");

    // The calendar button follows the field; Enter opens it, the focus lies on
    // the day of the field, arrow keys move by day and Enter picks.
    await expect(
      page.getByRole("button", { name: "Open calendar" }),
    ).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(field).toHaveValue("06.03.2026");
  });

  test("net-worth / Order of dates / Phone width", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 700 });
    await createVault(page);
    await chooseFormats(page, { date: "31.12.2026" });
    await openAdd(page);
    expect(await hasNoHorizontalOverflow(page)).toBe(true);
    const field = page.getByLabel("Date");
    const box = await field.boundingBox();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(375);
    const calendar = await openCalendar(field);
    const cal = await calendar.boundingBox();
    expect(cal!.x).toBeGreaterThanOrEqual(0);
    expect(cal!.x + cal!.width).toBeLessThanOrEqual(375);
    expect(await hasNoHorizontalOverflow(page)).toBe(true);
    const today = new Date();
    const early = today.getDate() < 2;
    if (early)
      await calendar.getByRole("button", { name: "Previous month" }).click();
    await calendar.getByRole("button", { name: "1", exact: true }).click();
    await expect(calendar).toHaveCount(0);
    const month = new Date(
      today.getFullYear(),
      today.getMonth() - (early ? 1 : 0),
      1,
    );
    const iso = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}-01`;
    await expect(field).toHaveValue(formatDate(iso, "31.12.2026"));
    await typeDate(field, "7.3.2026");
    await expect(field).toHaveValue("07.03.2026");
  });

  test("net-worth / Order of dates / Stored as year-month-day", async ({
    page,
    browser,
    baseURL,
  }) => {
    const iso = isoDate(-1);
    const backup = await makeBackupWithFormat(
      browser,
      baseURL,
      "12/31/2026",
      iso,
    );
    await createVault(page);
    await restoreBackup(page, backup.file, backup.password);
    await expect(page.getByRole("status")).toContainText("Backup restored");
    await closeAccount(page);
    await goTo(page, "Holdings");
    await expect(holdingRow(page, "Savings")).toContainText(
      formatDate(iso, "12/31/2026"),
    );
    await chooseFormats(page, { date: "2026-12-31" });
    await goTo(page, "Holdings");
    await expect(holdingRow(page, "Savings")).toContainText(iso);
  });

  async function oldVaultKeeps(
    page: Page,
    browser: Browser,
    baseURL: string | undefined,
    format: DateFormat,
  ): Promise<void> {
    const iso = isoDate(-1);
    const backup = await makeBackupWithFormat(browser, baseURL, format, iso);
    await createVault(page);
    await chooseFormats(page, {
      date: format === "31 Dec 2026" ? "31.12.2026" : "31 Dec 2026",
    });
    await restoreBackup(page, backup.file, backup.password);
    await expect(page.getByRole("status")).toContainText("Backup restored");
    await closeAccount(page);
    await goTo(page, "Holdings");
    await expect(holdingRow(page, "Savings")).toContainText(
      formatDate(iso, format),
    );
  }

  test("net-worth / Order of dates / Old vault keeps its format", async ({
    page,
    browser,
    baseURL,
  }) => {
    await oldVaultKeeps(page, browser, baseURL, "31.12.2026");
  });

  test("net-worth / Order of dates / Old month-first vault keeps its format", async ({
    page,
    browser,
    baseURL,
  }) => {
    await oldVaultKeeps(page, browser, baseURL, "12/31/2026");
  });

  test("net-worth / Order of dates / Old year-first vault keeps its format", async ({
    page,
    browser,
    baseURL,
  }) => {
    await oldVaultKeeps(page, browser, baseURL, "2026-12-31");
  });

  test("net-worth / Thousands mark / Default mark", async ({ page }) => {
    await createVault(page);
    await addHolding(page, "House", "1234567");
    await expect(holdingRow(page, "House")).toBeVisible();
    await goTo(page, "Overview");
    await expect(page.getByTestId("net-worth")).toContainText("1234567");
  });

  test("net-worth / Thousands mark / Mark chosen", async ({ page }) => {
    await createVault(page);
    await addHolding(page, "House", "1234567");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await addHolding(page, "Mortgage", "-1500");
    await expect(page.getByTestId("holding")).toHaveCount(2);
    await chooseFormats(page, { mark: "Apostrophe" });
    await expect(page.getByTestId("net-worth")).toContainText(
      /1['’]233['’]067/,
    );
    await expect(page.getByTestId("chart-label-assets")).toContainText(
      /1['’]234['’]567/,
    );
    await expect(page.getByTestId("chart-label-debts")).toContainText(
      /-1['’]500/,
    );
    await goTo(page, "Holdings");
    await expect(holdingRow(page, "House")).toContainText(/1['’]234['’]567/);
  });

  test("net-worth / Thousands mark / Typed numbers unchanged", async ({
    page,
  }) => {
    await createVault(page);
    await chooseFormats(page, { mark: "Comma" });
    await addHolding(page, "Savings", "1234.50");
    await expect(holdingRow(page, "Savings")).toBeVisible();
    const history = await openHistory(page, "Savings");
    await expect(history.getByTestId("value")).toContainText("1,235");
    await history.getByRole("button", { name: "Correct" }).click();
    await expect(history.getByLabel("Value", { exact: true })).toHaveValue(
      "1234.50",
    );
  });

  test("net-worth / Formats are kept / Signing in again", async ({ page }) => {
    const { username, password } = await createVault(page);
    await addHolding(page, "Savings", "1234567", "2026-03-07");
    await expect(holdingRow(page, "Savings")).toBeVisible();
    await chooseFormats(page, { date: "31.12.2026", mark: "Point" });
    await goTo(page, "Holdings");
    await expect(holdingRow(page, "Savings")).toContainText("07.03.2026");
    await lock(page);
    await signIn(page, username, password);
    await expect(page.getByTestId("net-worth")).toContainText("1.234.567");
    await goTo(page, "Holdings");
    const row = holdingRow(page, "Savings");
    await expect(row).toBeVisible();
    await expect(row).toContainText("07.03.2026");
    await expect(row).toContainText("1.234.567");
  });

  test("net-worth / Formats are kept / Saving fails", async ({ page }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000", "2026-03-07");
    await expect(holdingRow(page, "Savings")).toBeVisible();
    const account = await openAccount(page);
    await page.route(/\/api\/records/, (route) => route.abort());
    await account
      .getByLabel("Date format", { exact: true })
      .selectOption({ label: "31.12.2026" });
    await expect(page.getByRole("alert").first()).toContainText(/not saved/i);
    await closeAccount(page);
    await goTo(page, "Holdings");
    const row = holdingRow(page, "Savings");
    await expect(row).toContainText("2026-03-07");
    await expect(row).not.toContainText("07.03.2026");
  });

  test("net-worth / Age of values / Recorded today", async ({ page }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000", isoDate(0));
    const row = holdingRow(page, "Savings");
    await expect(row.getByTestId("age")).toContainText(/today/i);
  });

  test("net-worth / Age of values / Recorded days ago", async ({ page }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000", isoDate(-3));
    const row = holdingRow(page, "Savings");
    await expect(row.getByTestId("age")).toContainText(/3 days ago/i);
  });

  test("net-worth / Age of values / Recorded long ago", async ({ page }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000", isoMonthsAgo(14));
    const row = holdingRow(page, "Savings");
    await expect(row.getByTestId("age")).toContainText(/1 year ago/i);
    expect(await row.innerText()).not.toMatch(OLD);
    const flagged = await row.evaluate((el) =>
      Array.from(el.querySelectorAll("*")).some((e) =>
        /\b(old|stale|outdated|overdue|warning|warn)\b/i.test(
          [e.className, e.getAttribute("title"), e.getAttribute("aria-label")]
            .map(String)
            .join(" "),
        ),
      ),
    );
    expect(flagged).toBe(false);
  });

  test("net-worth / Age of values / Values in the history", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000", isoDate(-40));
    await expect(holdingRow(page, "Savings")).toBeVisible();
    await updateAll(page, { Savings: "1100" }, isoDate(0));
    await expect(holdingRow(page, "Savings").getByTestId("age")).toContainText(
      /today/i,
    );
    const history = await openHistory(page, "Savings");
    const values = history.getByTestId("value");
    await expect(values).toHaveCount(2);
    await expect(values.nth(0).getByTestId("age")).toHaveText(/today/i);
    await expect(values.nth(1).getByTestId("age")).toHaveText(/1 month ago/i);
  });
});
