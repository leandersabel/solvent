import { expect, test } from "./fixtures";
import {
  addCategory,
  addDimension,
  dimensionRow,
  deleteCategory,
  deleteDimension,
  distanceBetween,
  openEdit,
  renameCategory,
  renameDimension,
  typeNewDimension,
  addHolding,
  addFiledHolding,
  closeDimensions,
  closeHistory,
  createVault,
  defineDimensions,
  dimensionEl,
  fileHolding,
  filingOf,
  freshPage,
  holdingRow,
  lock,
  openDimensions,
  openHistory,
  openUpdate,
  updateRow,
  valueField,
  signIn,
  goTo,
  groupOfRow,
  openAdd,
  categoryOrder,
  dimensionOrder,
  moveCategory,
  moveDimension,
} from "./helpers";

test.describe("dimensions", () => {
  test("dimensions / Defining dimensions / Dimension added", async ({
    page,
  }) => {
    await createVault(page);
    const section = await openDimensions(page);
    await addDimension(page, "Liquidity", ["Cash", "Locked"]);
    await expect(section.getByTestId("dimension")).toHaveCount(1);
    const dim = dimensionEl(page, "Liquidity");
    await expect(dim).toContainText("Liquidity");
    await expect(dim.getByTestId("category")).toHaveCount(2);
    await expect(dim.getByTestId("category").nth(0)).toContainText("Cash");
    await expect(dim.getByTestId("category").nth(1)).toContainText("Locked");
  });

  test("dimensions / Defining dimensions / Dimension renamed", async ({
    page,
  }) => {
    await createVault(page);
    await openDimensions(page);
    await addDimension(page, "Liquidity", ["Cash"]);
    await renameDimension(page, "Liquidity", "Access");
    const section = page.getByTestId("dimensions");
    await expect(section.getByTestId("dimension")).toHaveCount(1);
    const renamed = dimensionEl(page, "Access");
    await expect(renamed).toHaveCount(1);
    await expect(renamed.getByTestId("category")).toHaveCount(1);
    await expect(renamed).toContainText("Cash");
    await expect(section).not.toContainText("Liquidity");
  });

  test("dimensions / Defining dimensions / Category added, renamed and deleted", async ({
    page,
  }) => {
    await createVault(page);
    await openDimensions(page);
    await addDimension(page, "Liquidity", ["Cash"]);
    const dim = dimensionEl(page, "Liquidity");
    await addCategory(page, "Liquidity", "Locked");
    await expect(dim.getByTestId("category")).toHaveCount(2);
    await renameCategory(page, "Liquidity", "Cash", "Instant");
    await expect(
      dim.getByTestId("category").filter({ hasText: "Instant" }),
    ).toHaveCount(1);
    await deleteCategory(page, "Liquidity", "Locked", true);
    await expect(dim.getByTestId("category")).toHaveCount(1);
    await expect(dim.getByTestId("category")).toContainText("Instant");
    await expect(dim).not.toContainText("Cash");
    await expect(dim).not.toContainText("Locked");
  });

  test("dimensions / Defining dimensions / Dimension deleted", async ({
    page,
  }) => {
    const { username, password } = await createVault(page);
    await openDimensions(page);
    await addDimension(page, "Liquidity", ["Cash"]);
    await addDimension(page, "Region", ["Home"]);
    const section = page.getByTestId("dimensions");
    await deleteDimension(page, "Liquidity", true);
    await expect(section.getByTestId("dimension")).toHaveCount(1);
    await expect(section.getByTestId("dimension")).toContainText("Region");
    await expect(section).not.toContainText("Liquidity");
    await closeDimensions(page);
    await lock(page);
    await signIn(page, username, password);
    await openDimensions(page);
    await expect(section.getByTestId("dimension")).toHaveCount(1);
    await expect(section.getByTestId("dimension")).toContainText("Region");
    await expect(section).not.toContainText("Liquidity");
  });

  test("dimensions / Defining dimensions / Dimension delete not confirmed", async ({
    page,
  }) => {
    await createVault(page);
    await openDimensions(page);
    await addDimension(page, "Liquidity", ["Cash"]);
    const dim = dimensionEl(page, "Liquidity");
    const row = await openEdit(page, "Liquidity");
    await row.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(
      page.getByRole("button", { name: "Confirm delete" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Cancel" }).last().click();
    await expect(
      page.getByRole("button", { name: "Confirm delete" }),
    ).toHaveCount(0);
    await expect(
      page.getByTestId("dimensions").getByTestId("dimension"),
    ).toHaveCount(1);
    await expect(dim).toContainText("Liquidity");
    await expect(dim).toContainText("Cash");
  });

  test("dimensions / Defining dimensions / Category delete not confirmed", async ({
    page,
  }) => {
    await createVault(page);
    await openDimensions(page);
    await addDimension(page, "Liquidity", ["Cash"]);
    const dim = dimensionEl(page, "Liquidity");
    await deleteCategory(page, "Liquidity", "Cash", false);
    await expect(
      page.getByRole("button", { name: "Confirm delete" }),
    ).toHaveCount(0);
    await expect(dim.getByTestId("category")).toHaveCount(1);
    await expect(dim.getByTestId("category")).toContainText("Cash");
  });

  test("dimensions / Defining dimensions / Delete apart while editing", async ({
    page,
  }) => {
    await createVault(page);
    await openDimensions(page);
    await addDimension(page, "Liquidity", ["Cash"]);
    const row = await openEdit(page, "Liquidity");
    await expect(row.getByLabel("Name", { exact: true })).toHaveValue(
      "Liquidity",
    );
    const save = row.getByRole("button", { name: "Save", exact: true });
    const cancel = row.getByRole("button", { name: "Cancel", exact: true });
    const del = row.getByRole("button", { name: "Delete", exact: true });
    await expect(save).toBeVisible();
    await expect(cancel).toBeVisible();
    await expect(del).toBeVisible();
    expect(await distanceBetween(del, save)).toBeGreaterThanOrEqual(24);
    expect(await distanceBetween(del, cancel)).toBeGreaterThanOrEqual(24);
  });

  test("dimensions / Defining dimensions / Editing cancelled", async ({
    page,
  }) => {
    await createVault(page);
    await openDimensions(page);
    await addDimension(page, "Liquidity");
    const row = await openEdit(page, "Liquidity");
    await row.getByLabel("Name", { exact: true }).fill("Access");
    await row.getByRole("button", { name: "Cancel", exact: true }).click();
    const section = page.getByTestId("dimensions");
    await expect(section).toContainText("Liquidity");
    await expect(section).not.toContainText("Access");
    await expect(
      dimensionRow(page, "Liquidity").getByRole("button", {
        name: "Edit",
        exact: true,
      }),
    ).toBeVisible();
  });

  test("dimensions / Defining dimensions / Dimensions kept", async ({
    page,
    browser,
    baseURL,
  }) => {
    const { username, password } = await createVault(page);
    await openDimensions(page);
    await addDimension(page, "Liquidity", ["Cash", "Locked"]);
    await closeDimensions(page);
    await lock(page);

    const other = await freshPage(browser, baseURL);
    await other.goto("/");
    await signIn(other, username, password);
    const section = await openDimensions(other);
    await expect(section.getByTestId("dimension")).toHaveCount(1);
    const dim = dimensionEl(other, "Liquidity");
    await expect(dim.getByTestId("category")).toHaveCount(2);
    await expect(dim).toContainText("Cash");
    await expect(dim).toContainText("Locked");
    await other.context().close();
  });

  test("dimensions / Defining dimensions / Missing name", async ({ page }) => {
    await createVault(page);
    const section = await openDimensions(page);
    await section
      .getByRole("button", { name: "Add dimension", exact: true })
      .click();
    await section.getByLabel("Name", { exact: true }).press("Enter");
    await expect(section.getByRole("alert").first()).toContainText(/name/i);
    await expect(section.getByTestId("dimension")).toHaveCount(0);

    await addDimension(page, "Liquidity");
    const dim = dimensionEl(page, "Liquidity");
    await dimensionRow(page, "Liquidity")
      .getByRole("button", { name: "Add category", exact: true })
      .click();
    await dim.getByLabel("Category name", { exact: true }).press("Enter");
    await expect(section.getByRole("alert").first()).toContainText(/name/i);
    await expect(dim.getByTestId("category")).toHaveCount(0);
    await expect(section.getByTestId("dimension")).toHaveCount(1);
  });

  test("dimensions / Defining dimensions / Name already used", async ({
    page,
  }) => {
    await createVault(page);
    const section = await openDimensions(page);
    await addDimension(page, "Liquidity", ["Cash"]);
    await typeNewDimension(page, "Liquidity");
    await expect(section.getByRole("alert").first()).toContainText(
      /already used/i,
    );
    await expect(section.getByTestId("dimension")).toHaveCount(1);

    await addCategory(page, "Liquidity", "Cash");
    await expect(section.getByRole("alert").first()).toContainText(
      /already used/i,
    );
    await expect(
      dimensionEl(page, "Liquidity").getByTestId("category"),
    ).toHaveCount(1);
  });

  test("dimensions / Defining dimensions / Saving fails", async ({ page }) => {
    await createVault(page);
    const section = await openDimensions(page);
    await page.route(/\/api\/records/, (route) => route.abort());
    await typeNewDimension(page, "Liquidity");
    await expect(section.getByRole("alert").first()).toContainText(
      /not saved/i,
    );
    await expect(section.getByTestId("dimension")).toHaveCount(0);
    await expect(section).not.toContainText("Liquidity");
  });

  test("dimensions / Filing holdings / Holding filed", async ({ page }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await defineDimensions(page, { Liquidity: ["Cash", "Locked"] });
    const history = await openHistory(page, "Savings");
    const select = history
      .getByTestId("filing")
      .getByLabel("Liquidity", { exact: true });
    await expect(select.locator("option")).toHaveText([
      "Not filed",
      "Cash",
      "Locked",
    ]);
    await select.selectOption({ label: "Cash" });
    await closeHistory(page);
    expect(await filingOf(page, "Savings", "Liquidity")).toBe("Cash");
  });

  test("dimensions / Filing holdings / Filing changed", async ({ page }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await defineDimensions(page, { Liquidity: ["Cash", "Locked"] });
    await fileHolding(page, "Savings", "Liquidity", "Cash");
    expect(await filingOf(page, "Savings", "Liquidity")).toBe("Cash");
    await fileHolding(page, "Savings", "Liquidity", "Locked");
    expect(await filingOf(page, "Savings", "Liquidity")).toBe("Locked");
  });

  test("dimensions / Filing holdings / Filing removed", async ({ page }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await defineDimensions(page, { Liquidity: ["Cash", "Locked"] });
    await fileHolding(page, "Savings", "Liquidity", "Cash");
    expect(await filingOf(page, "Savings", "Liquidity")).toBe("Cash");
    await fileHolding(page, "Savings", "Liquidity", "Not filed");
    expect(await filingOf(page, "Savings", "Liquidity")).toBe("Not filed");
  });

  test("dimensions / Filing holdings / Filing kept", async ({
    page,
    browser,
    baseURL,
  }) => {
    const { username, password } = await createVault(page);
    await addHolding(page, "Savings", "1000");
    await defineDimensions(page, { Liquidity: ["Cash", "Locked"] });
    await fileHolding(page, "Savings", "Liquidity", "Cash");
    await lock(page);

    const other = await freshPage(browser, baseURL);
    await other.goto("/");
    await signIn(other, username, password);
    expect(await filingOf(other, "Savings", "Liquidity")).toBe("Cash");
    await other.context().close();
  });

  test("dimensions / Filing holdings / Archived holding", async ({ page }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await defineDimensions(page, { Liquidity: ["Cash", "Locked"] });
    await fileHolding(page, "Savings", "Liquidity", "Cash");
    const history = await openHistory(page, "Savings");
    await history.getByRole("button", { name: "Archive" }).click();
    if (await page.getByTestId("history").isVisible()) await closeHistory(page);
    await expect(page.getByTestId("holding")).toHaveCount(0);
    await expect(page.getByTestId("archived-holding")).toHaveCount(1);
    const archived = await openHistory(page, "Savings");
    const select = archived
      .getByTestId("filing")
      .getByLabel("Liquidity", { exact: true });
    await expect(select.locator("option:checked")).toHaveText("Cash");
  });

  test("dimensions / Filing holdings / Saving fails", async ({ page }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await defineDimensions(page, { Liquidity: ["Cash", "Locked"] });
    const history = await openHistory(page, "Savings");
    const select = history
      .getByTestId("filing")
      .getByLabel("Liquidity", { exact: true });
    await page.route(/\/api\/records/, (route) => route.abort());
    await select.selectOption({ label: "Cash" });
    await expect(page.getByRole("alert").first()).toContainText(/not saved/i);
    await expect(select.locator("option:checked")).toHaveText("Not filed");
    await closeHistory(page);
    expect(await filingOf(page, "Savings", "Liquidity")).toBe("Not filed");
  });

  test("dimensions / Filing holdings / Every dimension on the screen of the holding", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await defineDimensions(page, {
      Liquidity: ["Cash", "Locked"],
      Region: ["Home"],
    });
    await fileHolding(page, "Savings", "Liquidity", "Cash");
    const history = await openHistory(page, "Savings");
    const filing = history.getByTestId("filing");
    await expect(
      filing.getByLabel("Liquidity", { exact: true }).locator("option:checked"),
    ).toHaveText("Cash");
    await expect(
      filing.getByLabel("Region", { exact: true }).locator("option:checked"),
    ).toHaveText("Not filed");
  });

  const filedTwice = async (page: import("@playwright/test").Page) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await defineDimensions(page, {
      Liquidity: ["Cash", "Locked"],
      Region: ["Home"],
    });
    await fileHolding(page, "Savings", "Liquidity", "Cash");
    await fileHolding(page, "Savings", "Region", "Home");
    expect(await filingOf(page, "Savings", "Liquidity")).toBe("Cash");
    expect(await filingOf(page, "Savings", "Region")).toBe("Home");
  };

  test("dimensions / Changing dimensions under filed holdings / Category deleted", async ({
    page,
  }) => {
    await filedTwice(page);
    await openDimensions(page);
    await deleteCategory(page, "Liquidity", "Cash", true);
    await expect(
      dimensionEl(page, "Liquidity")
        .getByTestId("category")
        .filter({ hasText: "Cash" }),
    ).toHaveCount(0);
    await closeDimensions(page);
    const history = await openHistory(page, "Savings");
    await expect(history.getByTestId("filing")).not.toContainText("Cash");
    await closeHistory(page);
    expect(await filingOf(page, "Savings", "Region")).toBe("Home");
    await expect(holdingRow(page, "Savings")).toContainText(/1\D?000/);
  });

  test("dimensions / Changing dimensions under filed holdings / Dimension deleted", async ({
    page,
  }) => {
    await filedTwice(page);
    await openDimensions(page);
    await deleteDimension(page, "Liquidity", true);
    await expect(
      page.getByTestId("dimensions").getByTestId("dimension"),
    ).toHaveCount(1);
    await closeDimensions(page);
    const history = await openHistory(page, "Savings");
    await expect(history.getByTestId("filing")).not.toContainText("Liquidity");
    await expect(history.getByTestId("filing")).not.toContainText("Cash");
    await closeHistory(page);
    expect(await filingOf(page, "Savings", "Region")).toBe("Home");
    await expect(holdingRow(page, "Savings")).toContainText(/1\D?000/);
  });

  test("dimensions / Changing dimensions under filed holdings / Category renamed", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await defineDimensions(page, { Liquidity: ["Cash"] });
    await fileHolding(page, "Savings", "Liquidity", "Cash");
    await openDimensions(page);
    await renameCategory(page, "Liquidity", "Cash", "Instant");
    await expect(
      dimensionEl(page, "Liquidity")
        .getByTestId("category")
        .filter({ hasText: "Instant" }),
    ).toHaveCount(1);
    await closeDimensions(page);
    expect(await filingOf(page, "Savings", "Liquidity")).toBe("Instant");
  });

  test("dimensions / Dimensions are optional / No dimensions", async ({
    page,
  }) => {
    await createVault(page);
    const noPrompt = /dimension|categor/i;
    // The add form asks for no dimension or category.
    await openAdd(page);
    await expect(page.getByLabel(noPrompt)).toHaveCount(0);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await expect(page.getByLabel(noPrompt)).toHaveCount(0);
    const form = await openUpdate(page);
    await expect(updateRow(page, "Savings")).toBeVisible();
    await expect(form.getByLabel(noPrompt)).toHaveCount(0);
    await valueField(page, "Savings").fill("1200");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(form).toHaveCount(0);
    await expect(page).toHaveURL(/#\/overview$/);
    await goTo(page, "Holdings");
    await expect(holdingRow(page, "Savings")).toContainText(/1\D?200/);
    await goTo(page, "Overview");
    await expect(page.getByTestId("net-worth")).toContainText(/1\D?200/);
    await expect(page.getByRole("alert")).toHaveCount(0);
    await goTo(page, "Holdings");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    // No row shows a filing and nothing asks for one.
    await expect(page.getByTestId("dimensions")).toHaveCount(0);
    await expect(page.getByLabel(noPrompt)).toHaveCount(0);
    await expect(page.getByTestId("holding")).not.toContainText(noPrompt);
  });

  test("dimensions / Dimensions are optional / Holding left unfiled", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await addHolding(page, "Cash box", "50");
    await expect(page.getByTestId("holding")).toHaveCount(2);
    await defineDimensions(page, { Liquidity: ["Cash"] });
    await fileHolding(page, "Savings", "Liquidity", "Cash");
    expect(await filingOf(page, "Savings", "Liquidity")).toBe("Cash");
    const text = (await holdingRow(page, "Cash box").innerText()).replace(
      "Cash box",
      "",
    );
    expect(text).not.toContain("Liquidity");
    expect(text).not.toContain("Cash");
    expect(text).not.toMatch(/missing|unfiled|not filed|no category|required/i);
    await expect(page.getByRole("alert")).toHaveCount(0);
  });

  test("dimensions / Filing a holding while adding it / Filed while adding", async ({
    page,
  }) => {
    await createVault(page);
    await defineDimensions(page, {
      Liquidity: ["Cash", "Locked"],
      Region: ["Home"],
    });
    await addFiledHolding(page, "Savings", "1000", {
      Liquidity: "Cash",
      Region: "Home",
    });
    expect(await filingOf(page, "Savings", "Liquidity")).toBe("Cash");
    expect(await filingOf(page, "Savings", "Region")).toBe("Home");
  });

  test("dimensions / Filing a holding while adding it / Choices at the start", async ({
    page,
  }) => {
    await createVault(page);
    await defineDimensions(page, { Liquidity: ["Cash", "Locked"] });
    await openAdd(page);
    const select = page.getByLabel("Liquidity", { exact: true });
    await expect(select).toHaveCount(1);
    expect(await select.locator("option").allInnerTexts()).toEqual([
      "Not filed",
      "Cash",
      "Locked",
    ]);
    await expect(select.locator("option:checked")).toHaveText("Not filed");
  });

  test("dimensions / Filing a holding while adding it / Added without filing", async ({
    page,
  }) => {
    await createVault(page);
    await defineDimensions(page, { Liquidity: ["Cash"] });
    await addFiledHolding(page, "Savings", "1000", { Liquidity: "Not filed" });
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await expect(page.getByRole("alert")).toHaveCount(0);
    expect(await filingOf(page, "Savings", "Liquidity")).toBe("Not filed");
    await expect(page.getByTestId("holding")).not.toContainText(
      /missing|unfiled|not filed/i,
    );
  });

  test("dimensions / Filing a holding while adding it / Without dimensions", async ({
    page,
  }) => {
    await createVault(page);
    await openAdd(page);
    await expect(page.getByLabel("Name", { exact: true })).toBeVisible();
    await expect(page.getByText("Not filed")).toHaveCount(0);
    await expect(page.getByTestId("filing")).toHaveCount(0);
  });

  test("dimensions / Filing a holding while adding it / Not saved", async ({
    page,
  }) => {
    await createVault(page);
    await defineDimensions(page, { Liquidity: ["Cash"] });
    await page.route(/\/api\/records/, (route) => route.abort());
    await addFiledHolding(page, "Unsaved holding", "777", {
      Liquidity: "Cash",
    });
    await expect(page.getByRole("alert")).toContainText(/not saved/i);
    await expect(
      page.getByLabel("Liquidity", { exact: true }).locator("option:checked"),
    ).toHaveText("Cash");
    await goTo(page, "Holdings");
    await expect(page.getByTestId("holding")).toHaveCount(0);
  });

  test("dimensions / Order of dimensions and categories / Dimension moved", async ({
    page,
  }) => {
    await createVault(page);
    await openDimensions(page);
    await addDimension(page, "Liquidity");
    await addDimension(page, "Region");
    await expect
      .poll(() => dimensionOrder(page))
      .toEqual(["Liquidity", "Region"]);
    await moveDimension(page, "Region", "up");
    await expect
      .poll(() => dimensionOrder(page))
      .toEqual(["Region", "Liquidity"]);
  });

  test("dimensions / Order of dimensions and categories / Category moved", async ({
    page,
  }) => {
    await createVault(page);
    await openDimensions(page);
    await addDimension(page, "Liquidity", ["Cash", "Locked"]);
    await expect
      .poll(() => categoryOrder(page, "Liquidity"))
      .toEqual(["Cash", "Locked"]);
    await moveCategory(page, "Liquidity", "Locked", "up");
    await expect
      .poll(() => categoryOrder(page, "Liquidity"))
      .toEqual(["Locked", "Cash"]);
  });

  test("dimensions / Order of dimensions and categories / Order kept", async ({
    page,
    browser,
    baseURL,
  }) => {
    const { username, password } = await createVault(page);
    await openDimensions(page);
    await addDimension(page, "Liquidity");
    await addDimension(page, "Region");
    await moveDimension(page, "Region", "up");
    await expect
      .poll(() => dimensionOrder(page))
      .toEqual(["Region", "Liquidity"]);
    await closeDimensions(page);
    await lock(page);

    const other = await freshPage(browser, baseURL);
    await other.goto("/");
    await signIn(other, username, password);
    await openDimensions(other);
    await expect
      .poll(() => dimensionOrder(other))
      .toEqual(["Region", "Liquidity"]);
    await other.context().close();
  });

  test("dimensions / Order of dimensions and categories / First dimension groups", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await defineDimensions(page, { Liquidity: ["Cash"], Region: ["Home"] });
    await fileHolding(page, "Savings", "Region", "Home");
    await openDimensions(page);
    await moveDimension(page, "Region", "up");
    await expect
      .poll(() => dimensionOrder(page))
      .toEqual(["Region", "Liquidity"]);
    await closeDimensions(page);
    await expect(
      page.getByLabel("Group by", { exact: true }).locator("option:checked"),
    ).toHaveText("Region");
    await expect(page.getByTestId("group")).toHaveCount(1);
    expect(await groupOfRow(page, "Savings")).toContain("Home");
  });

  test("dimensions / Order of dimensions and categories / Ends cannot move further", async ({
    page,
  }) => {
    await createVault(page);
    await openDimensions(page);
    await addDimension(page, "Liquidity");
    await addDimension(page, "Region");
    await expect
      .poll(() => dimensionOrder(page))
      .toEqual(["Liquidity", "Region"]);
    await expect(
      dimensionRow(page, "Liquidity").getByRole("button", { name: /Move up/ }),
    ).toHaveCount(0);
    await expect(
      dimensionRow(page, "Liquidity").getByRole("button", {
        name: /Move down/,
      }),
    ).toHaveCount(1);
    await expect(
      dimensionRow(page, "Region").getByRole("button", { name: /Move down/ }),
    ).toHaveCount(0);
    await expect(
      dimensionRow(page, "Region").getByRole("button", { name: /Move up/ }),
    ).toHaveCount(1);
  });

  test("dimensions / Order of dimensions and categories / New ones at the end", async ({
    page,
  }) => {
    await createVault(page);
    await openDimensions(page);
    await addDimension(page, "Liquidity", ["Cash"]);
    await addDimension(page, "Region");
    await moveDimension(page, "Region", "up");
    await expect
      .poll(() => dimensionOrder(page))
      .toEqual(["Region", "Liquidity"]);
    await addDimension(page, "Currency");
    await addCategory(page, "Liquidity", "Locked");
    await expect
      .poll(() => dimensionOrder(page))
      .toEqual(["Region", "Liquidity", "Currency"]);
    await expect
      .poll(() => categoryOrder(page, "Liquidity"))
      .toEqual(["Cash", "Locked"]);
  });

  test("dimensions / Order of dimensions and categories / Saving fails", async ({
    page,
  }) => {
    await createVault(page);
    const section = await openDimensions(page);
    await addDimension(page, "Liquidity");
    await addDimension(page, "Region");
    await page.route(/\/api\/records/, (route) => route.abort());
    await moveDimension(page, "Region", "up");
    await expect(section.getByRole("alert").first()).toContainText(
      /not saved/i,
    );
    await expect
      .poll(() => dimensionOrder(page))
      .toEqual(["Liquidity", "Region"]);
  });
});
