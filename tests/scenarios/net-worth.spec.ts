import type { Page } from "@playwright/test";
import { STRONG, expect, invite, test } from "./fixtures";
import {
  addHolding,
  archiveOn,
  cellFigure,
  chartHeaders,
  chartRows,
  legendParts,
  setupLiquidity,
  changeFigure,
  chooseFormats,
  choosePeriod,
  chooseRange,
  isoDate,
  isoMonthsAgo,
  recordValues,
  showsDate,
  addHoldingIn,
  mockRates,
  createVault,
  figure,
  fillCreateForm,
  hasNoHorizontalOverflow,
  lock,
  shownValues,
  signIn,
  valueRightEdge,
  goTo,
  openOverTime,
} from "./helpers";

test.describe("net-worth", () => {
  const net = (page: Page) => figure(page.getByTestId("net-worth"));

  test("net-worth / Choice of period / Default period", async ({ page }) => {
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "Savings", "1000", isoMonthsAgo(13));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await recordValues(page, { Savings: "1800" });
    await expect(page.getByTestId("change")).toContainText("CHF");
    expect(await changeFigure(page)).toBe("+800");
    const period = await page.getByTestId("period").innerText();
    expect(showsDate(period, isoMonthsAgo(12))).toBe(true);
    expect(showsDate(period, isoDate())).toBe(true);
  });

  test("net-worth / Choice of period / Longer period", async ({ page }) => {
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "Savings", "500", isoDate(0, -3));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await recordValues(page, { Savings: "1000" }, isoMonthsAgo(13));
    await recordValues(page, { Savings: "1800" });
    expect(await changeFigure(page)).toBe("+800");
    await choosePeriod(page, "5 years");
    await expect(page.getByTestId("change")).toContainText("CHF");
    await expect.poll(() => changeFigure(page)).toBe("+1300");
  });

  test("net-worth / Choice of period / Everything", async ({ page }) => {
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "Savings", "500", isoDate(0, -7));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await recordValues(page, { Savings: "1800" });
    await choosePeriod(page, "Everything");
    await expect(page.getByTestId("change")).toContainText("CHF");
    await expect.poll(() => changeFigure(page)).toBe("+1300");
    const period = await page.getByTestId("period").innerText();
    expect(showsDate(period, isoDate(0, -7))).toBe(true);
  });

  test("net-worth / Choice of period / Custom range", async ({ page }) => {
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "Savings", "500", isoDate(0, -3));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await recordValues(page, { Savings: "1000" }, isoDate(0, -2));
    await recordValues(page, { Savings: "1800" });
    await chooseRange(page, isoMonthsAgo(30), isoMonthsAgo(6));
    await expect(page.getByTestId("change")).toContainText("CHF");
    await expect.poll(() => changeFigure(page)).toBe("+500");
    expect(await net(page)).toBe("1800");
  });

  test("net-worth / Choice of period / Dates of the period", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await chooseFormats(page, { order: "Day-month-year" });
    const dmy = (iso: string) => iso.split("-").reverse().join(".");
    const period = page.getByTestId("period");
    await expect(period).toContainText(dmy(isoMonthsAgo(12)));
    await expect(period).toContainText(dmy(isoDate()));
    const text = await period.innerText();
    expect(text).not.toContain(isoMonthsAgo(12));
    expect(text.indexOf(dmy(isoMonthsAgo(12)))).toBeLessThan(
      text.indexOf(dmy(isoDate())),
    );
  });

  test("net-worth / Net worth on a date / Start before the first value", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "Savings", "1000", isoMonthsAgo(3));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await recordValues(page, { Savings: "1500" });
    await expect(page.getByTestId("change")).toContainText("CHF");
    expect(await changeFigure(page)).toBe("+500");
    const period = await page.getByTestId("period").innerText();
    expect(showsDate(period, isoMonthsAgo(3))).toBe(true);
    expect(showsDate(period, isoMonthsAgo(12))).toBe(false);
  });

  test("net-worth / Net worth on a date / Holding in another currency", async ({
    page,
  }) => {
    await mockRates(page, { CHF: "1", USD: "1" });
    await createVault(page, { currency: "CHF" });
    await addHoldingIn(page, "Cash", "100", "USD", "0.9", isoMonthsAgo(13));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await recordValues(page, { Cash: "100" }, undefined, { USD: "1" });
    await expect(page.getByTestId("change")).toContainText("CHF");
    expect(await changeFigure(page)).toBe("+10");
  });

  test("net-worth / Net worth on a date / Archived holding", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "Savings", "1000", isoMonthsAgo(13));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await addHolding(page, "Old", "300", isoMonthsAgo(13));
    await expect(page.getByTestId("holding")).toHaveCount(2);
    await archiveOn(page, "Old", isoMonthsAgo(6));
    await expect(page.getByTestId("change")).toContainText("CHF");
    await expect.poll(() => changeFigure(page)).toBe("-300");
  });

  test("net-worth / Change over a period / Fall in net worth", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "Savings", "1000", isoMonthsAgo(13));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await recordValues(page, { Savings: "400" });
    await expect(page.getByTestId("change")).toContainText("CHF");
    expect(await changeFigure(page)).toBe("-600");
  });

  test("net-worth / Change over a period / Change from the figures as shown", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "0.40", isoMonthsAgo(13));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await recordValues(page, { Savings: "0.60" });
    expect(await net(page)).toBe("1");
    expect(await changeFigure(page)).toBe("+1");
    await openOverTime(page);
    expect(await figure(page.getByTestId("start-net-worth"))).toBe("0");
    expect(await figure(page.getByTestId("end-net-worth"))).toBe("1");
    expect(await changeFigure(page)).toBe("+1");
  });
  test("net-worth / Net worth on the main screen / Assets and debts", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "House", "800000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await addHolding(page, "Mortgage", "-500000");
    await expect(page.getByTestId("holding")).toHaveCount(2);
    await goTo(page, "Overview");
    const net = page.getByTestId("net-worth");
    expect(await figure(net)).toBe("300000");
    expect(await figure(page.getByTestId("assets"))).toBe("800000");
    expect((await figure(page.getByTestId("debts")))?.replace("-", "")).toBe(
      "500000",
    );
    for (const id of ["net-worth", "assets", "debts"]) {
      await expect(page.getByTestId(id)).toContainText("CHF");
    }
  });

  test("net-worth / Net worth on the main screen / Net worth is the largest element", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await goTo(page, "Overview");
    const sizes = await page.evaluate(() => {
      const size = (el: Element) => parseFloat(getComputedStyle(el).fontSize);
      const hasText = (el: Element) =>
        Array.from(el.childNodes).some(
          (n) => n.nodeType === 3 && (n.textContent ?? "").trim(),
        );
      const visible = (el: Element) => {
        const r = el.getBoundingClientRect();
        return (
          r.width > 0 &&
          r.height > 0 &&
          getComputedStyle(el).visibility !== "hidden"
        );
      };
      const all = Array.from(document.body.querySelectorAll("*")).filter(
        (el) =>
          hasText(el) &&
          visible(el) &&
          !["SCRIPT", "STYLE"].includes(el.tagName),
      );
      const nw = document.querySelector('[data-testid="net-worth"]')!;
      const nwSizes = [nw, ...Array.from(nw.querySelectorAll("*"))]
        .filter(hasText)
        .map(size);
      return { net: Math.max(...nwSizes), other: Math.max(...all.map(size)) };
    });
    expect(sizes.net).toBeGreaterThanOrEqual(sizes.other);
  });

  test("net-worth / Figures in columns / Holdings of different size", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Small", "5");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await addHolding(page, "Big", "1000000");
    await expect(page.getByTestId("holding")).toHaveCount(2);
    const small = await valueRightEdge(
      page.getByTestId("holding").filter({ hasText: "Small" }),
    );
    const big = await valueRightEdge(
      page.getByTestId("holding").filter({ hasText: "Big" }),
    );
    expect(Number.isNaN(small)).toBe(false);
    expect(Number.isNaN(big)).toBe(false);
    expect(Math.abs(small - big)).toBeLessThanOrEqual(1);
  });

  test("net-worth / Whole units / Exact total", async ({ page }) => {
    await createVault(page);
    await addHolding(page, "First", "0.40");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await addHolding(page, "Second", "0.40");
    await expect(page.getByTestId("holding")).toHaveCount(2);
    for (const name of ["First", "Second"]) {
      const values = await shownValues(
        page.getByTestId("holding").filter({ hasText: name }),
      );
      expect(values).toEqual(["0"]);
    }
    await goTo(page, "Overview");
    expect(await figure(page.getByTestId("net-worth"))).toBe("1");
  });

  test("net-worth / Whole units / Cents that binary fractions cannot hold", async ({
    page,
  }) => {
    await createVault(page);
    for (const [i, v] of ["0.10", "0.20", "0.20"].entries()) {
      await addHolding(page, `Part ${i}`, v);
      await expect(page.getByTestId("holding")).toHaveCount(i + 1);
    }
    await goTo(page, "Overview");
    expect(await figure(page.getByTestId("net-worth"))).toBe("1");
  });

  test("net-worth / Works on a phone / Whole path on a phone", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    const username = `phone${Date.now().toString(36)}`;
    await page.goto(invite());
    expect(await hasNoHorizontalOverflow(page)).toBe(true);
    await fillCreateForm(page, { username, password: STRONG, currency: "CHF" });
    await page
      .getByLabel("I understand that a lost password cannot be recovered")
      .check();
    expect(await hasNoHorizontalOverflow(page)).toBe(true);
    await page.getByRole("button", { name: "Create vault" }).click();
    await expect(page.getByTestId("net-worth")).toBeVisible();
    expect(await hasNoHorizontalOverflow(page)).toBe(true);

    await addHolding(
      page,
      "Savings account with a rather long name",
      "1234567.50",
    );
    await expect(page.getByTestId("holding")).toHaveCount(1);
    expect(await hasNoHorizontalOverflow(page)).toBe(true);

    await lock(page);
    expect(await hasNoHorizontalOverflow(page)).toBe(true);

    await signIn(page, username, STRONG);
    await expect(page.getByTestId("net-worth")).toBeVisible();
    expect(await hasNoHorizontalOverflow(page)).toBe(true);
    await goTo(page, "Holdings");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    expect(await hasNoHorizontalOverflow(page)).toBe(true);
  });
  test("net-worth / Works on a phone / Date and age of a holding on a phone", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 740 });
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "Checking", "250");
    const row = page.getByTestId("holding");
    await expect(row).toHaveCount(1);

    const boxes = [];
    for (const part of [
      row.getByRole("button", { name: "Checking" }),
      row.getByText(/^\d{4}-\d{2}-\d{2}$/),
      row.getByTestId("age"),
      row.getByText("250", { exact: true }),
    ]) {
      await expect(part).toBeVisible();
      const box = await part.boundingBox();
      expect(box).not.toBeNull();
      boxes.push(box!);
    }
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i];
        const b = boxes[j];
        const apart =
          a.x + a.width <= b.x ||
          b.x + b.width <= a.x ||
          a.y + a.height <= b.y ||
          b.y + b.height <= a.y;
        expect(apart, `parts ${i} and ${j} overlap`).toBe(true);
      }
    }
  });

  test("net-worth / Totals in the main currency / Holding in another currency", async ({
    page,
  }) => {
    await mockRates(page);
    await createVault(page, { currency: "CHF" });
    await addHoldingIn(page, "Cash", "100", "USD", "0.9");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(2);
    await goTo(page, "Overview");
    const net = page.getByTestId("net-worth");
    expect(Number(await figure(net))).toBe(1090);
    await expect(net).toContainText("CHF");
  });

  test("net-worth / Totals in the main currency / Debt in another currency", async ({
    page,
  }) => {
    await mockRates(page);
    await createVault(page, { currency: "CHF" });
    await addHoldingIn(page, "Loan", "-1000", "EUR", "0.95");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await goTo(page, "Overview");
    const debts = page.getByTestId("debts");
    expect(Math.abs(Number(await figure(debts)))).toBe(950);
    await expect(debts).toContainText("CHF");
  });

  test("net-worth / Totals in the main currency / Exact conversion", async ({
    page,
  }) => {
    await mockRates(page);
    await createVault(page, { currency: "CHF" });
    await addHoldingIn(page, "A", "0.10", "USD", "10");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await addHoldingIn(page, "B", "0.20", "USD", "10");
    await expect(page.getByTestId("holding")).toHaveCount(2);
    await goTo(page, "Overview");
    expect(Number(await figure(page.getByTestId("net-worth")))).toBe(3);
  });

  const savings = async (page: Page) => {
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "Savings", "1000", isoMonthsAgo(13));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await recordValues(page, { Savings: "1800" }, isoMonthsAgo(2));
  };

  test("net-worth / Chart of net worth / Chart of the default period", async ({
    page,
  }) => {
    await savings(page);
    await expect(page.getByTestId("chart")).toBeVisible();
    await expect(page.getByTestId("chart-mark")).toHaveCount(1);
    const rows = await chartRows(page);
    expect(showsDate(rows[0][0], isoMonthsAgo(12))).toBe(true);
    expect(cellFigure(rows[rows.length - 1][1])).toBe("1800");
  });

  test("net-worth / Chart of net worth / Chart follows the period", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "Savings", "500", isoDate(0, -3));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await recordValues(page, { Savings: "1800" }, isoMonthsAgo(2));
    await choosePeriod(page, "5 years");
    await expect(page.getByTestId("chart")).toBeVisible();
    const rows = await chartRows(page);
    expect(showsDate(rows[0][0], isoDate(0, -3))).toBe(true);
    const dates = rows.map((r) => r[0]).join(" ");
    expect(showsDate(dates, isoMonthsAgo(2))).toBe(true);
    expect(await page.getByTestId("chart-mark").count()).toBeGreaterThan(0);
  });

  test("net-worth / Chart of net worth / No values in the period", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await expect(page.getByTestId("net-worth")).toBeVisible();
    await expect(page.getByText(/nothing to chart yet/i)).toBeVisible();
    await expect(page.getByTestId("chart")).toHaveCount(0);
  });

  test("net-worth / Chart split by a dimension / Split by dimension", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await setupLiquidity(page, [
      { name: "Wallet", value: "100", category: "Cash" },
      { name: "Fund", value: "400", category: "Locked" },
      { name: "Misc", value: "50" },
    ]);
    await openOverTime(page);
    await page
      .getByLabel("Split by", { exact: true })
      .selectOption("Liquidity");
    expect((await legendParts(page)).sort()).toEqual(
      ["Cash", "Locked", "Not filed"].sort(),
    );
    const headers = await chartHeaders(page);
    const rows = await chartRows(page);
    const last = rows[rows.length - 1];
    expect(cellFigure(last[headers.indexOf("Cash")])).toBe("100");
    expect(cellFigure(last[headers.indexOf("Locked")])).toBe("400");
    expect(cellFigure(last[headers.indexOf("Not filed")])).toBe("50");
  });

  test("net-worth / Chart split by a dimension / No split", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await setupLiquidity(page, [{ name: "Wallet", value: "100" }]);
    await goTo(page, "Overview");
    await expect(page.getByTestId("chart")).toBeVisible();
    await expect(page.getByLabel("Split by", { exact: true })).toHaveCount(0);
    await expect(page.getByTestId("chart-part")).toHaveCount(1);
    await expect(page.getByTestId("chart-line")).toHaveCount(1);
    await openOverTime(page);
    await expect(
      page.getByLabel("Split by", { exact: true }).locator("option:checked"),
    ).toHaveText("None");
    const rows = await chartRows(page);
    expect(cellFigure(rows[rows.length - 1][1])).toBe("100");
  });

  test("net-worth / Chart split by a dimension / Part without holdings", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await setupLiquidity(page, [
      { name: "Wallet", value: "100", category: "Cash" },
    ]);
    await openOverTime(page);
    await page
      .getByLabel("Split by", { exact: true })
      .selectOption("Liquidity");
    const parts = await legendParts(page);
    expect(parts).toContain("Cash");
    expect(parts).not.toContain("Locked");
    expect(await chartHeaders(page)).not.toContain("Locked");
  });

  test("net-worth / Chart without a mouse / Stepping with the keyboard", async ({
    page,
  }) => {
    await savings(page);
    await page.getByTestId("chart").focus();
    await page.keyboard.press("ArrowRight");
    const readout = page.getByTestId("chart-readout");
    await expect(readout).toBeVisible();
    const text = await readout.innerText();
    expect(showsDate(text, isoMonthsAgo(2))).toBe(true);
    expect(
      cellFigure(text.replace(/\d{1,4}[-./]\d{1,2}[-./]\d{1,4}/g, "")),
    ).toBe("1800");
  });

  test("net-worth / Chart without a mouse / Numbers as a table", async ({
    page,
  }) => {
    await savings(page);
    const rows = await chartRows(page);
    expect(rows).toHaveLength(3);
    expect(showsDate(rows[0][0], isoMonthsAgo(12))).toBe(true);
    expect(showsDate(rows[1][0], isoMonthsAgo(2))).toBe(true);
    expect(showsDate(rows[2][0], isoDate())).toBe(true);
    expect(cellFigure(rows[0][1])).toBe("1000");
    expect(cellFigure(rows[1][1])).toBe("1800");
    expect(cellFigure(rows[2][1])).toBe("1800");
  });

  test("net-worth / Chart without a mouse / Table of a split chart", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await setupLiquidity(page, [
      { name: "Wallet", value: "100", category: "Cash" },
      { name: "Fund", value: "400", category: "Locked" },
    ]);
    await openOverTime(page);
    await page
      .getByLabel("Split by", { exact: true })
      .selectOption("Liquidity");
    const headers = await chartHeaders(page);
    expect(headers[0]).toBe("Date");
    expect(headers).toContain("Cash");
    expect(headers).toContain("Locked");
  });

  test("net-worth / Colours of the chart / Parts told apart", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await setupLiquidity(page, [
      { name: "Wallet", value: "100", category: "Cash" },
      { name: "Fund", value: "400", category: "Locked" },
    ]);
    await openOverTime(page);
    await page
      .getByLabel("Split by", { exact: true })
      .selectOption("Liquidity");
    const lines = page.getByTestId("chart-line");
    await expect(lines).toHaveCount(2);
    const strokes = (
      await lines.evaluateAll((els) =>
        els.map((e) => e.getAttribute("stroke") ?? ""),
      )
    ).map((s) => s.toLowerCase());
    const dashes = await lines.evaluateAll((els) =>
      els.map((e) => (e.getAttribute("stroke-dasharray") ?? "").trim()),
    );
    const tints = ["#2b6b7a", "#4f95a3", "#84c0ca", "#c9ebef"];
    for (const s of strokes) expect(tints).toContain(s);
    expect(new Set(strokes).size).toBe(2);
    expect(new Set(dashes).size).toBe(2);
  });
});
