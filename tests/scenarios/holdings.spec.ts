import { expect, test } from "./fixtures";
import {
  addHolding,
  createVault,
  figure,
  freshPage,
  isoDate,
  lock,
  norm,
  showsDate,
  signIn,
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
    expect(await figure(page.getByTestId("net-worth"))).toBe("2001");
  });

  test("holdings / Adding a holding / Holding added", async ({ page }) => {
    await createVault(page, { currency: "CHF" });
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
    await expect(page.getByTestId("holding")).toHaveCount(0);
  });

  test("holdings / Adding a holding / Missing name", async ({ page }) => {
    await createVault(page);
    await page.getByLabel("Value", { exact: true }).fill("1000");
    await page.getByRole("button", { name: "Add holding" }).click();
    await expect(page.getByRole("alert")).toContainText(/name/i);
    await expect(page.getByTestId("holding")).toHaveCount(0);
  });

  test("holdings / Adding a holding / Not a number", async ({ page }) => {
    await createVault(page);
    await addHolding(page, "Savings", "abc");
    await expect(page.getByRole("alert")).toContainText(/number/i);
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
    await expect(page.getByTestId("holding")).toHaveCount(0);
    await expect(page.getByLabel("Name", { exact: true })).toHaveValue(
      "Unsaved holding",
    );
    await expect(page.getByLabel("Value", { exact: true })).toHaveValue("777");
  });
});
