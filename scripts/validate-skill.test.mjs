import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const cli = fileURLToPath(new URL("./validate-skill.mjs", import.meta.url));
function validate(content) {
  const dir = mkdtempSync(join(tmpdir(), "validate-skill-"));
  try {
    if (content !== null) writeFileSync(join(dir, "SKILL.md"), content);
    return spawnSync(process.execPath, [cli, dir], { encoding: "utf8" });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
const skill = (header = "name: example-skill\ndescription: Useful guidance", body = "# Instructions") => `---\n${header}\n---\n${body}\n`;

test("accepts a skill with folded YAML and nested metadata", () => {
  const result = validate(
    skill("name: example-skill\ndescription: >-\n  Useful guidance\n  across lines\nmetadata:\n  short-description: Example"),
  );
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Skill is valid/);
});

for (const [label, content, message] of [
  ["missing file", null, /ENOENT/],
  ["missing frontmatter", "# Instructions", /frontmatter/],
  ["invalid delimiter", "---\nname: example\n---oops", /frontmatter/],
  ["malformed YAML", skill("name: ["), /Invalid YAML/],
  ["duplicate keys", skill("name: one\nname: two\ndescription: Example"), /Invalid YAML/],
  ["unsupported tag", skill("name: !custom example\ndescription: Example"), /Invalid YAML/],
  ["sequence root", skill("- name\n- description"), /dictionary/],
  ["empty root", skill(""), /dictionary/],
  ["unknown property", skill("name: example\ndescription: Example\nextra: true"), /Unexpected/],
  ["missing name", skill("description: Example"), /Missing name/],
  ["missing description", skill("name: example"), /Missing description/],
  ["numeric name", skill("name: 42\ndescription: Example"), /name must be a string/],
  ["YAML 1.1 boolean", skill("name: yes\ndescription: Example"), /name must be a string/],
  ["description object", skill("name: example\ndescription: {}"), /description must be a string/],
  ["invalid name", skill("name: bad--name\ndescription: Example"), /hyphen-case/],
  ["long name", skill(`name: ${"a".repeat(65)}\ndescription: Example`), /64/],
  ["long description", skill(`name: example\ndescription: ${"a".repeat(1025)}`), /1024/],
  ["description markup", skill("name: example\ndescription: Use <tag>"), /angle brackets/],
  ["description scaffold", skill('name: example\ndescription: "[TODO: explain]"'), /unfinished TODO/],
  ["body scaffold", skill(undefined, "[TODO: explain]"), /unfinished TODO/],
  ["scaffold after fence", skill(undefined, "```\nexample\n```\n[TODO: explain]"), /unfinished TODO/],
]) {
  test(`rejects ${label}`, () => {
    const result = validate(content);
    assert.equal(result.status, 1);
    assert.match(result.stderr, message);
  });
}

for (const body of [
  "```md\n[TODO: example]\n```",
  "~~~~\n```\n[TODO: example]\n~~~\n[TODO: still example]\n~~~~",
  "- ```md\n  [TODO: example]\n  ```",
  "Mention [TODO: example] in prose.",
]) {
  test(`allows illustrative placeholders: ${JSON.stringify(body)}`, () => {
    assert.equal(validate(skill(undefined, body)).status, 0);
  });
}

test("accepts CRLF and a closing delimiter at EOF", () => {
  assert.equal(validate(skill().replaceAll("\n", "\r\n")).status, 0);
  assert.equal(validate("---\nname: example\ndescription: Example\n---").status, 0);
});

test("reports usage for missing or excess arguments", () => {
  for (const args of [[], ["one", "two"]]) {
    const result = spawnSync(process.execPath, [cli, ...args], { encoding: "utf8" });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Usage:/);
  }
});

function repository(t) {
  const cwd = mkdtempSync(join(tmpdir(), "validate-skill-repo-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const write = (path, value) => {
    mkdirSync(join(cwd, dirname(path)), { recursive: true });
    writeFileSync(join(cwd, path), value);
  };
  write(".codex/skills/wrangler/SKILL.md", skill());
  write(".github/skills/wrangler/SKILL.md", skill());
  write("README.md", "## Agent Skills\n\n- [Wrangler](.codex/skills/wrangler/SKILL.md)\n");
  return { cwd, write, check: () => spawnSync(process.execPath, [cli, "--repo"], { cwd, encoding: "utf8" }) };
}

test("checks the retained repository skills against the README catalog", (t) => {
  const { check, write } = repository(t);
  const valid = check();
  assert.equal(valid.status, 0, valid.stderr);
  write(
    "README.md",
    "## Agent Skills\n\n`[Wrangler](.codex/skills/wrangler/SKILL.md)`\n\n## Other\n\n[Wrangler](.codex/skills/wrangler/SKILL.md)",
  );
  const missing = check();
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /README\.md.*wrangler/);
});

test("rejects a stale catalog destination after a skill is pruned", (t) => {
  const { check, write } = repository(t);
  write("README.md", "## Agent Skills\n\n[Wrangler](.codex/skills/wrangler/SKILL.md) and [old](.codex/skills/old/SKILL.md)");
  const result = check();
  assert.equal(result.status, 1);
  assert.match(result.stderr, /README\.md.*old\/SKILL\.md/);
});

test("rejects a catalog entry that names a different skill than its link destination", (t) => {
  const { check, write } = repository(t);
  write(".codex/skills/example/SKILL.md", skill());
  write("README.md", "## Agent Skills\n\n[`$wrangler`](.codex/skills/example/SKILL.md) and [`$example`](.codex/skills/wrangler/SKILL.md)");
  const result = check();
  assert.equal(result.status, 1);
  assert.match(result.stderr, /README\.md.*\$wrangler.*example/);
});

test("checks each designated GitHub entry point and allows pruning the skill with its mirror", (t) => {
  const { check, cwd, write } = repository(t);
  const mirror = ".github/skills/wrangler/SKILL.md";
  write(mirror, skill(undefined, "Changed elsewhere"));
  const drift = check();
  assert.equal(drift.status, 1);
  assert.ok(drift.stderr.includes(mirror), drift.stderr);

  rmSync(join(cwd, ".github"), { recursive: true });
  const missing = check();
  assert.equal(missing.status, 1);
  assert.ok(missing.stderr.includes(mirror), missing.stderr);

  rmSync(join(cwd, ".codex"), { recursive: true });
  write("README.md", "# Project\n");
  const pruned = check();
  assert.equal(pruned.status, 0, pruned.stderr);
});

test("validates the standalone Local CI kit without installing the skill", (t) => {
  const { check, write } = repository(t);
  const kit = ".capabilities/local-ci";
  const target = ".codex/skills/local-ci/SKILL.md";
  const source = `files/${target}`;
  write(`${kit}/manifest.json`, JSON.stringify({ files: [{ source, target }] }));
  write(`${kit}/${source}`, "---\nname: local-ci\ndescription: Replay GitHub workflows locally.\n---\n# Local CI\n");
  const valid = check();
  assert.equal(valid.status, 0, valid.stderr);
  write(`${kit}/${source}`, "missing frontmatter");
  assert.equal(check().status, 1);
});

test("checks the shipped files declared by a retained skill kit, including its licenses", (t) => {
  const { check, write } = repository(t);
  const kit = ".capabilities/engineering-quality-skills";
  const target = ".codex/skills/debug/LICENSE";
  const source = "files/.codex/skills/debug/LICENSE";
  write(`${kit}/manifest.json`, JSON.stringify({ files: [{ source, target }] }));
  write(target, "canonical license");
  write(`${kit}/${source}`, "changed license");
  const drift = check();
  assert.equal(drift.status, 1);
  assert.ok(drift.stderr.includes(`${kit}/${source}`), drift.stderr);
  write(`${kit}/${source}`, "canonical license");
  const valid = check();
  assert.equal(valid.status, 0, valid.stderr);
});

test("refuses manifest paths that escape the canonical skills or kit directory", (t) => {
  const { check, write } = repository(t);
  const kit = ".capabilities/engineering-quality-skills";
  const target = ".codex/skills/debug/LICENSE";
  const source = "files/.codex/skills/debug/LICENSE";
  for (const path of [target, `${kit}/${source}`, "unrelated.txt"]) write(path, "same bytes");
  for (const entry of [
    { target, source: "../../unrelated.txt" },
    { target: ".codex/skills/../../unrelated.txt", source },
  ]) {
    write(`${kit}/manifest.json`, JSON.stringify({ files: [entry] }));
    const result = check();
    assert.equal(result.status, 1);
    assert.match(result.stderr, /outside/);
  }
});
