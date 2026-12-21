import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { classifyCommitRange, isNonRuntimeFile, shouldRunExpensiveCi } from "./classify-expensive-ci.mjs";

test("a move into docs still counts the runtime path it removed", (t) => {
  const cwd = mkdtempSync(join(tmpdir(), "ci-move-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (...args) => execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
  git("init", "--quiet");
  git("config", "diff.renames", "true");
  const snapshot = () => {
    git("add", "-A");
    git("-c", "user.name=Test", "-c", "user.email=test@example.org", "commit", "--no-gpg-sign", "-qm", "snapshot");
    return git("rev-parse", "HEAD");
  };
  mkdirSync(join(cwd, "src"));
  mkdirSync(join(cwd, "docs"));
  writeFileSync(join(cwd, "src/example.ts"), "export const example = 1;");
  const original = snapshot();
  renameSync(join(cwd, "src/example.ts"), join(cwd, "docs/example.ts"));
  const moved = snapshot();
  assert.equal(classifyCommitRange(original, moved, cwd), true);
  renameSync(join(cwd, "docs/example.ts"), join(cwd, "docs/renamed.ts"));
  assert.equal(classifyCommitRange(moved, snapshot(), cwd), false);
});

test("skips expensive CI for known non-runtime files", () => {
  const files = [
    "README.md",
    ".prettierignore",
    "docs/development.md",
    "specs/quality-gate/spec.md",
    ".codex/skills/local-ci/SKILL.md",
    ".github/skills/example/SKILL.md",
    ".template/updates/example/README.md",
  ];

  assert.equal(shouldRunExpensiveCi(files), false);
});

test("runs expensive CI when any file may affect runtime verification", () => {
  assert.equal(shouldRunExpensiveCi(["docs/development.md", "src/worker.ts"]), true);
  assert.equal(shouldRunExpensiveCi(["package.json"]), true);
  assert.equal(shouldRunExpensiveCi([".github/workflows/ci.yml"]), true);
});

test("runs expensive CI when no reliable change set is available", () => {
  assert.equal(shouldRunExpensiveCi([]), true);
});

test("treats unknown paths conservatively", () => {
  assert.equal(isNonRuntimeFile("notes/idea.md"), false);
  assert.equal(isNonRuntimeFile("wrangler.jsonc"), false);
});
