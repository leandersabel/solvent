import type { Locator } from "@playwright/test";
import { expect, test } from "./fixtures";
import {
  addHolding,
  addHoldingIn,
  chooseFormats,
  grayValue,
  isoMonthsAgo,
  recordValues,
  resultNetWorth,
  createVault,
  freshPage,
  holdingRow,
  isoDate,
  lock,
  mockRates,
  norm,
  openHistory,
  openUpdate,
  fillDate,
  rateField,
  recordingForm,
  recordingDate,
  valueField,
  pastSaturday,
  showsDate,
  signIn,
  goTo,
  openAdd,
} from "./helpers";

const GOLD_G = "Gold (g)";
const GOLD_OZ = "Gold (troy oz)";
const SILVER = "Silver (troy oz)";

/** Market in which 1 USD is 0.9 CHF and gold costs 1800 CHF per troy ounce. */
const MARKET = { CHF: "0.9", USD: "1", XAU: "0.0005" };

/** The rows that have a cell whose figure is `n`, whatever else the cell says. */
function withCell(rows: Locator, n: number): Locator {
  return rows.filter({
    has: rows
      .page()
      .getByRole("cell", { name: new RegExp(`^\\s*${n}(\\D|$)`) }),
  });
}

test.describe("holdings", () => {
  test("holdings / Units of a holding / Holding in a currency", async ({
    page,
  }) => {
    await mockRates(page);
    await createVault(page, { currency: "CHF" });
    await addHoldingIn(page, "Dollars", "100", "USD", "0.9");
    const row = holdingRow(page, "Dollars");
    await expect(row).toHaveCount(1);
    const text = await row.innerText();
    expect(norm(text)).toContain("100");
    expect(text).toContain("USD");
  });

  test("holdings / Units of a holding / Holding in a metal", async ({
    page,
  }) => {
    await mockRates(page);
    await createVault(page);
    await addHoldingIn(page, "Bars", "50", SILVER, "25");
    const row = holdingRow(page, "Bars");
    await expect(row).toHaveCount(1);
    const text = await row.innerText();
    expect(norm(text)).toContain("50");
    expect(text).toContain(SILVER);
  });

  test("holdings / Units of a holding / Holding in a named unit", async ({
    page,
  }) => {
    await mockRates(page);
    await createVault(page);
    await addHoldingIn(page, "Wine", "12", { named: "bottles" }, "30");
    const row = holdingRow(page, "Wine");
    await expect(row).toHaveCount(1);
    const text = await row.innerText();
    expect(norm(text)).toContain("12");
    expect(text).toContain("bottles");
  });

  test("holdings / Units of a holding / Unit kept", async ({
    page,
    browser,
    baseURL,
  }) => {
    await mockRates(page);
    const { username, password } = await createVault(page);
    await addHoldingIn(page, "Dollars", "100", "USD", "0.9");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await lock(page);

    const other = await freshPage(browser, baseURL);
    await other.goto("/");
    await signIn(other, username, password);
    await goTo(other, "Holdings");
    const row = holdingRow(other, "Dollars");
    await expect(row).toHaveCount(1);
    expect(await row.innerText()).toContain("USD");
    await other.context().close();
  });

  test("holdings / Metals in grams or troy ounces / Gold in grams", async ({
    page,
  }) => {
    await mockRates(page);
    await createVault(page);
    await addHoldingIn(page, "Coins", "100", GOLD_G, "70");
    const row = holdingRow(page, "Coins");
    await expect(row).toHaveCount(1);
    const text = await row.innerText();
    expect(norm(text)).toContain("100");
    expect(text).toContain(GOLD_G);
    await goTo(page, "Overview");
    await expect(page.getByTestId("net-worth")).toContainText(/7\D?000/);
  });

  test("holdings / Metals in grams or troy ounces / Gold in troy ounces", async ({
    page,
  }) => {
    await mockRates(page);
    await createVault(page);
    await addHoldingIn(page, "Bar", "2", GOLD_OZ, "2000");
    const row = holdingRow(page, "Bar");
    await expect(row).toHaveCount(1);
    const text = await row.innerText();
    expect(norm(text)).toContain("2");
    expect(text).toContain(GOLD_OZ);
    await goTo(page, "Overview");
    await expect(page.getByTestId("net-worth")).toContainText(/4\D?000/);
  });

  test("holdings / Metals in grams or troy ounces / Silver in grams", async ({
    page,
  }) => {
    await mockRates(page);
    await createVault(page);
    await addHoldingIn(page, "Bar", "100", "Silver (g)", "0.8");
    const row = holdingRow(page, "Bar");
    await expect(row).toHaveCount(1);
    const text = await row.innerText();
    expect(norm(text)).toContain("100");
    expect(text).toContain("Silver (g)");
    await goTo(page, "Overview");
    await expect(page.getByTestId("net-worth")).toContainText(/\b80\b/);
  });

  test("holdings / Metals in grams or troy ounces / Platinum and palladium in grams", async ({
    page,
  }) => {
    await mockRates(page);
    await createVault(page);
    await addHoldingIn(page, "Platinum bar", "10", "Platinum (g)", "30");
    await addHoldingIn(page, "Palladium bar", "10", "Palladium (g)", "35");
    const platinum = holdingRow(page, "Platinum bar");
    const palladium = holdingRow(page, "Palladium bar");
    await expect(platinum).toHaveCount(1);
    await expect(palladium).toHaveCount(1);
    expect(await platinum.innerText()).toContain("Platinum (g)");
    expect(await palladium.innerText()).toContain("Palladium (g)");
    await goTo(page, "Overview");
    await expect(page.getByTestId("net-worth")).toContainText(/\b650\b/);
  });

  test("holdings / Metals in grams or troy ounces / Market rate per gram", async ({
    page,
  }) => {
    await mockRates(page, { CHF: "0.9", XAG: "0.03" });
    await createVault(page, { currency: "CHF" });
    await openAdd(page);
    const unit = page.getByLabel("Unit", { exact: true });
    const rate = page.getByLabel("Rate", { exact: true });
    await unit.selectOption({ label: "Silver (g)" });
    await expect(rate).toHaveValue(/^0\.96/);
    await unit.selectOption({ label: "Silver (troy oz)" });
    await expect(rate).toHaveValue(/^30(\.0+)?$/);
  });

  test("holdings / Metals in grams or troy ounces / Existing holding keeps its unit", async ({
    page,
    browser,
    baseURL,
  }) => {
    await mockRates(page);
    const { username, password } = await createVault(page);
    await addHoldingIn(page, "Bars", "5", SILVER, "25");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await lock(page);

    const other = await freshPage(browser, baseURL);
    await other.goto("/");
    await signIn(other, username, password);
    await goTo(other, "Holdings");
    const row = holdingRow(other, "Bars");
    await expect(row).toHaveCount(1);
    expect(await row.innerText()).toContain(SILVER);
    await other.context().close();
  });

  test("holdings / Proposed rates / Rates proposed", async ({ page }) => {
    const mock = await mockRates(page);
    await createVault(page);
    const past = isoDate(-10);
    await addHoldingIn(page, "Dollars", "100", "USD", "0.9", past);
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await addHoldingIn(page, "Coins", "100", GOLD_G, "55", past);
    await expect(page.getByTestId("holding")).toHaveCount(2);
    mock.table = MARKET;
    await openUpdate(page);
    await expect(rateField(page, "USD")).toHaveValue("0.9");
    // 1800 per troy ounce is about 57.87 per gram.
    await expect(rateField(page, "XAU-g")).toHaveValue(/^57\.8/);
    await expect(page.getByTestId("rate-row")).toHaveCount(2);
    for (const row of await page.getByTestId("rate-row").all()) {
      expect(showsDate(await row.innerText(), isoDate())).toBe(true);
    }
  });

  test("holdings / Proposed rates / Rate changed", async ({ page }) => {
    const mock = await mockRates(page);
    await createVault(page);
    await addHoldingIn(page, "Dollars", "1", "USD", "0.9", isoDate(-10));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    mock.table = MARKET;
    await openUpdate(page);
    const rate = rateField(page, "USD");
    await expect(rate).toHaveValue("0.9");
    await rate.fill("0.85");
    await valueField(page, "Dollars").fill("100");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await goTo(page, "Overview");
    await expect(page.getByTestId("net-worth")).toContainText(/\b85\b/);
    const history = await openHistory(page, "Dollars");
    const row = withCell(history.getByTestId("value"), 100);
    await expect(row).toHaveCount(1);
    await expect(row).toContainText("0.85");
  });

  test("holdings / Proposed rates / Date changed", async ({ page }) => {
    const past = isoDate(0, -3);
    await mockRates(page, (date) =>
      date === past ? { CHF: "0.9", USD: "1.2" } : { CHF: "0.9", USD: "1" },
    );
    await createVault(page);
    await addHoldingIn(page, "Dollars", "100", "USD", "0.9", isoDate(-10));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await openUpdate(page);
    const rate = rateField(page, "USD");
    await expect(rate).toHaveValue("0.9");
    await fillDate(recordingDate(page), past);
    await expect(rate).toHaveValue("0.75");
  });

  test("holdings / Proposed rates / No rate for the main currency or a named unit", async ({
    page,
  }) => {
    await mockRates(page, { ...MARKET, EUR: "0.95" });
    await createVault(page, { currency: "CHF" });
    const past = isoDate(-10);
    await addHolding(page, "Savings", "1000", past);
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await addHoldingIn(page, "Wine", "12", { named: "bottles" }, "30", past);
    await expect(page.getByTestId("holding")).toHaveCount(2);
    await openUpdate(page);
    await expect(rateField(page, "CHF")).toHaveCount(0);
    await expect(page.getByText(/Rate of/)).toHaveCount(0);
  });

  test("holdings / Proposed rates / Metal before March 2024", async ({
    page,
  }) => {
    const old = "2024-01-05";
    await mockRates(page, (date): Record<string, string> =>
      date === old ? { CHF: "0.9", XAU: "0.0005" } : {},
    );
    await createVault(page);
    await addHoldingIn(page, "Coins", "100", GOLD_G, "55", isoDate(-10));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await openUpdate(page);
    await fillDate(recordingDate(page), old);
    await expect(rateField(page, "XAU-g")).toHaveValue(/^\d/);
    await expect(rateField(page, "XAU-g")).not.toHaveValue("");
  });

  test("holdings / Proposed rates / No market rate for the date", async ({
    page,
  }) => {
    await mockRates(page);
    await createVault(page);
    await addHoldingIn(page, "Coins", "100", GOLD_G, "55", isoDate(-10));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await openUpdate(page);
    await fillDate(recordingDate(page), "1980-06-02");
    await expect(
      page
        .getByRole("alert")
        .or(page.getByRole("status"))
        .filter({ hasText: "No market rate exists for that date." }),
    ).toBeVisible();
    await expect(page.getByText(/could not be looked up/i)).toHaveCount(0);
    await expect(rateField(page, "XAU-g")).toHaveValue("");
  });

  test("holdings / Proposed rates / Lookup fails", async ({ page }) => {
    const mock = await mockRates(page);
    await createVault(page);
    await addHoldingIn(page, "Dollars", "1", "USD", "0.9", isoDate(-10));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    mock.fail = true;
    await openUpdate(page);
    await valueField(page, "Dollars").fill("100");
    await rateField(page, "USD").fill("0.9");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByRole("alert")).toContainText(
      /could not be looked up/i,
    );
    await goTo(page, "Holdings");
    await expect(withCell(holdingRow(page, "Dollars"), 100)).toHaveCount(1);
    await goTo(page, "Overview");
    await expect(page.getByTestId("net-worth")).toContainText(/\b90\b/);
    const history = await openHistory(page, "Dollars");
    await expect(withCell(history.getByTestId("value"), 100)).toContainText(
      "0.9",
    );
  });

  test("holdings / Day of a rate / Rate of an earlier day", async ({
    page,
  }) => {
    const { saturday, friday } = pastSaturday();
    await mockRates(page, {
      CHF: { per_eur: "0.9", day: friday },
      USD: { per_eur: "1", day: friday },
    });
    await createVault(page);
    await addHoldingIn(page, "Dollars", "100", "USD", "0.9", isoDate(-60));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await openUpdate(page);
    await fillDate(recordingDate(page), saturday);
    const row = page.getByTestId("rate-row");
    await expect(rateField(page, "USD")).toHaveValue("0.9");
    expect(showsDate(await row.innerText(), friday)).toBe(true);
    expect(showsDate(await row.innerText(), saturday)).toBe(false);
  });

  test("holdings / A rate for every date / Rate missing", async ({ page }) => {
    await mockRates(page);
    await createVault(page);
    await addHoldingIn(page, "Dollars", "100", "USD");
    await expect(page.getByRole("alert")).toContainText(/rate/i);
    await goTo(page, "Holdings");
    await expect(page.getByTestId("holding")).toHaveCount(0);
  });

  test("holdings / A rate for every date / Rate not a number", async ({
    page,
  }) => {
    await mockRates(page);
    await createVault(page);
    await addHoldingIn(page, "Dollars", "100", "USD", "abc");
    await expect(page.getByRole("alert")).toContainText(/rate/i);
    await goTo(page, "Holdings");
    await expect(page.getByTestId("holding")).toHaveCount(0);
  });

  test("holdings / A rate for every date / Rate kept for the date", async ({
    page,
  }) => {
    await mockRates(page);
    await createVault(page);
    const date = isoDate(-5);
    await addHoldingIn(page, "Dollars", "100", "USD", "0.9", date);
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await openUpdate(page);
    await fillDate(recordingDate(page), date);
    await valueField(page, "Dollars").fill("200");
    await expect(rateField(page, "USD")).toHaveValue("0.9");
  });

  test("holdings / Changing a recorded date / Rate missing on that date", async ({
    page,
  }) => {
    const mock = await mockRates(page);
    await createVault(page, { currency: "CHF" });
    const date = isoDate(-5);
    await addHolding(page, "Savings", "1000", date);
    await expect(page.getByTestId("holding")).toHaveCount(1);
    mock.table = MARKET;
    await openAdd(page);
    await page.getByLabel("Name", { exact: true }).fill("Dollars");
    await page.getByLabel("Value", { exact: true }).fill("100");
    await page.getByLabel("Date").fill(date);
    await page.getByLabel("Unit", { exact: true }).selectOption("USD");
    await expect(page.getByLabel("Rate", { exact: true })).toHaveValue("0.9");
  });

  test("holdings / Changing a recorded date / Typed rate differs from the market", async ({
    page,
  }) => {
    const mock = await mockRates(page);
    await createVault(page);
    await addHoldingIn(page, "Dollars", "100", "USD", "0.9", isoDate(-5));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    mock.table = { CHF: "0.88", USD: "1" };
    const history = await openHistory(page, "Dollars");
    await history
      .getByTestId("value")
      .getByRole("button", { name: "Correct" })
      .click();
    await expect(history.getByLabel("Rate", { exact: true })).toHaveValue(
      "0.9",
    );
    await expect(history).toContainText("market rate 0.88");
    await expect(
      history.getByRole("button", { name: "Use market rate" }),
    ).toBeVisible();
    await history.getByLabel("Value", { exact: true }).fill("150");
    await history.getByRole("button", { name: "Save correction" }).click();
    const row = withCell(history.getByTestId("value"), 150);
    await expect(row).toHaveCount(1);
    await expect(row).toContainText("0.9");
    await expect(row).not.toContainText("0.88");
  });

  test("holdings / Changing a recorded date / Market rate used", async ({
    page,
  }) => {
    const mock = await mockRates(page);
    await createVault(page);
    await addHoldingIn(page, "Dollars", "100", "USD", "0.9", isoDate(-5));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    mock.table = { CHF: "0.88", USD: "1" };
    const history = await openHistory(page, "Dollars");
    await history
      .getByTestId("value")
      .getByRole("button", { name: "Correct" })
      .click();
    await history.getByRole("button", { name: "Use market rate" }).click();
    await expect(history.getByLabel("Rate", { exact: true })).toHaveValue(
      "0.88",
    );
    await history.getByRole("button", { name: "Save correction" }).click();
    const row = withCell(history.getByTestId("value"), 100);
    await expect(row).toHaveCount(1);
    await expect(row).toContainText("0.88");
  });

  test("holdings / Nothing changes by itself / Market moves", async ({
    page,
  }) => {
    const mock = await mockRates(page);
    const { username, password } = await createVault(page);
    await addHoldingIn(page, "Dollars", "100", "USD", "0.9", isoDate(-5));
    await goTo(page, "Overview");
    await expect(page.getByTestId("net-worth")).toContainText(/\b90\b/);
    mock.table = { CHF: "0.8", USD: "1" };
    await lock(page);
    await signIn(page, username, password);
    await expect(page.getByTestId("net-worth")).toContainText(/\b90\b/);
    await goTo(page, "Holdings");
    await expect(holdingRow(page, "Dollars")).toHaveCount(1);
    const history = await openHistory(page, "Dollars");
    const row = history.getByTestId("value");
    await expect(row).toContainText("0.9");
    await expect(row).not.toContainText("0.8");
  });

  test("holdings / Nothing changes by itself / Looking is not recording", async ({
    page,
  }) => {
    const mock = await mockRates(page, MARKET);
    const { username, password } = await createVault(page);
    await addHoldingIn(page, "Dollars", "100", "USD", "0.9", isoDate(-5));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await lock(page);
    mock.requests.length = 0;
    await signIn(page, username, password);
    await goTo(page, "Holdings");
    await expect(holdingRow(page, "Dollars")).toHaveCount(1);
    await openHistory(page, "Dollars");
    await page.waitForTimeout(500);
    expect(mock.requests).toHaveLength(0);
  });

  test("holdings / Private lookups / Lookup carries only a date", async ({
    page,
  }) => {
    const mock = await mockRates(page, MARKET);
    await createVault(page);
    const past = isoDate(-10);
    await addHoldingIn(page, "Dollars", "100", "USD", "0.9", past);
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await addHoldingIn(page, "Coins", "100", GOLD_G, "55", past);
    await expect(page.getByTestId("holding")).toHaveCount(2);
    await addHoldingIn(page, "Wine", "12", { named: "bottles" }, "30", past);
    await expect(page.getByTestId("holding")).toHaveCount(3);
    mock.requests.length = 0;
    await openUpdate(page);
    await valueField(page, "Dollars").fill("120");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await goTo(page, "Holdings");
    await expect(withCell(holdingRow(page, "Dollars"), 120)).toHaveCount(1);
    expect(mock.requests.length).toBeGreaterThan(0);
    for (const r of mock.requests) {
      const url = new URL(r.url);
      expect(url.pathname).toBe("/api/rates");
      expect([...url.searchParams.keys()]).toEqual(["date"]);
      expect(url.searchParams.get("date")).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(r.method).toBe("GET");
      expect(r.body ?? "").toBe("");
    }
  });

  test("holdings / Decimals of rates / Small rate", async ({ page }) => {
    await mockRates(page);
    await createVault(page);
    await addHoldingIn(page, "Yen", "100000", "JPY", "0.00612");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    const history = await openHistory(page, "Yen");
    await expect(history.getByTestId("value")).toContainText("0.00612");
  });

  test("holdings / Decimals of amounts / Amount of a metal", async ({
    page,
  }) => {
    await mockRates(page);
    await createVault(page);
    await addHoldingIn(page, "Bar", "0.4", GOLD_OZ, "2000");
    await goTo(page, "Holdings");
    await expect(holdingRow(page, "Bar")).toContainText(/(^|\D)0\.4(?!\d)/);
    const history = await openHistory(page, "Bar");
    await expect(history.getByTestId("value").first()).toContainText(
      /(^|\D)0\.4(?!\d)/,
    );
  });

  test("holdings / Decimals of amounts / Amount of a named unit", async ({
    page,
  }) => {
    await mockRates(page);
    await createVault(page);
    await addHoldingIn(page, "Wine", "12.5", { named: "bottles" }, "30");
    await goTo(page, "Holdings");
    await expect(holdingRow(page, "Wine")).toContainText(/(^|\D)12\.5(?!\d)/);
  });

  test("holdings / Decimals of amounts / Last value in gray", async ({
    page,
  }) => {
    await mockRates(page);
    await createVault(page);
    await addHoldingIn(page, "Bar", "0.4", GOLD_OZ, "2000", isoDate(-10));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await openUpdate(page);
    await expect.poll(() => grayValue(valueField(page, "Bar"))).toBe("0.4");
  });

  test("holdings / Decimals of amounts / Amount in a currency", async ({
    page,
  }) => {
    await mockRates(page);
    await createVault(page, { currency: "CHF" });
    await addHoldingIn(page, "Dollars", "100.50", "USD", "0.9");
    await goTo(page, "Holdings");
    const text = norm(await holdingRow(page, "Dollars").innerText());
    expect(text).toMatch(/(^|\D)101(?![\d.])/);
    expect(text).not.toContain("100.5");
  });

  test("holdings / Decimals of amounts / Point as thousands mark", async ({
    page,
  }) => {
    await mockRates(page);
    await createVault(page);
    await chooseFormats(page, { mark: "Point" });
    await addHoldingIn(page, "Wine", "1234.5", { named: "bottles" }, "30");
    await goTo(page, "Holdings");
    await expect(holdingRow(page, "Wine")).toContainText("1.234,5");
  });

  const BOTTLES = { named: "bottles" };

  /** Whether some row of the list shows the date `iso` and the figure `n`. */
  async function someRowShows(
    rows: Locator,
    iso: string,
    n: string,
  ): Promise<boolean> {
    for (const text of await rows.allInnerTexts()) {
      if (
        showsDate(text, iso) &&
        new RegExp(`(^|\\D)${n}(\\D|$)`).test(norm(text))
      )
        return true;
    }
    return false;
  }

  async function saveRecording(page: import("@playwright/test").Page) {
    await page.getByRole("button", { name: "Save", exact: true }).click();
    // Saving leads away from the form; a failure keeps it with an alert.
    await page.waitForFunction(
      () =>
        document.querySelector('form[aria-label*="recording" i]') === null ||
        document.querySelector('[role="alert"]') !== null,
    );
  }

  test("holdings / Last price of a named unit / Price carried into a new recording", async ({
    page,
  }) => {
    await mockRates(page);
    await createVault(page, { currency: "CHF" });
    const past = isoDate(-10);
    await addHoldingIn(page, "Wine", "12", BOTTLES, "30", past);
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await openUpdate(page);
    await expect(rateField(page, "bottles")).toHaveValue("30");
    expect(
      showsDate(await page.getByTestId("rate-row").innerText(), past),
    ).toBe(true);
    await valueField(page, "Wine").fill("12");
    await saveRecording(page);
    await goTo(page, "Holdings");
    const history = await openHistory(page, "Wine");
    await expect
      .poll(() => someRowShows(history.getByTestId("value"), isoDate(), "30"))
      .toBe(true);
  });

  test("holdings / Last price of a named unit / Price typed instead", async ({
    page,
  }) => {
    await mockRates(page);
    await createVault(page, { currency: "CHF" });
    await addHoldingIn(page, "Wine", "12", BOTTLES, "30", isoDate(-10));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await openUpdate(page);
    await expect(rateField(page, "bottles")).toHaveValue("30");
    await rateField(page, "bottles").fill("35");
    await valueField(page, "Wine").fill("12");
    await saveRecording(page);
    await goTo(page, "Holdings");
    const history = await openHistory(page, "Wine");
    await expect
      .poll(() => someRowShows(history.getByTestId("value"), isoDate(), "35"))
      .toBe(true);
  });

  test("holdings / Last price of a named unit / Day the price was last changed", async ({
    page,
  }) => {
    await mockRates(page);
    await createVault(page, { currency: "CHF" });
    const set = isoMonthsAgo(14);
    await addHoldingIn(page, "Wine", "12", BOTTLES, "30", set);
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await recordValues(page, { Wine: "13" }, isoMonthsAgo(8), {
      bottles: "30",
    });
    await recordValues(page, { Wine: "14" }, isoMonthsAgo(2), {
      bottles: "30",
    });
    await openUpdate(page, "Overview");
    await expect(rateField(page, "bottles")).toHaveValue("30");
    const text = await page.getByTestId("rate-row").innerText();
    expect(showsDate(text, set)).toBe(true);
    expect(showsDate(text, isoMonthsAgo(2))).toBe(false);
  });

  test("holdings / Last price of a named unit / Never a later price", async ({
    page,
  }) => {
    await mockRates(page);
    await createVault(page, { currency: "CHF" });
    await addHoldingIn(page, "Wine", "12", BOTTLES, "30", isoDate(-200));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await recordValues(page, { Wine: "12" }, isoDate(-100), { bottles: "40" });
    await openUpdate(page, "Overview");
    await fillDate(recordingDate(page), isoDate(-150));
    await expect(rateField(page, "bottles")).toHaveValue("30");
  });

  test("holdings / Last price of a named unit / No earlier price", async ({
    page,
  }) => {
    await mockRates(page);
    await createVault(page, { currency: "CHF" });
    await addHoldingIn(page, "Wine", "12", BOTTLES, "30", isoDate(-100));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await openUpdate(page);
    await fillDate(recordingDate(page), isoDate(-150));
    await expect(rateField(page, "bottles")).toHaveValue("");
    await valueField(page, "Wine").fill("12");
    await saveRecording(page);
    await expect(page.getByRole("alert")).toContainText(/rate|price/i);
    await expect(recordingForm(page)).toBeVisible();
  });

  test("holdings / Last price of a named unit / Existing recording lacks the price", async ({
    page,
  }) => {
    await mockRates(page);
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "Savings", "1000", isoDate(-30));
    await addHoldingIn(page, "Wine", "12", BOTTLES, "30", isoDate(-20));
    await expect(page.getByTestId("holding")).toHaveCount(2);
    await recordValues(page, { Savings: "1100" }, isoDate(-10));
    await openAdd(page);
    await page.getByLabel("Name", { exact: true }).fill("Cellar");
    await page.getByLabel("Value", { exact: true }).fill("5");
    await page.getByLabel("Date").fill(isoDate(-10));
    await page
      .getByLabel("Unit", { exact: true })
      .selectOption({ label: "Other unit…" });
    await page.getByLabel("Unit name", { exact: true }).fill("bottles");
    await expect(page.getByLabel("Rate", { exact: true })).toHaveValue("30");
  });

  test("holdings / Last price of a named unit / Adding a holding in that unit", async ({
    page,
  }) => {
    await mockRates(page);
    await createVault(page, { currency: "CHF" });
    const past = isoDate(-10);
    await addHoldingIn(page, "Wine", "12", BOTTLES, "30", past);
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await openAdd(page);
    await page.getByLabel("Name", { exact: true }).fill("Cellar");
    await page
      .getByLabel("Unit", { exact: true })
      .selectOption({ label: "Other unit…" });
    await page.getByLabel("Unit name", { exact: true }).fill("bottles");
    await expect(page.getByLabel("Rate", { exact: true })).toHaveValue("30");
    expect(
      showsDate(await page.getByTestId("rate-row").innerText(), past),
    ).toBe(true);
  });

  test("holdings / Last price of a named unit / Net worth counts the filled-in price", async ({
    page,
  }) => {
    await mockRates(page);
    await createVault(page, { currency: "CHF" });
    await addHoldingIn(page, "Wine", "10", BOTTLES, "30", isoDate(-10));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    const form = await openUpdate(page);
    await valueField(page, "Wine").fill("12");
    await expect.poll(() => resultNetWorth(form)).toBe("360");
  });

  test("holdings / Last price of a named unit / Only units with a value are saved", async ({
    page,
  }) => {
    await mockRates(page);
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "Savings", "1000", isoDate(-30));
    await addHoldingIn(page, "Wine", "12", BOTTLES, "30", isoDate(-20));
    await expect(page.getByTestId("holding")).toHaveCount(2);
    await openUpdate(page);
    await valueField(page, "Savings").fill("1100");
    await saveRecording(page);
    await goTo(page, "Holdings");
    const history = await openHistory(page, "Wine");
    await expect(history.getByTestId("value")).toHaveCount(1);
    await expect
      .poll(() => someRowShows(history.getByTestId("value"), isoDate(), "30"))
      .toBe(false);
  });

  test("holdings / Last price of a named unit / Last rate as reference", async ({
    page,
  }) => {
    const mock = await mockRates(page);
    await createVault(page, { currency: "CHF" });
    const past = isoDate(-10);
    await addHoldingIn(page, "Dollars", "100", "USD", "0.9", past);
    await expect(page.getByTestId("holding")).toHaveCount(1);
    mock.fail = true;
    await openUpdate(page);
    await expect(rateField(page, "USD")).toHaveValue("");
    const text = await page.getByTestId("rate-row").innerText();
    expect(norm(text)).toContain("0.9");
    expect(showsDate(text, past)).toBe(true);
  });
});
