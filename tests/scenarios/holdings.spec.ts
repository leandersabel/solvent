import type { Locator } from "@playwright/test";
import { expect, test } from "./fixtures";
import {
  addHolding,
  addHoldingIn,
  archiveOn,
  closeHistory,
  defineDimensions,
  fileHolding,
  groupHeading,
  groupOfRow,
  mockRates,
  rgb,
  styleOf,
  createVault,
  figure,
  freshPage,
  holdingRow,
  isoDate,
  isoMonthsAgo,
  lock,
  norm,
  openHistory,
  openUpdate,
  resultChange,
  resultNetWorth,
  showsDate,
  signIn,
  updateAll,
  goTo,
  openAdd,
} from "./helpers";

test.describe("holdings", () => {
  test("holdings / Numbers as people write them / Grouped numbers with either decimal mark", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "First", "1 000,50");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await addHolding(page, "Second", "1'000.50");
    await expect(page.getByTestId("holding")).toHaveCount(2);
    await goTo(page, "Overview");
    expect(await figure(page.getByTestId("net-worth"))).toBe("2001");
  });

  test("holdings / Adding a holding / Holding added", async ({ page }) => {
    await createVault(page, { currency: "CHF" });
    await openAdd(page);
    await expect(page.getByLabel("Date")).toHaveValue(isoDate());
    await addHolding(page, "Savings", "1000");
    const holding = page.getByTestId("holding");
    await expect(holding).toHaveCount(1);
    const text = await holding.innerText();
    expect(text).toContain("Savings");
    expect(norm(text)).toContain("1000");
    expect(showsDate(text, isoDate())).toBe(true);
  });

  test("holdings / Adding a holding / Past date", async ({ page }) => {
    await createVault(page);
    const past = isoDate(0, -3);
    await addHolding(page, "Savings", "1000", past);
    const holding = page.getByTestId("holding");
    await expect(holding).toHaveCount(1);
    const text = await holding.innerText();
    expect(text).toContain("Savings");
    expect(showsDate(text, past)).toBe(true);
  });

  test("holdings / Adding a holding / Future date", async ({ page }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000", isoDate(1));
    await expect(page.getByRole("alert")).toContainText(/future/i);
    await goTo(page, "Holdings");
    await expect(page.getByTestId("holding")).toHaveCount(0);
  });

  test("holdings / Adding a holding / Missing name", async ({ page }) => {
    await createVault(page);
    await openAdd(page);
    await page.getByLabel("Value", { exact: true }).fill("1000");
    await page.getByRole("button", { name: "Add holding" }).click();
    await expect(page.getByRole("alert")).toContainText(/name/i);
    await goTo(page, "Holdings");
    await expect(page.getByTestId("holding")).toHaveCount(0);
  });

  test("holdings / Adding a holding / Not a number", async ({ page }) => {
    await createVault(page);
    await addHolding(page, "Savings", "abc");
    await expect(page.getByRole("alert")).toContainText(/number/i);
    await goTo(page, "Holdings");
    await expect(page.getByTestId("holding")).toHaveCount(0);
  });

  test("holdings / Debts / Debt added", async ({ page }) => {
    await createVault(page);
    await addHolding(page, "Mortgage", "-500000");
    const holding = page.getByTestId("holding");
    await expect(holding).toHaveCount(1);
    const text = await holding.innerText();
    expect(text).toContain("Mortgage");
    expect(norm(text)).toContain("-500000");
  });

  test("holdings / Holdings are kept / Signing in on another browser", async ({
    page,
    browser,
    baseURL,
  }) => {
    const { username, password } = await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await lock(page);

    const other = await freshPage(browser, baseURL);
    await other.goto("/");
    await signIn(other, username, password);
    await goTo(other, "Holdings");
    const holding = other.getByTestId("holding");
    await expect(holding).toHaveCount(1);
    const text = await holding.innerText();
    expect(text).toContain("Savings");
    expect(norm(text)).toContain("1000");
    await other.context().close();
  });

  test("holdings / Holdings are kept / Saving fails", async ({ page }) => {
    await createVault(page);
    await page.route(/\/api\/records/, (route) => route.abort());
    await addHolding(page, "Unsaved holding", "777");
    await expect(page.getByRole("alert")).toContainText(/not saved/i);
    await expect(page.getByLabel("Name", { exact: true })).toHaveValue(
      "Unsaved holding",
    );
    await expect(page.getByLabel("Value", { exact: true })).toHaveValue("777");
    await goTo(page, "Holdings");
    await expect(page.getByTestId("holding")).toHaveCount(0);
  });

  test("holdings / Updating all holdings / Several values in one pass", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await addHolding(page, "Mortgage", "-500000");
    await expect(page.getByTestId("holding")).toHaveCount(2);
    await updateAll(page, { Savings: "1200", Mortgage: "-490000" });
    const savings = holdingRow(page, "Savings");
    const mortgage = holdingRow(page, "Mortgage");
    await expect(savings).toContainText(/1\D?200/);
    await expect(mortgage).toContainText(/490\D?000/);
    const s = await savings.innerText();
    const m = await mortgage.innerText();
    expect(norm(s)).toContain("1200");
    expect(norm(m)).toContain("-490000");
    expect(showsDate(s, isoDate())).toBe(true);
    expect(showsDate(m, isoDate())).toBe(true);
    await goTo(page, "Overview");
    expect(await figure(page.getByTestId("net-worth"))).toBe("-488800");
  });

  test("holdings / Updating all holdings / Last values in view", async ({
    page,
  }) => {
    await createVault(page);
    const past = isoDate(-30);
    await addHolding(page, "Savings", "1000", past);
    await expect(page.getByTestId("holding")).toHaveCount(1);
    const form = await openUpdate(page);
    const row = form.getByTestId("update-row").filter({ hasText: "Savings" });
    const text = await row.innerText();
    expect(norm(text)).toContain("1000");
    expect(showsDate(text, past)).toBe(true);
    await expect(row.getByTestId("age")).toHaveText(/\d|month/i);
  });

  test("holdings / Updating all holdings / Assets before debts", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Mortgage", "-500000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(2);
    const form = await openUpdate(page);
    const rows = form.getByTestId("update-row");
    await expect(rows).toHaveCount(2);
    await expect(rows.nth(0)).toContainText("Savings");
    await expect(rows.nth(1)).toContainText("Mortgage");
  });

  test("holdings / Updating all holdings / Unit in the row", async ({
    page,
  }) => {
    const mock = await mockRates(page);
    await createVault(page, { currency: "CHF" });
    await addHoldingIn(page, "Brokerage", "100", "USD", "0.9");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    mock.table = { CHF: "0.9", USD: "1" };
    const form = await openUpdate(page);
    const row = form.getByTestId("update-row").filter({ hasText: "Brokerage" });
    await expect(row).toContainText("USD");
  });

  test("holdings / Updating all holdings / Cancel", async ({ page }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await goTo(page, "Overview");
    const form = await openUpdate(page, "Overview");
    await form.getByLabel("Savings", { exact: true }).fill("1200");
    await form.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(form).toHaveCount(0);
    await expect(page).toHaveURL(/#\/overview$/);
    await goTo(page, "Holdings");
    expect(norm(await holdingRow(page, "Savings").innerText())).toContain(
      "1000",
    );
  });

  test("holdings / Moving between fields / Tab through the fields", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await addHolding(page, "Gold", "500");
    await expect(page.getByTestId("holding")).toHaveCount(2);
    await addHolding(page, "Mortgage", "-500000");
    await expect(page.getByTestId("holding")).toHaveCount(3);
    const form = await openUpdate(page);
    await form.getByLabel("Savings", { exact: true }).focus();
    await page.keyboard.press("Tab");
    await expect(form.getByLabel("Gold", { exact: true })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(form.getByLabel("Mortgage", { exact: true })).toBeFocused();
  });

  test("holdings / Resulting net worth / Follows the entries", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await addHolding(page, "Mortgage", "-500000");
    await expect(page.getByTestId("holding")).toHaveCount(2);
    const form = await openUpdate(page);
    await form.getByLabel("Savings", { exact: true }).fill("1200");
    await expect.poll(() => resultNetWorth(form)).toBe("-498800");
    await expect.poll(() => resultChange(form)).toBe("+200");
    await form.getByLabel("Mortgage", { exact: true }).fill("-490000");
    await expect.poll(() => resultNetWorth(form)).toBe("-488800");
    await expect.poll(() => resultChange(form)).toBe("+10200");
  });

  test("holdings / Resulting net worth / Not a number yet", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    const form = await openUpdate(page);
    await form.getByLabel("Savings", { exact: true }).fill("12x");
    await expect.poll(() => resultNetWorth(form)).toBe("1000");
    await expect.poll(() => resultChange(form)).toMatch(/^[+-]?0$/);
  });

  test("holdings / Resulting net worth / Waiting for a rate", async ({
    page,
  }) => {
    const mock = await mockRates(page);
    await createVault(page, { currency: "CHF" });
    await addHoldingIn(page, "Brokerage", "100", "USD", "1", isoDate(-30));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    mock.fail = true;
    const form = await openUpdate(page);
    await form.getByLabel("Brokerage", { exact: true }).fill("200");
    await expect.poll(() => resultNetWorth(form)).toBe("100");
    await form.getByLabel("Rate USD", { exact: true }).fill("0.9");
    await expect.poll(() => resultNetWorth(form)).toBe("180");
  });

  test("holdings / Resulting net worth / Rate changed", async ({ page }) => {
    const mock = await mockRates(page);
    await createVault(page, { currency: "CHF" });
    await addHoldingIn(page, "Brokerage", "1", "USD", "0.9", isoDate(-10));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    mock.table = { CHF: "0.9", USD: "1" };
    const form = await openUpdate(page);
    const rate = form.getByLabel("Rate USD", { exact: true });
    await expect(rate).toHaveValue("0.9");
    await form.getByLabel("Brokerage", { exact: true }).fill("100");
    await rate.fill("0.85");
    await expect.poll(() => resultNetWorth(form)).toBe("85");
  });

  test("holdings / Resulting net worth / Nothing recorded before saving", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    const form = await openUpdate(page);
    await form.getByLabel("Savings", { exact: true }).fill("1200");
    await expect.poll(() => resultNetWorth(form)).toBe("1200");
    await form.getByRole("button", { name: "Cancel", exact: true }).click();
    await goTo(page, "Overview");
    await expect.poll(() => figure(page.getByTestId("net-worth"))).toBe("1000");
  });

  test("holdings / Resulting net worth / Past date with a later value", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await addHolding(page, "Gold", "500", isoDate(-30));
    await expect(page.getByTestId("holding")).toHaveCount(2);
    const form = await openUpdate(page);
    await form.getByLabel("Date").fill(isoMonthsAgo(3));
    await form.getByLabel("Savings", { exact: true }).fill("800");
    await form.getByLabel("Gold", { exact: true }).fill("300");
    await expect.poll(() => resultNetWorth(form)).toBe("1500");
    await expect.poll(() => resultChange(form)).toBe("+0");
  });

  test("holdings / Resulting net worth / Past date without a later value", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000", isoDate(0, -1));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    const form = await openUpdate(page);
    await form.getByLabel("Date").fill(isoDate(-30));
    await form.getByLabel("Savings", { exact: true }).fill("1300");
    await expect.poll(() => resultNetWorth(form)).toBe("1300");
    await expect.poll(() => resultChange(form)).toBe("+300");
  });

  test("holdings / Resulting net worth / Holdings left empty", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await addHolding(page, "Mortgage", "-500000");
    await expect(page.getByTestId("holding")).toHaveCount(2);
    const form = await openUpdate(page);
    await form.getByLabel("Savings", { exact: true }).fill("1200");
    await expect.poll(() => resultNetWorth(form)).toBe("-498800");
    const flags =
      /missing|not updated|outdated|overdue|stale|remind|pending|skipped|\bleft\b|required|empty/i;
    expect(
      await form
        .getByTestId("update-row")
        .filter({ hasText: "Mortgage" })
        .innerText(),
    ).not.toMatch(flags);
    await expect(page.getByRole("alert")).toHaveCount(0);
  });

  test("holdings / Resulting net worth / After saving", async ({ page }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    const form = await openUpdate(page);
    await form.getByLabel("Savings", { exact: true }).fill("1200");
    await form.getByRole("button", { name: "Save values" }).click();
    await expect(form).toHaveCount(0);
    await expect(page).toHaveURL(/#\/overview$/);
    await expect.poll(() => figure(page.getByTestId("net-worth"))).toBe("1200");
  });

  test("holdings / Always in reach / Scrolling a long list", async ({
    page,
  }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: 1280, height: 720 });
    await createVault(page);
    for (let i = 1; i <= 40; i++) {
      await addHolding(page, `Holding ${String(i).padStart(2, "0")}`, "100");
      await expect(page.getByTestId("holding")).toHaveCount(i);
    }
    const form = await openUpdate(page);
    const rows = form.getByTestId("update-row");
    await expect(rows).toHaveCount(40);
    const last = rows.last().locator("input");
    await last.scrollIntoViewIfNeeded();
    await expect(last).toBeInViewport();
    const inView = async (locator: Locator) => {
      await expect(locator).toBeVisible();
      await expect(locator).toBeInViewport({ ratio: 1 });
    };
    await inView(page.getByTestId("result-net-worth"));
    await inView(form.getByRole("button", { name: "Save values" }));
    await inView(form.getByRole("button", { name: "Cancel", exact: true }));
  });

  test("holdings / Updating all holdings / Not a number", async ({ page }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await updateAll(page, { Savings: "abc" });
    await expect(page.getByRole("alert")).toContainText(/number/i);
    await goTo(page, "Holdings");
    expect(norm(await holdingRow(page, "Savings").innerText())).toContain(
      "1000",
    );
  });

  test("holdings / Updating all holdings / Saving fails", async ({
    page,
    browser,
    baseURL,
  }) => {
    const { username, password } = await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await addHolding(page, "Mortgage", "-500000");
    await expect(page.getByTestId("holding")).toHaveCount(2);
    // The server is unreachable from the second save on: the first value of
    // the pass is stored, the second is not.
    let puts = 0;
    await page.route(/\/api\/records/, (route) => {
      if (route.request().method() !== "PUT") return route.continue();
      puts += 1;
      return puts === 1 ? route.continue() : route.abort();
    });
    const form = await updateAll(page, {
      Savings: "1300",
      Mortgage: "-480000",
    });
    await expect(page.getByRole("alert")).toContainText(/not saved/i);
    await expect(form.getByLabel("Savings", { exact: true })).toHaveValue(
      "1300",
    );
    await expect(form.getByLabel("Mortgage", { exact: true })).toHaveValue(
      "-480000",
    );
    // The server works again and the user retries with other numbers.
    await page.unroute(/\/api\/records/);
    await form.getByLabel("Savings", { exact: true }).fill("1400");
    await form.getByLabel("Mortgage", { exact: true }).fill("-470000");
    await form.getByRole("button", { name: "Save values" }).click();
    await goTo(page, "Holdings");
    await expect(holdingRow(page, "Savings")).toContainText(/1\D?400/);
    await expect(holdingRow(page, "Mortgage")).toContainText(/470\D?000/);
    // What the server holds: one value per holding for that date.
    const other = await freshPage(browser, baseURL);
    await other.goto("/");
    await signIn(other, username, password);
    await goTo(other, "Holdings");
    await expect(other.getByTestId("holding")).toHaveCount(2);
    for (const [name, now] of [
      ["Savings", "1400"],
      ["Mortgage", "-470000"],
    ]) {
      const history = await openHistory(other, name);
      const rows = history.getByTestId("value");
      await expect(rows).toHaveCount(1);
      const text = norm(await rows.innerText());
      expect(text).toContain(now);
      expect(showsDate(text, isoDate())).toBe(true);
      await closeHistory(other);
    }
    await other.context().close();
  });

  test("holdings / Untouched holdings / Holding left empty", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await addHolding(page, "Mortgage", "-500000");
    await expect(page.getByTestId("holding")).toHaveCount(2);
    await updateAll(page, { Savings: "1200" });
    await expect(holdingRow(page, "Savings")).toContainText(/1\D?200/);
    const mortgage = await holdingRow(page, "Mortgage").innerText();
    expect(norm(mortgage)).toContain("-500000");
    expect(showsDate(mortgage, isoDate())).toBe(true);
    const flags =
      /missing|not updated|outdated|overdue|stale|remind|pending|skipped|\bleft\b/i;
    expect(await page.getByTestId("holding").allInnerTexts()).not.toEqual(
      expect.arrayContaining([expect.stringMatching(flags)]),
    );
    const form = await openUpdate(page);
    expect(await form.innerText()).not.toMatch(flags);
  });

  test("holdings / Any past date / Before the holding was added", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    const past = isoDate(0, -3);
    await updateAll(page, { Savings: "800" }, past);
    const history = await openHistory(page, "Savings");
    const rows = history.getByTestId("value");
    await expect(rows).toHaveCount(2);
    const old = rows.filter({ hasText: "800" });
    await expect(old).toHaveCount(1);
    expect(showsDate(await old.innerText(), past)).toBe(true);
    await closeHistory(page);
    const text = await holdingRow(page, "Savings").innerText();
    expect(norm(text)).toContain("1000");
    expect(showsDate(text, isoDate())).toBe(true);
  });

  test("holdings / Any past date / Future date", async ({ page }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await updateAll(page, { Savings: "1500" }, isoDate(1));
    await expect(page.getByRole("alert")).toContainText(/future/i);
    await goTo(page, "Holdings");
    const text = await holdingRow(page, "Savings").innerText();
    expect(norm(text)).toContain("1000");
    expect(norm(text)).not.toContain("1500");
  });

  test("holdings / Correcting values / Value corrected", async ({ page }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000.50");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    const history = await openHistory(page, "Savings");
    await history
      .getByTestId("value")
      .getByRole("button", { name: "Correct" })
      .click();
    const field = history.getByLabel("Value", { exact: true });
    await expect(field).toHaveValue("1000.50");
    await field.fill("1100");
    await history.getByRole("button", { name: "Save correction" }).click();
    await expect(history.getByTestId("value")).toContainText(/1\D?100/);
    expect(norm(await history.getByTestId("value").innerText())).toContain(
      "1100",
    );
    await closeHistory(page);
    await expect(holdingRow(page, "Savings")).toContainText(/1\D?100/);
    expect(norm(await holdingRow(page, "Savings").innerText())).toContain(
      "1100",
    );
  });

  test("holdings / Correcting values / Value removed", async ({ page }) => {
    await createVault(page);
    const past = isoDate(0, -3);
    await addHolding(page, "Savings", "800", past);
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await updateAll(page, { Savings: "1000" });
    await expect(holdingRow(page, "Savings")).toContainText(/1\D?000/);
    const history = await openHistory(page, "Savings");
    const rows = history.getByTestId("value");
    await expect(rows).toHaveCount(2);
    await rows
      .filter({ hasText: "1000" })
      .getByRole("button", { name: "Remove" })
      .click();
    await expect(rows).toHaveCount(1);
    await closeHistory(page);
    await expect(holdingRow(page, "Savings")).toContainText("800");
    const text = await holdingRow(page, "Savings").innerText();
    expect(norm(text)).toContain("800");
    expect(norm(text)).not.toContain("1000");
    expect(showsDate(text, past)).toBe(true);
  });

  test("holdings / Correcting values / Correction kept", async ({
    page,
    browser,
    baseURL,
  }) => {
    const { username, password } = await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    const history = await openHistory(page, "Savings");
    await history
      .getByTestId("value")
      .getByRole("button", { name: "Correct" })
      .click();
    await history.getByLabel("Value", { exact: true }).fill("1100");
    await history.getByRole("button", { name: "Save correction" }).click();
    await expect(history.getByTestId("value")).toContainText(/1\D?100/);
    await closeHistory(page);
    await lock(page);

    const other = await freshPage(browser, baseURL);
    await other.goto("/");
    await signIn(other, username, password);
    await goTo(other, "Holdings");
    const holding = other.getByTestId("holding");
    await expect(holding).toHaveCount(1);
    expect(norm(await holding.innerText())).toContain("1100");
    await other.context().close();
  });

  test("holdings / Renaming a holding / Holding renamed", async ({ page }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    const history = await openHistory(page, "Savings");
    await history.getByRole("button", { name: "Rename" }).click();
    await history.getByLabel("Name", { exact: true }).fill("Emergency fund");
    await history.getByRole("button", { name: "Save name" }).click();
    await closeHistory(page);
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await expect(page.getByTestId("holding")).toContainText("Emergency fund");
    await expect(page.getByTestId("holding")).not.toContainText("Savings");
    const text = await page.getByTestId("holding").innerText();
    expect(text).toContain("Emergency fund");
    expect(text).not.toContain("Savings");
    expect(norm(text)).toContain("1000");
    expect(showsDate(text, isoDate())).toBe(true);
  });

  test("holdings / Archiving a holding / Holding archived", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await addHolding(page, "Cash", "200");
    await expect(page.getByTestId("holding")).toHaveCount(2);
    const history = await openHistory(page, "Savings");
    await history.getByRole("button", { name: "Archive" }).click();
    if (await page.getByTestId("history").isVisible()) await closeHistory(page);
    await goTo(page, "Holdings");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await goTo(page, "Overview");
    expect(await figure(page.getByTestId("net-worth"))).toBe("200");
    const form = await openUpdate(page);
    await expect(form.getByLabel("Savings", { exact: true })).toHaveCount(0);
    await expect(form.getByLabel("Cash", { exact: true })).toHaveCount(1);
    await goTo(page, "Holdings");
    await page.getByText("Archived holdings", { exact: true }).click();
    const archived = page.getByTestId("archived-holding");
    await expect(archived).toHaveCount(1);
    await expect(archived).toBeVisible();
    await expect(archived).toContainText("Savings");
    const savingsHistory = await openHistory(page, "Savings");
    await expect(savingsHistory.getByTestId("value").first()).toBeVisible();
    expect(
      norm(await savingsHistory.getByTestId("value").first().innerText()),
    ).toContain("1000");
  });

  test("holdings / Deleting a holding / Deleted after confirming", async ({
    page,
  }) => {
    const { username, password } = await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await addHolding(page, "Cash", "200");
    await expect(page.getByTestId("holding")).toHaveCount(2);
    const history = await openHistory(page, "Savings");
    await history.getByRole("button", { name: "Delete" }).click();
    await page.getByRole("button", { name: "Confirm delete" }).click();
    const gone = async () => {
      await goTo(page, "Holdings");
      await expect(page.getByTestId("holding")).toHaveCount(1);
      await expect(page.getByTestId("holding")).not.toContainText("Savings");
      await expect(
        page.getByTestId("archived-holding").filter({ hasText: "Savings" }),
      ).toHaveCount(0);
      await goTo(page, "Overview");
      expect(await figure(page.getByTestId("net-worth"))).toBe("200");
    };
    await gone();
    await lock(page);
    await signIn(page, username, password);
    await expect(page.getByTestId("net-worth")).toBeVisible();
    await gone();
  });

  test("holdings / Deleting a holding / Not confirmed", async ({ page }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    const history = await openHistory(page, "Savings");
    await history.getByRole("button", { name: "Delete" }).click();
    await expect(
      page.getByRole("button", { name: "Confirm delete" }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    if (await page.getByTestId("history").isVisible()) await closeHistory(page);
    await expect(page.getByTestId("holding")).toHaveCount(1);
    expect(norm(await holdingRow(page, "Savings").innerText())).toContain(
      "1000",
    );
    const again = await openHistory(page, "Savings");
    await expect(again.getByTestId("value")).toHaveCount(1);
  });

  test("holdings / Holdings read like a balance sheet / Assets and debts side by side", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "Savings", "1000");
    await addHolding(page, "Mortgage", "-400");
    await goTo(page, "Holdings");
    const assets = page.getByTestId("assets");
    const debts = page.getByTestId("debts");
    await expect(assets.getByTestId("holding")).toHaveCount(1);
    await expect(assets).toContainText("Savings");
    await expect(assets).not.toContainText("Mortgage");
    await expect(debts.getByTestId("holding")).toHaveCount(1);
    await expect(debts).toContainText("Mortgage");
    expect(await figure(page.getByTestId("assets-total"))).toBe("1000");
    expect(await figure(page.getByTestId("debts-total"))).toBe("-400");
    expect(
      await figure(debts.getByTestId("holding").getByTestId("holding-value")),
    ).toBe("-400");
    const a = await assets.boundingBox();
    const d = await debts.boundingBox();
    expect(a && d && a.x + a.width <= d.x + 1).toBe(true);
  });

  test("holdings / Holdings read like a balance sheet / Sum", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "Savings", "1000");
    await addHolding(page, "Mortgage", "-400");
    await goTo(page, "Holdings");
    const sum = page.getByTestId("sum");
    expect(await figure(sum.getByTestId("sum-assets"))).toBe("1000");
    expect(await figure(sum.getByTestId("sum-debts"))).toBe("-400");
    expect(await figure(sum.getByTestId("sum-net"))).toBe("600");
    const debts = await page.getByTestId("debts").boundingBox();
    const box = await sum.boundingBox();
    expect(debts && box && box.y >= debts.y + debts.height - 1).toBe(true);
    const size = async (id: string) =>
      parseFloat(
        (await styleOf(sum.getByTestId(id), ["font-size"]))["font-size"],
      );
    const net = await size("sum-net");
    expect(net).toBeGreaterThan(await size("sum-assets"));
    expect(net).toBeGreaterThan(await size("sum-debts"));
  });

  test("holdings / Holdings read like a balance sheet / Archived below the sum", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await addHolding(page, "Old", "300");
    await archiveOn(page, "Old", isoDate());
    await goTo(page, "Holdings");
    const archived = page.getByTestId("archived-holding");
    await expect(archived).toHaveCount(1);
    await expect(archived).toBeHidden();
    await page.getByText("Archived holdings", { exact: true }).click();
    await expect(archived).toBeVisible();
    await expect(archived).toContainText("Old");
    const sum = await page.getByTestId("sum").boundingBox();
    const old = await archived.boundingBox();
    expect(sum && old && old.y >= sum.y + sum.height - 1).toBe(true);
  });

  /** Liquidity (Cash, Locked) and Region (Home), with "Savings" 1000 in Cash and "Pension" 3000 in Locked. */
  const groupedVault = async (page: import("@playwright/test").Page) => {
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "Savings", "1000");
    await addHolding(page, "Pension", "3000");
    await defineDimensions(page, {
      Liquidity: ["Cash", "Locked"],
      Region: ["Home"],
    });
    await fileHolding(page, "Savings", "Liquidity", "Cash");
    await fileHolding(page, "Pension", "Liquidity", "Locked");
    await goTo(page, "Holdings");
  };

  test("holdings / Assets grouped by a dimension / Grouped at the start", async ({
    page,
  }) => {
    await groupedVault(page);
    await expect(
      page.getByLabel("Group by", { exact: true }).locator("option:checked"),
    ).toHaveText("Liquidity");
    await expect(page.getByTestId("group")).toHaveCount(2);
    const cash = groupHeading(page, "Cash");
    await expect(cash).toContainText(/1\D?000/);
    await expect(groupHeading(page, "Locked")).toContainText(/3\D?000/);
    expect(await groupOfRow(page, "Savings")).toContain("Cash");
    expect(await groupOfRow(page, "Pension")).toContain("Locked");
  });

  test("holdings / Assets grouped by a dimension / Another dimension chosen", async ({
    page,
  }) => {
    await groupedVault(page);
    await fileHolding(page, "Savings", "Region", "Home");
    await page
      .getByLabel("Group by", { exact: true })
      .selectOption({ label: "Region" });
    const home = groupHeading(page, "Home");
    await expect(home).toHaveCount(1);
    await expect(home).toContainText(/1\D?000/);
    expect(await groupOfRow(page, "Savings")).toContain("Home");
    expect(await groupOfRow(page, "Pension")).toContain("Not filed");
    await expect(groupHeading(page, "Cash")).toHaveCount(0);
  });

  test("holdings / Assets grouped by a dimension / No grouping", async ({
    page,
  }) => {
    await groupedVault(page);
    await expect(page.getByTestId("group")).toHaveCount(2);
    await page
      .getByLabel("Group by", { exact: true })
      .selectOption({ label: "None" });
    await expect(page.getByTestId("group")).toHaveCount(0);
    await expect(page.getByTestId("assets").getByTestId("holding")).toHaveCount(
      2,
    );
  });

  test("holdings / Assets grouped by a dimension / Empty categories left out", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await defineDimensions(page, { Liquidity: ["Cash", "Locked"] });
    await fileHolding(page, "Savings", "Liquidity", "Cash");
    await goTo(page, "Holdings");
    await expect(groupHeading(page, "Cash")).toHaveCount(1);
    await expect(groupHeading(page, "Locked")).toHaveCount(0);
  });

  test("holdings / Assets grouped by a dimension / Not filed last", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await addHolding(page, "Car", "7000");
    await defineDimensions(page, { Liquidity: ["Cash"] });
    await fileHolding(page, "Savings", "Liquidity", "Cash");
    await goTo(page, "Holdings");
    const heads = page.getByTestId("group");
    await expect(heads).toHaveCount(2);
    const last = heads.last();
    await expect(last).toContainText("Not filed");
    await expect(last).toContainText(/7\D?000/);
    expect(await groupOfRow(page, "Car")).toContain("Not filed");
    const text = (await holdingRow(page, "Car").innerText()).replace("Car", "");
    expect(text).not.toMatch(/missing|unfiled|no category|required/i);
    await expect(page.getByRole("alert")).toHaveCount(0);
  });

  test("holdings / Assets grouped by a dimension / Without dimensions", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await goTo(page, "Holdings");
    await expect(page.getByTestId("assets").getByTestId("holding")).toHaveCount(
      1,
    );
    await expect(page.getByTestId("group")).toHaveCount(0);
    await expect(page.getByLabel("Group by")).toHaveCount(0);
  });

  test("holdings / Assets grouped by a dimension / Category colours", async ({
    page,
  }) => {
    await createVault(page);
    const cats = ["One", "Two", "Three", "Four", "Five"];
    for (const [i, c] of cats.entries()) {
      await addHolding(page, `Asset ${c}`, String(100 * (i + 1)));
    }
    await defineDimensions(page, { Shade: cats });
    for (const c of cats) {
      await fileHolding(page, `Asset ${c}`, "Shade", c);
    }
    await goTo(page, "Holdings");
    const colour = async (c: string) =>
      styleOf(groupHeading(page, c).getByTestId("group-colour"), [
        "background-color",
        "background-image",
      ]);
    const wanted = ["#0b3b47", "#2b6b7a", "#5fa3b0", "#a5d0d8"];
    for (const [i, hex] of wanted.entries()) {
      const style = await colour(cats[i]);
      expect(style["background-color"]).toBe(rgb(hex));
      expect(style["background-image"]).toBe("none");
    }
    const fifth = await colour("Five");
    expect(wanted.map(rgb)).toContain(fifth["background-color"]);
    expect(fifth["background-image"]).not.toBe("none");
  });

  test("holdings / Assets grouped by a dimension / Not filed colour", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Car", "7000");
    await defineDimensions(page, { Liquidity: ["Cash"] });
    await goTo(page, "Holdings");
    const style = await styleOf(
      groupHeading(page, "Not filed").getByTestId("group-colour"),
      ["background-color"],
    );
    expect(style["background-color"]).toBe(rgb("#d9e3e6"));
  });

  test("holdings / Value in the main currency / Holding in the main currency", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "Savings", "1000");
    await goTo(page, "Holdings");
    const row = holdingRow(page, "Savings");
    expect(norm(await row.getByTestId("holding-value").innerText())).toContain(
      "1000",
    );
    expect(showsDate(await row.innerText(), isoDate())).toBe(true);
    await expect(row.getByTestId("age")).toContainText(/today/i);
    await expect(row.getByTestId("holding-unit-value")).toHaveCount(0);
  });

  test("holdings / Value in the main currency / Holding in another unit", async ({
    page,
  }) => {
    await mockRates(page);
    await createVault(page, { currency: "CHF" });
    await addHoldingIn(page, "Dollars", "100", "USD", "0.9");
    await goTo(page, "Holdings");
    const row = holdingRow(page, "Dollars");
    expect(await figure(row.getByTestId("holding-value"))).toBe("90");
    const unit = await row.getByTestId("holding-unit-value").innerText();
    expect(norm(unit)).toContain("100");
    expect(unit).toContain("USD");
  });

  test("holdings / Value in the main currency / Debt in another unit", async ({
    page,
  }) => {
    await mockRates(page);
    await createVault(page, { currency: "CHF" });
    await addHoldingIn(page, "Loan", "-100", "USD", "0.9");
    await goTo(page, "Holdings");
    const row = page.getByTestId("debts").getByTestId("holding").filter({
      hasText: "Loan",
    });
    await expect(row).toHaveCount(1);
    expect(await figure(row.getByTestId("holding-value"))).toBe("-90");
    const unit = await row.getByTestId("holding-unit-value").innerText();
    expect(norm(unit)).toContain("-100");
    expect(unit).toContain("USD");
  });

  test("holdings / Value in the main currency / Totals count the converted values", async ({
    page,
  }) => {
    await mockRates(page);
    await createVault(page, { currency: "CHF" });
    await addHoldingIn(page, "Dollars", "100", "USD", "0.9");
    await addHolding(page, "Savings", "1000");
    await goTo(page, "Holdings");
    expect(await figure(page.getByTestId("assets-total"))).toBe("1090");
  });
});
