import { expect, test } from "./fixtures";
import {
  addHolding,
  closeHistory,
  createVault,
  figure,
  freshPage,
  holdingRow,
  isoDate,
  lock,
  norm,
  openHistory,
  openUpdate,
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
});
