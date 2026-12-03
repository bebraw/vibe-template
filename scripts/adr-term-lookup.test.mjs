import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { stringify } from "yaml";

const cli = fileURLToPath(new URL("./adr-rules.mjs", import.meta.url));
const catalog = {
  "local-ci": { label: "Local CI", aliases: ["Agent CI"], definition: "Execute the repository workflow locally." },
};

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), "adr-terms-"));
  t.after(() => rmSync(root, { force: true, recursive: true }));
  function write(path, content) {
    const target = join(root, path);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, content);
  }
  function spec(domain, frontmatter) {
    write(`specs/${domain}/spec.md`, `---\n${stringify(frontmatter)}---\n\n# Specification\n`);
  }
  function record(id, title, prose = {}, log = "docs/adrs") {
    write(
      `${log}/implemented/${id}-decision.yaml`,
      stringify({ adrSchema: 1, id, date: "2026-03-01", status: "implemented", title, context: "Fixture.", decision: "Adopt.", ...prose }),
    );
  }
  function run(...args) {
    return spawnSync(process.execPath, [cli, ...args], { cwd: root, encoding: "utf8" });
  }
  return { write, spec, record, run };
}

test("the current name, historical alias, and ID find the same definition and exact name mentions", (t) => {
  const { write, spec, record, run } = fixture(t);
  spec("build", { concepts: catalog });
  write("specs/plain/spec.md", "# Plain specification\n");
  spec("unrelated", { version: 3 });
  record("ADR-002", "Move the command", { extraSections: [{ heading: "Migration", body: "Run Local\nCI. Local CI is available." }] });
  record("ADR-001", "Use Agent CI");
  record("ADR-003", "Agent Cinder", { context: "Sublocal CI and local CIs are different.", trigger: "First use of a subagent CI." });
  const byAlias = run("--term", "AGENT ci");
  assert.equal(byAlias.status, 0, byAlias.stderr);
  assert.equal(byAlias.stdout, run("--term", "Local CI").stdout);
  assert.equal(byAlias.stdout, run("--term", "local-ci").stdout);
  assert.match(byAlias.stdout, /local-ci/);
  assert.match(byAlias.stdout, /Execute the repository workflow locally\./);
  assert.match(byAlias.stdout, /specs\/build\/spec\.md/);
  assert.match(byAlias.stdout, /ADR-001 .*Use Agent CI/);
  assert.match(byAlias.stdout, /ADR-002 .*Move the command/);
  assert.doesNotMatch(byAlias.stdout, /ADR-003/);
  assert.equal(byAlias.stdout.split("\n").filter((line) => line.includes("ADR-002")).length, 1);
});

test("the glossary reports a definition even before a decision mentions it", (t) => {
  const { spec, record, run } = fixture(t);
  spec("build", { concepts: { build: { label: "C++", definition: "A programming language." } } });
  record("ADR-001", "C compiler");
  const result = run("--term", "c++");
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /No matching ADRs/);
  record("ADR-002", "Use C++");
  assert.match(run("--term", "build").stdout, /ADR-002 .*Use C\+\+/);
  const unknown = run("--term", "compiler");
  assert.equal(unknown.status, 1);
  assert.match(unknown.stderr, /Unknown term: compiler/);
});

test("a name cannot resolve to two concepts across feature specs", (t) => {
  const { spec, record, run } = fixture(t);
  record("ADR-001", "Use Agent CI");
  spec("build", { concepts: catalog });
  spec("tools", { concepts: { runner: { label: "Another runner", definition: "A different tool.", aliases: ["agent ci"] } } });
  const result = run("--check");
  assert.equal(result.status, 1);
  assert.match(result.stderr, /agent ci/i);
  assert.match(result.stderr, /specs\/build\/spec\.md/);
  assert.match(result.stderr, /specs\/tools\/spec\.md/);
});

test("a feature's broken vocabulary is rejected even when the log only contains ordinary decisions", (t) => {
  const { spec, record, run } = fixture(t);
  record("ADR-001", "An ordinary decision");
  spec("build", { concepts: { "local-ci": { label: "Local CI" } } });
  const result = run("--write-index");
  assert.equal(result.status, 1);
  assert.match(result.stderr, /specs\/build\/spec\.md: concepts:.*definition/);
});

test("specs opt into the glossary independently of unrelated metadata and Markdown rules", (t) => {
  const { write, record, run } = fixture(t);
  record("ADR-001", "Use Agent CI");
  write("specs/unrelated/spec.md", "---\nprimary: &name Metadata\nsecondary: *name\n---\n# Notes\n");
  write("specs/custom/spec.md", "---\nnot-yaml: [unclosed\n---\n# Notes\n");
  write("specs/plain/spec.md", "---\nHere are two [Markdown](links).\n---\n# Notes\n");
  write("specs/notes/spec.md", "---\nA plain Markdown file.\n");
  write("specs/build/spec.md", `---\nprimary: &name Metadata\nsecondary: *name\n${stringify({ concepts: catalog })}---\n# Build\n`);
  const valid = run("--check");
  assert.equal(valid.status, 0, valid.stderr);
  assert.match(run("--term", "Agent CI").stdout, /Execute the repository workflow/);
});

test("an unclosed vocabulary block identifies the participating spec", (t) => {
  const { write, record, run } = fixture(t);
  record("ADR-001", "Use Agent CI");
  write("specs/build/spec.md", `---\n${stringify({ concepts: catalog })}\n# Build\n`);
  const invalid = run("--write-index");
  assert.equal(invalid.status, 1);
  assert.match(invalid.stderr, /specs\/build\/spec\.md: unterminated.*frontmatter/);
  write("specs/build/spec.md", "---\nconcepts: [unclosed\n---\n# Build\n");
  const malformed = run("--check");
  assert.equal(malformed.status, 1);
  assert.match(malformed.stderr, /specs\/build\/spec\.md: concepts:/);
});

test("aliases must distinguish spellings after case and whitespace normalization", (t) => {
  const { spec, record, run } = fixture(t);
  record("ADR-001", "Use Agent CI");
  spec("build", { concepts: { abc: { label: "ABC", aliases: [" ABC "], definition: "A sample." } } });
  const invalid = run("--check");
  assert.equal(invalid.status, 1);
  assert.match(invalid.stderr, /duplicate.*(?:label|alias).*abc/i);
});

test("a sourced alias identifies the canonical decision even when a pilot reuses its ID", (t) => {
  const { write, spec, record, run } = fixture(t);
  spec("build", {
    concepts: { "local-ci": { ...catalog["local-ci"], aliases: [{ name: "Agent CI", source: "ADR-053" }, "Workflow runner"] } },
  });
  record("ADR-053", "Adopt the new runner name", { date: "2026-08-17" });
  write("docs/adrs/implemented/ADR-015-legacy.md", "# An unrelated legacy decision\n");
  record("ADR-053", "A different pilot decision", {}, "pilot");
  record("ADR-002", "Use the workflow runner", {}, "pilot");
  const lookup = run("--records", "pilot", "--term", "Agent CI");
  assert.equal(lookup.status, 0, lookup.stderr);
  assert.equal(lookup.stdout, run("--records", "pilot", "--term", "concept:local-ci").stdout);
  assert.equal(run("--records", "pilot", "--check").status, 0);
  const [definition, mentions] = lookup.stdout.split("Name mentions in ADR titles and prose");
  assert.match(definition, /Agent CI[^\n]*ADR-053[^\n]*Adopt the new runner name[^\n]*2026-08-17/);
  assert.match(definition, /Workflow runner/);
  assert.doesNotMatch(lookup.stdout, /A different pilot decision/);
  assert.match(mentions, /ADR-002.*Use the workflow runner/);
  assert.doesNotMatch(mentions, /ADR-053/);
});

test("validation and index refresh catch missing canonical alias decisions even when the pilot has the same ID", (t) => {
  const { spec, record, run } = fixture(t);
  spec("build", { concepts: { "local-ci": { ...catalog["local-ci"], aliases: [{ name: "Agent CI", source: "ADR-053" }] } } });
  record("ADR-053", "An unrelated pilot decision", {}, "pilot");
  for (const command of ["--term", "--check", "--write-index"]) {
    const args = command === "--term" ? [command, "Agent CI"] : [command];
    const checked = run("--records", "pilot", ...args);
    assert.equal(checked.status, 1);
    assert.match(checked.stderr, /specs\/build\/spec\.md.*Agent CI.*ADR-053.*docs\/adrs/);
  }
});

test("an ordinary log can look up a declared gate from flow-style spec frontmatter without package metadata", (t) => {
  const { write, record, run } = fixture(t);
  record("ADR-001", "An ordinary decision");
  write(
    "specs/quality-gate/spec.md",
    '---\n{gateTerms: {old: {script: verify, definition: "Historical full check.", retired: true}}}\n---\n# Quality gate\n',
  );
  const result = run("--term", "rule:local-mutation-testing/old");
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Historical full check\./);
});

test("a qualified name selects one meaning when a feature concept shares a policy term ID", (t) => {
  const { spec, record, run } = fixture(t);
  record("ADR-001", "Use an old spelling");
  spec("quality-gate", {
    concepts: { old: { label: "Old spelling", definition: "Historical product name.", aliases: ["rule:local-mutation-testing/old"] } },
    gateTerms: { old: { script: "verify", definition: "Historical gate policy.", retired: true } },
  });
  const ambiguous = run("--term", "old");
  assert.equal(ambiguous.status, 1);
  assert.match(ambiguous.stderr, /Ambiguous term: old/);
  assert.match(ambiguous.stderr, /concept:old/);
  assert.match(ambiguous.stderr, /rule:local-mutation-testing\/old/);
  assert.match(run("--term", "concept:old").stdout, /Historical product name\./);
  assert.match(run("--term", "rule:local-mutation-testing/old").stdout, /Historical gate policy\./);
});
