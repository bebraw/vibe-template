import assert from "node:assert/strict";
import test from "node:test";
import { describeRelatedDecision } from "./adr-decision-view.mjs";

test("shows a replacement from the perspective of either decision, even when declared on only one", () => {
  const records = [
    { id: "ADR-007", title: "Keep manual screenshots", status: "superseded", supersededBy: ["ADR-020"] },
    { id: "ADR-020", title: "Use a local capture script", status: "implemented" },
  ];
  assert.equal(
    describeRelatedDecision(records, "ADR-020"),
    "ADR-020 · Use a local capture script [implemented]\n  Supersedes ADR-007 · Keep manual screenshots [superseded]",
  );
  assert.equal(
    describeRelatedDecision(records, "ADR-007"),
    "ADR-007 · Keep manual screenshots [superseded]\n  Superseded by ADR-020 · Use a local capture script [implemented]",
  );
});

test("keeps every distinct relationship label and counts reciprocal declarations once", () => {
  const records = [
    { id: "ADR-1000", title: "Narrow the deep gate", status: "accepted", partiallySupersedes: ["ADR-002"] },
    { id: "ADR-099", title: "Move the baseline", status: "implemented", supersedes: ["ADR-002"], amends: ["ADR-002"] },
    { id: "ADR-002", title: "Add the gate", status: "superseded", supersededBy: ["ADR-099"] },
  ];
  assert.equal(
    describeRelatedDecision(records, "ADR-002"),
    [
      "ADR-002 · Add the gate [superseded]",
      "  Amended by ADR-099 · Move the baseline [implemented]",
      "  Superseded by ADR-099 · Move the baseline [implemented]",
      "  Partially superseded by ADR-1000 · Narrow the deep gate [accepted]",
    ].join("\n"),
  );
  assert.match(describeRelatedDecision(records, "ADR-099"), /  Amends ADR-002/);
  assert.match(describeRelatedDecision(records, "ADR-1000"), /  Partially supersedes ADR-002/);
});

test("reports an isolated decision without treating a prose reference as a relationship", () => {
  const records = [
    { id: "ADR-001", title: "Use a queue", status: "implemented" },
    { id: "ADR-002", title: "Add retries", status: "proposed", context: "ADR-001 selected the queue." },
  ];
  assert.equal(describeRelatedDecision(records, "ADR-001"), "ADR-001 · Use a queue [implemented]\n  No declared relationships.");
});

test("identifies a missing decision", () => {
  assert.throws(() => describeRelatedDecision([], "ADR-404"), { message: "Unknown ADR: ADR-404" });
});
