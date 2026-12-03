import assert from "node:assert/strict";
import test from "node:test";
import { describeEvidenceImpact } from "./adr-evidence-view.mjs";

const access = {
  id: "archive-access",
  history: [
    { adr: "ADR-001", answers: { public: "all" }, evidence: "tests/retired.test.ts" },
    { adr: "ADR-010", answers: { public: "members" }, evidence: ["tests/access.test.ts", "tests/admin.test.ts"] },
  ],
};
const definitions = {
  "archive-access": { questions: { public: { question: "Who can read the archive?", options: { all: "Everyone", members: "Members" } } } },
};

test("reports the current expectation alongside the cited file a reviewer supplies", () => {
  assert.equal(
    describeEvidenceImpact(["tests/access.test.ts"], [access], definitions),
    ["ADR-010 · archive-access", "  Matching evidence  tests/access.test.ts", "  Who can read the archive? — Members"].join("\n"),
  );
});

test("includes every current rule citing a file and retains the heading of a guidance reference", () => {
  const secondRule = {
    id: "archive-writes",
    history: [{ adr: "ADR-012", answers: { public: "members" }, evidence: "tests/access.test.ts" }],
  };
  const ci = {
    id: "local-ci-readiness",
    history: [{ adr: "ADR-046", cases: { otherwise: "may-skip" }, evidence: "AGENTS.md#verification" }],
  };
  const vocab = {
    ...definitions,
    "archive-writes": definitions["archive-access"],
    "local-ci-readiness": { script: "ci:local", cases: { otherwise: { definition: "Other work" } }, outcomes: { "may-skip": "optional" } },
  };
  const impact = describeEvidenceImpact(["./tests/access.test.ts", "tests/access.test.ts", "AGENTS.md"], [access, secondRule, ci], vocab);
  assert.match(impact, /ADR-010 · archive-access/);
  assert.match(impact, /ADR-012 · archive-writes/);
  assert.equal(impact.match(/Matching evidence  tests\/access\.test\.ts/g)?.length, 2);
  assert.match(impact, /ADR-046 · local-ci-readiness\n  Matching evidence  AGENTS\.md#verification/);
  assert.match(impact, /Other work — optional\./);
});

test("shows uncited paths even in a mixed change and ignores evidence from previous revisions", () => {
  const paths = ["tests/admin.test.ts", "tests/retired.test.ts", "./documents/My notes.md"];
  const impact = describeEvidenceImpact(paths, [access], definitions);
  assert.match(impact, /Matching evidence  tests\/admin\.test\.ts/);
  assert.match(impact, /Files without current rule evidence\n  tests\/retired\.test\.ts\n  documents\/My notes\.md/);
  assert.doesNotMatch(impact, /ADR-001|Everyone/);
  assert.equal(
    describeEvidenceImpact(["./AGENTS.md#verification"], [], {}),
    "Files without current rule evidence\n  AGENTS.md#verification",
  );
});

test("requires a repository-relative file and rejects parent traversal", () => {
  for (const file of ["", "/", "../AGENTS.md", "docs/../AGENTS.md", ".", "docs/.", "docs/", "/tmp/outside.md"]) {
    assert.throws(() => describeEvidenceImpact([file], [], {}), /Expected a repository-relative file path/);
  }
  assert.throws(() => describeEvidenceImpact([], [], {}), /requires at least one/);
});
