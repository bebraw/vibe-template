import assert from "node:assert/strict";
import test from "node:test";

import { renderPolicyHistory } from "./adr-policy-history-view.mjs";

test("shows mutation gate scopes in predecessor order and distinguishes skipping from an undeclared gate", () => {
  const rule = {
    id: "local-mutation-testing",
    history: [
      { adr: "ADR-008", source: "pilot/implemented/ADR-008-all.yaml", gates: { all: "full" } },
      {
        adr: "ADR-002",
        source: "pilot/implemented/ADR-002-source.yaml",
        gates: { source: "none", deep: "incremental" },
        evidence: "test/gates.test.mjs",
      },
    ],
  };
  const definition = {
    cases: {
      all: { script: "gate", definition: "All changes.", retired: true },
      source: { script: "gate", definition: "Source changes." },
      deep: { script: "gate:deep", definition: "Extended check." },
    },
    outcomes: { full: "runs full mutation testing", none: "skips mutation testing", incremental: "runs incremental mutation testing" },
  };

  const result = renderPolicyHistory(rule, definition);
  assert.match(
    result,
    /\[ADR-008\]\(pilot\/implemented\/ADR-008-all.yaml\) \| \[ADR-002\]\(pilot\/implemented\/ADR-002-source.yaml\) \(current\)/,
  );
  assert.ok(result.includes("| `npm run gate` · All changes. | Full | — |"));
  assert.ok(result.includes("| `npm run gate` · Source changes. | — | Skip |"));
  assert.ok(result.includes("| `npm run gate:deep` · Extended check. | — | Incremental |"));
  assert.ok(result.includes("A dash marks a gate scope with no declaration in that revision."));
  assert.ok(result.includes("[test/gates.test.mjs](test/gates.test.mjs)"));
});

test("places the fallback after named Local CI conditions and preserves the policy evidence fragment", () => {
  const rule = {
    id: "local-ci-readiness",
    history: [
      { adr: "ADR-001", source: "log/ADR-001-old.yaml", cases: { otherwise: "required" } },
      {
        adr: "ADR-002",
        source: "log/ADR-002-new.yaml",
        cases: { otherwise: "may-skip", workflow: "required" },
        evidence: "AGENTS.md#verification",
      },
    ],
  };
  const definition = {
    script: "ci:local",
    cases: { otherwise: { definition: "Other changes." }, workflow: { definition: "Workflow changes." } },
    outcomes: { required: "Local CI required", "may-skip": "Local CI optional" },
  };

  const result = renderPolicyHistory(rule, definition);
  assert.ok(result.includes("npm run ci:local"));
  assert.ok(result.includes("| Workflow changes. | — | Required |\n| Fallback · Other changes. | Required | Optional |"));
  assert.ok(result.includes("The fallback applies when no named condition matches."));
  assert.ok(result.includes("[AGENTS.md#verification](AGENTS.md#verification)"));
});

test("resolves project question and answer labels, including questions introduced later and evidence across suites", () => {
  const rule = {
    id: "archive-access",
    history: [
      { adr: "ADR-008", source: "log/ADR-008-old.yaml", answers: { public: "all" } },
      {
        adr: "ADR-002",
        source: "log/ADR-002-#(new).yaml",
        answers: { public: "members", private: "owner" },
        evidence: ["test/access.test.mjs", "test/archives.test.mjs"],
      },
    ],
  };
  const definition = {
    questions: {
      public: { question: "Who reads a public archive?", options: { all: "Anyone", members: "A <member>." } },
      private: { question: "Who | which team?", options: { owner: "Its owner" } },
    },
  };

  const result = renderPolicyHistory(rule, definition);
  assert.ok(result.includes("| Who reads a public archive? | Anyone | A &lt;member&gt;. |"));
  assert.ok(result.includes("| Who &#124; which team? | *No answer recorded* | Its owner |"));
  assert.ok(result.includes("[ADR-002](log/ADR-002-%23%28new%29.yaml) (current)"));
  assert.ok(result.includes("[test/access.test.mjs](test/access.test.mjs) · [test/archives.test.mjs](test/archives.test.mjs)"));
});
