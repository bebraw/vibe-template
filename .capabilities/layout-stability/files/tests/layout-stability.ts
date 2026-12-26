import type { Page } from "@playwright/test";

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
  overflowX: number;
  overflowY: number;
}

export interface LayoutFrame {
  viewport: { width: number; height: number };
  boxes: Record<string, Box>;
}

type Targets = Readonly<Record<string, string>>;

// Capture all targets in one browser task without focusing or scrolling them.
// The caller waits for the application state that should be measured.
export async function captureLayout(page: Page, targets: Targets): Promise<LayoutFrame> {
  const entries = Object.entries(targets);
  if (!entries.length) throw new Error("Specify at least one layout target.");
  return page.evaluate(async (selectors) => {
    await document.fonts.ready;
    const boxes = selectors.map(([name, selector]) => {
      const matches = document.querySelectorAll(selector);
      const element = matches.item(0);
      if (matches.length !== 1 || !element) {
        throw new Error(`${name}: expected one match for ${selector}, found ${matches.length}`);
      }
      const { x, y, width, height } = element.getBoundingClientRect();
      if (!width || !height || getComputedStyle(element).visibility !== "visible") {
        throw new Error(`${name}: ${selector} is hidden or has no area`);
      }
      const overflowX = element.scrollWidth - element.clientWidth;
      const overflowY = element.scrollHeight - element.clientHeight;
      return [name, { x, y, width, height, overflowX, overflowY }] as const;
    });
    return { viewport: { width: innerWidth, height: innerHeight }, boxes: Object.fromEntries(boxes) };
  }, entries);
}

interface StabilityOptions {
  label?: string;
  tolerance?: number;
}

export function assertStable(before: LayoutFrame, after: LayoutFrame, { label = "Layout", tolerance = 0.5 }: StabilityOptions = {}): void {
  if (!Number.isFinite(tolerance) || tolerance < 0) throw new Error("Tolerance must be finite and non-negative.");
  const { width, height } = before.viewport;
  const context = `${label} (${width}×${height})`;
  if (width !== after.viewport.width || height !== after.viewport.height) {
    throw new Error(`${context}: viewport changed. Capture a new baseline after resizing.`);
  }
  const changes: string[] = [];
  for (const name of new Set([...Object.keys(before.boxes), ...Object.keys(after.boxes)])) {
    const start = before.boxes[name];
    const end = after.boxes[name];
    if (!start || !end || !Object.hasOwn(before.boxes, name) || !Object.hasOwn(after.boxes, name)) {
      throw new Error(`${context}: target set changed at ${name}`);
    }
    for (const axis of ["x", "y", "width", "height"] as const) {
      const delta = end[axis] - start[axis];
      if (Math.abs(delta) > tolerance) {
        changes.push(`${name}.${axis} ${start[axis]} → ${end[axis]} (${delta > 0 ? "+" : ""}${delta}px)`);
      }
    }
  }
  if (changes.length) throw new Error(`${context}: movement exceeded ${tolerance}px\n${changes.join("\n")}`);
}

interface FitOptions {
  insets?: Partial<Record<"top" | "right" | "bottom" | "left", number>>;
  allowVerticalScroll?: readonly string[];
  overflowTolerance?: number;
}

// Fit is optional. Off-screen controls in a long form can still be stable.
export function assertFitsViewport(
  frame: LayoutFrame,
  { insets = {}, allowVerticalScroll = [], overflowTolerance = 0 }: FitOptions = {},
): void {
  if (!Number.isFinite(overflowTolerance) || overflowTolerance < 0) throw new Error("Overflow tolerance must be finite and non-negative.");
  const { top = 0, right = 0, bottom = 0, left = 0 } = insets;
  if ([top, right, bottom, left].some((value) => !Number.isFinite(value) || value < 0)) {
    throw new Error("Insets must be finite and non-negative.");
  }
  const { width, height } = frame.viewport;
  const issues: string[] = [];
  for (const [name, box] of Object.entries(frame.boxes)) {
    if (box.x < left) issues.push(`${name} crosses the left edge`);
    if (box.y < top) issues.push(`${name} crosses the top edge`);
    if (box.x + box.width > width - right) issues.push(`${name} crosses the right edge`);
    if (box.y + box.height > height - bottom) issues.push(`${name} crosses the bottom edge`);
    if (box.overflowX > overflowTolerance) issues.push(`${name} has ${box.overflowX}px horizontal overflow`);
    if (box.overflowY > overflowTolerance && !allowVerticalScroll.includes(name))
      issues.push(`${name} has ${box.overflowY}px vertical overflow`);
  }
  if (issues.length) throw new Error(`Layout does not fit ${width}×${height}\n${issues.join("\n")}`);
}
