import type { Page } from "@playwright/test";
import { expect, invite, test } from "./fixtures";
import {
  addHolding,
  archiveOn,
  choosePeriod,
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
  showsDate,
  signIn,
  unionBox,
  defineDimensions,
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
    await expect(
      page.getByRole("button", { name: "Old", exact: true }),
    ).toBeHidden();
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
    await expect(settings.getByLabel("New password")).toBeVisible();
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

  test("screens / Recording on a computer / Side by side", async ({ page }) => {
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

  test("screens / Recording on a computer / Stacked on a phone", async ({
    page,
  }) => {
    await mockRates(page, { CHF: "0.9", USD: "1" });
    await createVault(page, { currency: "CHF" });
    const past = isoMonthsAgo(1);
    await addHoldingIn(page, "Dollars", "100", "USD", "0.9", past);
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(2);
    await page.setViewportSize({ width: 390, height: 844 });
    await openRecording(page, past);
    const parts = [
      valueField(page, "Dollars"),
      page.getByTestId("result-net-worth"),
      rateField(page, "USD"),
    ];
    for (const part of parts) {
      await part.scrollIntoViewIfNeeded();
      await expect(part).toBeVisible();
      const box = await part.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(390.5);
    }
    expect(await hasNoHorizontalOverflow(page)).toBe(true);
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
    await page.getByRole("button", { name: "Savings", exact: true }).click();
    const history = page.getByTestId("history");
    await expect(history).toBeVisible();
    await expect(page).toHaveURL(/#\/holding$/);
    await expect(page.getByTestId("holding")).toHaveCount(0);
    await history.getByRole("button", { name: "Back", exact: true }).click();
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
    await history.getByRole("button", { name: "Back", exact: true }).click();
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
      page.getByRole("button", { name: "Save values" }),
      page.getByRole("button", { name: "Cancel", exact: true }),
    );
    await valueField(page, "Savings").fill("1200");
    await page.getByRole("button", { name: "Save values" }).click();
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
      history.getByRole("button", { name: "Back", exact: true }),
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
    expect(look.size).toBe("120px");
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
          s.backgroundColor === "rgb(255, 255, 255)" &&
          s.borderRadius === "12px"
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
    expect(shapes.span).toBeLessThanOrEqual(1096.5);
    expect(shapes.cards).toBeGreaterThan(0);
    for (const shadow of shapes.cardShadows) expect(shadow).toBe("none");
    expect(shapes.controls.length).toBeGreaterThan(0);
    for (const c of shapes.controls) {
      expect(c.height, `${c.name} height`).toBeGreaterThanOrEqual(43.5);
      expect(c.radius, `${c.name} radius`).toBe("8px");
    }
    const buttons = shapes.controls.filter((c) => c.tag === "BUTTON");
    expect(buttons.filter((c) => c.filled)).toHaveLength(1);
    for (const b of buttons.filter((c) => !c.filled)) {
      expect(
        ["rgba(0, 0, 0, 0)", "rgb(255, 255, 255)"],
        `${b.name} background`,
      ).toContain(b.background);
      expect(b.border, `${b.name} border`).toBe(FIELD_BORDER);
      expect(
        parseFloat(b.borderWidth),
        `${b.name} border width`,
      ).toBeGreaterThan(0);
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
});
