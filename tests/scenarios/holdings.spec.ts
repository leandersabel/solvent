import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import {
  addHolding,
  backToHoldings,
  boxOf,
  deleteOpenHolding,
  distanceBetween,
  isShown,
  addHoldingIn,
  archiveOn,
  chooseRange,
  openOverTime,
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
  openAdd,
  resultChange,
  resultNetWorth,
  showsDate,
  signIn,
  updateAll,
  cancelAndDiscard,
  closeAccount,
  downloadBackup,
  fillDate,
  gotoMonth,
  calendarDay,
  grayValue,
  historyTexts,
  isNoChange,
  menu,
  openCalendar,
  openRecording,
  pressRecordValues,
  rateField,
  recordValues,
  recordingDate,
  recordingEntries,
  recordingEntry,
  recordingForm,
  restoreBackup,
  updateRow,
  valueField,
  goTo,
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

  test("holdings / Recording values / Several values in one pass", async ({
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

  test("holdings / Recording values / Last values in view", async ({
    page,
  }) => {
    await createVault(page);
    const past = isoMonthsAgo(1);
    await addHolding(page, "Savings", "1000", past);
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await openUpdate(page);
    const field = valueField(page, "Savings");
    await expect(field).toHaveValue("");
    expect(await grayValue(field)).toBe("1000");
    const row = updateRow(page, "Savings");
    expect(showsDate(await row.innerText(), past)).toBe(true);
    await expect(row.getByTestId("age")).toHaveText(/\d|month/i);
  });

  test("holdings / Recording values / Assets before debts", async ({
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

  test("holdings / Recording values / Unit in the row", async ({ page }) => {
    const mock = await mockRates(page);
    await createVault(page, { currency: "CHF" });
    await addHoldingIn(page, "Brokerage", "100", "USD", "0.9");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    mock.table = { CHF: "0.9", USD: "1" };
    await openUpdate(page);
    await expect(updateRow(page, "Brokerage")).toContainText("USD");
  });

  test("holdings / Recording values / Cancel", async ({ page }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await goTo(page, "Overview");
    const form = await openUpdate(page, "Overview");
    await valueField(page, "Savings").fill("1200");
    await cancelAndDiscard(page);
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
    const past = isoMonthsAgo(1);
    await addHolding(page, "Savings", "1000", past);
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await addHolding(page, "Gold", "500", past);
    await expect(page.getByTestId("holding")).toHaveCount(2);
    await addHolding(page, "Mortgage", "-500000", past);
    await expect(page.getByTestId("holding")).toHaveCount(3);
    await openUpdate(page);
    await valueField(page, "Savings").focus();
    await page.keyboard.press("Tab");
    await expect(valueField(page, "Gold")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(valueField(page, "Mortgage")).toBeFocused();
  });

  test("holdings / Resulting net worth / Follows the entries", async ({
    page,
  }) => {
    await createVault(page);
    const past = isoMonthsAgo(1);
    await addHolding(page, "Savings", "1000", past);
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await addHolding(page, "Mortgage", "-500000", past);
    await expect(page.getByTestId("holding")).toHaveCount(2);
    const form = await openUpdate(page);
    await valueField(page, "Savings").fill("1200");
    await expect.poll(() => resultNetWorth(form)).toBe("-498800");
    await expect.poll(() => resultChange(form)).toBe("+200");
    await valueField(page, "Mortgage").fill("-490000");
    await expect.poll(() => resultNetWorth(form)).toBe("-488800");
    await expect.poll(() => resultChange(form)).toBe("+10200");
  });

  test("holdings / Resulting net worth / Not a number yet", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000", isoMonthsAgo(1));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    const form = await openUpdate(page);
    await valueField(page, "Savings").fill("12x");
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
    await valueField(page, "Brokerage").fill("200");
    await expect.poll(() => resultNetWorth(form)).toBe("100");
    await rateField(page, "USD").fill("0.9");
    await expect.poll(() => resultNetWorth(form)).toBe("180");
  });

  test("holdings / Resulting net worth / Rate changed", async ({ page }) => {
    const mock = await mockRates(page);
    await createVault(page, { currency: "CHF" });
    await addHoldingIn(page, "Brokerage", "1", "USD", "0.9", isoDate(-10));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    mock.table = { CHF: "0.9", USD: "1" };
    const form = await openUpdate(page);
    const rate = rateField(page, "USD");
    await expect(rate).toHaveValue("0.9");
    await valueField(page, "Brokerage").fill("100");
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
    await valueField(page, "Savings").fill("1200");
    await expect.poll(() => resultNetWorth(form)).toBe("1200");
    await cancelAndDiscard(page);
    await goTo(page, "Overview");
    await expect.poll(() => figure(page.getByTestId("net-worth"))).toBe("1000");
  });

  test("holdings / Resulting net worth / Past date with a later value", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await addHolding(page, "Gold", "500", isoMonthsAgo(1));
    await expect(page.getByTestId("holding")).toHaveCount(2);
    const form = await openUpdate(page);
    await fillDate(recordingDate(page), isoMonthsAgo(3));
    await valueField(page, "Savings").fill("800");
    await valueField(page, "Gold").fill("300");
    await expect.poll(() => resultNetWorth(form)).toBe("1100");
    await expect
      .poll(async () =>
        isNoChange(await page.getByTestId("result-change").innerText()),
      )
      .toBe(true);
  });

  test("holdings / Resulting net worth / Past date without a later value", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000", isoDate(0, -1));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    const form = await openUpdate(page);
    await fillDate(recordingDate(page), isoMonthsAgo(1));
    await valueField(page, "Savings").fill("1300");
    await expect.poll(() => resultNetWorth(form)).toBe("1300");
    await expect.poll(() => resultChange(form)).toBe("+300");
  });

  test("holdings / Resulting net worth / Holdings left empty", async ({
    page,
  }) => {
    await createVault(page);
    const past = isoMonthsAgo(1);
    await addHolding(page, "Savings", "1000", past);
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await addHolding(page, "Mortgage", "-500000", past);
    await expect(page.getByTestId("holding")).toHaveCount(2);
    const form = await openUpdate(page);
    await valueField(page, "Savings").fill("1200");
    await expect.poll(() => resultNetWorth(form)).toBe("-498800");
    const flags =
      /missing|not updated|outdated|overdue|stale|remind|pending|skipped|\bleft\b|required|empty/i;
    expect(await updateRow(page, "Mortgage").innerText()).not.toMatch(flags);
    await expect(page.getByRole("alert")).toHaveCount(0);
  });

  test("holdings / Resulting net worth / After saving", async ({ page }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    const form = await openUpdate(page);
    await valueField(page, "Savings").fill("1200");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(form).toHaveCount(0);
    await expect(page).toHaveURL(/#\/overview$/);
    await expect.poll(() => figure(page.getByTestId("net-worth"))).toBe("1200");
  });

  test("holdings / Resulting net worth / Net worth on one line", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await createVault(page);
    await addHolding(page, "Savings", "1234567");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await openUpdate(page);
    const bar = page.getByTestId("result-bar");
    await expect(bar).toBeVisible();
    const text = bar.getByText("Net worth with these values");
    const net = page.getByTestId("result-net-worth");
    const change = page.getByTestId("result-change");
    const cancel = page.getByRole("button", { name: "Cancel", exact: true });
    const save = page.getByRole("button", { name: "Save", exact: true });
    const boxes = [];
    for (const l of [text, net, change, cancel, save]) {
      await expect(l).toBeVisible();
      boxes.push((await l.boundingBox())!);
    }
    const mid = (b: { y: number; height: number }) => b.y + b.height / 2;
    for (const b of boxes)
      expect(Math.abs(mid(b) - mid(boxes[0]))).toBeLessThanOrEqual(12);
    const [t, n, c, ca, sa] = boxes;
    expect(t.x + t.width).toBeLessThanOrEqual(n.x + 1);
    expect(n.x + n.width).toBeLessThanOrEqual(c.x + 1);
    expect(c.x + c.width).toBeLessThanOrEqual(ca.x + 1);
    expect(ca.x + ca.width).toBeLessThanOrEqual(sa.x + 1);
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
    await inView(page.getByRole("button", { name: "Save", exact: true }));
    await inView(page.getByRole("button", { name: "Cancel", exact: true }));
  });

  test("holdings / Recording values / Not a number", async ({ page }) => {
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

  test("holdings / Recording values / Saving fails", async ({
    page,
    browser,
    baseURL,
  }) => {
    const { username, password } = await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await addHolding(page, "Mortgage", "-500000");
    await expect(page.getByTestId("holding")).toHaveCount(2);
    // The server cannot be reached for anything that writes.
    await page.route(/\/api\/records/, (route) =>
      route.request().method() === "GET" ? route.continue() : route.abort(),
    );
    await updateAll(page, {
      Savings: "1300",
      Mortgage: "-480000",
    });
    await expect(page.getByRole("alert")).toContainText(/not saved/i);
    await expect(valueField(page, "Savings")).toHaveValue("1300");
    await expect(valueField(page, "Mortgage")).toHaveValue("-480000");
    // The server works again and the user retries with other numbers.
    await page.unroute(/\/api\/records/);
    await valueField(page, "Savings").fill("1400");
    await valueField(page, "Mortgage").fill("-470000");
    await page.getByRole("button", { name: "Save", exact: true }).click();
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
    const at = (await rows.allInnerTexts()).findIndex((t) =>
      norm(t).includes("1000"),
    );
    expect(at).toBeGreaterThanOrEqual(0);
    const today = rows.nth(at);
    await today.getByRole("button", { name: "Correct" }).click();
    await today.getByRole("button", { name: "Remove" }).click();
    await page.getByRole("button", { name: "Confirm remove" }).click();
    await expect(rows).toHaveCount(1);
    await closeHistory(page);
    await expect(holdingRow(page, "Savings")).toContainText("800");
    const text = await holdingRow(page, "Savings").innerText();
    expect(norm(text)).toContain("800");
    expect(norm(text)).not.toContain("1000");
    expect(showsDate(text, past)).toBe(true);
  });

  test("holdings / Correcting values / Removal not confirmed", async ({
    page,
  }) => {
    await createVault(page);
    const past = isoDate(0, -3);
    await addHolding(page, "Savings", "800", past);
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await updateAll(page, { Savings: "1000" });
    await expect(holdingRow(page, "Savings")).toContainText(/1\D?000/);
    const history = await openHistory(page, "Savings");
    const rows = history.getByTestId("value");
    await expect(rows).toHaveCount(2);
    const at = (await rows.allInnerTexts()).findIndex((t) =>
      norm(t).includes("1000"),
    );
    expect(at).toBeGreaterThanOrEqual(0);
    const today = rows.nth(at);
    await today.getByRole("button", { name: "Correct" }).click();
    await today.getByRole("button", { name: "Remove" }).click();
    await expect(
      page.getByRole("button", { name: "Confirm remove" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Cancel" }).last().click();
    await expect(
      page.getByRole("button", { name: "Confirm remove" }),
    ).toHaveCount(0);
    await expect(rows).toHaveCount(2);
    await closeHistory(page);
    const text = await holdingRow(page, "Savings").innerText();
    expect(norm(text)).toContain("1000");
    expect(showsDate(text, isoDate())).toBe(true);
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
    await openUpdate(page);
    await expect(valueField(page, "Savings")).toHaveCount(0);
    await expect(valueField(page, "Cash")).toHaveCount(1);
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
    await openHistory(page, "Savings");
    await deleteOpenHolding(page);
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
    await openHistory(page, "Savings");
    await page.getByRole("button", { name: "Delete", exact: true }).click();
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

  test("holdings / Deleting a holding / Question names what is lost", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "800", isoMonthsAgo(1));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await recordValues(page, { Savings: "1000" });
    await openHistory(page, "Savings");
    await page.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(
      page.getByText(/Delete Savings with its 2 values\?/),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Confirm delete" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Cancel" }).last().click();
    await closeHistory(page);
    await expect(holdingRow(page, "Savings")).toHaveCount(1);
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
    for (const table of [assets, debts]) {
      expect(
        await table.evaluate(
          (el) => el.tagName === "TABLE" || !!el.querySelector("table"),
        ),
      ).toBe(true);
    }
    const total = (await page.getByTestId("assets-total").boundingBox())!;
    const first = (await assets.getByTestId("holding").boundingBox())!;
    expect(total.y + total.height).toBeLessThanOrEqual(first.y + 1);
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
    await expect(page.getByTestId("assets")).not.toContainText("%");
  });

  const twoCategories = async (
    page: import("@playwright/test").Page,
    cash: string,
    locked: string,
  ) => {
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "Savings", cash);
    await addHolding(page, "Pension", locked);
    await defineDimensions(page, { Liquidity: ["Cash", "Locked"] });
    await fileHolding(page, "Savings", "Liquidity", "Cash");
    await fileHolding(page, "Pension", "Liquidity", "Locked");
    await goTo(page, "Holdings");
  };

  test("holdings / Assets grouped by a dimension / Share of the assets", async ({
    page,
  }) => {
    await groupedVault(page);
    await expect(groupHeading(page, "Cash")).toContainText("25%");
    await expect(groupHeading(page, "Locked")).toContainText("75%");
    await expect(holdingRow(page, "Savings")).not.toContainText("%");
    await expect(holdingRow(page, "Pension")).not.toContainText("%");
  });

  test("holdings / Assets grouped by a dimension / Share ignores debts", async ({
    page,
  }) => {
    await groupedVault(page);
    await addHolding(page, "Loan", "-2000");
    await goTo(page, "Holdings");
    await expect(groupHeading(page, "Cash")).toContainText("25%");
    await expect(groupHeading(page, "Locked")).toContainText("75%");
  });

  test("holdings / Assets grouped by a dimension / Not filed has a share", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "Savings", "1000");
    await addHolding(page, "Car", "3000");
    await defineDimensions(page, { Liquidity: ["Cash"] });
    await fileHolding(page, "Savings", "Liquidity", "Cash");
    await goTo(page, "Holdings");
    await expect(groupHeading(page, "Cash")).toContainText("25%");
    await expect(groupHeading(page, "Not filed")).toContainText("75%");
  });

  test("holdings / Assets grouped by a dimension / Share without decimals", async ({
    page,
  }) => {
    await twoCategories(page, "1", "2");
    await expect(groupHeading(page, "Cash")).toContainText("33%");
    await expect(groupHeading(page, "Locked")).toContainText("67%");
    await expect(page.getByTestId("assets")).not.toContainText(/\d[.,]\d+\s*%/);
  });

  test("holdings / Assets grouped by a dimension / Share below one percent", async ({
    page,
  }) => {
    await twoCategories(page, "1", "1000");
    await expect(groupHeading(page, "Cash")).toContainText("<1%");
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

  test("holdings / Holdings read like a balance sheet / One line for each holding", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "Savings", "1000");
    await goTo(page, "Holdings");
    const headings = (
      await page.getByTestId("assets").getByRole("columnheader").allInnerTexts()
    ).map((t) => t.trim());
    expect(headings).toEqual(["Holding", "Amount", "CHF", "Recorded"]);
    const row = (await holdingRow(page, "Savings").boundingBox())!;
    expect(row.height).toBeGreaterThanOrEqual(35.5);
    expect(row.height).toBeLessThanOrEqual(36.5);
  });

  test("holdings / A single holding reads like a table / Header on one line", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await openHistory(page, "Savings");
    const parts = [
      page.getByRole("heading", { name: "Savings", exact: true }),
      backToHoldings(page),
      page.getByRole("button", { name: "Rename", exact: true }),
      page.getByRole("button", { name: "Archive", exact: true }),
      page
        .getByRole("button", { name: "Record values", exact: true })
        .or(page.getByRole("link", { name: "Record values", exact: true }))
        .first(),
    ];
    const mids: number[] = [];
    for (const part of parts) {
      const b = await part.boundingBox();
      expect(b).not.toBeNull();
      mids.push(b!.y + b!.height / 2);
    }
    expect(Math.max(...mids) - Math.min(...mids)).toBeLessThanOrEqual(12);
    const del = await boxOf(
      page.getByRole("button", { name: "Delete", exact: true }),
    );
    expect(del.y + del.height / 2 - Math.min(...mids)).toBeGreaterThan(12);
  });

  test("holdings / A single holding reads like a table / Delete at the end", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "Savings", "800", isoMonthsAgo(1));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await recordValues(page, { Savings: "1000" });
    const history = await openHistory(page, "Savings");
    await expect(history.getByTestId("value")).toHaveCount(2);
    const last = await boxOf(history.getByTestId("value").last());
    const del = await boxOf(
      page.getByRole("button", { name: "Delete", exact: true }),
    );
    expect(del.y).toBeGreaterThanOrEqual(last.y + last.height - 1);
  });

  test("holdings / A single holding reads like a table / History as a table", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "Savings", "1000", isoMonthsAgo(1));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await recordValues(page, { Savings: "1800" });
    const history = await openHistory(page, "Savings");
    await expect(history.getByRole("table")).toBeVisible();
    const rows = history.getByTestId("value");
    await expect(rows).toHaveCount(2);
    const texts = await rows.allInnerTexts();
    const older = texts.findIndex((t) => showsDate(t, isoMonthsAgo(1)));
    const today = texts.findIndex((t) => showsDate(t, isoDate()));
    expect(older).toBeGreaterThanOrEqual(0);
    expect(today).toBeGreaterThanOrEqual(0);
    expect(older).not.toBe(today);
    expect(norm(texts[older])).toContain("1000");
    expect(norm(texts[today])).toContain("1800");
    await expect(rows.nth(older).getByTestId("age")).toContainText(/month/i);
    await expect(rows.nth(today).getByTestId("age")).toContainText(/today/i);
    expect(norm(texts[today])).toContain("+800");
  });

  test("holdings / A single holding reads like a table / Other unit in the history", async ({
    page,
  }) => {
    await mockRates(page);
    await createVault(page, { currency: "CHF" });
    await addHoldingIn(page, "Dollars", "100", "USD", "0.9");
    const history = await openHistory(page, "Dollars");
    const row = history.getByTestId("value");
    await expect(row).toHaveCount(1);
    const cells = (await row.getByRole("cell").allInnerTexts()).map(norm);
    expect(cells.some((c) => /(^|\D)100(\D|$)/.test(c))).toBe(true);
    expect(cells.some((c) => /(^|[^\d.])0\.9(\D|$)/.test(c))).toBe(true);
    expect(cells.some((c) => /(^|[^\d.])90(\D|$)/.test(c))).toBe(true);
    await expect(
      history.getByRole("columnheader", { name: "CHF" }),
    ).toHaveCount(1);
  });

  test("holdings / A single holding reads like a table / First value has no change", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    const history = await openHistory(page, "Savings");
    const row = history.getByTestId("value");
    await expect(row).toHaveCount(1);
    const cells = await row.getByRole("cell").allInnerTexts();
    expect(cells.at(-2)!.trim()).toBe("");
  });

  /** A vault with the holding "Savings" worth 800 a month ago and 1000 today. */
  const twoValues = async (page: import("@playwright/test").Page) => {
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "Savings", "800", isoMonthsAgo(1));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await recordValues(page, { Savings: "1000" });
    const history = await openHistory(page, "Savings");
    await expect(history.getByTestId("value")).toHaveCount(2);
    return history;
  };

  const actionsOf = (row: Locator) => [
    row.getByRole("button", { name: "Correct" }),
  ];

  test("holdings / Correct in the row / Pointer on a row", async ({ page }) => {
    const history = await twoValues(page);
    const rows = history.getByTestId("value");
    await page.mouse.move(0, 0);
    await rows.nth(0).hover();
    for (const action of actionsOf(rows.nth(0))) {
      await expect.poll(() => isShown(action)).toBe(true);
    }
    for (const action of actionsOf(rows.nth(1))) {
      await expect.poll(() => isShown(action)).toBe(false);
    }
    await expect(history.getByRole("button", { name: "Remove" })).toHaveCount(
      0,
    );
  });

  test("holdings / Correct in the row / Keyboard on a row", async ({
    page,
  }) => {
    const history = await twoValues(page);
    const rows = history.getByTestId("value");
    await page.mouse.move(0, 0);
    await page.locator("main").click({ position: { x: 1, y: 1 } });
    await page.mouse.move(0, 0);
    let row = -1;
    for (let i = 0; i < 60 && row < 0; i++) {
      await page.keyboard.press("Tab");
      row = await page.evaluate(() => {
        const el = document.activeElement;
        if (!el || el.textContent?.trim() !== "Correct") return -1;
        const mine = el.closest('[data-testid="value"]');
        if (!mine) return -1;
        return Array.from(
          document.querySelectorAll('[data-testid="value"]'),
        ).indexOf(mine);
      });
    }
    expect(row).toBeGreaterThanOrEqual(0);
    for (const action of actionsOf(rows.nth(row))) {
      await expect.poll(() => isShown(action)).toBe(true);
    }
  });

  test.describe("touch", () => {
    test.use({
      hasTouch: true,
      isMobile: true,
      viewport: { width: 390, height: 844 },
    });

    test("holdings / Correct in the row / Touch screen", async ({ page }) => {
      const history = await twoValues(page);
      const rows = history.getByTestId("value");
      await expect(rows).toHaveCount(2);
      for (const i of [0, 1]) {
        for (const action of actionsOf(rows.nth(i))) {
          await action.scrollIntoViewIfNeeded();
          await expect.poll(() => isShown(action)).toBe(true);
        }
      }
      await expect(history.getByRole("button", { name: "Remove" })).toHaveCount(
        0,
      );
    });
  });

  test("holdings / Correct in the row / Remove apart while correcting", async ({
    page,
  }) => {
    const history = await twoValues(page);
    const row = history.getByTestId("value").first();
    await row.getByRole("button", { name: "Correct" }).click();
    const save = row.getByRole("button", { name: "Save correction" });
    const cancel = row.getByRole("button", { name: "Cancel" });
    const remove = row.getByRole("button", { name: "Remove" });
    await expect(save).toBeVisible();
    await expect(cancel).toBeVisible();
    await expect(remove).toBeVisible();
    expect(await distanceBetween(remove, save)).toBeGreaterThanOrEqual(24);
    expect(await distanceBetween(remove, cancel)).toBeGreaterThanOrEqual(24);
  });

  test("holdings / Correct in the row / Correction cancelled", async ({
    page,
  }) => {
    const history = await twoValues(page);
    const rows = history.getByTestId("value");
    const at = (await rows.allInnerTexts()).findIndex((t) =>
      norm(t).includes("1000"),
    );
    expect(at).toBeGreaterThanOrEqual(0);
    const row = rows.nth(at);
    await row.getByRole("button", { name: "Correct" }).click();
    await history.getByLabel("Value", { exact: true }).fill("1100");
    await row.getByRole("button", { name: "Cancel" }).click();
    await expect(rows).toHaveCount(2);
    const text = norm(await history.innerText());
    expect(text).toContain("1000");
    expect(text).not.toContain("1100");
    await expect(row.getByRole("button", { name: "Correct" })).toBeVisible();
    expect(norm(await row.innerText())).toContain("1000");
  });
  test("holdings / Recordings / Existing values are recordings", async ({
    page,
  }) => {
    await createVault(page);
    const past = isoMonthsAgo(1);
    await addHolding(page, "Savings", "1000", past);
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await recordValues(page, { Savings: "1200" });
    await addHolding(page, "Cash", "300");
    await expect(page.getByTestId("holding")).toHaveCount(2);
    await openUpdate(page);
    const entries = recordingEntries(page);
    await expect(entries).toHaveCount(2);
    expect(showsDate(await entries.nth(0).innerText(), isoDate())).toBe(true);
    expect(showsDate(await entries.nth(1).innerText(), past)).toBe(true);
    const fresh = page.getByRole("button", {
      name: "New recording",
      exact: true,
    });
    const top = (await fresh.boundingBox())!;
    const first = (await entries.nth(0).boundingBox())!;
    expect(top.y).toBeLessThan(first.y);
  });

  test("holdings / Recordings / Entry of the list", async ({ page }) => {
    await createVault(page);
    const past = isoMonthsAgo(1);
    await addHolding(page, "Savings", "1000", past);
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await recordValues(page, { Savings: "1200" });
    await openRecording(page, isoDate());
    const today = recordingEntry(page, isoDate());
    expect(showsDate(await today.innerText(), isoDate())).toBe(true);
    expect(await figure(today.getByTestId("recording-net-worth"))).toBe("1200");
    expect(
      norm(await today.getByTestId("recording-change").innerText()),
    ).toMatch(/\+200/);
    const older = recordingEntry(page, past);
    expect(await figure(older.getByTestId("recording-net-worth"))).toBe("1000");
    expect(
      isNoChange(await older.getByTestId("recording-change").innerText()),
    ).toBe(true);
  });

  test("holdings / Recordings / Open recording marked", async ({ page }) => {
    await createVault(page);
    const past = isoMonthsAgo(1);
    await addHolding(page, "Savings", "1000", past);
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await recordValues(page, { Savings: "1200" });
    await openRecording(page, past);
    await expect(recordingEntry(page, past)).toHaveAttribute(
      "aria-current",
      "true",
    );
    await expect(recordingEntry(page, isoDate())).not.toHaveAttribute(
      "aria-current",
      "true",
    );
  });

  test("holdings / Recordings / List folded on a phone", async ({ page }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000", isoMonthsAgo(1));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await recordValues(page, { Savings: "1200" });
    await page.setViewportSize({ width: 390, height: 844 });
    const form = await pressRecordValues(page);
    await expect(form).toHaveAccessibleName(/existing recording/i);
    const toggle = page.getByText("Recordings", { exact: true });
    await expect(toggle).toBeVisible();
    await expect(recordingEntries(page).first()).toBeHidden();
    const toggleBox = (await toggle.boundingBox())!;
    const formBox = (await form.boundingBox())!;
    expect(toggleBox.y).toBeLessThan(formBox.y);
    await toggle.click();
    await expect(recordingEntries(page)).toHaveCount(2);
    await expect(recordingEntries(page).first()).toBeVisible();
  });

  test("holdings / Opening a recording / Recorded values filled in", async ({
    page,
  }) => {
    await createVault(page);
    const past = isoMonthsAgo(1);
    await addHolding(page, "Savings", "1000.50", past);
    await expect(page.getByTestId("holding")).toHaveCount(1);
    const form = await openRecording(page, past);
    await expect(form).toHaveAccessibleName(
      new RegExp(`existing recording.*${past}`, "i"),
    );
    await expect(valueField(page, "Savings")).toHaveValue("1000.50");
  });

  test("holdings / Opening a recording / Recorded rate shown", async ({
    page,
  }) => {
    await mockRates(page, { CHF: "0.88", USD: "1" });
    await createVault(page, { currency: "CHF" });
    const past = isoDate(-10);
    await addHoldingIn(page, "Dollars", "100", "USD", "0.9", past);
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await openRecording(page, past);
    await expect(rateField(page, "USD")).toHaveValue("0.9");
  });

  test("holdings / Opening a recording / Looking makes no lookup", async ({
    page,
  }) => {
    const mock = await mockRates(page, { CHF: "0.88", USD: "1" });
    await createVault(page, { currency: "CHF" });
    const past = isoDate(-10);
    await addHoldingIn(page, "Dollars", "100", "USD", "0.9", past);
    await expect(page.getByTestId("holding")).toHaveCount(1);
    mock.requests.length = 0;
    await openRecording(page, past);
    await expect(valueField(page, "Dollars")).toHaveValue("100");
    await page.waitForTimeout(700);
    const dates = () =>
      mock.requests.map((r) => new URL(r.url).searchParams.get("date"));
    expect(dates()).not.toContain(past);
    await valueField(page, "Dollars").fill("120");
    await expect
      .poll(() =>
        mock.requests.map((r) => new URL(r.url).searchParams.get("date")),
      )
      .toContain(past);
  });

  test("holdings / Opening a recording / Title of a new recording", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000", isoMonthsAgo(1));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    const form = await pressRecordValues(page, "Overview");
    await expect(form).toHaveAccessibleName(
      new RegExp(`new recording.*${isoDate()}`, "i"),
    );
  });

  test("holdings / Record values / New recording for today", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000", isoMonthsAgo(1));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    const form = await pressRecordValues(page, "Overview");
    await expect(form).toHaveAccessibleName(/new recording/i);
    await expect(recordingDate(page)).toHaveValue(isoDate());
    await goTo(page, "Holdings");
    await page
      .getByRole("button", { name: "Record values", exact: true })
      .click();
    await expect(form).toHaveAccessibleName(/new recording/i);
  });

  test("holdings / Record values / Recording of today", async ({ page }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1200");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    const form = await pressRecordValues(page);
    await expect(form).toHaveAccessibleName(
      new RegExp(`existing recording.*${isoDate()}`, "i"),
    );
    await expect(valueField(page, "Savings")).toHaveValue("1200");
  });

  test("holdings / Last values as a start / Gray last value", async ({
    page,
  }) => {
    await createVault(page);
    const past = isoMonthsAgo(1);
    await addHolding(page, "Savings", "1000", past);
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await openUpdate(page);
    const field = valueField(page, "Savings");
    await expect(field).toHaveValue("");
    expect(await grayValue(field)).toBe("1000");
    expect(showsDate(await updateRow(page, "Savings").innerText(), past)).toBe(
      true,
    );
  });

  test("holdings / Last values as a start / Typing replaces gray", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000", isoMonthsAgo(1));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await openUpdate(page);
    const field = valueField(page, "Savings");
    expect(await grayValue(field)).toBe("1000");
    await field.fill("1200");
    await expect(field).toHaveValue("1200");
    expect(await field.evaluate((el) => el.matches(":placeholder-shown"))).toBe(
      false,
    );
  });

  test("holdings / Last values as a start / Latest value before the date", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "800", isoDate(0, -3));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await recordValues(page, { Savings: "900" }, isoDate(0, -2));
    await recordValues(page, { Savings: "1000" });
    await openUpdate(page);
    await fillDate(recordingDate(page), isoDate(0, -1));
    await expect.poll(() => grayValue(valueField(page, "Savings"))).toBe("900");
  });

  test("holdings / Last values as a start / No earlier value", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000", isoMonthsAgo(1));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await openUpdate(page);
    const field = valueField(page, "Savings");
    expect(await grayValue(field)).toBe("1000");
    await fillDate(recordingDate(page), isoDate(0, -3));
    await expect
      .poll(() => field.evaluate((el) => (el as HTMLInputElement).placeholder))
      .toBe("");
    await expect(field).toHaveValue("");
  });

  test("holdings / Last values as a start / Gray values are not recorded", async ({
    page,
  }) => {
    await createVault(page);
    const past = isoMonthsAgo(1);
    await addHolding(page, "Savings", "1000", past);
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await addHolding(page, "Cash", "200", past);
    await expect(page.getByTestId("holding")).toHaveCount(2);
    await updateAll(page, { Savings: "1200" });
    const rows = await historyTexts(page, "Cash");
    expect(rows).toHaveLength(1);
    expect(showsDate(rows[0], past)).toBe(true);
    expect(showsDate(rows[0], isoDate())).toBe(false);
  });

  test("holdings / Confirming a gray value / Unchanged by button", async ({
    page,
  }) => {
    await createVault(page);
    const past = isoMonthsAgo(1);
    await addHolding(page, "Savings", "1000", past);
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await openUpdate(page);
    const row = updateRow(page, "Savings");
    await row.getByRole("button", { name: "Unchanged" }).click();
    await expect(valueField(page, "Savings")).toHaveValue("1000");
    await expect(row.getByRole("button", { name: "Unchanged" })).toHaveCount(0);
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page).toHaveURL(/#\/overview$/);
    const rows = await historyTexts(page, "Savings");
    expect(rows).toHaveLength(2);
    for (const text of rows) expect(norm(text)).toContain("1000");
    expect(rows.some((t) => showsDate(t, isoDate()))).toBe(true);
    expect(rows.some((t) => showsDate(t, past))).toBe(true);
  });

  test("holdings / Confirming a gray value / Unchanged by keyboard", async ({
    page,
  }) => {
    await createVault(page);
    const past = isoMonthsAgo(1);
    await addHolding(page, "Savings", "1000", past);
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await addHolding(page, "Gold", "500", past);
    await expect(page.getByTestId("holding")).toHaveCount(2);
    await openUpdate(page);
    await valueField(page, "Savings").focus();
    await page.keyboard.press("Enter");
    await expect(valueField(page, "Savings")).toHaveValue("1000");
    await expect(
      updateRow(page, "Savings").getByRole("button", { name: "Unchanged" }),
    ).toHaveCount(0);
    await expect(valueField(page, "Gold")).toBeFocused();
  });

  test("holdings / Clearing a value / Value cleared", async ({ page }) => {
    await createVault(page);
    const past = isoMonthsAgo(1);
    await addHolding(page, "Savings", "800", past);
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await recordValues(page, { Savings: "1000" });
    await openRecording(page, isoDate());
    await valueField(page, "Savings").fill("");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await goTo(page, "Holdings");
    const text = await holdingRow(page, "Savings").innerText();
    expect(norm(text)).toContain("800");
    expect(showsDate(text, past)).toBe(true);
    await pressRecordValues(page);
    await expect(recordingEntry(page, isoDate())).toHaveCount(0);
    await expect(recordingEntry(page, past)).toHaveCount(1);
  });

  test("holdings / Clearing a value / Not removed before saving", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await openRecording(page, isoDate());
    await valueField(page, "Savings").fill("");
    await cancelAndDiscard(page);
    await goTo(page, "Holdings");
    expect(norm(await holdingRow(page, "Savings").innerText())).toContain(
      "1000",
    );
  });

  test("holdings / Archived holdings in recordings / Archived holding with a value", async ({
    page,
  }) => {
    await createVault(page);
    const past = isoMonthsAgo(1);
    await addHolding(page, "Old", "500", past);
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await addHolding(page, "Savings", "100", past);
    await expect(page.getByTestId("holding")).toHaveCount(2);
    await archiveOn(page, "Old", isoDate());
    await openRecording(page, past);
    await expect(valueField(page, "Old")).toHaveCount(1);
    await page
      .getByRole("button", { name: "New recording", exact: true })
      .click();
    await expect(recordingForm(page)).toHaveAccessibleName(/new recording/i);
    await expect(valueField(page, "Old")).toHaveCount(0);
    await expect(valueField(page, "Savings")).toHaveCount(1);
  });

  test("holdings / Recording on a date that has one / Note and recorded values", async ({
    page,
  }) => {
    await createVault(page);
    const past = isoMonthsAgo(1);
    await addHolding(page, "Savings", "1000", past);
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await addHolding(page, "Cash", "50", isoMonthsAgo(2));
    await expect(page.getByTestId("holding")).toHaveCount(2);
    await openUpdate(page);
    await valueField(page, "Savings").fill("1500");
    await fillDate(recordingDate(page), past);
    await expect(page.getByTestId("recording-note")).toBeVisible();
    await expect(valueField(page, "Savings")).toHaveValue("1500");
    const beside = updateRow(page, "Savings").getByTestId("recorded-beside");
    await expect(beside).toBeVisible();
    expect(norm(await beside.innerText())).toContain("1000");
  });

  test("holdings / Recording on a date that has one / Only differing values show", async ({
    page,
  }) => {
    await createVault(page);
    const past = isoMonthsAgo(1);
    await addHolding(page, "Savings", "1000", past);
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await addHolding(page, "Cash", "200", past);
    await expect(page.getByTestId("holding")).toHaveCount(2);
    await openUpdate(page);
    await valueField(page, "Savings").fill("1500");
    await valueField(page, "Cash").fill("200");
    await fillDate(recordingDate(page), past);
    await expect(page.getByTestId("recording-note")).toBeVisible();
    await expect(
      updateRow(page, "Savings").getByTestId("recorded-beside"),
    ).toHaveCount(1);
    await expect(
      updateRow(page, "Cash").getByTestId("recorded-beside"),
    ).toHaveCount(0);
  });

  test("holdings / Recording on a date that has one / Recorded values survive", async ({
    page,
  }) => {
    await createVault(page);
    const past = isoMonthsAgo(1);
    await addHolding(page, "Savings", "1000", past);
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await addHolding(page, "Cash", "200", past);
    await expect(page.getByTestId("holding")).toHaveCount(2);
    await openUpdate(page);
    await valueField(page, "Savings").fill("1500");
    await fillDate(recordingDate(page), past);
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page).toHaveURL(/#\/overview$/);
    const savings = await historyTexts(page, "Savings");
    expect(savings).toHaveLength(1);
    expect(norm(savings[0])).toContain("1500");
    expect(showsDate(savings[0], past)).toBe(true);
    const cash = await historyTexts(page, "Cash");
    expect(cash).toHaveLength(1);
    expect(norm(cash[0])).toContain("200");
    expect(showsDate(cash[0], past)).toBe(true);
  });

  test("holdings / Calendar marks recordings / Marked days", async ({
    page,
  }) => {
    await createVault(page);
    const past = isoMonthsAgo(1);
    await addHolding(page, "Savings", "1000", past);
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await openUpdate(page);
    const calendar = await openCalendar(recordingDate(page));
    await gotoMonth(calendar, past);
    const marked = calendarDay(calendar, past);
    await expect(marked).toHaveAttribute("data-recorded", "true");
    await expect(marked).toHaveAccessibleName(/recording/i);
    const day = Number(past.slice(8));
    for (const other of [day - 1, day + 1].filter((d) => d >= 1 && d <= 28)) {
      const around = calendar.getByRole("button", {
        name: new RegExp(`^${other}\\b`),
      });
      await expect(around).not.toHaveAttribute("data-recorded", "true");
      await expect(around).not.toHaveAccessibleName(/recording/i);
    }
  });

  test("holdings / Calendar marks recordings / Picking a marked day", async ({
    page,
  }) => {
    await createVault(page);
    const past = isoMonthsAgo(1);
    await addHolding(page, "Savings", "1000", past);
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await openUpdate(page);
    const calendar = await openCalendar(recordingDate(page));
    await gotoMonth(calendar, past);
    await calendarDay(calendar, past).click();
    await expect(recordingForm(page)).toHaveAccessibleName(
      new RegExp(`existing recording.*${past}`, "i"),
    );
    await expect(valueField(page, "Savings")).toHaveValue("1000");
  });

  test("holdings / Changing the date of a recording / Recording moved", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000", isoDate(-1));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await openRecording(page, isoDate(-1));
    await fillDate(recordingDate(page), isoDate(-3));
    await page.getByRole("button", { name: "Change date" }).click();
    const rows = await historyTexts(page, "Savings");
    expect(rows).toHaveLength(1);
    expect(norm(rows[0])).toContain("1000");
    expect(showsDate(rows[0], isoDate(-3))).toBe(true);
    expect(showsDate(rows[0], isoDate(-1))).toBe(false);
  });

  test("holdings / Changing the date of a recording / Typed rate moves along", async ({
    page,
  }) => {
    await mockRates(page, { CHF: "0.88", USD: "1" });
    await createVault(page, { currency: "CHF" });
    await addHoldingIn(page, "Dollars", "100", "USD", "0.9", isoDate(-1));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await openRecording(page, isoDate(-1));
    await fillDate(recordingDate(page), isoDate(-3));
    await page.getByRole("button", { name: "Change date" }).click();
    const rows = await historyTexts(page, "Dollars");
    expect(rows).toHaveLength(1);
    expect(showsDate(rows[0], isoDate(-3))).toBe(true);
    expect(rows[0]).toContain("0.9");
    expect(rows[0]).not.toContain("0.88");
  });

  test("holdings / Changing the date of a recording / Market rate proposed again", async ({
    page,
  }) => {
    await mockRates(page, (date) =>
      date === isoDate(-3)
        ? { CHF: "0.86", USD: "1" }
        : { CHF: "0.88", USD: "1" },
    );
    await createVault(page, { currency: "CHF" });
    await addHoldingIn(page, "Dollars", "100", "USD", "0.88", isoDate(-1));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await openRecording(page, isoDate(-1));
    await fillDate(recordingDate(page), isoDate(-3));
    await page.getByRole("button", { name: "Change date" }).click();
    const rows = await historyTexts(page, "Dollars");
    expect(rows).toHaveLength(1);
    expect(showsDate(rows[0], isoDate(-3))).toBe(true);
    expect(rows[0]).toContain("0.86");
    expect(rows[0]).not.toContain("0.88");
  });

  test("holdings / Changing the date of a recording / Date taken", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000", isoDate(-3));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await recordValues(page, { Savings: "1100" }, isoDate(-1));
    await openRecording(page, isoDate(-1));
    await fillDate(recordingDate(page), isoDate(-3));
    await page.getByRole("button", { name: "Change date" }).click();
    await expect(page.getByRole("alert")).toContainText(
      /already has a recording/i,
    );
    const rows = await historyTexts(page, "Savings");
    expect(rows).toHaveLength(2);
    expect(
      rows.some((t) => showsDate(t, isoDate(-1)) && /1\D?100/.test(norm(t))),
    ).toBe(true);
    expect(
      rows.some((t) => showsDate(t, isoDate(-3)) && norm(t).includes("1000")),
    ).toBe(true);
  });

  test("holdings / Saving a recording / New recording saved", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await openUpdate(page);
    await valueField(page, "Savings").fill("1200");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page).toHaveURL(/#\/overview$/);
    await expect.poll(() => figure(page.getByTestId("net-worth"))).toBe("1200");
  });

  test("holdings / Saving a recording / Existing recording saved", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    const form = await openRecording(page, isoDate());
    await valueField(page, "Savings").fill("1100");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(form).toHaveAccessibleName(
      new RegExp(`existing recording.*${isoDate()}`, "i"),
    );
    await expect(valueField(page, "Savings")).toHaveValue("1100");
    await expect
      .poll(async () =>
        figure(
          recordingEntry(page, isoDate()).getByTestId("recording-net-worth"),
        ),
      )
      .toBe("1100");
  });

  test("holdings / Unsaved changes / Asked before opening another", async ({
    page,
  }) => {
    await createVault(page);
    const past = isoMonthsAgo(1);
    await addHolding(page, "Savings", "800", past);
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await recordValues(page, { Savings: "1000" });
    await openRecording(page, isoDate());
    await valueField(page, "Savings").fill("1100");
    await recordingEntry(page, past).click();
    const discard = page.getByRole("button", { name: "Discard", exact: true });
    await expect(discard).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Save", exact: true }),
    ).toBeVisible();
    await discard.click();
    await expect(recordingForm(page)).toHaveAccessibleName(
      new RegExp(`existing recording.*${past}`, "i"),
    );
    await expect(valueField(page, "Savings")).toHaveValue("800");
    await recordingEntry(page, isoDate()).click();
    await expect(valueField(page, "Savings")).toHaveValue("1000");
  });

  test("holdings / Unsaved changes / Saved from the question", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await openRecording(page, isoDate());
    await valueField(page, "Savings").fill("1100");
    await menu(page)
      .getByRole("link", { name: "Holdings", exact: true })
      .click();
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page).toHaveURL(/#\/holdings$/);
    await expect(holdingRow(page, "Savings")).toContainText(/1\D?100/);
  });

  test("holdings / Unsaved changes / No question without changes", async ({
    page,
  }) => {
    await createVault(page);
    const past = isoMonthsAgo(1);
    await addHolding(page, "Savings", "800", past);
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await recordValues(page, { Savings: "1000" });
    await openRecording(page, isoDate());
    await recordingEntry(page, past).click();
    await expect(recordingForm(page)).toHaveAccessibleName(
      new RegExp(`existing recording.*${past}`, "i"),
    );
    await expect(
      page.getByRole("button", { name: "Discard", exact: true }),
    ).toHaveCount(0);
  });

  test("holdings / Deleting a recording / Recording deleted", async ({
    page,
  }) => {
    await createVault(page);
    const past = isoMonthsAgo(1);
    await addHolding(page, "Savings", "800", past);
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await recordValues(page, { Savings: "1000" });
    await openRecording(page, isoDate());
    await page.getByRole("button", { name: "Delete recording" }).click();
    await page.getByRole("button", { name: "Confirm delete" }).click();
    await goTo(page, "Holdings");
    const text = await holdingRow(page, "Savings").innerText();
    expect(norm(text)).toContain("800");
    expect(norm(text)).not.toContain("1000");
    await pressRecordValues(page);
    await expect(recordingEntry(page, isoDate())).toHaveCount(0);
    await expect(recordingEntry(page, past)).toHaveCount(1);
  });

  test("holdings / Deleting a recording / Not confirmed", async ({ page }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await openRecording(page, isoDate());
    await page.getByRole("button", { name: "Delete recording" }).click();
    await expect(
      page.getByRole("button", { name: "Confirm delete" }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(
      page.getByRole("button", { name: "Confirm delete" }),
    ).toHaveCount(0);
    await expect(recordingEntry(page, isoDate())).toHaveCount(1);
    await goTo(page, "Holdings");
    expect(norm(await holdingRow(page, "Savings").innerText())).toContain(
      "1000",
    );
  });

  test("holdings / Deleting a recording / Question names what is lost", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await addHolding(page, "Cash", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(2);
    await openRecording(page, isoDate());
    await page.getByRole("button", { name: "Delete recording" }).click();
    const question = page.getByText(
      /Delete the recording of .* with its 2 values\?/,
    );
    await expect(question).toBeVisible();
    expect(showsDate(await question.innerText(), isoDate())).toBe(true);
    await page.getByRole("button", { name: "Keep recording" }).click();
    await expect(recordingEntry(page, isoDate())).toHaveCount(1);
  });

  test("holdings / Deleting a recording / Holdings stay", async ({ page }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await openRecording(page, isoDate());
    await page.getByRole("button", { name: "Delete recording" }).click();
    await page.getByRole("button", { name: "Confirm delete" }).click();
    await goTo(page, "Holdings");
    await expect(holdingRow(page, "Savings")).toHaveCount(1);
  });

  test("holdings / Vaults stay as they are / Older vault", async ({
    page,
    browser,
    baseURL,
  }) => {
    const past = isoMonthsAgo(1);
    const source = await freshPage(browser, baseURL);
    const { password } = await createVault(source);
    await addHolding(source, "Savings", "1000", past);
    await expect(source.getByTestId("holding")).toHaveCount(1);
    await recordValues(source, { Savings: "1200" });
    const file = await downloadBackup(source);
    await source.context().close();
    await createVault(page);
    await restoreBackup(page, file, password);
    await expect(page.getByRole("status")).toContainText("Backup restored");
    await closeAccount(page);
    await pressRecordValues(page);
    const entries = recordingEntries(page);
    await expect(entries).toHaveCount(2);
    const today = recordingEntry(page, isoDate());
    const older = recordingEntry(page, past);
    expect(await figure(today.getByTestId("recording-net-worth"))).toBe("1200");
    expect(await figure(older.getByTestId("recording-net-worth"))).toBe("1000");
  });

  const alsoChanges = (page: Page) => page.getByText(/Also changes/);

  async function startCorrecting(page: Page, name: string): Promise<Locator> {
    const history = await openHistory(page, name);
    await history
      .getByTestId("value")
      .getByRole("button", { name: "Correct" })
      .first()
      .click();
    await expect(history.getByLabel("Rate", { exact: true })).toBeVisible();
    return history;
  }

  test("holdings / Rate shared by holdings / Other holdings named when correcting", async ({
    page,
  }) => {
    await mockRates(page, { CHF: "0.88", USD: "1" });
    await createVault(page, { currency: "CHF" });
    const day = isoDate(-10);
    await addHoldingIn(page, "Savings USD", "100", "USD", "0.9", day);
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await addHoldingIn(page, "Broker", "200", "USD", "0.9", day);
    await expect(page.getByTestId("holding")).toHaveCount(2);
    const history = await startCorrecting(page, "Savings USD");
    const rate = history.getByLabel("Rate", { exact: true });
    await expect(rate).toHaveValue("0.9");
    await rate.fill("0.85");
    await expect(alsoChanges(page)).toContainText("Broker");
    await expect(alsoChanges(page)).not.toContainText("Savings USD");
    await rate.fill("0.9");
    await expect(alsoChanges(page)).toHaveCount(0);
  });

  test("holdings / Rate shared by holdings / Other holdings named when adding", async ({
    page,
  }) => {
    await mockRates(page, { CHF: "0.88", USD: "1" });
    await createVault(page, { currency: "CHF" });
    const day = isoDate(-10);
    await addHoldingIn(page, "Savings USD", "100", "USD", "0.9", day);
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await openAdd(page);
    await page.getByLabel("Name", { exact: true }).fill("Broker");
    await page.getByLabel("Value", { exact: true }).fill("200");
    await fillDate(page.getByLabel("Date"), day);
    await page
      .getByLabel("Unit", { exact: true })
      .selectOption({ label: "USD" });
    const rate = page.getByLabel("Rate", { exact: true });
    await expect(async () => {
      await rate.fill("0.85");
      await expect(rate).toHaveValue("0.85", { timeout: 300 });
      await expect(alsoChanges(page)).toContainText("Savings USD", {
        timeout: 300,
      });
    }).toPass({ timeout: 5000 });
  });

  test("holdings / Rate shared by holdings / Archived holding named", async ({
    page,
  }) => {
    await mockRates(page, { CHF: "0.88", USD: "1" });
    await createVault(page, { currency: "CHF" });
    const day = isoDate(-10);
    await addHoldingIn(page, "Old USD", "50", "USD", "0.9", day);
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await addHoldingIn(page, "Savings USD", "100", "USD", "0.9", day);
    await expect(page.getByTestId("holding")).toHaveCount(2);
    await archiveOn(page, "Old USD", isoDate(-5));
    const history = await startCorrecting(page, "Savings USD");
    await history.getByLabel("Rate", { exact: true }).fill("0.85");
    await expect(alsoChanges(page)).toContainText("Old USD");
  });

  test("holdings / Rate shared by holdings / No other holding", async ({
    page,
  }) => {
    await mockRates(page, { CHF: "0.88", USD: "1" });
    await createVault(page, { currency: "CHF" });
    const day = isoDate(-10);
    await addHoldingIn(page, "Savings USD", "100", "USD", "0.9", day);
    await expect(page.getByTestId("holding")).toHaveCount(1);
    const history = await startCorrecting(page, "Savings USD");
    const rate = history.getByLabel("Rate", { exact: true });
    await rate.fill("0.85");
    await expect(rate).toHaveValue("0.85");
    await page.waitForTimeout(500);
    await expect(alsoChanges(page)).toHaveCount(0);
  });

  const undoArchive = async (page: Page, name: string) => {
    const history = await openHistory(page, name);
    await history.getByRole("button", { name: "Undo archive" }).click();
    if (await page.getByTestId("history").isVisible()) await closeHistory(page);
  };

  const netWorthOn = async (page: Page, iso: string) => {
    await openOverTime(page);
    await chooseRange(page, iso, isoDate());
    await expect(page.getByTestId("start-net-worth")).toBeVisible();
    return figure(page.getByTestId("start-net-worth"));
  };

  test("holdings / Undoing the archiving of a holding / Archive undone", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await addHolding(page, "Cash", "200");
    await expect(page.getByTestId("holding")).toHaveCount(2);
    const history = await openHistory(page, "Savings");
    await history.getByRole("button", { name: "Archive", exact: true }).click();
    if (await page.getByTestId("history").isVisible()) await closeHistory(page);
    await goTo(page, "Overview");
    expect(await figure(page.getByTestId("net-worth"))).toBe("200");
    const before = await historyTexts(page, "Savings");
    await undoArchive(page, "Savings");
    await goTo(page, "Overview");
    await expect.poll(() => figure(page.getByTestId("net-worth"))).toBe("1200");
    await goTo(page, "Holdings");
    await expect(page.getByTestId("holding")).toHaveCount(2);
    await expect(
      page.getByTestId("holding").filter({ hasText: "Savings" }),
    ).toHaveCount(1);
    await expect(page.getByTestId("archived-holding")).toHaveCount(0);
    await openUpdate(page);
    await expect(valueField(page, "Savings")).toHaveCount(1);
    await expect(valueField(page, "Cash")).toHaveCount(1);
    await goTo(page, "Overview");
    expect(await historyTexts(page, "Savings")).toEqual(before);
  });

  test("holdings / Undoing the archiving of a holding / Undo stands where Archive stood", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Old", "100");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await archiveOn(page, "Old", isoDate());
    const history = await openHistory(page, "Old");
    await expect(
      history.getByRole("button", { name: "Undo archive", exact: true }),
    ).toBeVisible();
    await expect(
      history.getByRole("button", { name: "Archive", exact: true }),
    ).toHaveCount(0);
  });

  test("holdings / Undoing the archiving of a holding / Counted as never archived", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "Savings", "1000", isoMonthsAgo(13));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await archiveOn(page, "Savings", isoMonthsAgo(6));
    await undoArchive(page, "Savings");
    expect(await netWorthOn(page, isoMonthsAgo(3))).toBe("1000");
    expect(await figure(page.getByTestId("end-net-worth"))).toBe("1000");
  });

  test("holdings / Undoing the archiving of a holding / Recording 0 for the time in between", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "Savings", "1000", isoMonthsAgo(13));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await archiveOn(page, "Savings", isoMonthsAgo(6));
    await undoArchive(page, "Savings");
    await recordValues(page, { Savings: "0" }, isoMonthsAgo(5));
    await recordValues(page, { Savings: "1000" }, isoMonthsAgo(2));
    expect(await netWorthOn(page, isoMonthsAgo(3))).toBe("0");
    expect(await figure(page.getByTestId("end-net-worth"))).toBe("1000");
  });

  test("holdings / Undoing the archiving of a holding / No confirmation", async ({
    page,
  }) => {
    const dialogs: string[] = [];
    page.on("dialog", (d) => {
      dialogs.push(d.message());
      void d.dismiss();
    });
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    const asking = page.getByRole("button", {
      name: /confirm|sure|^yes$|^ok$/i,
    });
    const history = await openHistory(page, "Savings");
    await history.getByRole("button", { name: "Archive", exact: true }).click();
    await expect(asking).toHaveCount(0);
    if (await page.getByTestId("history").isVisible()) await closeHistory(page);
    await goTo(page, "Holdings");
    await expect(page.getByTestId("holding")).toHaveCount(0);
    await expect(page.getByTestId("archived-holding")).toHaveCount(1);
    const archived = await openHistory(page, "Savings");
    await archived.getByRole("button", { name: "Undo archive" }).click();
    await expect(asking).toHaveCount(0);
    if (await page.getByTestId("history").isVisible()) await closeHistory(page);
    await goTo(page, "Holdings");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await expect(page.getByTestId("archived-holding")).toHaveCount(0);
    expect(dialogs).toEqual([]);
  });

  /** The names among `names` in the order the rows of a list show them. */
  const orderOf = async (rows: Locator, names: string[]) => {
    const texts = await rows.allInnerTexts();
    return texts.map((t) => names.find((n) => t.includes(n)) ?? t);
  };
  const assetOrder = (page: Page, names: string[]) =>
    orderOf(page.getByTestId("assets").getByTestId("holding"), names);
  const debtOrder = (page: Page, names: string[]) =>
    orderOf(page.getByTestId("debts").getByTestId("holding"), names);
  const tableOrder = (page: Page, names: string[]) =>
    orderOf(recordingForm(page).getByTestId("update-row"), names);
  const sortBy = (page: Page) => page.getByLabel("Sort by", { exact: true });
  const sortedTo = async (page: Page, label: string) => {
    await sortBy(page).selectOption({ label });
  };
  const changeOrder = (page: Page) =>
    page.getByRole("button", { name: "Change order" });
  const moveHolding = async (
    page: Page,
    name: string,
    direction: "up" | "down",
  ) => {
    await holdingRow(page, name)
      .getByRole("button", { name: new RegExp(`Move ${direction}`) })
      .click();
  };
  const SB = ["Savings", "Brokerage"];

  test("holdings / Sorting holdings / Own order at the start", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await addHolding(page, "Brokerage", "5000");
    await addHolding(page, "Cash", "200");
    await goTo(page, "Holdings");
    await expect(sortBy(page).locator("option:checked")).toHaveText(
      "Own order",
    );
    await expect
      .poll(() => assetOrder(page, ["Savings", "Brokerage", "Cash"]))
      .toEqual(["Savings", "Brokerage", "Cash"]);
  });

  test("holdings / Sorting holdings / Sorted by name", async ({ page }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await addHolding(page, "Brokerage", "5000");
    await addHolding(page, "Cash", "200");
    await goTo(page, "Holdings");
    await sortedTo(page, "Name");
    await expect
      .poll(() => assetOrder(page, ["Savings", "Brokerage", "Cash"]))
      .toEqual(["Brokerage", "Cash", "Savings"]);
  });

  test("holdings / Sorting holdings / Sorted by worth", async ({ page }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await addHolding(page, "Brokerage", "5000");
    await addHolding(page, "Cash", "200");
    await addHolding(page, "Loan", "-100");
    await addHolding(page, "Mortgage", "-500000");
    await goTo(page, "Holdings");
    await sortedTo(page, "Worth");
    await expect
      .poll(() => assetOrder(page, ["Savings", "Brokerage", "Cash"]))
      .toEqual(["Brokerage", "Savings", "Cash"]);
    await expect
      .poll(() => debtOrder(page, ["Loan", "Mortgage"]))
      .toEqual(["Mortgage", "Loan"]);
  });

  test("holdings / Sorting holdings / Sort within groups", async ({ page }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await addHolding(page, "Brokerage", "5000");
    await addHolding(page, "Gold", "100");
    await defineDimensions(page, { Liquidity: ["Cash"] });
    await fileHolding(page, "Savings", "Liquidity", "Cash");
    await fileHolding(page, "Brokerage", "Liquidity", "Cash");
    await goTo(page, "Holdings");
    await sortedTo(page, "Worth");
    await expect
      .poll(() => assetOrder(page, ["Savings", "Brokerage", "Gold"]))
      .toEqual(["Brokerage", "Savings", "Gold"]);
    await expect(page.getByTestId("group")).toHaveCount(2);
    expect(await groupOfRow(page, "Brokerage")).toContain("Cash");
    expect(await groupOfRow(page, "Savings")).toContain("Cash");
    expect(await groupOfRow(page, "Gold")).toContain("Not filed");
  });

  test("holdings / Sorting holdings / Sort in the recording", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await addHolding(page, "Brokerage", "5000");
    await goTo(page, "Holdings");
    await sortedTo(page, "Worth");
    await openUpdate(page);
    await expect
      .poll(() => tableOrder(page, SB))
      .toEqual(["Brokerage", "Savings"]);
    await valueField(page, "Savings").fill("9000");
    await expect(valueField(page, "Savings")).toHaveValue("9000");
    expect(await tableOrder(page, SB)).toEqual(["Brokerage", "Savings"]);
  });

  test("holdings / Sorting holdings / Sort kept", async ({
    page,
    browser,
    baseURL,
  }) => {
    const { username, password } = await createVault(page);
    await addHolding(page, "Savings", "1000");
    await addHolding(page, "Brokerage", "5000");
    await goTo(page, "Holdings");
    await sortedTo(page, "Worth");
    await expect
      .poll(() => assetOrder(page, SB))
      .toEqual(["Brokerage", "Savings"]);
    await lock(page);

    const other = await freshPage(browser, baseURL);
    await other.goto("/");
    await signIn(other, username, password);
    await goTo(other, "Holdings");
    await expect(sortBy(other).locator("option:checked")).toHaveText("Worth");
    await expect
      .poll(() => assetOrder(other, SB))
      .toEqual(["Brokerage", "Savings"]);
    await other.context().close();
  });

  test("holdings / Sorting holdings / New holding at the end", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await addHolding(page, "Brokerage", "5000");
    await goTo(page, "Holdings");
    await expect(sortBy(page).locator("option:checked")).toHaveText(
      "Own order",
    );
    await addHolding(page, "Aardvark", "10");
    await goTo(page, "Holdings");
    await expect
      .poll(() => assetOrder(page, ["Savings", "Brokerage", "Aardvark"]))
      .toEqual(["Savings", "Brokerage", "Aardvark"]);
  });

  test("holdings / Changing the own order / Holding moved", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await addHolding(page, "Brokerage", "5000");
    await goTo(page, "Holdings");
    await changeOrder(page).click();
    await moveHolding(page, "Brokerage", "up");
    await expect
      .poll(() => assetOrder(page, SB))
      .toEqual(["Brokerage", "Savings"]);
  });

  test("holdings / Changing the own order / Order kept", async ({
    page,
    browser,
    baseURL,
  }) => {
    const { username, password } = await createVault(page);
    await addHolding(page, "Savings", "1000");
    await addHolding(page, "Brokerage", "5000");
    await goTo(page, "Holdings");
    await changeOrder(page).click();
    await moveHolding(page, "Brokerage", "up");
    await expect
      .poll(() => assetOrder(page, SB))
      .toEqual(["Brokerage", "Savings"]);
    await lock(page);

    const other = await freshPage(browser, baseURL);
    await other.goto("/");
    await signIn(other, username, password);
    await goTo(other, "Holdings");
    await expect
      .poll(() => assetOrder(other, SB))
      .toEqual(["Brokerage", "Savings"]);
    await other.context().close();
  });

  test("holdings / Changing the own order / Moved in the recording", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await addHolding(page, "Brokerage", "5000");
    await goTo(page, "Holdings");
    await changeOrder(page).click();
    await moveHolding(page, "Brokerage", "up");
    await expect
      .poll(() => assetOrder(page, SB))
      .toEqual(["Brokerage", "Savings"]);
    await openUpdate(page);
    await expect
      .poll(() => tableOrder(page, SB))
      .toEqual(["Brokerage", "Savings"]);
  });

  test("holdings / Changing the own order / Only with the own order", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await addHolding(page, "Brokerage", "5000");
    await goTo(page, "Holdings");
    await expect(changeOrder(page)).toHaveCount(1);
    await sortedTo(page, "Name");
    await expect(sortBy(page).locator("option:checked")).toHaveText("Name");
    await expect(changeOrder(page)).toHaveCount(0);
  });

  test("holdings / Changing the own order / Ends cannot move further", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await addHolding(page, "Brokerage", "5000");
    await goTo(page, "Holdings");
    await changeOrder(page).click();
    await expect(
      holdingRow(page, "Savings").getByRole("button", { name: /Move up/ }),
    ).toHaveCount(0);
    await expect(
      holdingRow(page, "Savings").getByRole("button", { name: /Move down/ }),
    ).toHaveCount(1);
    await expect(
      holdingRow(page, "Brokerage").getByRole("button", { name: /Move down/ }),
    ).toHaveCount(0);
    await expect(
      holdingRow(page, "Brokerage").getByRole("button", { name: /Move up/ }),
    ).toHaveCount(1);
  });

  test("holdings / Changing the own order / Saving fails", async ({ page }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await addHolding(page, "Brokerage", "5000");
    await goTo(page, "Holdings");
    await expect
      .poll(() => assetOrder(page, SB))
      .toEqual(["Savings", "Brokerage"]);
    await page.route(/\/api\/records/, (route) => route.abort());
    await changeOrder(page).click();
    await moveHolding(page, "Brokerage", "up");
    await expect(page.getByRole("alert").first()).toContainText(/not saved/i);
    await expect
      .poll(() => assetOrder(page, SB))
      .toEqual(["Savings", "Brokerage"]);
  });
});
