import type { Locator, Page } from "@playwright/test";
import { STRONG, expect, invite, test } from "./fixtures";
import {
  addHolding,
  archiveOn,
  cellFigure,
  chartHeaders,
  chartRows,
  bandNames,
  chartBands,
  chartLabel,
  chartLabels,
  defineDimensions,
  fileHolding,
  groupHeading,
  rgb,
  setupLiquidity,
  changeFigure,
  chooseFormats,
  formatDate,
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
  lockOnOverview,
  shownValues,
  signIn,
  valueRightEdge,
  goTo,
  openOverTime,
  openRecording,
  recordingEntry,
  markDates,
  menu,
  norm,
  overlaps,
  styleOf,
  unionBox,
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
    await chooseFormats(page, { date: "31.12.2026" });
    const dmy = (iso: string) => formatDate(iso, "31.12.2026");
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
  /** The figures of the change without its label, such as "+31 CHF (+3.1%)". */
  const changeText = async (page: Page) =>
    (await page.getByTestId("change").innerText())
      .replace(/−/g, "-")
      .replace(/\s+/g, " ")
      .trim()
      .replace(/^Change\s*/i, "");

  test("net-worth / Change over a period / Change in percent", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "Savings", "1000", isoMonthsAgo(13));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await recordValues(page, { Savings: "1031" });
    await expect.poll(() => changeText(page)).toMatch(/^\+31 CHF \(\+3\.1%\)$/);
  });

  test("net-worth / Change over a period / Fall in percent", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "Savings", "1000", isoMonthsAgo(13));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await recordValues(page, { Savings: "400" });
    await expect.poll(() => changeText(page)).toMatch(/^-600 CHF \(-60\.0%\)$/);
  });

  test("net-worth / Change over a period / Percent over the whole period", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "Savings", "500", isoMonthsAgo(36));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await recordValues(page, { Savings: "1000" });
    await choosePeriod(page, "5 years");
    await expect
      .poll(() => changeText(page))
      .toMatch(/^\+500 CHF \(\+100\.0%\)$/);
  });

  test("net-worth / Change over a period / Percent on Over time", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "Savings", "1000", isoMonthsAgo(13));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await recordValues(page, { Savings: "1031" });
    await openOverTime(page);
    await expect.poll(() => changeText(page)).toMatch(/^\+31 CHF \(\+3\.1%\)$/);
  });

  test("net-worth / Change over a period / No percent from zero", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "Savings", "0", isoMonthsAgo(13));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await recordValues(page, { Savings: "500" });
    await expect.poll(() => changeText(page)).toMatch(/^\+500 CHF$/);
    expect(await changeText(page)).not.toContain("%");
  });

  test("net-worth / Change over a period / No percent from a negative start", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "Loan", "-1000", isoMonthsAgo(13));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await recordValues(page, { Loan: "-400" });
    await expect.poll(() => changeText(page)).toMatch(/^\+600 CHF$/);
    expect(await changeText(page)).not.toContain("%");
  });

  test("net-worth / Change over a period / Recordings keep the amount only", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "Savings", "1000", isoMonthsAgo(13));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await recordValues(page, { Savings: "1200" });
    await openRecording(page, isoDate());
    const entry = recordingEntry(page, isoDate()).getByTestId(
      "recording-change",
    );
    await expect
      .poll(async () => norm(await entry.innerText()))
      .toContain("+200");
    expect(norm(await entry.innerText())).not.toContain("%");
    expect(
      norm(await page.getByTestId("result-change").innerText()),
    ).not.toContain("%");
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
    expect(await figure(page.getByTestId("chart-label-assets"))).toBe("800000");
    expect(await figure(page.getByTestId("chart-label-debts"))).toBe("-500000");
    for (const id of ["net-worth", "chart-label-assets", "chart-label-debts"]) {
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

    await lockOnOverview(page);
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
    const debts = page.getByTestId("chart-label-debts");
    expect(Number(await figure(debts))).toBe(-950);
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
    expect(
      showsDate(await page.getByTestId("period").innerText(), isoMonthsAgo(12)),
    ).toBe(true);
    await expect(page.getByTestId("chart-mark")).toHaveCount(1);
    expect(await markDates(page)).toEqual([isoMonthsAgo(2)]);
    expect(await figure(page.getByTestId("chart-label-net-worth"))).toBe(
      "1800",
    );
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
    const dates = page.getByTestId("chart-date");
    expect(showsDate(await dates.first().innerText(), isoDate(0, -3))).toBe(
      true,
    );
    await expect
      .poll(async () => (await markDates(page)).sort())
      .toEqual([isoDate(0, -3), isoMonthsAgo(2)].sort());
  });

  test("net-worth / Chart of net worth / Dates written out", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "Savings", "100", isoMonthsAgo(11));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    const recorded = [isoMonthsAgo(11)];
    for (const [i, months] of [9, 7, 5, 3].entries()) {
      await recordValues(
        page,
        { Savings: String(200 + i * 100) },
        isoMonthsAgo(months),
      );
      recorded.push(isoMonthsAgo(months));
    }
    await expect(page.getByTestId("chart")).toBeVisible();
    await expect
      .poll(async () => (await markDates(page)).sort())
      .toEqual([...recorded].sort());
    const dates = page.getByTestId("chart-date");
    const count = await dates.count();
    expect(count).toBeGreaterThanOrEqual(2);
    expect(showsDate(await dates.first().innerText(), isoMonthsAgo(11))).toBe(
      true,
    );
    expect(showsDate(await dates.nth(count - 1).innerText(), isoDate())).toBe(
      true,
    );
  });

  test("net-worth / Chart of net worth / Assets above and debts below zero", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "House", "800000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await addHolding(page, "Mortgage", "-500000");
    await expect(page.getByTestId("holding")).toHaveCount(2);
    await goTo(page, "Overview");
    await expect(page.getByTestId("chart-end-dot")).toBeVisible();
    const zero = (await unionBox(page.getByTestId("chart-zero-line")))!;
    const assets = (await unionBox(page.getByTestId("chart-assets-area")))!;
    const debts = (await unionBox(page.getByTestId("chart-debts-area")))!;
    const dot = (await unionBox(page.getByTestId("chart-end-dot")))!;
    const zeroY = zero.y + zero.height / 2;
    expect(assets.y + assets.height).toBeLessThanOrEqual(zeroY + 1.5);
    expect(debts.y).toBeGreaterThanOrEqual(zeroY - 1.5);
    const dotY = dot.y + dot.height / 2;
    expect(dotY).toBeGreaterThan(assets.y);
    expect(dotY).toBeLessThan(debts.y + debts.height);
    expect(dotY).toBeLessThan(zeroY);
  });

  test("net-worth / Chart of net worth / Holding changes its sign", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "Account", "200", isoMonthsAgo(13));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await recordValues(page, { Account: "-100" }, isoMonthsAgo(2));
    await expect(page.getByTestId("chart-mark")).toHaveCount(1);
    const mark = (await unionBox(page.getByTestId("chart-mark")))!;
    const markX = mark.x + mark.width / 2;
    const assets = (await unionBox(page.getByTestId("chart-assets-area")))!;
    const debts = (await unionBox(page.getByTestId("chart-debts-area")))!;
    expect(Math.abs(assets.x + assets.width - markX)).toBeLessThanOrEqual(3);
    expect(Math.abs(debts.x - markX)).toBeLessThanOrEqual(3);
  });

  test("net-worth / Chart of net worth / Assets that start after the debts", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "Mortgage", "-300000", isoMonthsAgo(7));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await addHolding(page, "Checking", "12500.50", isoDate());
    await expect(page.getByTestId("holding")).toHaveCount(2);
    await goTo(page, "Overview");
    await choosePeriod(page, "12 months");
    await expect(page.getByTestId("chart-net-line")).toBeVisible();
    const zero = (await unionBox(page.getByTestId("chart-zero-line")))!;
    const zeroY = zero.y + zero.height / 2;
    const assets = (await unionBox(page.getByTestId("chart-assets-area")))!;
    const debts = (await unionBox(page.getByTestId("chart-debts-area")))!;
    expect(assets.width).toBeGreaterThan(10);
    expect(assets.y + assets.height).toBeLessThanOrEqual(zeroY + 2);
    expect(debts.y + debts.height).toBeGreaterThan(zeroY + 2);
    expect(debts.y).toBeGreaterThanOrEqual(zeroY - 2);
  });

  test("net-worth / Chart of net worth / Negative net worth", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "Loan", "-300");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await goTo(page, "Overview");
    await expect(page.getByTestId("chart-net-line")).toBeVisible();
    const zero = (await unionBox(page.getByTestId("chart-zero-line")))!;
    const line = (await unionBox(page.getByTestId("chart-net-line")))!;
    const dot = (await unionBox(page.getByTestId("chart-end-dot")))!;
    const zeroY = zero.y + zero.height / 2;
    expect(line.y).toBeGreaterThanOrEqual(zeroY - 2);
    expect(dot.y + dot.height / 2).toBeGreaterThan(zeroY);
  });

  test("net-worth / Chart of net worth / Without debts", async ({ page }) => {
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await goTo(page, "Overview");
    await expect(page.getByTestId("chart-net-line")).toBeVisible();
    const zero = (await unionBox(page.getByTestId("chart-zero-line")))!;
    const zeroY = zero.y + zero.height / 2;
    for (const id of [
      "chart-debts-area",
      "chart-net-line",
      "chart-assets-area",
    ]) {
      const box = await unionBox(page.getByTestId(id));
      if (box) {
        expect(box.y + box.height, id).toBeLessThanOrEqual(zeroY + 2);
      }
    }
    expect(await figure(page.getByTestId("chart-label-debts"))).toBe("0");
  });

  test("net-worth / Chart of net worth / No values in the period", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await expect(page.getByTestId("net-worth")).toBeVisible();
    await expect(page.getByText(/nothing to chart yet/i)).toBeVisible();
    await expect(page.getByTestId("chart")).toHaveCount(0);
  });

  /** A vault in CHF whose holdings all exist since 13 months ago, then Over time. */
  const bandsVault = async (
    page: Page,
    holdings: [name: string, value: string][],
  ) => {
    await createVault(page, { currency: "CHF" });
    for (const [name, value] of holdings) {
      const before = await page.getByTestId("holding").count();
      await addHolding(page, name, value, isoMonthsAgo(13));
      await expect(page.getByTestId("holding")).toHaveCount(before + 1);
    }
    await openOverTime(page);
  };

  const splitBy = (page: Page, option: string) =>
    page
      .getByLabel("Split by", { exact: true })
      .selectOption({ label: option });

  const centreY = (box: { y: number; height: number }) =>
    box.y + box.height / 2;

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
    await splitBy(page, "Liquidity");
    expect((await bandNames(page, "asset")).sort()).toEqual(
      ["Cash", "Locked", "Not filed"].sort(),
    );
    expect(await figure(chartLabel(page, "Cash"))).toBe("100");
    expect(await figure(chartLabel(page, "Locked"))).toBe("400");
    expect(await figure(chartLabel(page, "Not filed"))).toBe("50");
  });

  test("net-worth / Chart split by a dimension / No split", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await setupLiquidity(page, [{ name: "Wallet", value: "100" }]);
    await goTo(page, "Overview");
    await expect(page.getByTestId("chart")).toBeVisible();
    await expect(page.getByLabel("Split by", { exact: true })).toHaveCount(0);
    await expect(page.getByTestId("chart-band")).toHaveCount(0);
    await expect(page.getByTestId("chart-label")).toHaveCount(0);
  });

  test("net-worth / Chart split by a dimension / Part without holdings", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await setupLiquidity(page, [
      { name: "Wallet", value: "100", category: "Cash" },
    ]);
    await openOverTime(page);
    await splitBy(page, "Liquidity");
    const names = await bandNames(page, "asset");
    expect(names).toContain("Cash");
    expect(names).not.toContain("Locked");
  });

  test("net-worth / Chart split by a dimension / First dimension chosen at the start", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "Wallet", "100");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await defineDimensions(page, { Liquidity: ["Cash"], Region: ["Home"] });
    await fileHolding(page, "Wallet", "Liquidity", "Cash");
    await fileHolding(page, "Wallet", "Region", "Home");
    await openOverTime(page);
    await expect(
      page.getByLabel("Split by", { exact: true }).locator("option:checked"),
    ).toHaveText("Liquidity");
    expect(await bandNames(page, "asset")).toEqual(["Cash"]);
  });

  test("net-worth / Chart split by a dimension / Choose none", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await setupLiquidity(page, [
      { name: "Wallet", value: "100", category: "Cash" },
    ]);
    await openOverTime(page);
    await splitBy(page, "None");
    await expect(chartBands(page, "asset")).toHaveCount(1);
    expect(await bandNames(page, "asset")).not.toContain("Cash");
  });

  test("net-worth / Chart split by a dimension / No dimensions on Over time", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "Wallet", "100");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await openOverTime(page);
    await expect(page.getByLabel("Split by", { exact: true })).toHaveCount(0);
  });

  test("net-worth / Chart without a mouse / Stepping with the keyboard", async ({
    page,
  }) => {
    await savings(page);
    await openOverTime(page);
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
    const headers = await chartHeaders(page);
    const net = headers.indexOf("Net worth");
    expect(net).toBeGreaterThan(0);
    const rows = await chartRows(page);
    expect(rows).toHaveLength(3);
    expect(showsDate(rows[0][0], isoMonthsAgo(12))).toBe(true);
    expect(showsDate(rows[1][0], isoMonthsAgo(2))).toBe(true);
    expect(showsDate(rows[2][0], isoDate())).toBe(true);
    expect(cellFigure(rows[0][net])).toBe("1000");
    expect(cellFigure(rows[1][net])).toBe("1800");
    expect(cellFigure(rows[2][net])).toBe("1800");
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
    await splitBy(page, "Liquidity");
    const headers = await chartHeaders(page);
    expect(headers[0]).toBe("Date");
    expect(headers).toContain("Cash");
    expect(headers).toContain("Locked");
    expect(headers).toContain("Net worth");
  });

  test("net-worth / Chart without a mouse / Table folded away", async ({
    page,
  }) => {
    await bandsVault(page, [["Savings", "1000"]]);
    await expect(page.getByTestId("chart-table")).toBeHidden();
    await page.getByText("Show as table", { exact: true }).click();
    await expect(page.getByTestId("start-net-worth")).toBeVisible();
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
    await splitBy(page, "Liquidity");
    await expect(page.getByTestId("chart-band")).toHaveCount(2);
    for (const name of ["Cash", "Locked"]) {
      await expect(chartLabel(page, name)).toBeVisible();
      await expect(chartLabel(page, name)).toContainText(name);
    }
  });

  test("net-worth / Colours of the chart / Colours of Over time", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await setupLiquidity(page, [
      { name: "Wallet", value: "100", category: "Cash" },
      { name: "Mortgage", value: "-500" },
    ]);
    await goTo(page, "Holdings");
    const cash = await styleOf(
      groupHeading(page, "Cash").getByTestId("group-colour"),
      ["background-color"],
    );
    await openOverTime(page);
    await splitBy(page, "Liquidity");
    const props = ["fill", "stroke", "stroke-width"];
    const band = await styleOf(chartBands(page, "asset", "Cash"), props);
    expect(band.fill).toBe(cash["background-color"]);
    const debt = await styleOf(chartBands(page, "debt", "Mortgage"), props);
    expect(debt.fill).toBe(rgb("#f3f8f9"));
    expect(debt.stroke).toBe(rgb("#5f8d99"));
    const net = await styleOf(page.getByTestId("chart-net-line"), props);
    expect(net.stroke).toBe(rgb("#04222a"));
    expect(parseFloat(net["stroke-width"])).toBe(3);
  });

  test("net-worth / Colours of the chart / Colours of the main chart", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "House", "800000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await addHolding(page, "Mortgage", "-500000");
    await expect(page.getByTestId("holding")).toHaveCount(2);
    await goTo(page, "Overview");
    await expect(page.getByTestId("chart-net-line")).toBeVisible();
    const props = ["fill", "fill-opacity", "opacity", "stroke", "stroke-width"];
    const assets = await styleOf(page.getByTestId("chart-assets-area"), props);
    expect(assets.fill).toBe("rgb(165, 208, 216)");
    expect(Number(assets["fill-opacity"]) * Number(assets.opacity)).toBeCloseTo(
      0.6,
      2,
    );
    const debts = await styleOf(page.getByTestId("chart-debts-area"), props);
    expect(debts.fill).toBe("rgb(255, 255, 255)");
    expect(Number(debts["fill-opacity"]) * Number(debts.opacity)).toBe(1);
    expect(debts.stroke).toBe("rgb(95, 141, 153)");
    const zero = await styleOf(page.getByTestId("chart-zero-line"), props);
    expect(zero.stroke).toBe("rgb(11, 59, 71)");
    const net = await styleOf(page.getByTestId("chart-net-line"), props);
    expect(net.stroke).toBe("rgb(4, 34, 42)");
    expect(parseFloat(net["stroke-width"])).toBe(3);
  });

  test("net-worth / Labels of the chart / Labels with figures", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "House", "800000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await addHolding(page, "Mortgage", "-500000");
    await expect(page.getByTestId("holding")).toHaveCount(2);
    await goTo(page, "Overview");
    const assets = page.getByTestId("chart-label-assets");
    const netLabel = page.getByTestId("chart-label-net-worth");
    const debts = page.getByTestId("chart-label-debts");
    await expect(assets).toContainText("Assets");
    await expect(netLabel).toContainText("Net worth");
    await expect(debts).toContainText("Debts");
    expect(await figure(assets)).toBe("800000");
    expect(await figure(netLabel)).toBe("300000");
    expect(await figure(debts)).toBe("-500000");
    const dot = (await unionBox(page.getByTestId("chart-end-dot")))!;
    for (const label of [assets, netLabel, debts]) {
      const box = (await unionBox(label))!;
      expect(box.x).toBeGreaterThanOrEqual(dot.x + dot.width / 2);
    }
    const weight = (l: typeof netLabel) =>
      styleOf(l, ["font-weight"]).then((s) => Number(s["font-weight"]));
    expect(await weight(netLabel)).toBeGreaterThanOrEqual(600);
    expect(await weight(assets)).toBeLessThan(600);
    expect(await weight(debts)).toBeLessThan(600);
  });

  test("net-worth / Labels of the chart / Labels with equal figures", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await goTo(page, "Overview");
    const labels = ["assets", "net-worth", "debts"].map((n) =>
      page.getByTestId(`chart-label-${n}`),
    );
    expect(await figure(labels[0])).toBe("1000");
    expect(await figure(labels[1])).toBe("1000");
    const boxes = await Promise.all(labels.map((l) => unionBox(l)));
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        expect(overlaps(boxes[i]!, boxes[j]!), `labels ${i} and ${j}`).toBe(
          false,
        );
      }
    }
  });

  test("net-worth / Debts carry a minus / Debts with a minus", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "Mortgage", "-500000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await goTo(page, "Overview");
    expect(await figure(page.getByTestId("chart-label-debts"))).toBe("-500000");
    expect(
      norm(await page.getByTestId("chart-label-debts").innerText()),
    ).toMatch(/-500000/);
  });

  test("net-worth / Assets and debts on Over time / Debts below zero by name", async ({
    page,
  }) => {
    await bandsVault(page, [
      ["House", "800000"],
      ["Mortgage", "-500000"],
      ["Car loan", "-28000"],
    ]);
    await expect(chartBands(page, "asset")).toHaveCount(1);
    expect((await bandNames(page, "debt")).sort()).toEqual([
      "Car loan",
      "Mortgage",
    ]);
    const zero = (await unionBox(page.getByTestId("chart-zero-line")))!;
    const zeroY = centreY(zero);
    const asset = (await unionBox(chartBands(page, "asset")))!;
    const mortgage = (await unionBox(chartBands(page, "debt", "Mortgage")))!;
    const loan = (await unionBox(chartBands(page, "debt", "Car loan")))!;
    expect(asset.y + asset.height).toBeLessThanOrEqual(zeroY + 2);
    expect(mortgage.y).toBeGreaterThanOrEqual(zeroY - 2);
    expect(loan.y).toBeGreaterThanOrEqual(zeroY - 2);
    expect(mortgage.y).toBeLessThan(loan.y);
  });

  test("net-worth / Assets and debts on Over time / Debts are not subtracted from assets", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "House", "800000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await addHolding(page, "Mortgage", "-500000");
    await expect(page.getByTestId("holding")).toHaveCount(2);
    await defineDimensions(page, { Liquidity: ["Property"] });
    await fileHolding(page, "House", "Liquidity", "Property");
    await fileHolding(page, "Mortgage", "Liquidity", "Property");
    await openOverTime(page);
    await splitBy(page, "Liquidity");
    expect(await figure(chartLabel(page, "Property"))).toBe("800000");
    expect(await figure(chartLabel(page, "Mortgage"))).toBe("-500000");
    expect(await figure(page.getByTestId("chart-label-net-worth"))).toBe(
      "300000",
    );
  });

  test("net-worth / Assets and debts on Over time / Many debts combined", async ({
    page,
  }) => {
    await bandsVault(page, [
      ["Mortgage", "-500000"],
      ["Car loan", "-28000"],
      ["Card", "-3000"],
      ["Loan from a friend", "-1000"],
    ]);
    expect((await bandNames(page, "debt")).sort()).toEqual(
      ["Car loan", "Mortgage", "Other debts"].sort(),
    );
    expect(await figure(chartLabel(page, "Other debts"))).toBe("-4000");
    await expect(chartBands(page, "debt")).toHaveCount(3);
  });

  test("net-worth / Assets and debts on Over time / Three debts stay apart", async ({
    page,
  }) => {
    await bandsVault(page, [
      ["Mortgage", "-500000"],
      ["Car loan", "-28000"],
      ["Card", "-3000"],
    ]);
    expect((await bandNames(page, "debt")).sort()).toEqual(
      ["Car loan", "Card", "Mortgage"].sort(),
    );
    await expect(chartBands(page, "debt", "Other debts")).toHaveCount(0);
  });

  test("net-worth / Assets and debts on Over time / Net worth line across the bands", async ({
    page,
  }) => {
    await bandsVault(page, [
      ["House", "800000"],
      ["Mortgage", "-500000"],
    ]);
    const zeroY = centreY(
      (await unionBox(page.getByTestId("chart-zero-line")))!,
    );
    const asset = (await unionBox(chartBands(page, "asset")))!;
    const debt = (await unionBox(chartBands(page, "debt")))!;
    const net = (await unionBox(page.getByTestId("chart-net-line")))!;
    const netY = centreY(net);
    expect(await figure(page.getByTestId("chart-label-net-worth"))).toBe(
      "300000",
    );
    expect(netY).toBeGreaterThan(asset.y);
    expect(netY).toBeLessThan(debt.y + debt.height);
    // 300000 lies above zero, at 3/8 of the height of the asset band.
    expect(netY).toBeLessThan(zeroY);
    const expected = zeroY - ((zeroY - asset.y) * 300000) / 800000;
    expect(Math.abs(netY - expected)).toBeLessThanOrEqual(
      Math.max(4, 0.05 * (zeroY - asset.y)),
    );
  });

  test("net-worth / Assets and debts on Over time / Without debts on Over time", async ({
    page,
  }) => {
    await bandsVault(page, [["Savings", "1000"]]);
    await expect(chartBands(page, "asset")).toHaveCount(1);
    await expect(chartBands(page, "debt")).toHaveCount(0);
    const zeroY = centreY(
      (await unionBox(page.getByTestId("chart-zero-line")))!,
    );
    const asset = (await unionBox(chartBands(page, "asset")))!;
    expect(asset.y + asset.height).toBeLessThanOrEqual(zeroY + 2);
  });

  test("net-worth / Net worth only / Switch to net worth only", async ({
    page,
  }) => {
    await bandsVault(page, [
      ["House", "800000"],
      ["Mortgage", "-500000"],
    ]);
    await page
      .getByRole("button", { name: "Net worth only", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Net worth only", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByTestId("chart-net-line")).toBeVisible();
    await expect(page.getByTestId("chart-band")).toHaveCount(0);
  });

  test("net-worth / Net worth only / Scale fits the values", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await addHolding(page, "Savings", "100000", isoMonthsAgo(13));
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await recordValues(page, { Savings: "100500" });
    await openOverTime(page);
    await page
      .getByRole("button", { name: "Net worth only", exact: true })
      .click();
    const scale = page.getByTestId("chart-scale");
    await expect(scale.first()).toBeVisible();
    const numbers = (await scale.allInnerTexts())
      .map((t) => Number(cellFigure(t)))
      .filter((n) => !Number.isNaN(n));
    expect(numbers.length).toBeGreaterThanOrEqual(2);
    expect(Math.min(...numbers)).toBeGreaterThanOrEqual(99000);
    expect(Math.min(...numbers)).toBeLessThanOrEqual(100000);
    expect(Math.max(...numbers)).toBeGreaterThanOrEqual(100500);
    expect(Math.max(...numbers)).toBeLessThanOrEqual(101500);
  });

  test("net-worth / Net worth only / Assets and debts shown first", async ({
    page,
  }) => {
    await bandsVault(page, [["Savings", "1000"]]);
    await expect(
      page.getByRole("button", { name: "Assets and debts", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(
      page.getByRole("button", { name: "Net worth only", exact: true }),
    ).toHaveAttribute("aria-pressed", "false");
    await expect(page.getByTestId("chart-band").first()).toBeVisible();
  });

  test("net-worth / Labels of the chart on Over time / Labels with figures on Over time", async ({
    page,
  }) => {
    await bandsVault(page, [
      ["House", "800000"],
      ["Mortgage", "-500000"],
      ["Car loan", "-28000"],
    ]);
    const asset = chartLabels(page, "asset");
    await expect(asset).toHaveCount(1);
    expect(await figure(asset)).toBe("800000");
    expect(await figure(chartLabel(page, "Mortgage"))).toBe("-500000");
    expect(await figure(chartLabel(page, "Car loan"))).toBe("-28000");
    const net = page.getByTestId("chart-label-net-worth");
    await expect(net).toContainText("Net worth");
    expect(await figure(net)).toBe("272000");
    const weight = (l: Locator) =>
      styleOf(l, ["font-weight"]).then((s) => Number(s["font-weight"]));
    expect(await weight(net)).toBeGreaterThanOrEqual(600);
    expect(await weight(asset)).toBeLessThan(600);
    expect(await weight(chartLabel(page, "Mortgage"))).toBeLessThan(600);
    const chart = (await unionBox(page.getByTestId("chart")))!;
    for (const l of [asset, chartLabel(page, "Mortgage"), net]) {
      const box = (await unionBox(l))!;
      expect(box.x + box.width / 2).toBeGreaterThan(chart.x + chart.width / 2);
    }
  });

  test("net-worth / Labels of the chart on Over time / Labels do not overlap", async ({
    page,
  }) => {
    await createVault(page, { currency: "CHF" });
    await setupLiquidity(page, [
      { name: "Wallet", value: "100", category: "Cash" },
      { name: "Fund", value: "101", category: "Locked" },
      { name: "Card", value: "-1" },
    ]);
    await openOverTime(page);
    await splitBy(page, "Liquidity");
    const all = page.locator(
      '[data-testid="chart-label"], [data-testid="chart-label-net-worth"]',
    );
    await expect(all).toHaveCount(4);
    const boxes = await all.evaluateAll((els) =>
      els.map((e) => {
        const r = e.getBoundingClientRect();
        return { x: r.x, y: r.y, width: r.width, height: r.height };
      }),
    );
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        expect(overlaps(boxes[i], boxes[j]), `labels ${i} and ${j}`).toBe(
          false,
        );
      }
    }
  });

  test("net-worth / Reading a date / Pointing at a date", async ({ page }) => {
    await savings(page);
    await openOverTime(page);
    const chart = (await page.getByTestId("chart").boundingBox())!;
    const mark = (await unionBox(
      page.locator(
        `[data-testid="chart-mark"][data-date="${isoMonthsAgo(2)}"]`,
      ),
    ))!;
    await page.mouse.move(mark.x + mark.width / 2, chart.y + chart.height / 2);
    const readout = page.getByTestId("chart-readout");
    await expect(readout).toBeVisible();
    const text = await readout.innerText();
    expect(showsDate(text, isoMonthsAgo(2))).toBe(true);
    const figures = norm(
      text.replace(/\d{1,4}[-./]\d{1,2}[-./]\d{1,4}/g, ""),
    ).match(/1800/g);
    // The asset band and the net worth.
    expect(figures?.length ?? 0).toBeGreaterThanOrEqual(2);
  });

  test("net-worth / Chart leads to Over time / Open Over time by mouse", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await goTo(page, "Overview");
    await page.getByTestId("overview-chart").click();
    await expect(page).toHaveURL(/#\/over-time$/);
    await expect(
      menu(page).getByRole("link", { name: "Over time", exact: true }),
    ).toHaveAttribute("aria-current", "page");
    await expect(page.getByTestId("start-net-worth")).toBeVisible();
  });

  test("net-worth / Chart leads to Over time / Open Over time by keyboard", async ({
    page,
  }) => {
    await createVault(page);
    await addHolding(page, "Savings", "1000");
    await expect(page.getByTestId("holding")).toHaveCount(1);
    await goTo(page, "Overview");
    await page.getByTestId("overview-chart").focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#\/over-time$/);
    await expect(
      menu(page).getByRole("link", { name: "Over time", exact: true }),
    ).toHaveAttribute("aria-current", "page");
    await expect(page.getByTestId("start-net-worth")).toBeVisible();
  });
});
