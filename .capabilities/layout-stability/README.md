# Layout Stability

Check that a control stays under a user's finger while nearby content changes. A page can fit perfectly and still move the button someone is about to press.

This optional kit adds a [TypeScript helper](files/tests/layout-stability.ts) and [Playwright examples](files/src/layout-stability.e2e.ts) to your browser tests. It has no application runtime, server, screenshot baseline or reporting directory.

## When to use it

Good candidates include a settings sheet with descriptions of different lengths, search results arriving below a query field, scores changing width and a panel updating while someone scrolls. Use an ordinary interaction test when the control is supposed to move. Keep visual comparisons for changes in typography, color or appearance.

## Try it

Follow the [npm recipe](recipes/npm.md) to merge the [manifest](manifest.json) into your project. Run the [checks](checks.md) with a real application flow. Here is the pattern for a search that replaces the results inside an existing pane.

```ts
import { expect, test } from "@playwright/test";
import { assertFitsViewport, assertStable, captureLayout } from "../tests/layout-stability";

test("search controls stay put as results arrive", async ({ page }) => {
  await page.goto("/search");
  const targets = { query: "#query", close: "[data-close]", results: "#results" };
  const query = page.locator(targets.query);
  await query.fill("maple");
  const before = await captureLayout(page, targets);

  await query.press("Enter");
  await expect(page.locator("#results")).toContainText("Maple tree");
  const after = await captureLayout(page, targets);

  assertStable(before, after, { label: "Search results" });
  assertFitsViewport(after, { allowVerticalScroll: ["results"] });
});
```

Choose controls whose outer boxes should stay fixed. If the results pane should grow, measure only the controls above it for stability and check the pane's fit separately.

## What the checks measure

- `captureLayout(page, targets)` waits for fonts, then reads all rectangles in one browser task without focusing or scrolling. Each name maps to one CSS selector in the main document. Missing, ambiguous, visibility-hidden and zero-area matches fail.
- `assertStable(before, after, options)` compares x, y, width and height in CSS pixels. It reports names, axes, values and signed deltas. The default tolerance is 0.5 CSS pixels per axis. Use `{ tolerance: 0 }` for exact comparisons. Keep the viewport and target names the same for each pair.
- `assertFitsViewport(frame, options)` checks the viewport edges and each target's internal overflow. Supply `insets` in CSS pixels, for example `{ insets: { top: 59, bottom: 34 } }`. Only named `allowVerticalScroll` regions may overflow vertically. Horizontal overflow still fails.

Fit checks are strict by default. Some native controls report a one-pixel difference between their integer scroll and client dimensions. After confirming this in the target browser, use `{ overflowTolerance: 1 }` for that measurement. This leaves movement and viewport edges strict.

Take a new baseline per viewport, language and text size. Wait for a meaningful state change before measuring again. To catch a temporary jump, hold the response, measure the loading state and then release it. Two settled frames alone cannot detect movement that reversed between them.

These checks measure the layout viewport and element boxes. Test focus, clipping by ancestors, overlay obstruction, keyboard behavior and touch interactions separately. Insets are a test expectation. The helper does not change application CSS.
