import { expect, test } from "./fixtures";
import {
  addHolding,
  addHoldingIn,
  chooseFormats,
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
  closeAccount,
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

  test("net-worth / Order of dates / Order chosen", async ({ page }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000", "2026-03-07");
    await expect(holdingRow(page, "Savings")).toBeVisible();
    await chooseFormats(page, { order: "Day-month-year" });
    await goTo(page, "Holdings");
    const row = holdingRow(page, "Savings");
    await expect(row).toContainText("07.03.2026");
    await expect(row).not.toContainText("2026-03-07");
  });

  test("net-worth / Order of dates / Month first", async ({ page }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000", "2026-03-07");
    await expect(holdingRow(page, "Savings")).toBeVisible();
    await chooseFormats(page, { order: "Month-day-year" });
    await goTo(page, "Holdings");
    const row = holdingRow(page, "Savings");
    await expect(row).toContainText("03/07/2026");
    await expect(row).not.toContainText("2026-03-07");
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
    await chooseFormats(page, { order: "Day-month-year" });
    const form = await openUpdate(page);
    await form.getByLabel("Date").fill(saturday);
    const row = form.getByTestId("rate-row");
    await expect(row.getByLabel("Rate USD", { exact: true })).toHaveValue(
      "0.9",
    );
    const [y, m, d] = friday.split("-");
    const text = await row.innerText();
    expect(text).toContain(`Rate of ${d}.${m}.${y}`);
    expect(text).not.toContain(friday);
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
    await chooseFormats(page, { order: "Day-month-year", mark: "Point" });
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
      .getByLabel("Date order", { exact: true })
      .selectOption({ label: "Day-month-year" });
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
