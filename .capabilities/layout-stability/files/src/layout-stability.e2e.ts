import { expect, test } from "@playwright/test";
import { assertFitsViewport, assertStable, captureLayout } from "../tests/layout-stability";

// Keep the action and its readiness assertion in the application test.
for (const viewport of [
  { width: 430, height: 745 },
  { width: 768, height: 954 },
]) {
  test(`switching descriptions and scrolling results at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.setContent(`
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <style>
        section { position: fixed; inset: auto 16px 34px; display: grid; gap: 12px; }
        .hints { display: grid; }
        .hints span { grid-area: 1 / 1; }
        section:has(#short:checked) .long, section:has(#long:checked) .short { visibility: hidden; }
        #results { height: 80px; overflow: auto; }
        #results p { height: 200px; }
      </style>
      <section>
        <select aria-label="Delivery"><option id="short">Pickup</option><option id="long">Courier</option></select>
        <div class="hints"><span class="short">Ready today.</span>
          <span class="long">Delivered on the next working day.<br>Someone must sign for the package.</span>
        </div>
        <div id="results"><p>Delivery locations</p><p>More locations</p></div>
        <button>Continue</button>
      </section>
    `);
    const targets = { delivery: "select", results: "#results", next: "button" };
    const fit = { insets: { bottom: 34 }, allowVerticalScroll: ["results"] };
    const initial = await captureLayout(page, targets);
    assertFitsViewport(initial, fit);

    await page.getByLabel("Delivery").selectOption({ label: "Courier" });
    await expect(page.locator(".long")).toBeVisible();
    const changed = await captureLayout(page, targets);
    assertStable(initial, changed, { label: "Courier" });
    assertFitsViewport(changed, fit);

    const offset = await page.locator("#results").evaluate((region) => {
      region.scrollTop = region.scrollHeight;
      return region.scrollTop;
    });
    expect(offset).toBeGreaterThan(0);
    assertStable(initial, await captureLayout(page, targets), { label: "Scroll results" });
  });
}

test("reports the control, axis and CSS pixel change even when the page still fits", async ({ page }) => {
  await page.setContent('<button style="width: 100px">Save</button>');
  const targets = { save: "button" };
  const initial = await captureLayout(page, targets);
  await page.locator("button").evaluate((button) => {
    button.style.transform = "translateY(-19px)";
  });
  const shifted = await captureLayout(page, targets);
  expect(() => assertStable(initial, shifted, { label: "long option" })).toThrow(/long option.*save\.y.*-19px/s);
});

test("checks fit separately from movement and permits only deliberate scrolling", async ({ page }) => {
  await page.setContent("<style>div{height:60px;width:50px;overflow:auto}p{margin:0;height:100px}</style><div><p></p></div>");
  const capture = () => captureLayout(page, { panel: "div" });
  const initial = await capture();
  expect(() => assertFitsViewport(initial)).toThrow(/panel.*vertical/);
  const fit = { allowVerticalScroll: ["panel"] };
  assertFitsViewport(initial, fit);
  expect(() => assertFitsViewport(initial, { ...fit, insets: { top: 16 } })).toThrow(/panel.*top/);
  await page.locator("p").evaluate((item) => {
    item.style.width = "70px";
  });
  const wider = await capture();
  assertStable(initial, wider);
  expect(() => assertFitsViewport(wider, fit)).toThrow(/panel.*horizontal/);
});

test("a one-pixel scroll allowance never masks a change to the outer box", async ({ page }) => {
  await page.setContent('<div style="width: 80px; overflow: hidden"><p style="width: 81px">Text</p></div>');
  const capture = () => captureLayout(page, { panel: "div" });
  const initial = await capture();
  expect(() => assertFitsViewport(initial)).toThrow(/1px horizontal overflow/);
  assertFitsViewport(initial, { overflowTolerance: 1 });
  await page.locator("div").evaluate((panel) => {
    panel.style.width = "81px";
  });
  const wider = await capture();
  expect(() => assertStable(initial, wider)).toThrow(/panel\.width.*\+1px/);
});

test("rejects ambiguous targets, collapsed controls and mismatched baselines", async ({ page }) => {
  await page.setContent("<button>One</button><button hidden>Two</button>");
  await expect(captureLayout(page, {})).rejects.toThrow(/at least one/);
  await expect(captureLayout(page, { save: "#missing" })).rejects.toThrow(/save.*found 0/);
  await expect(captureLayout(page, { save: "button" })).rejects.toThrow(/save.*found 2/);
  await expect(captureLayout(page, { save: "[hidden]" })).rejects.toThrow(/save.*hidden/);
  const frame = await captureLayout(page, { save: "button:first-child" });
  const renamed = await captureLayout(page, { next: "button:first-child" });
  expect(() => assertStable(frame, renamed)).toThrow(/target set/);
  await page.setViewportSize({ width: 357, height: 600 });
  const resized = await captureLayout(page, { save: "button:first-child" });
  expect(() => assertStable(frame, resized)).toThrow(/viewport changed/);
});

test("compares fractional changes without rounding individual measurements", async ({ page }) => {
  await page.setContent('<button style="width: 100px; height:40px">More</button>');
  const capture = () => captureLayout(page, { more: "button" });
  const initial = await capture();
  await page.locator("button").evaluate((button) => {
    button.style.width = "100.5px";
  });
  const changed = await capture();
  assertStable(initial, changed);
  expect(() => assertStable(initial, changed, { tolerance: 0 })).toThrow(/more\.width.*\+0.5px/);
  expect(() => assertStable(initial, changed, { tolerance: NaN })).toThrow(/finite/);
});
