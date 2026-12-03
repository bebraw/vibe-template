import assert from "node:assert/strict";
import test from "node:test";

import { findPolicyTerms } from "./adr-policy-terms.mjs";

const gateRule = "local-mutation-testing";
const ciRule = "local-ci-readiness";
const glossary = "specs/quality-gate/spec.md";
const recordsDir = "pilot/decisions";
const gateDefinition = {
  cases: {
    all: { script: "gate", definition: "Check every change.", retired: true },
    ordinary: { script: "gate", definition: "Check source changes." },
  },
  outcomes: { none: "skips mutation", full: "runs full mutation", incremental: "runs incremental mutation" },
};

test("active and retired scopes of a reused command have distinct meanings and explicit revisions in predecessor order", () => {
  const history = [
    { adr: "ADR-008", gates: { all: "full" } },
    { adr: "ADR-006", gates: { ordinary: "incremental" } },
    { adr: "ADR-002", gates: { ordinary: "none" } },
  ];
  const find = (query) => findPolicyTerms(query, { [gateRule]: gateDefinition }, [{ id: gateRule, history }], recordsDir, glossary);

  const [retired] = find("ALL");
  assert.equal(retired.qualifiedId, "rule:local-mutation-testing/all");
  assert.match(retired.description, /retired/i);
  assert.match(retired.description, /Check every change\./);
  assert.match(retired.description, /npm run gate/);
  assert.match(retired.description, /specs\/quality-gate\/spec.md/);
  assert.match(retired.description, /ADR-008.*full.*runs full mutation/);
  assert.doesNotMatch(retired.description, /ADR-006|ADR-002/);
  const [active] = find(" ordinary ");
  assert.deepEqual(find(active.qualifiedId), [active]);
  assert.match(active.description, /active/i);
  assert.match(active.description, /ADR-006.*incremental.*runs incremental mutation\n.*ADR-002.*none.*skips mutation/);
  assert.doesNotMatch(active.description, /Check every change|ADR-008/);
  assert.deepEqual(find("gate"), []);
});

test("questions and scoped answers resolve from the selected project vocabulary and only count exact answers to that question", () => {
  const project = "archive-access";
  const definitions = {
    [gateRule]: gateDefinition,
    [project]: {
      questions: {
        audience: { question: "Who can read the archive?", options: { all: "All visitors.", team: "Editors." } },
        authors: { question: "Who can write?", options: { all: "All authors." } },
      },
    },
    search: { questions: { all: { question: "Which records are indexed?", options: { none: "No records." } } } },
  };
  const history = [
    { adr: "ADR-008", answers: { audience: "all" } },
    { adr: "ADR-002", answers: { audience: "team", authors: "all" } },
  ];
  const find = (query) => findPolicyTerms(query, definitions, [{ id: project, history }], recordsDir, glossary);

  assert.deepEqual(
    find("all")
      .map(({ qualifiedId }) => qualifiedId)
      .sort(),
    ["rule:archive-access/audience/all", "rule:archive-access/authors/all", "rule:local-mutation-testing/all", "rule:search/all"],
  );
  const [answer] = find("rule:archive-access/audience/all");
  assert.match(answer.description, /Who can read the archive\?/);
  assert.match(answer.description, /All visitors\./);
  assert.match(answer.description, /pilot\/decisions\/project-rules.yaml/);
  assert.match(answer.description, /ADR-008 · all — All visitors\./);
  assert.doesNotMatch(answer.description, /ADR-002|All authors\./);
  const [question] = find("audience");
  assert.match(question.description, /ADR-008 · all — All visitors\.\n.*ADR-002 · team — Editors\./);
  const [unpublished] = find("rule:search/all");
  assert.match(unpublished.description, /Which records are indexed\?/);
  assert.match(unpublished.description, /none — No records\./);
  assert.match(unpublished.description, /No published revision explicitly uses this term/);
  assert.deepEqual(find("constructor"), []);
});

test("Local CI lookup separates explicit named conditions from the current fallback and exposes unused vocabulary", () => {
  const definition = {
    script: "ci:local",
    cases: {
      docs: { definition: "Documentation changes." },
      otherwise: { definition: "Any unmatched change." },
      builds: { definition: "Build changes." },
    },
    outcomes: { required: "requires Local CI", "may-skip": "may skip Local CI" },
  };
  const history = [
    { adr: "ADR-008", cases: { docs: "may-skip", otherwise: "required" } },
    { adr: "ADR-002", cases: { otherwise: "may-skip" } },
  ];
  const find = (query) => findPolicyTerms(query, { [ciRule]: definition }, [{ id: ciRule, history }], recordsDir, glossary)[0].description;

  const named = find("docs");
  assert.match(named, /Documentation changes\./);
  assert.match(named, /npm run ci:local/);
  assert.match(named, /ADR-008 · may-skip — may skip Local CI/);
  assert.match(named, /Current fallback.*ADR-002.*may-skip — may skip Local CI/);
  assert.doesNotMatch(named.split("Explicit rule revisions").at(-1), /ADR-002/);
  const fallback = find("otherwise");
  assert.match(fallback, /fallback when no named condition matches/i);
  assert.match(fallback, /ADR-008 · required — requires Local CI\n.*ADR-002 · may-skip — may skip Local CI/);
  assert.match(find("builds"), /No published revision explicitly uses this term/);
});

test("mutation outcomes report all explicitly selected gates and disambiguate a gate bearing the same ID", () => {
  const definitions = {
    [gateRule]: { ...gateDefinition, cases: { ...gateDefinition.cases, full: { script: "gate:deep", definition: "Check deeply." } } },
  };
  const history = [
    { adr: "ADR-008", gates: { all: "full", full: "full" } },
    { adr: "ADR-002", gates: { ordinary: "incremental", full: "full" } },
  ];
  const find = (query) => findPolicyTerms(query, definitions, [{ id: gateRule, history }], recordsDir, glossary);
  const matches = find("full").map(({ qualifiedId }) => qualifiedId);
  assert.deepEqual(matches.sort(), ["rule:local-mutation-testing/full", "rule:local-mutation-testing/outcomes/full"]);
  const [outcome] = find("rule:local-mutation-testing/outcomes/full");
  assert.match(outcome.description, /runs full mutation/);
  assert.match(outcome.description, /ADR-008 · all, full\n.*ADR-002 · full \(current revision\)/);
  assert.doesNotMatch(outcome.description, /ordinary/);
  assert.match(find("none")[0].description, /No published revision explicitly uses this term/);
});

test("readiness outcomes identify the fallback separately and count only explicit selections", () => {
  const definitions = {
    [ciRule]: {
      script: "ci:local",
      cases: { docs: { definition: "Docs." }, otherwise: { definition: "Other." } },
      outcomes: { required: "must run", "may-skip": "can skip" },
    },
  };
  const history = [
    { adr: "ADR-008", cases: { docs: "may-skip", otherwise: "required" } },
    { adr: "ADR-007", cases: { docs: "required", otherwise: "required" } },
    { adr: "ADR-002", cases: { otherwise: "may-skip" } },
  ];
  const [outcome] = findPolicyTerms("may-skip", definitions, [{ id: ciRule, history }], recordsDir, glossary);
  assert.equal(outcome.qualifiedId, "rule:local-ci-readiness/outcomes/may-skip");
  assert.match(outcome.description, /can skip/);
  assert.match(outcome.description, /ADR-008 · docs\n.*ADR-002 · otherwise \(fallback\)/);
  assert.doesNotMatch(outcome.description, /ADR-007/);
});

test("empty built-in defaults do not contribute outcomes to an unrelated project vocabulary", () => {
  const definitions = {
    [gateRule]: { cases: {}, outcomes: gateDefinition.outcomes },
    mode: { questions: { detail: { question: "How detailed?", options: { full: "Everything." } } } },
  };
  assert.deepEqual(
    findPolicyTerms("full", definitions, [], recordsDir, glossary).map(({ qualifiedId }) => qualifiedId),
    ["rule:mode/detail/full"],
  );
  assert.deepEqual(findPolicyTerms("rule:local-mutation-testing/outcomes/full", definitions, [], recordsDir, glossary), []);
});
