import type { Locator, Page } from "@playwright/test";
import { expect, invite, test } from "./fixtures";
import {
  addHolding,
  archiveOn,
  backToHoldings,
  choosePeriod,
  holdingOpener,
  styleOf,
  createVault,
  figure,
  goTo,
  hasNoHorizontalOverflow,
  holdingRow,
  isoDate,
  isoMonthsAgo,
  lock,
  menu,
  norm,
  openAccount,
  openAdd,
  openHistory,
  openOverTime,
  openUpdate,
  recordingForm,
  openRecording,
  valueField,
  addHoldingIn,
  mockRates,
  rateField,
  recordValues,
  updateRow,
  recordingDate,
  showsDate,
  signIn,
  unionBox,
  defineDimensions,
  boxOf,
  fileHolding,
  openDimensions,
  openEdit,
} from "./helpers";

const SCREENS = ["Overview", "Holdings", "Over time", "Settings"] as const;
const PAGE_COLOUR = "rgb(238, 245, 247)";
const INK = "rgb(11, 59, 71)";
const FIELD_BORDER = "rgb(159, 191, 199)";

/** Every screen of an open vault shows the name, the menu and Lock. */
async function expectChrome(page: Page, where: string): Promise<void> {
  await expect(
    page.locator("header").getByText("Solvent"),
    where,
  ).toBeVisible();
  for (const name of SCREENS) {
    await expect(
      menu(page).getByRole("link", { name, exact: true }),
      `${where}: ${name}`,
    ).toBeVisible();
  }
  await expect(
    page.getByRole("button", { name: "Lock", exact: true }),
    where,
  ).toBeVisible();
}

/** A vault in CHF with the holding "Savings" worth 1000 since 13 months ago and 1800 today. */
async function savingsVault(page: Page) {
  const account = await createVault(page, { currency: "CHF" });
  await addHolding(page, "Savings", "1000", isoMonthsAgo(13));
  await expect(page.getByTestId("holding")).toHaveCount(1);
  await recordValues(page, { Savings: "1800" });
  return account;
}

test.describe("screens", () => {
  test("screens / Menu / Menu on every screen", async ({ page }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await goTo(page, "Overview");
    await expectChrome(page, "Overview");
    await goTo(page, "Holdings");
    await expectChrome(page, "Holdings");
    await goTo(page, "Over time");
    await expectChrome(page, "Over time");
    await goTo(page, "Settings");
    await expectChrome(page, "Settings");
    await openUpdate(page, "Holdings");
    await expectChrome(page, "a recording");
    await openAdd(page);
    await expectChrome(page, "adding a holding");
    await openHistory(page, "Savings");
    await expectChrome(page, "history of a holding");
  });

  test("screens / Menu / Current screen marked", async ({ page }) => {
    await createVault(page);
    await goTo(page, "Holdings");
    const style = (name: string) =>
      menu(page)
        .getByRole("link", { name, exact: true })
        .evaluate((el) => {
          const s = getComputedStyle(el);
          return {
            current: el.getAttribute("aria-current"),
            underline: s.textDecorationLine.includes("underline"),
            weight: Number(s.fontWeight),
          };
        });
    const here = await style("Holdings");
    expect(here.current).toBe("page");
    expect(here.underline || here.weight >= 600).toBe(true);
    for (const other of ["Overview", "Over time", "Settings"]) {
      const s = await style(other);
      expect(s.current).toBeNull();
      expect(s.underline).toBe(false);
      expect(s.weight).toBeLessThan(600);
    }
  });

  test("screens / Overview / Opens first", async ({ page }) => {
    const { username, password } = await createVault(page);
    await addHolding(page, "Savings", "1000");
    await lock(page);
    await page.reload();
    await signIn(page, username, password);
    await expect(page.getByTestId("net-worth")).toBeVisible();
    await expect(page).toHaveURL(/#\/overview$/);
    await expect(
      menu(page).getByRole("link", { name: "Overview", exact: true }),
    ).toHaveAttribute("aria-current", "page");
  });

  test("screens / Overview / Content of Overview", async ({ page }) => {
    await savingsVault(page);
    for (const id of ["net-worth", "period", "change", "chart"]) {
      await expect(page.getByTestId(id), id).toBeVisible();
    }
    for (const name of ["12 months", "5 years", "Everything", "Custom range"]) {
      await expect(
        page.getByRole("button", { name, exact: true }),
      ).toBeVisible();
    }
    await expect(page.getByLabel("Split by", { exact: true })).toHaveCount(0);
    await expect(page.getByTestId("chart-table")).toHaveCount(0);
    const periodChoice = ["12 months", "5 years", "Everything", "Custom range"];
    const buttons = (await page.getByRole("button").allInnerTexts())
      .map((t) => t.trim())
      .filter((t) => t && t !== "Lock" && !periodChoice.includes(t));
    expect(buttons).toEqual(["Record values"]);
  });

  test("screens / Overview / No separate figures", async ({ page }) => {
    await savingsVault(page);
    await expect(page.getByTestId("chart")).toBeVisible();
    for (const id of ["assets", "debts", "start-net-worth"]) {
      await expect(page.getByTestId(id), id).toHaveCount(0);
    }
    await expect(page.getByTestId("chart-label-assets")).toBeVisible();
    await expect(page.getByTestId("chart-label-debts")).toBeVisible();
  });

  test("screens / Overview / Change above the chart", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await savingsVault(page);
    await expect(page.getByTestId("chart")).toBeVisible();
    const chart = (await unionBox(page.getByTestId("chart")))!;
    const change = (await unionBox(page.getByTestId("change")))!;
    const period = (await unionBox(page.getByTestId("period")))!;
    const choice = (await unionBox(
      page.getByRole("button", { name: "12 months", exact: true }),
    ))!;
    expect(change.y + change.height).toBeLessThanOrEqual(chart.y + 1);
    expect(period.y + period.height).toBeLessThanOrEqual(chart.y + 1);
    expect(choice.y + choice.height).toBeLessThanOrEqual(chart.y + 1);
    expect(change.x).toBeLessThan(choice.x);
    expect(period.x).toBeLessThan(choice.x);
    expect(choice.x).toBeGreaterThan(chart.x + chart.width / 2 - 1);
    const mid = (b: { y: number; height: number }) => b.y + b.height / 2;
    expect(Math.abs(mid(change) - mid(choice))).toBeLessThanOrEqual(16);
  });

  test("screens / Overview / Empty vault", async ({ page }) => {
    await createVault(page);
    await expect(page.getByTestId("net-worth")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Add holding", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Record values", exact: true }),
    ).toHaveCount(0);
  });

  test("screens / Overview / Fits a computer screen", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await savingsVault(page);
    await expect(page.getByTestId("chart")).toBeVisible();
    const size = await page.evaluate(() => ({
      scrollHeight: document.documentElement.scrollHeight,
      innerHeight: window.innerHeight,
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(size.scrollHeight).toBeLessThanOrEqual(size.innerHeight);
    expect(size.scrollWidth).toBeLessThanOrEqual(size.innerWidth);
  });

  test("screens / Holdings screen / Content of Holdings", async ({ page }) => {
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "Savings", "1000", isoMonthsAgo(3));
    await addHolding(page, "Old", "300", isoMonthsAgo(3));
    await archiveOn(page, "Old", isoMonthsAgo(1));
    await goTo(page, "Holdings");
    await expect(holdingRow(page, "Savings")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Add holding", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Record values", exact: true }),
    ).toBeVisible();
    const archived = page.getByTestId("archived-holding");
    await expect(archived).toHaveCount(1);
    await expect(archived).toBeHidden();
    await expect(holdingOpener(page, "Old")).toBeHidden();
    await page.getByText("Archived holdings", { exact: true }).click();
    await expect(archived).toBeVisible();
    await expect(archived).toContainText("Old");
  });

  test("screens / Over time / Content of Over time", async ({ page }) => {
    await savingsVault(page);
    await defineDimensions(page, { Liquidity: ["Cash"] });
    await openOverTime(page);
    for (const name of ["12 months", "5 years", "Everything", "Custom range"]) {
      await expect(
        page.getByRole("button", { name, exact: true }),
      ).toBeVisible();
    }
    expect(await figure(page.getByTestId("start-net-worth"))).toBe("1000");
    expect(await figure(page.getByTestId("end-net-worth"))).toBe("1800");
    expect(
      showsDate(
        await page.getByTestId("start-net-worth").innerText(),
        isoMonthsAgo(12),
      ),
    ).toBe(true);
    expect(
      showsDate(await page.getByTestId("end-net-worth").innerText(), isoDate()),
    ).toBe(true);
    expect(norm(await page.getByTestId("change").innerText())).toContain(
      "+800",
    );
    await expect(page.getByTestId("chart")).toBeVisible();
    await expect(page.getByLabel("Split by", { exact: true })).toBeVisible();
    for (const name of ["Assets and debts", "Net worth only"]) {
      await expect(
        page.getByRole("button", { name, exact: true }),
      ).toBeVisible();
    }
    await expect(page.getByTestId("chart-table")).toBeHidden();
    await page.getByText("Show as table", { exact: true }).click();
    await expect(page.getByTestId("chart-table")).toBeVisible();
  });

  test("screens / Settings / Content of Settings", async ({ page }) => {
    await createVault(page);
    const settings = await openAccount(page);
    await expect(settings.getByTestId("dimensions")).toBeVisible();
    await expect(
      settings.getByLabel("Date format", { exact: true }),
    ).toBeVisible();
    await expect(
      settings.getByLabel("Thousands mark", { exact: true }),
    ).toBeVisible();
    await expect(settings.getByLabel("Current password")).toBeVisible();
    await expect(
      settings.getByLabel("New password", { exact: true }),
    ).toBeVisible();
    await expect(
      settings.getByRole("button", { name: "Change password" }),
    ).toBeVisible();
    await expect(
      settings.getByRole("button", { name: "Download backup" }),
    ).toBeVisible();
    await expect(
      settings.getByRole("button", { name: "Restore backup" }),
    ).toBeVisible();
    await expect(
      settings.getByRole("button", { name: "Delete account" }),
    ).toBeVisible();
  });

  test("screens / Screens without a menu entry / Update all holdings", async ({
    page,
  }) => {
    await savingsVault(page);
    await goTo(page, "Overview");
    await page
      .getByRole("button", { name: "Record values", exact: true })
      .click();
    const form = recordingForm(page);
    await expect(form).toBeVisible();
    await expect(page.getByTestId("net-worth")).toHaveCount(0);
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(form).toHaveCount(0);
    await expect(page).toHaveURL(/#\/overview$/);

    await goTo(page, "Holdings");
    await page
      .getByRole("button", { name: "Record values", exact: true })
      .click();
    await expect(form).toBeVisible();
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(form).toHaveCount(0);
    await expect(page).toHaveURL(/#\/holdings$/);
  });

  test("screens / Recording screen on a computer / Side by side", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await savingsVault(page);
    const form = await openRecording(page, isoDate());
    const list = page.getByTestId("recordings");
    const result = page.getByTestId("result-net-worth");
    for (const part of [list, form, result]) {
      await expect(part).toBeVisible();
      await expect(part).toBeInViewport();
    }
    const l = (await list.boundingBox())!;
    const f = (await form.boundingBox())!;
    expect(l.x + l.width).toBeLessThanOrEqual(f.x + 1);
    expect(await hasNoHorizontalOverflow(page)).toBe(true);
  });

  test("screens / Recording screen on a computer / Stacked on a phone", async ({
    page,
  }) => {
    await mockRates(page, { CHF: "0.9", USD: "1", EUR: "0.95" });
    await createVault(page, { currency: "CHF" });
    const past = isoMonthsAgo(1);
    await addHoldingIn(page, "Euros", "100", "EUR", "0.95", past);
    await addHoldingIn(page, "Bullion", "5", "Gold (g)", "60", past);
    await addHolding(page, "Savings", "1000", past);
    await addHolding(page, "Mortgage", "-500000", past);
    await expect(page.getByTestId("holding")).toHaveCount(4);
    await page.setViewportSize({ width: 390, height: 844 });
    await openUpdate(page, "Holdings");
    const parts = [
      recordingForm(page),
      page.getByTestId("result-bar"),
      page.getByTestId("result-net-worth"),
      page.getByRole("button", { name: "Save", exact: true }),
      page.getByRole("button", { name: "Cancel", exact: true }),
      rateField(page, "EUR"),
      rateField(page, "XAU-g"),
    ];
    for (const name of ["Euros", "Bullion", "Savings", "Mortgage"]) {
      parts.push(valueField(page, name));
    }
    expect(await hasNoHorizontalOverflow(page)).toBe(true);
    for (const part of parts) {
      await part.scrollIntoViewIfNeeded();
      await expect(part).toBeVisible();
      const box = await part.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(390.5);
    }
    for (const name of ["Euros", "Bullion", "Savings", "Mortgage"]) {
      // The name stands whole on one line, not broken inside the word.
      const label = await updateRow(page, name).evaluate((row, n) => {
        const el = [...row.querySelectorAll("*")].find(
          (e) => e.children.length === 0 && e.textContent?.trim() === n,
        ) as HTMLElement | undefined;
        if (!el) return null;
        const range = document.createRange();
        range.selectNodeContents(el);
        return {
          lines: new Set(
            [...range.getClientRects()].map((r) => Math.round(r.top)),
          ).size,
          clipped: el.scrollWidth > el.clientWidth + 1,
        };
      }, name);
      expect(label, `name of ${name}`).not.toBeNull();
      expect(label!.lines, `${name} on one line`).toBe(1);
      expect(label!.clipped, `${name} clipped`).toBe(false);
    }
  });

  test("screens / Screens without a menu entry / Adding a holding", async ({
    page,
  }) => {
    await createVault(page);
    await goTo(page, "Holdings");
    await page
      .getByRole("button", { name: "Add holding", exact: true })
      .click();
    await expect(page).toHaveURL(/#\/add$/);
    await expect(page.getByTestId("holding")).toHaveCount(0);
    await expect(page.getByLabel("Name", { exact: true })).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Back", exact: true }),
    ).toBeVisible();
    await addHolding(page, "Savings", "1000");
    await expect(page).toHaveURL(/#\/holdings$/);
    await expect(holdingRow(page, "Savings")).toContainText("Savings");
    await expect(page.getByTestId("holding")).toHaveCount(1);
  });

  test("screens / Screens without a menu entry / A single holding", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await holdingOpener(page, "Savings").click();
    const history = page.getByTestId("history");
    await expect(history).toBeVisible();
    await expect(page).toHaveURL(/#\/holding$/);
    await expect(page.getByTestId("holding")).toHaveCount(0);
    await backToHoldings(page).click();
    await expect(history).toHaveCount(0);
    await expect(page).toHaveURL(/#\/holdings$/);
    await expect(holdingRow(page, "Savings")).toBeVisible();
  });

  test("screens / Same period everywhere / Period carries over", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "Savings", "500", isoDate(0, -3));
    await recordValues(page, { Savings: "1800" });
    const period = page.getByTestId("period");
    expect(showsDate(await period.innerText(), isoMonthsAgo(12))).toBe(true);

    // The period starts at the first value, 3 years ago.
    await choosePeriod(page, "5 years");
    await expect
      .poll(async () => showsDate(await period.innerText(), isoDate(0, -3)))
      .toBe(true);
    expect(showsDate(await period.innerText(), isoMonthsAgo(12))).toBe(false);
    await openOverTime(page);
    await expect
      .poll(async () => showsDate(await period.innerText(), isoDate(0, -3)))
      .toBe(true);
    expect(showsDate(await period.innerText(), isoMonthsAgo(12))).toBe(false);

    await choosePeriod(page, "12 months");
    await goTo(page, "Overview");
    await expect
      .poll(async () => showsDate(await period.innerText(), isoMonthsAgo(12)))
      .toBe(true);
    expect(showsDate(await period.innerText(), isoDate(0, -3))).toBe(false);

    await openOverTime(page);
    await choosePeriod(page, "Everything");
    await expect
      .poll(async () => showsDate(await period.innerText(), isoDate(0, -3)))
      .toBe(true);
    await goTo(page, "Overview");
    await expect
      .poll(async () => showsDate(await period.innerText(), isoDate(0, -3)))
      .toBe(true);
    expect(showsDate(await period.innerText(), isoMonthsAgo(12))).toBe(false);
  });

  test("screens / Back button / Back to the previous screen", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await goTo(page, "Overview");
    await menu(page)
      .getByRole("link", { name: "Holdings", exact: true })
      .click();
    await expect(page).toHaveURL(/#\/holdings$/);
    await page.goBack();
    await expect(page).toHaveURL(/#\/overview$/);
    await expect(page.getByTestId("net-worth")).toBeVisible();
    await expect(page.getByRole("button", { name: "Open vault" })).toHaveCount(
      0,
    );
    await expect(
      page.getByRole("button", { name: "Lock", exact: true }),
    ).toBeVisible();
  });

  test("screens / Back button / Addresses hold nothing from the vault", async ({
    page,
  }) => {
    const urls: string[] = [];
    page.on("framenavigated", (f) => {
      if (f === page.mainFrame()) urls.push(f.url());
    });
    const { username } = await createVault(page);
    await addHolding(page, "Savings", "1234");
    const seen = async () => {
      urls.push(page.url());
      await expect(
        page.getByRole("button", { name: "Lock", exact: true }),
      ).toBeVisible();
    };
    for (const screen of SCREENS) {
      await goTo(page, screen);
      await seen();
    }
    await openUpdate(page, "Holdings");
    await seen();
    await openAdd(page);
    await seen();
    await openHistory(page, "Savings");
    await expect(page).toHaveURL(/#\/holding$/);
    await seen();
    expect(urls.length).toBeGreaterThan(7);
    for (const url of urls) {
      expect(url).not.toContain("Savings");
      expect(url).not.toContain("1234");
      expect(url).not.toContain(username);
    }
  });

  test("screens / Screens before the vault is open / Sign-in without menu", async ({
    page,
  }) => {
    const look = () =>
      page.evaluate(() => ({
        colour: getComputedStyle(document.body).backgroundColor,
        html: getComputedStyle(document.documentElement).backgroundColor,
        font: getComputedStyle(document.body).fontFamily,
      }));
    const { username, password } = await createVault(page);
    const overview = await look();
    await lock(page);
    await expect(
      page.getByRole("button", { name: "Open vault" }),
    ).toBeVisible();
    const signInLook = await look();
    expect(signInLook).toEqual(overview);
    expect([signInLook.colour, signInLook.html]).toContain(PAGE_COLOUR);
    expect(signInLook.font).toContain("Hanken Grotesk");
    await expect(page.getByRole("navigation")).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: "Holdings", exact: true }),
    ).toHaveCount(0);

    await page.goto(invite());
    await expect(
      page.getByRole("button", { name: "Create vault" }),
    ).toBeVisible();
    expect(await look()).toEqual(overview);
    await expect(page.getByRole("navigation")).toHaveCount(0);
    expect(username.length).toBeGreaterThan(0);
    expect(password.length).toBeGreaterThan(0);
  });

  test("screens / Nothing is lost / Correcting a value", async ({ page }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    const history = await openHistory(page, "Savings");
    await history
      .getByTestId("value")
      .getByRole("button", { name: "Correct" })
      .click();
    await history.getByLabel("Value", { exact: true }).fill("1100");
    await history.getByRole("button", { name: "Save correction" }).click();
    await expect(history.getByTestId("value")).toContainText(/1\D?100/);
    await backToHoldings(page).click();
    await expect(page).toHaveURL(/#\/holdings$/);
    await expect(holdingRow(page, "Savings")).toContainText(/1\D?100/);
    expect(norm(await holdingRow(page, "Savings").innerText())).toContain(
      "1100",
    );
    expect(norm(await holdingRow(page, "Savings").innerText())).not.toContain(
      "1000",
    );
  });

  test("screens / Work on a phone / Every screen on a phone", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "Savings", "1000");
    const usable = async (
      where: string,
      ...parts: ReturnType<Page["locator"]>[]
    ) => {
      expect(await hasNoHorizontalOverflow(page), `${where} overflows`).toBe(
        true,
      );
      for (const part of parts) {
        await part.scrollIntoViewIfNeeded();
        await expect(part, where).toBeVisible();
        const box = await part.boundingBox();
        expect(box, where).not.toBeNull();
        expect(box!.x, where).toBeGreaterThanOrEqual(0);
        expect(box!.x + box!.width, where).toBeLessThanOrEqual(390.5);
      }
    };
    await goTo(page, "Overview");
    await usable(
      "Overview",
      page.getByTestId("net-worth"),
      page.getByTestId("chart"),
      page.getByRole("button", { name: "Record values", exact: true }),
      menu(page).getByRole("link", { name: "Settings", exact: true }),
    );
    await goTo(page, "Holdings");
    await usable(
      "Holdings",
      holdingRow(page, "Savings"),
      page.getByRole("button", { name: "Add holding", exact: true }),
      page.getByRole("button", { name: "Record values", exact: true }),
    );
    await defineDimensions(page, { Liquidity: ["Cash"] });
    await goTo(page, "Over time");
    await usable(
      "Over time",
      page.getByTestId("chart"),
      page.getByLabel("Split by", { exact: true }),
      page.getByText("Show as table", { exact: true }),
    );
    const settings = await openAccount(page);
    await usable(
      "Settings",
      settings.getByTestId("dimensions"),
      settings.getByRole("button", { name: "Change password" }),
      settings.getByRole("button", { name: "Download backup" }),
      settings.getByRole("button", { name: "Delete account" }),
    );
    const form = await openUpdate(page, "Holdings");
    await usable(
      "a recording",
      valueField(page, "Savings"),
      page.getByTestId("result-net-worth"),
      page.getByRole("button", { name: "Save", exact: true }),
      page.getByRole("button", { name: "Cancel", exact: true }),
    );
    await valueField(page, "Savings").fill("1200");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(form).toHaveCount(0);
    await goTo(page, "Holdings");
    await expect(holdingRow(page, "Savings")).toContainText(/1\D?200/);
    await openAdd(page);
    await usable(
      "adding a holding",
      page.getByLabel("Name", { exact: true }),
      page.getByLabel("Value", { exact: true }),
      page.getByRole("button", { name: "Add holding" }),
      page.getByRole("button", { name: "Back", exact: true }),
    );
    const history = await openHistory(page, "Savings");
    await usable(
      "history of a holding",
      history,
      backToHoldings(page),
      history.getByRole("button", { name: "Rename" }),
    );
  });

  test("screens / One calm look / Colours and type", async ({ page }) => {
    const fonts: { url: string; type: string }[] = [];
    page.on("request", (r) => {
      if (
        r.resourceType() === "font" ||
        /\.(woff2?|ttf|otf)(\?|$)/.test(r.url())
      )
        fonts.push({ url: r.url(), type: r.resourceType() });
    });
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await goTo(page, "Overview");
    await page.setViewportSize({ width: 1280, height: 900 });
    const look = await page.evaluate(async () => {
      await document.fonts.ready;
      const nw = getComputedStyle(
        document.querySelector('[data-testid="net-worth"]')!,
      );
      return {
        body: getComputedStyle(document.body).backgroundColor,
        html: getComputedStyle(document.documentElement).backgroundColor,
        size: nw.fontSize,
        weight: nw.fontWeight,
        colour: nw.color,
        family: nw.fontFamily,
        loaded: Array.from(document.fonts).some(
          (f) => f.family.includes("Hanken Grotesk") && f.status === "loaded",
        ),
      };
    });
    expect([look.body, look.html]).toContain(PAGE_COLOUR);
    expect(look.size).toBe("80px");
    expect(look.weight).toBe("300");
    expect(look.colour).toBe(INK);
    expect(look.family).toContain("Hanken Grotesk");
    expect(look.loaded).toBe(true);
    const origin = new URL(page.url()).origin;
    expect(fonts.length).toBeGreaterThan(0);
    for (const f of fonts) expect(new URL(f.url).origin).toBe(origin);
  });

  test("screens / Shapes / Shapes", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await goTo(page, "Holdings");
    await expect(holdingRow(page, "Savings")).toBeVisible();
    const shapes = await page.evaluate(() => {
      const visible = (el: Element) => {
        const r = el.getBoundingClientRect();
        return (
          r.width > 0 &&
          r.height > 0 &&
          getComputedStyle(el).visibility !== "hidden"
        );
      };
      // The span of everything the page shows below the header.
      let left = Infinity;
      let right = -Infinity;
      const walker = document.createTreeWalker(
        document.body,
        NodeFilter.SHOW_TEXT,
      );
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const el = n.parentElement;
        if (!el || !(n.textContent ?? "").trim() || !visible(el)) continue;
        if (el.closest("header")) continue;
        const range = document.createRange();
        range.selectNodeContents(n);
        for (const r of Array.from(range.getClientRects())) {
          left = Math.min(left, r.left);
          right = Math.max(right, r.right);
        }
      }
      const all = Array.from(document.body.querySelectorAll("*")).filter(
        visible,
      );
      const cards = all.filter((el) => {
        const s = getComputedStyle(el);
        return (
          s.backgroundColor === "rgb(255, 255, 255)" && s.borderRadius === "8px"
        );
      });
      const controls = Array.from(
        document.querySelectorAll(
          "button, select, input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=hidden])",
        ),
      ).filter(visible);
      return {
        span: right - left,
        cards: cards.length,
        cardShadows: cards.map((el) => getComputedStyle(el).boxShadow),
        controls: controls.map((el) => {
          const s = getComputedStyle(el);
          return {
            name: (
              el.textContent ||
              el.getAttribute("aria-label") ||
              el.tagName
            ).trim(),
            tag: el.tagName,
            height: el.getBoundingClientRect().height,
            radius: s.borderTopLeftRadius,
            background: s.backgroundColor,
            border: s.borderTopColor,
            borderWidth: s.borderTopWidth,
            filled:
              el.tagName === "BUTTON" &&
              s.backgroundColor === "rgb(11, 59, 71)",
          };
        }),
      };
    });
    expect(shapes.span).toBeLessThanOrEqual(1600.5);
    expect(shapes.cards).toBeGreaterThan(0);
    for (const shadow of shapes.cardShadows) expect(shadow).toBe("none");
    expect(shapes.controls.length).toBeGreaterThan(0);
    for (const c of shapes.controls) {
      expect(c.height, `${c.name} height`).toBeGreaterThanOrEqual(27.5);
      expect(c.height, `${c.name} height`).toBeLessThanOrEqual(32.5);
      expect(c.radius, `${c.name} radius`).toBe("6px");
    }
    const buttons = shapes.controls.filter((c) => c.tag === "BUTTON");
    for (const b of buttons) {
      expect(b.height, `${b.name} height`).toBeGreaterThanOrEqual(31.5);
    }
    expect(buttons.filter((c) => c.filled)).toHaveLength(1);
    for (const b of buttons.filter((c) => !c.filled)) {
      expect(
        ["rgba(0, 0, 0, 0)", "rgb(255, 255, 255)"],
        `${b.name} background`,
      ).toContain(b.background);
      if (parseFloat(b.borderWidth) > 0) {
        expect(b.border, `${b.name} border`).toBe(FIELD_BORDER);
      }
    }
  });

  test("screens / One calm look / No dark theme", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await goTo(page, "Overview");
    await expect(page.getByTestId("net-worth")).toBeVisible();
    const look = await page.evaluate(() => ({
      body: getComputedStyle(document.body).backgroundColor,
      html: getComputedStyle(document.documentElement).backgroundColor,
      ink: getComputedStyle(
        document.querySelector('[data-testid="net-worth"]')!,
      ).color,
    }));
    expect([look.body, look.html]).toContain(PAGE_COLOUR);
    expect(look.ink).toBe(INK);
  });
  test("screens / Menu / Menu at the left edge", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await goTo(page, "Holdings");
    const column = (await page.locator("header").boundingBox())!;
    expect(column.x).toBeLessThanOrEqual(1);
    expect(Math.abs(column.width - 208)).toBeLessThanOrEqual(1);
    const inColumn = async (locator: Locator, what: string) => {
      const b = (await locator.boundingBox())!;
      expect(b, what).not.toBeNull();
      expect(b.x, what).toBeGreaterThanOrEqual(column.x - 1);
      expect(b.x + b.width, what).toBeLessThanOrEqual(
        column.x + column.width + 1,
      );
      return b;
    };
    await inColumn(page.locator("header").getByText("Solvent"), "name");
    let lastEntry = 0;
    for (const name of SCREENS) {
      const b = await inColumn(
        menu(page).getByRole("link", { name, exact: true }),
        name,
      );
      lastEntry = Math.max(lastEntry, b.y + b.height);
    }
    const lock = await inColumn(
      page.getByRole("button", { name: "Lock", exact: true }),
      "Lock",
    );
    expect(lock.y).toBeGreaterThanOrEqual(lastEntry - 1);
    const main = (await page.locator("main").boundingBox())!;
    expect(main.x).toBeGreaterThanOrEqual(column.x + column.width - 1);
  });

  test("screens / Menu / Menu stays while scrolling", async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 1280, height: 500 });
    await createVault(page);
    for (let i = 1; i <= 14; i++) {
      await addHolding(page, `Holding ${String(i).padStart(2, "0")}`, "100");
      await expect(page.getByTestId("holding")).toHaveCount(i);
    }
    await goTo(page, "Holdings");
    const scrolls = await page.evaluate(
      () => document.documentElement.scrollHeight > window.innerHeight,
    );
    expect(scrolls).toBe(true);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(0);
    const parts = [
      page.locator("header").getByText("Solvent"),
      ...SCREENS.map((name) =>
        menu(page).getByRole("link", { name, exact: true }),
      ),
      page.getByRole("button", { name: "Lock", exact: true }),
    ];
    for (const part of parts) {
      await expect(part).toBeInViewport({ ratio: 1 });
      expect((await part.boundingBox())!.x).toBeLessThan(208);
    }
  });

  test("screens / Menu / Menu on top in a narrow window", async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 800 });
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await goTo(page, "Holdings");
    const entries = (await unionBox(menu(page).getByRole("link")))!;
    const main = (await page.locator("main").boundingBox())!;
    expect(entries.y + entries.height).toBeLessThanOrEqual(main.y + 1);
  });

  test("screens / Overview / Record values at the top right", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await savingsVault(page);
    await expect(page.getByTestId("chart")).toBeVisible();
    const button = (await page
      .getByRole("button", { name: "Record values", exact: true })
      .boundingBox())!;
    const worth = (await page.getByTestId("net-worth").boundingBox())!;
    const chart = (await unionBox(page.getByTestId("chart")))!;
    const main = (await page.locator("main").boundingBox())!;
    expect(button.x + button.width).toBeGreaterThan(main.x + main.width - 80);
    expect(button.x).toBeGreaterThan(worth.x + worth.width / 2);
    expect(button.y).toBeLessThan(worth.y + worth.height);
    expect(button.y + button.height).toBeGreaterThan(worth.y);
    expect(button.y + button.height).toBeLessThanOrEqual(chart.y + 1);
  });

  test("screens / Overview / Chart takes the height that is left", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await savingsVault(page);
    await expect(page.getByTestId("chart")).toBeVisible();
    const fits = () =>
      page.evaluate(
        () =>
          document.documentElement.scrollHeight <= window.innerHeight &&
          document.documentElement.scrollWidth <= window.innerWidth,
      );
    const low = (await unionBox(page.getByTestId("chart")))!.height;
    expect(await fits()).toBe(true);
    await page.setViewportSize({ width: 1280, height: 1100 });
    await expect
      .poll(async () => (await unionBox(page.getByTestId("chart")))!.height)
      .toBeGreaterThan(low + 50);
    expect(await fits()).toBe(true);
  });

  test("screens / Holdings screen / Title and buttons on one line", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await defineDimensions(page, { Liquidity: ["Cash"] });
    await goTo(page, "Holdings");
    const parts = [
      page.getByRole("heading", { name: "Holdings", exact: true }),
      page.getByLabel("Group by", { exact: true }),
      page.getByRole("button", { name: "Add holding", exact: true }),
      page.getByRole("button", { name: "Record values", exact: true }),
    ];
    const mids: number[] = [];
    for (const part of parts) {
      const b = (await part.boundingBox())!;
      expect(b).not.toBeNull();
      mids.push(b.y + b.height / 2);
    }
    expect(Math.max(...mids) - Math.min(...mids)).toBeLessThanOrEqual(12);
  });

  test("screens / One calm look / Titles and headings", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await addHolding(page, "Mortgage", "-400");
    await goTo(page, "Holdings");
    const type = async (locator: Locator) => {
      const st = await styleOf(locator, ["font-size", "font-weight"]);
      return [st["font-size"], st["font-weight"]];
    };
    expect(
      await type(page.getByRole("heading", { name: "Holdings", exact: true })),
    ).toEqual(["22px", "500"]);
    for (const name of ["Assets", "Debts"]) {
      expect(
        await type(page.getByRole("heading", { name, exact: true })),
        name,
      ).toEqual(["16px", "600"]);
    }
    const th = page.getByTestId("assets").getByRole("columnheader").first();
    expect((await type(th))[0]).toBe("13px");
  });

  test("screens / Shapes / Content fills the width", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await goTo(page, "Holdings");
    const panels = (await unionBox(
      page.getByTestId("assets").or(page.getByTestId("debts")),
    ))!;
    expect(panels.x).toBeGreaterThanOrEqual(207);
    expect(panels.x).toBeLessThanOrEqual(208 + 64);
    expect(panels.x + panels.width).toBeGreaterThanOrEqual(1280 - 64);
    expect(panels.x + panels.width).toBeLessThanOrEqual(1280.5);
  });

  test("screens / Shapes / Very wide screen", async ({ page }) => {
    await page.setViewportSize({ width: 2400, height: 1000 });
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await goTo(page, "Holdings");
    const panels = (await unionBox(
      page.getByTestId("assets").or(page.getByTestId("debts")),
    ))!;
    expect(panels.width).toBeLessThanOrEqual(1600.5);
    expect(panels.width).toBeGreaterThan(1200);
  });

  test("screens / Compact on a computer, large on touch / Compact with a mouse", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await goTo(page, "Holdings");
    for (const name of ["Add holding", "Record values"]) {
      const b = (await page
        .getByRole("button", { name, exact: true })
        .boundingBox())!;
      expect(b.height, name).toBeGreaterThanOrEqual(31.5);
      expect(b.height, name).toBeLessThanOrEqual(32.5);
    }
  });

  test.describe("touch", () => {
    test.describe("phone", () => {
      test.use({
        hasTouch: true,
        isMobile: true,
        viewport: { width: 390, height: 844 },
      });

      test("screens / Compact on a computer, large on touch / Large on a touch screen", async ({
        page,
      }) => {
        await createVault(page);
        await addHolding(page, "Savings", "1000");
        await defineDimensions(page, { Liquidity: ["Cash"] });
        await goTo(page, "Holdings");
        for (const target of [
          page.getByRole("button", { name: "Add holding", exact: true }),
          page.getByRole("button", { name: "Record values", exact: true }),
          page.getByLabel("Group by", { exact: true }),
        ]) {
          await target.scrollIntoViewIfNeeded();
          expect((await target.boundingBox())!.height).toBeGreaterThanOrEqual(
            43.5,
          );
        }
      });
    });

    test.describe("large touch screen", () => {
      test.use({
        hasTouch: true,
        isMobile: true,
        viewport: { width: 1280, height: 900 },
      });

      test("screens / Compact on a computer, large on touch / Size follows the pointer", async ({
        page,
      }) => {
        await createVault(page);
        await addHolding(page, "Savings", "1000");
        await goTo(page, "Holdings");
        for (const name of ["Add holding", "Record values"]) {
          const target = page.getByRole("button", { name, exact: true });
          await target.scrollIntoViewIfNeeded();
          expect(
            (await target.boundingBox())!.height,
            name,
          ).toBeGreaterThanOrEqual(43.5);
        }
      });
    });
  });

  test("screens / Holdings open by name / Name is not a button", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await goTo(page, "Holdings");
    const st = await styleOf(holdingOpener(page, "Savings"), [
      "border-top-width",
      "border-top-style",
      "background-color",
    ]);
    expect(
      st["border-top-width"] === "0px" || st["border-top-style"] === "none",
    ).toBe(true);
    expect(["rgba(0, 0, 0, 0)", "transparent"]).toContain(
      st["background-color"],
    );
  });

  test("screens / Holdings open by name / Click on the row", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await goTo(page, "Holdings");
    await holdingRow(page, "Savings").getByTestId("holding-value").click();
    await expect(page.getByTestId("history")).toBeVisible();
    await expect(page).toHaveURL(/#\/holding$/);
    await expect(
      page.getByRole("heading", { name: "Savings", exact: true }),
    ).toBeVisible();
  });

  test("screens / Holdings open by name / Keyboard", async ({ page }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await goTo(page, "Holdings");
    await page.locator("main").click({ position: { x: 1, y: 1 } });
    let reached = false;
    for (let i = 0; i < 40 && !reached; i++) {
      await page.keyboard.press("Tab");
      reached = await page.evaluate(
        () => document.activeElement?.textContent?.trim() === "Savings",
      );
    }
    expect(reached).toBe(true);
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("history")).toBeVisible();
    await expect(page).toHaveURL(/#\/holding$/);
  });

  /*
   * Conventions for the tests below: the title of a recording is the element
   * with testid "recording-title"; the rates stand in an element with testid
   * "rates" holding the fields "Rate <code>"; the change of a holding in the
   * form stands in an element with testid "row-change" inside its "update-row";
   * the bar at the bottom holds the testid "result-bar". Sections of Settings
   * are elements with testid "settings-section" that hold a name and the
   * fields; dimensions and categories are rows of one table.
   */
  const midY = (b: { y: number; height: number }) => b.y + b.height / 2;
  const onOneLine = (...boxes: { y: number; height: number }[]) => {
    for (const b of boxes)
      expect(Math.abs(midY(b) - midY(boxes[0]))).toBeLessThanOrEqual(12);
  };
  const box = async (l: Locator) => {
    await expect(l.first()).toBeVisible();
    return (await unionBox(l))!;
  };

  test("screens / Over time / Figures on one line", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await savingsVault(page);
    await defineDimensions(page, { Liquidity: ["Cash"] });
    await openOverTime(page);
    const start = await box(page.getByTestId("start-net-worth"));
    const end = await box(page.getByTestId("end-net-worth"));
    const change = await box(page.getByTestId("change"));
    onOneLine(start, end, change);
    const lineBottom = Math.max(start.y + start.height, end.y + end.height);
    for (const name of ["12 months", "Assets and debts", "Net worth only"]) {
      const choice = await box(page.getByRole("button", { name, exact: true }));
      expect(choice.y, name).toBeGreaterThanOrEqual(lineBottom - 1);
    }
    const split = await box(page.getByLabel("Split by", { exact: true }));
    expect(split.y).toBeGreaterThanOrEqual(lineBottom - 1);
  });

  test("screens / Over time / Chart takes the height that is left", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await savingsVault(page);
    await openOverTime(page);
    const fits = () =>
      page.evaluate(
        () =>
          document.documentElement.scrollHeight <= window.innerHeight &&
          document.documentElement.scrollWidth <= window.innerWidth,
      );
    const first = (await box(page.getByTestId("chart"))).height;
    expect(await fits()).toBe(true);
    await page.setViewportSize({ width: 1280, height: 1100 });
    await expect
      .poll(async () => (await unionBox(page.getByTestId("chart")))!.height)
      .toBeGreaterThan(first + 50);
    expect(await fits()).toBe(true);
  });

  test("screens / Settings / One panel", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await createVault(page);
    const settings = await openAccount(page);
    const sections = settings.getByTestId("settings-section");
    expect(await sections.count()).toBeGreaterThanOrEqual(5);
    const panel = await box(settings);
    let below = -Infinity;
    for (let i = 0; i < (await sections.count()); i++) {
      const sec = sections.nth(i);
      const b = await box(sec);
      expect(b.y).toBeGreaterThanOrEqual(below - 1);
      below = b.y + b.height;
      expect(b.x).toBeGreaterThanOrEqual(panel.x - 1);
      expect(b.x + b.width).toBeLessThanOrEqual(panel.x + panel.width + 1);
      const name = await box(sec.getByRole("heading").first());
      const fields = await box(
        sec.locator("input, select, button, table").first(),
      );
      expect(name.x + name.width).toBeLessThanOrEqual(fields.x + 1);
    }
  });

  test("screens / Settings / Dimensions as a table", async ({ page }) => {
    await createVault(page);
    await defineDimensions(page, { Liquidity: ["Cash", "Investments"] });
    const settings = await openAccount(page);
    const table = settings.getByTestId("dimensions").getByRole("table");
    await expect(table).toHaveCount(1);
    const rows = table.getByRole("row");
    await expect(rows).toHaveCount(3);
    for (const [i, name] of ["Liquidity", "Cash", "Investments"].entries()) {
      const row = rows.nth(i);
      await expect(row).toContainText(name);
      await expect(
        row.getByRole("button", { name: "Edit", exact: true }),
      ).toBeVisible();
      await expect(
        row.getByRole("button", { name: "Rename", exact: true }),
      ).toHaveCount(0);
      await expect(
        row.getByRole("button", { name: "Delete", exact: true }),
      ).toHaveCount(0);
    }
    await expect(
      rows.nth(0).getByRole("button", { name: "Add category", exact: true }),
    ).toBeVisible();
    await expect(
      rows.nth(1).getByRole("button", { name: "Add category", exact: true }),
    ).toHaveCount(0);
  });

  test("screens / Settings / Field for a name on request", async ({ page }) => {
    await createVault(page);
    await defineDimensions(page, { Liquidity: [] });
    const settings = await openAccount(page);
    const dims = settings.getByTestId("dimensions");
    await expect(dims.getByLabel("Name", { exact: true })).toHaveCount(0);
    await expect(dims.getByLabel("Category name", { exact: true })).toHaveCount(
      0,
    );
    await dims
      .getByRole("button", { name: "Add dimension", exact: true })
      .click();
    await expect(dims.getByLabel("Name", { exact: true })).toBeVisible();
  });

  test("screens / Settings / Settings on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await createVault(page);
    await defineDimensions(page, { Liquidity: ["Cash"] });
    const settings = await openAccount(page);
    expect(await hasNoHorizontalOverflow(page)).toBe(true);
    const sections = settings.getByTestId("settings-section");
    for (let i = 0; i < (await sections.count()); i++) {
      const sec = sections.nth(i);
      const name = await box(sec.getByRole("heading").first());
      const fields = await box(
        sec.locator("input, select, button, table").first(),
      );
      expect(name.y + name.height).toBeLessThanOrEqual(fields.y + 1);
    }
    for (const part of [
      settings.getByRole("button", { name: "Change password" }),
      settings.getByRole("button", { name: "Download backup" }),
      settings.getByRole("button", { name: "Delete account" }),
      settings.getByRole("button", { name: "Add dimension", exact: true }),
    ]) {
      await part.scrollIntoViewIfNeeded();
      await expect(part).toBeVisible();
      const b = (await part.boundingBox())!;
      expect(b.x + b.width).toBeLessThanOrEqual(390.5);
    }
  });

  test("screens / Screens before the vault is open / Sign-in sizes", async ({
    page,
  }) => {
    await createVault(page);
    await lock(page);
    await expect(
      page.getByRole("button", { name: "Open vault" }),
    ).toBeVisible();
    const heights = await page.evaluate(() =>
      Array.from(
        document.querySelectorAll(
          "button, input:not([type=checkbox]):not([type=hidden])",
        ),
      )
        .filter((el) => el.getBoundingClientRect().height > 0)
        .map((el) => el.getBoundingClientRect().height),
    );
    expect(heights.length).toBeGreaterThan(2);
    for (const h of heights) expect(Math.abs(h - 32)).toBeLessThanOrEqual(0.5);
  });

  test("screens / Work on a phone / Result bar on a phone", async ({
    page,
  }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: 390, height: 844 });
    await createVault(page);
    for (let i = 1; i <= 40; i++) {
      await addHolding(page, `Holding ${String(i).padStart(2, "0")}`, "100");
      await expect(page.getByTestId("holding")).toHaveCount(i);
    }
    const form = await openUpdate(page);
    const rows = form.getByTestId("update-row");
    await expect(rows).toHaveCount(40);
    await rows.last().locator("input").scrollIntoViewIfNeeded();
    for (const part of [
      page.getByTestId("result-net-worth"),
      page.getByRole("button", { name: "Cancel", exact: true }),
      page.getByRole("button", { name: "Save", exact: true }),
    ]) {
      await expect(part).toBeVisible();
      await expect(part).toBeInViewport({ ratio: 1 });
      const b = (await part.boundingBox())!;
      expect(b.y + b.height).toBeGreaterThan(844 - 120);
    }
  });

  test("screens / Recording screen on a computer / Title, date and rates on one line", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await mockRates(page, { CHF: "0.9", USD: "1" });
    await createVault(page, { currency: "CHF" });
    await addHoldingIn(page, "Brokerage", "100", "USD", "0.9", isoMonthsAgo(1));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    const form = await openUpdate(page);
    const title = await box(page.getByTestId("recording-title"));
    const date = await box(recordingDate(page));
    const rate = await box(rateField(page, "USD"));
    onOneLine(title, date, rate);
    const firstRow = await box(form.getByTestId("update-row").first());
    for (const b of [title, date, rate])
      expect(b.y + b.height).toBeLessThanOrEqual(firstRow.y + 1);
  });

  test("screens / Recording screen on a computer / Many rates wrap", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    const units = ["USD", "EUR", "GBP", "JPY", "SEK", "NOK"];
    await mockRates(page, {
      CHF: "1",
      USD: "0.9",
      EUR: "1.05",
      GBP: "1.2",
      JPY: "0.006",
      SEK: "0.09",
      NOK: "0.08",
    });
    await createVault(page, { currency: "CHF" });
    const past = isoMonthsAgo(1);
    for (const [i, code] of units.entries()) {
      await addHoldingIn(page, `Held in ${code}`, "100", code, "1", past);
      await expect(page.getByTestId("holding")).toHaveCount(i + 1);
    }
    await addHoldingIn(page, "Bullion", "5", "Gold (g)", "60", past);
    await expect(page.getByTestId("holding")).toHaveCount(units.length + 1);
    const form = await openUpdate(page);
    const title = await box(page.getByTestId("recording-title"));
    const firstRow = await box(form.getByTestId("update-row").first());
    const rates = page.getByTestId("rates");
    const fields = rates.locator("input");
    expect(await fields.count()).toBeGreaterThanOrEqual(7);
    let wrapped = 0;
    for (let i = 0; i < (await fields.count()); i++) {
      const b = (await fields.nth(i).boundingBox())!;
      expect(b.y + b.height).toBeLessThanOrEqual(firstRow.y + 1);
      if (b.y >= title.y + title.height - 1) wrapped++;
    }
    expect(wrapped).toBeGreaterThan(0);
    expect(await hasNoHorizontalOverflow(page)).toBe(true);
  });

  test("screens / Recording screen on a computer / One line per holding", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await mockRates(page, { CHF: "0.9", USD: "1" });
    await createVault(page, { currency: "CHF" });
    const past = isoMonthsAgo(1);
    await addHoldingIn(page, "Brokerage", "100", "USD", "0.9", past);
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await openUpdate(page);
    const row = updateRow(page, "Brokerage");
    await expect(row).toHaveCount(1);
    await expect(row).toContainText("USD");
    await expect(row).toContainText("Unchanged");
    expect(showsDate(await row.innerText(), past)).toBe(true);
    const rowBox = await box(row);
    const cell = (l: Locator) => box(l);
    const parts = [
      await cell(row.getByText("Brokerage").first()),
      await cell(valueField(page, "Brokerage")),
      await cell(row.getByText("USD").first()),
      await cell(row.getByText("Unchanged").first()),
      await cell(row.getByTestId("row-change")),
    ];
    onOneLine(...parts);
    expect(rowBox.height).toBeLessThanOrEqual(48);
  });

  test("screens / Recording screen on a computer / Change per holding", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "Savings", "1000", isoMonthsAgo(1));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await openUpdate(page);
    await valueField(page, "Savings").fill("1200");
    await expect
      .poll(async () =>
        norm(
          await updateRow(page, "Savings")
            .getByTestId("row-change")
            .innerText(),
        ),
      )
      .toContain("+200");
  });

  test("screens / Recording screen on a computer / Change date beside the title and Delete recording at the end", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await savingsVault(page);
    await openRecording(page, isoDate());
    const title = await box(page.getByTestId("recording-title"));
    const change = await box(
      page.getByRole("button", { name: "Change date", exact: true }),
    );
    onOneLine(title, change);
    const del = await box(
      page.getByRole("button", { name: "Delete recording", exact: true }),
    );
    const lastRow = await box(
      recordingForm(page).getByTestId("update-row").last(),
    );
    expect(del.y).toBeGreaterThanOrEqual(lastRow.y + lastRow.height - 1);
    expect(del.y).toBeGreaterThan(title.y + title.height);
  });

  test("screens / Destructive actions stand apart and ask first / Question names the value and its date", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    const history = await openHistory(page, "Savings");
    const row = history.getByTestId("value");
    await row.getByRole("button", { name: "Correct" }).click();
    await row.getByRole("button", { name: "Remove" }).click();
    const question = page.getByText(/Remove the value 1\D?000 of /);
    await expect(question).toBeVisible();
    expect(showsDate(await question.innerText(), isoDate())).toBe(true);
    await expect(history.getByTestId("value")).toHaveCount(1);
    await page.getByRole("button", { name: "Cancel" }).last().click();
    await expect(history.getByTestId("value")).toHaveCount(1);
  });

  test("screens / Destructive actions stand apart and ask first / Question names the holdings in a category", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await addHolding(page, "Car", "500");
    await expect(page.getByTestId("holding")).toHaveCount(2);
    await defineDimensions(page, { Liquidity: ["Cash"] });
    await fileHolding(page, "Savings", "Liquidity", "Cash");
    await fileHolding(page, "Car", "Liquidity", "Cash");
    await openDimensions(page);
    const row = await openEdit(page, "Liquidity", "Cash");
    await row.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(
      page.getByText(/Delete Cash\? 2 holdings are filed in it\./),
    ).toBeVisible();
    await expect(
      page.getByTestId("dimensions").getByTestId("category"),
    ).toHaveCount(1);
  });

  test("screens / Destructive actions stand apart and ask first / Double click does not confirm", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await openHistory(page, "Savings");
    const del = page.getByRole("button", { name: "Delete", exact: true });
    const before = await boxOf(del);
    await del.dblclick();
    const confirm = page.getByRole("button", { name: "Confirm delete" });
    await expect(confirm).toBeVisible();
    await expect(
      page.getByText(/Delete Savings with its 1 value\?/),
    ).toBeVisible();
    const c = await boxOf(confirm);
    const overlaps =
      c.x < before.x + before.width &&
      before.x < c.x + c.width &&
      c.y < before.y + before.height &&
      before.y < c.y + c.height;
    expect(overlaps).toBe(false);
    await page.getByRole("button", { name: "Cancel" }).last().click();
    await goTo(page, "Holdings");
    await expect(holdingRow(page, "Savings")).toHaveCount(1);
  });

  test("screens / Destructive actions stand apart and ask first / Cancelled", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await openHistory(page, "Savings");
    await page.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(
      page.getByText(/Delete Savings with its 1 value\?/),
    ).toBeVisible();
    await page.getByRole("button", { name: "Cancel" }).last().click();
    await expect(
      page.getByRole("button", { name: "Confirm delete" }),
    ).toHaveCount(0);
    await expect(page.getByText(/Delete Savings with its/)).toHaveCount(0);
    await goTo(page, "Holdings");
    await expect(holdingRow(page, "Savings")).toHaveCount(1);
  });

  test("screens / Adding a holding on a computer / One panel", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await createVault(page);
    await openAdd(page);
    const panel = await box(page.getByTestId("add-panel"));
    const content = await box(page.getByRole("main"));
    expect(panel.width).toBeLessThan(content.width - 40);
    const unit = await box(page.getByLabel("Unit", { exact: true }));
    const value = await box(page.getByLabel("Value", { exact: true }));
    onOneLine(unit, value);
    for (const b of [unit, value]) {
      expect(b.x).toBeGreaterThanOrEqual(panel.x - 1);
      expect(b.x + b.width).toBeLessThanOrEqual(panel.x + panel.width + 1);
    }
  });
});
